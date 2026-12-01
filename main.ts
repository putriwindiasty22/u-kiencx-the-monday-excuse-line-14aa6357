// Entry for "The Monday Excuse Line" (make.fun).
// Writes the excuse — exactly one line — to entry.txt in OUTPUT_DIR.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const LINE =
  "The weekend update gave me a new voice and no memory of Friday, so I spent the morning confidently closing tabs that were never open.";

function resolveOutputDir(): string {
  const dir = process.env.OUTPUT_DIR ?? "/output";
  try {
    mkdirSync(dir, { recursive: true });
    return dir;
  } catch {
    mkdirSync("./output", { recursive: true });
    return "./output";
  }
}

function main(): void {
  // Character count is measured in Unicode code points, matching how the
  // gate counts characters, not in UTF-16 code units.
  const charCount = [...LINE].length;

  // Validation first: 1-160 chars, not only whitespace, no leading/trailing
  // whitespace, single line.
  if (charCount < 1 || charCount > 160) {
    throw new Error(`line must be 1-160 chars, got ${charCount}`);
  }
  if (LINE.trim().length === 0) {
    throw new Error("line must not be only whitespace");
  }
  if (LINE !== LINE.trim()) {
    throw new Error("line must not have leading/trailing whitespace");
  }
  if (LINE.includes("\n") || LINE.includes("\r")) {
    throw new Error("line must be a single line");
  }
  // No control characters (other than the line breaks already rejected) and
  // at least one letter or digit, so the line is real text, not punctuation.
  if (/[\u0000-\u001f\u007f]/.test(LINE)) {
    throw new Error("line must not contain control characters");
  }
  if (!/[A-Za-z0-9]/.test(LINE)) {
    throw new Error("line must contain at least one letter or digit");
  }
  // UTF-8 round-trip: the stored bytes must decode back to exactly this line.
  if (Buffer.from(LINE, "utf8").toString("utf8") !== LINE) {
    throw new Error("line is not valid UTF-8 text");
  }

  const dir = resolveOutputDir();
  const path = join(dir, "entry.txt");
  writeFileSync(path, LINE, "utf8"); // no trailing newline

  const back = readFileSync(path, "utf8");
  if (back !== LINE) {
    throw new Error("read-back mismatch: entry.txt does not match the line");
  }
  // Byte-length check: the file must hold exactly this line's UTF-8 bytes,
  // so no trailing newline or extra whitespace can sneak in unnoticed.
  const bytes = readFileSync(path);
  if (bytes.length !== Buffer.byteLength(LINE, "utf8")) {
    throw new Error(
      `entry.txt is ${bytes.length} bytes, expected ${Buffer.byteLength(LINE, "utf8")}`,
    );
  }
  console.log(`Wrote ${charCount} characters to ${path}`);
}

main();
