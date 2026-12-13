import crypto from "node:crypto";
import argon2 from "argon2";
import jwt from "jsonwebtoken";
import { AppError } from "../plugins/errors.js";

const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;
let dummyHashPromise = null;

function getDummyHash() {
  if (!dummyHashPromise) {
    dummyHashPromise = argon2.hash("readease-dummy-password-timing-guard", {
      type: argon2.argon2id,
    });
  }
  return dummyHashPromise;
}

function hashToken(token) {
  return crypto.createHash("sha256").update(token).digest("hex");
}

function signAccessToken(userId, jwtSecret) {
  return jwt.sign({ sub: userId }, jwtSecret, { algorithm: "HS256", expiresIn: "15m" });
}

export function createAuthService(authRepo, jwtSecret) {
  async function issuePair(userId) {
    const accessToken = signAccessToken(userId, jwtSecret);
    const refreshToken = crypto.randomBytes(32).toString("base64url");
    const expiresAt = new Date(Date.now() + THIRTY_DAYS_MS);
    await authRepo.insertRefreshToken(userId, hashToken(refreshToken), expiresAt);
    return { accessToken, refreshToken };
  }

  async function register(email, password) {
    const cleanEmail = email.trim().toLowerCase();
    const passwordHash = await argon2.hash(password, { type: argon2.argon2id });
    try {
      const user = await authRepo.createUser(cleanEmail, passwordHash);
      const tokens = await issuePair(user.id);
      return { user: { id: user.id, email: user.email }, ...tokens };
    } catch (err) {
      if (err.code === "23505") {
        throw new AppError(409, "EMAIL_TAKEN", "An account with that email already exists.");
      }
      throw err;
    }
  }

  async function login(email, password) {
    const cleanEmail = email.trim().toLowerCase();
    const user = await authRepo.findUserByEmail(cleanEmail);
    const hashToCheck = user ? user.password_hash : await getDummyHash();
    const matches = await argon2.verify(hashToCheck, password);
    if (!user || !matches) {
      throw new AppError(401, "INVALID_CREDENTIALS", "Email or password is incorrect.");
    }
    const tokens = await issuePair(user.id);
    return { user: { id: user.id, email: user.email }, ...tokens };
  }

  async function refresh(refreshToken) {
    const record = await authRepo.findRefreshToken(hashToken(refreshToken));
    if (!record) throw new AppError(401, "UNAUTHENTICATED", "Session expired.");
    if (record.revoked_at) {
      await authRepo.revokeAllForUser(record.user_id);
      throw new AppError(401, "TOKEN_REUSED", "Session revoked for security.");
    }
    if (new Date(record.expires_at).getTime() <= Date.now()) {
      throw new AppError(401, "UNAUTHENTICATED", "Session expired.");
    }
    const revoked = await authRepo.revokeTokenById(record.id);
    if (!revoked) {
      await authRepo.revokeAllForUser(record.user_id);
      throw new AppError(401, "TOKEN_REUSED", "Session revoked for security.");
    }
    return issuePair(record.user_id);
  }

  async function logout(userId, refreshToken) {
    if (refreshToken) {
      await authRepo.revokeTokenByHash(userId, hashToken(refreshToken));
    } else {
      await authRepo.revokeAllForUser(userId);
    }
  }

  return { register, login, refresh, logout };
}
