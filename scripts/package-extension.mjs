import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";

const EXT_DIR = path.resolve("apps/extension");
const OUT_ZIP = path.resolve("readease-extension.zip");
const INCLUDE = [
  "manifest.json",
  "background",
  "content",
  "popup",
  "options",
  "lib",
  "assets",
  "shared",
];

const crcTable = new Uint32Array(256).map((_, n) => {
  let c = n;
  for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

function crc32(buf) {
  let c = 0xffffffff;
  for (const byte of buf) c = crcTable[(c ^ byte) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function collectFiles(relPath, out = []) {
  const full = path.join(EXT_DIR, relPath);
  if (fs.statSync(full).isDirectory()) {
    for (const entry of fs.readdirSync(full).sort()) {
      collectFiles(path.posix.join(relPath, entry), out);
    }
  } else if (path.basename(relPath) !== ".gitkeep") {
    out.push(relPath);
  }
  return out;
}

function buildEntry(rel, offset) {
  const data = fs.readFileSync(path.join(EXT_DIR, rel));
  const compressed = zlib.deflateRawSync(data);
  const nameBuf = Buffer.from(rel, "utf8");
  const crc = crc32(data);

  const local = Buffer.alloc(30);
  local.writeUInt32LE(0x04034b50, 0);
  local.writeUInt16LE(20, 4);
  local.writeUInt16LE(8, 8);
  local.writeUInt32LE(crc, 14);
  local.writeUInt32LE(compressed.length, 18);
  local.writeUInt32LE(data.length, 22);
  local.writeUInt16LE(nameBuf.length, 26);

  const cd = Buffer.alloc(46);
  cd.writeUInt32LE(0x02014b50, 0);
  cd.writeUInt16LE(20, 4);
  cd.writeUInt16LE(20, 6);
  cd.writeUInt16LE(8, 10);
  cd.writeUInt32LE(crc, 16);
  cd.writeUInt32LE(compressed.length, 20);
  cd.writeUInt32LE(data.length, 24);
  cd.writeUInt16LE(nameBuf.length, 28);
  cd.writeUInt32LE(offset, 42);

  return {
    localEntry: Buffer.concat([local, nameBuf, compressed]),
    centralEntry: Buffer.concat([cd, nameBuf]),
  };
}

function writeZip(files) {
  const chunks = [];
  const central = [];
  let offset = 0;

  for (const rel of files) {
    const { localEntry, centralEntry } = buildEntry(rel, offset);
    chunks.push(localEntry);
    central.push(centralEntry);
    offset += localEntry.length;
  }

  const centralBuf = Buffer.concat(central);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(files.length, 8);
  eocd.writeUInt16LE(files.length, 10);
  eocd.writeUInt32LE(centralBuf.length, 12);
  eocd.writeUInt32LE(offset, 16);

  fs.writeFileSync(OUT_ZIP, Buffer.concat([...chunks, centralBuf, eocd]));
}

const files = INCLUDE.flatMap((entry) => collectFiles(entry));
writeZip(files);
process.stdout.write(`Packaged ${files.length} files into ${path.basename(OUT_ZIP)}\n`);
