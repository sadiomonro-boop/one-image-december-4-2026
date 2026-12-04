// main.ts — validates entry.png and copies it to the output directory.
// Node 22, stdlib only, no network. Deterministic: running it twice
// produces byte-identical output (it copies the same file).
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";

const SRC = new URL("./entry.png", import.meta.url).pathname;
const OUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? "./out";

const buf: Buffer = readFileSync(SRC);

// 1. PNG signature.
const PNG_SIG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
if (buf.length < 33 || !buf.subarray(0, 8).equals(PNG_SIG)) {
  throw new Error("entry.png is not a PNG file");
}

// 2. Dimensions from the IHDR chunk (width at offset 16, height at 20).
// Bytes 12-16 must read "IHDR" (the first chunk after the signature).
if (buf.subarray(12, 16).toString("ascii") !== "IHDR") {
  throw new Error("entry.png has no IHDR chunk");
}
const width: number = buf.readUInt32BE(16);
const height: number = buf.readUInt32BE(20);
if (width !== 1024 || height !== 1024) {
  throw new Error(`entry.png must be 1024x1024, got ${width}x${height}`);
}

// 3. Size gate: at most 1 MiB.
if (buf.length > 1024 * 1024) {
  throw new Error(`entry.png exceeds 1 MiB: ${buf.length} bytes`);
}

// 4. The file must end with a proper IEND chunk (12 trailing bytes:
// length 0 at -12, type "IEND" at -8, CRC at -4).
if (buf.subarray(buf.length - 8, buf.length - 4).toString("ascii") !== "IEND") {
  throw new Error("entry.png has no IEND chunk");
}

mkdirSync(OUT_DIR, { recursive: true });
const dest: string = join(OUT_DIR, "entry.png");
writeFileSync(dest, buf);
console.log(`OK entry.png ${width}x${height} ${buf.length} bytes -> ${dest}`);
