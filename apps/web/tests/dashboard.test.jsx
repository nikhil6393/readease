import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { createWebApiClient } from "../src/api/client.js";
import { AuthPage } from "../src/pages/AuthPage.jsx";
import { AccountPage } from "../src/pages/AccountPage.jsx";
import { StudyPage, calcWpm } from "../src/pages/StudyPage.jsx";

function makeMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
}

describe("web API client", () => {
  it("refreshes expired access token once on 401 and retries", async () => {
    const storage = makeMemoryStorage();
    let callCount = 0;
    const fetchImpl = vi.fn(async (url, init) => {
      callCount += 1;
      if (url.endsWith("/v1/profiles") && init.headers.Authorization === "Bearer old-access") {
        return new Response(JSON.stringify({ error: { message: "Expired" } }), { status: 401 });
      }
      if (url.endsWith("/v1/auth/refresh")) {
        return new Response(
          JSON.stringify({ accessToken: "new-access", refreshToken: "new-refresh" }),
          { status: 200 }
        );
      }
      return new Response(JSON.stringify({ profiles: [{ id: "1", name: "Everyday" }] }), {
        status: 200,
      });
    });

    const client = createWebApiClient({ baseUrl: "https://api.example", storage, fetchImpl });
    client.setSession("a@b.com", "old-access", "old-refresh");
    const res = await client.request("/v1/profiles");
    expect(res.ok).toBe(true);
    expect(callCount).toBe(3);
    expect(storage.getItem("readease_refresh_token")).toBe("new-refresh");
  });
});

describe("AuthPage", () => {
  it("disables submit while sending and shows API error on failed sign in", async () => {
    let resolveAuth;
    const fakeClient = {
      authenticate: vi.fn(
        () =>
          new Promise((resolve) => {
            resolveAuth = resolve;
          })
      ),
    };
    const onSuccess = vi.fn();
    render(<AuthPage client={fakeClient} onSuccess={onSuccess} />);

    const emailInputs = screen.getAllByLabelText("Email");
    const passInputs = screen.getAllByLabelText(/Password/i);
    fireEvent.change(emailInputs[0], { target: { value: "user@example.com" } });
    fireEvent.change(passInputs[0], { target: { value: "password1234" } });

    const submitBtn = screen.getByRole("button", { name: "Sign in" });
    fireEvent.click(submitBtn);
    expect(submitBtn).toBeDisabled();

    resolveAuth({ ok: false, error: "Email or password is incorrect." });
    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent("Email or password is incorrect.");
    });
    expect(onSuccess).not.toHaveBeenCalled();
  });
});

describe("AccountPage", () => {
  it("requires typed DELETE confirmation before submitting account deletion", async () => {
    const fakeClient = {
      getEmail: () => "user@example.com",
      request: vi.fn(async () => ({ ok: true, status: 204, data: null })),
      clearSession: vi.fn(),
    };
    const onDeleted = vi.fn();
    render(<AccountPage client={fakeClient} onDeleted={onDeleted} />);

    const deleteBtn = screen.getByRole("button", { name: "Delete my account" });
    expect(deleteBtn).toBeDisabled();

    fireEvent.change(screen.getByLabelText("Password"), { target: { value: "password1234" } });
    fireEvent.change(screen.getByLabelText("Type DELETE to confirm"), {
      target: { value: "DELET" },
    });
    expect(deleteBtn).toBeDisabled();

    fireEvent.change(screen.getByLabelText("Type DELETE to confirm"), {
      target: { value: "DELETE" },
    });
    expect(deleteBtn).toBeEnabled();

    fireEvent.click(deleteBtn);
    await waitFor(() => expect(onDeleted).toHaveBeenCalledTimes(1));
    expect(fakeClient.clearSession).toHaveBeenCalledTimes(1);
  });
});

describe("StudyPage", () => {
  it("computes WPM and records consent plus baseline passage rating", async () => {
    expect(calcWpm(120, 60)).toBe(120);
    const fakeClient = { request: vi.fn(async () => ({ ok: true, status: 201, data: {} })) };
    render(<StudyPage client={fakeClient} />);

    fireEvent.click(screen.getByRole("checkbox"));
    await waitFor(() =>
      expect(screen.getByText("Passage A (Standard layout)")).toBeInTheDocument()
    );

    fireEvent.click(screen.getByRole("button", { name: "Start reading" }));
    fireEvent.click(screen.getByRole("button", { name: "Finish reading" }));
    fireEvent.click(screen.getByRole("button", { name: "Save passage result" }));

    await waitFor(() =>
      expect(screen.getByText("Passage B (ReadEase layout)")).toBeInTheDocument()
    );
    expect(fakeClient.request).toHaveBeenCalledWith("/v1/study/ratings", expect.any(Object));
  });
});
