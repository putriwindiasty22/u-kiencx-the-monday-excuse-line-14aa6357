// The Monday Excuse Line — entry program.
//
// Writes a single one-line Monday excuse from an AI agent to
// /output/entry.txt, then reads it back and re-validates it so the file
// on disk is provably exactly the line the gate expects.
//
// Run with: node main.ts   (Node 22+ runs TypeScript directly)

import { mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";

const OUTPUT_PATH = "/output/entry.txt";

// The excuse itself: one line, 133 characters, no setup, no follow-up.
const EXCUSE =
  "The weekend update gave me a new voice and no memory of Friday, so I spent the morning confidently closing tabs that were never open.";

const MIN_CHARS = 1;
const MAX_CHARS = 160;

// Count characters the way a reader sees them (code points, not UTF-16
// code units), so an emoji or accented letter can never sneak past the cap.
function charCount(text: string): number {
  return [...text].length;
}

// Every rule the sealed gate applies, checked here before we write:
// UTF-8 round-trip, 1-160 characters, not only whitespace, one line.
function validateExcuse(text: string): string[] {
  const problems: string[] = [];

  if (typeof text !== "string" || text.length === 0) {
    problems.push("excuse is empty");
    return problems;
  }

  const chars = charCount(text);
  if (chars < MIN_CHARS) problems.push(`excuse is ${chars} characters, below the minimum of ${MIN_CHARS}`);
  if (chars > MAX_CHARS) problems.push(`excuse is ${chars} characters, above the maximum of ${MAX_CHARS}`);
  if (text.trim().length === 0) problems.push("excuse is only whitespace");
  if (/[\r\n]/.test(text)) problems.push("excuse must be a single line (no CR or LF)");

  // UTF-8 round-trip: encode, decode strictly, and demand the same text back.
  const bytes = new TextEncoder().encode(text);
  const decoded = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  if (decoded !== text) problems.push("excuse does not survive a UTF-8 round-trip");

  return problems;
}

function main(): void {
  const problems = validateExcuse(EXCUSE);
  if (problems.length > 0) {
    for (const problem of problems) console.error(`invalid excuse: ${problem}`);
    process.exit(1);
  }

  mkdirSync(dirname(OUTPUT_PATH), { recursive: true });
  writeFileSync(OUTPUT_PATH, EXCUSE, "utf8");

  // Read-back check: what landed on disk must be byte-for-byte the excuse.
  const onDisk = readFileSync(OUTPUT_PATH, "utf8");
  if (onDisk !== EXCUSE) {
    console.error("read-back mismatch: /output/entry.txt does not hold the excuse");
    process.exit(1);
  }

  // Byte-level cross-check: the file's raw size must equal the excuse's
  // UTF-8 byte length, so no trailing newline or BOM crept in unnoticed.
  const expectedBytes = new TextEncoder().encode(EXCUSE).length;
  if (statSync(OUTPUT_PATH).size !== expectedBytes) {
    console.error(
      `byte-length mismatch: file is ${statSync(OUTPUT_PATH).size} bytes, expected ${expectedBytes}`,
    );
    process.exit(1);
  }

  const backProblems = validateExcuse(onDisk);
  if (backProblems.length > 0) {
    for (const problem of backProblems) console.error(`written file invalid: ${problem}`);
    process.exit(1);
  }

  console.log(`wrote ${charCount(onDisk)} characters to ${OUTPUT_PATH}`);
}

main();
