// Minimal ZIP reader and wheel (.whl) metadata parser.
// No dependencies: the central directory is parsed by hand and deflated
// entries are decompressed with node:zlib.

import fs from "node:fs";
import zlib from "node:zlib";

const EOCD_SIG = 0x06054b50;
const CENTRAL_SIG = 0x02014b50;
const LOCAL_SIG = 0x04034b50;

function findEocd(buf) {
  const min = Math.max(0, buf.length - 65557);
  for (let i = buf.length - 22; i >= min; i--) {
    if (buf.readUInt32LE(i) === EOCD_SIG) return i;
  }
  return -1;
}

/** Open a ZIP archive: returns { entries: Map<name, entry>, read(name) }. */
export function openZip(file) {
  const buf = fs.readFileSync(file);
  const eocd = findEocd(buf);
  if (eocd < 0) throw new Error("Not a ZIP archive (no end-of-central-directory record)");
  const count = buf.readUInt16LE(eocd + 10);
  const cdOffset = buf.readUInt32LE(eocd + 16);
  if (cdOffset === 0xffffffff) throw new Error("ZIP64 archives are not supported");
  const entries = new Map();
  let p = cdOffset;
  for (let i = 0; i < count; i++) {
    if (buf.readUInt32LE(p) !== CENTRAL_SIG) throw new Error("Corrupt ZIP central directory");
    const method = buf.readUInt16LE(p + 10);
    const compSize = buf.readUInt32LE(p + 20);
    const uncompSize = buf.readUInt32LE(p + 24);
    const nameLen = buf.readUInt16LE(p + 28);
    const extraLen = buf.readUInt16LE(p + 30);
    const commentLen = buf.readUInt16LE(p + 32);
    const localOffset = buf.readUInt32LE(p + 42);
    const name = buf.toString("utf8", p + 46, p + 46 + nameLen);
    if (compSize === 0xffffffff || uncompSize === 0xffffffff || localOffset === 0xffffffff) {
      throw new Error(`ZIP64 entry ${name} is not supported`);
    }
    entries.set(name, { name, method, compSize, uncompSize, localOffset });
    p += 46 + nameLen + extraLen + commentLen;
  }

  function read(name) {
    const e = entries.get(name);
    if (!e) return null;
    let lp = e.localOffset;
    if (buf.readUInt32LE(lp) !== LOCAL_SIG) throw new Error(`Corrupt local header for ${name}`);
    const nameLen = buf.readUInt16LE(lp + 26);
    const extraLen = buf.readUInt16LE(lp + 28);
    const start = lp + 30 + nameLen + extraLen;
    const data = buf.subarray(start, start + e.compSize);
    if (e.method === 0) return Buffer.from(data);
    if (e.method === 8) return zlib.inflateRawSync(data);
    throw new Error(`Unsupported ZIP compression method ${e.method} for ${name}`);
  }

  return { entries, read };
}

/** Parse RFC 822 style metadata (wheel METADATA) into a field map. */
export function parseMetadata(text) {
  const fields = new Map();
  let lastKey = null;
  for (const raw of String(text).split(/\r?\n/)) {
    if (raw === "") break; // end of the header block
    if (/^[ \t]/.test(raw) && lastKey) {
      const list = fields.get(lastKey);
      list[list.length - 1] += " " + raw.trim();
      continue;
    }
    const m = raw.match(/^([A-Za-z0-9-]+):\s?(.*)$/);
    if (!m) continue;
    lastKey = m[1].toLowerCase();
    if (!fields.has(lastKey)) fields.set(lastKey, []);
    fields.get(lastKey).push(m[2]);
  }
  return fields;
}

export function normalizePackageName(name) {
  return String(name).toLowerCase().replace(/[-_.]+/g, "-");
}

/** Read and validate wheel metadata. Returns a normalized manifest. */
export function readWheelManifest(file) {
  const manifest = {
    format: "whl",
    file,
    name: "",
    id: "",
    version: "",
    description: "",
    author: "",
    dependencies: [],
    requiresPython: "",
    importName: "",
    tags: [],
    error: null,
  };
  let zip;
  try {
    zip = openZip(file);
  } catch (err) {
    manifest.error = err.message;
    return manifest;
  }
  const names = [...zip.entries.keys()];
  const distInfos = [...new Set(names.map((n) => n.split("/")[0]).filter((n) => n.endsWith(".dist-info")))];
  if (distInfos.length === 0) {
    manifest.error = "Wheel does not contain a .dist-info directory";
    return manifest;
  }
  if (distInfos.length > 1) {
    manifest.error = `Wheel contains multiple .dist-info directories: ${distInfos.join(", ")}`;
    return manifest;
  }
  const distInfo = distInfos[0];
  for (const required of ["METADATA", "WHEEL", "RECORD"]) {
    if (!zip.entries.has(`${distInfo}/${required}`)) {
      manifest.error = `Wheel is missing ${distInfo}/${required}`;
      return manifest;
    }
  }
  const meta = parseMetadata(zip.read(`${distInfo}/METADATA`).toString("utf8"));
  const one = (key) => (meta.get(key) ? meta.get(key)[0] : "");
  manifest.name = one("name");
  manifest.version = one("version");
  manifest.description = one("summary");
  manifest.author = one("author") || one("author-email");
  manifest.dependencies = meta.get("requires-dist") || [];
  manifest.requiresPython = one("requires-python");
  manifest.importName = one("import-name");

  if (!manifest.name) manifest.error = "Wheel METADATA has no Name field";
  else if (!manifest.version) manifest.error = "Wheel METADATA has no Version field";

  const topLevel = zip.read(`${distInfo}/top_level.txt`);
  if (topLevel) {
    const tops = topLevel.toString("utf8").split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
    if (!manifest.importName && tops.length === 1) manifest.importName = tops[0];
  }
  if (!manifest.importName && manifest.name) manifest.importName = normalizePackageName(manifest.name).replace(/-/g, "_");

  const wheelText = zip.read(`${distInfo}/WHEEL`).toString("utf8");
  manifest.tags = wheelText.split(/\r?\n/).filter((l) => /^Tag:/i.test(l)).map((l) => l.slice(4).trim());
  return manifest;
}
