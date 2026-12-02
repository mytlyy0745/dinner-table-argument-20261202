// The Dinner Table Argument Line — make.fun entry
// Reads entry.txt (one line, one unpopular food opinion), enforces the
// competition gate, and writes it byte-identical to the output path.
// Node 22, stdlib only, deterministic: no randomness, no network, no clock.

import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const MAX_CHARS = 180;
const MAX_WORDS = 25;

function fail(message: string): never {
  console.error(`error: ${message}`);
  process.exit(1);
}

function main(): void {
  const here = dirname(fileURLToPath(import.meta.url));
  const entryPath = join(here, "entry.txt");
  const outDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
  const outPath = join(outDir, "entry.txt");

  if (!existsSync(entryPath)) {
    fail("entry.txt is missing next to main.ts");
  }

  // Strict UTF-8 decode: invalid sequences throw instead of silently
  // replacing bytes, so a corrupt entry can never pass the gate.
  const raw = readFileSync(entryPath);
  let text: string;
  try {
    text = new TextDecoder("utf-8", { fatal: true }).decode(raw);
  } catch {
    fail("entry.txt is not valid UTF-8");
  }

  // Reject a leading BOM or any control character: the judge must see
  // exactly the visible line, nothing hidden before or inside it.
  if (text.charCodeAt(0) === 0xfeff) {
    fail("entry.txt starts with a BOM");
  }
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    if (code < 0x20 && code !== 0x0a && code !== 0x0d) {
      fail(`entry.txt contains a control character (U+${code.toString(16).padStart(4, "0")})`);
    }
  }

  // Gate: 1 to 180 characters, counted in Unicode code points (not UTF-16
  // units), not only white space, a single line, a single sentence.
  const chars = [...text].length;
  if (chars < 1 || chars > MAX_CHARS) {
    fail(`entry is ${chars} characters, outside the 1-${MAX_CHARS} gate`);
  }
  if (text.trim().length === 0) {
    fail("entry is only white space");
  }
  const lines = text.split(/\r\n|\r|\n/).filter((line) => line.length > 0);
  if (lines.length !== 1) {
    fail(`entry must be a single line, found ${lines.length} non-empty lines`);
  }
  const words = text.trim().split(/\s+/).length;
  if (words > MAX_WORDS) {
    fail(`entry is ${words} words, over the ${MAX_WORDS}-word limit`);
  }
  // Single sentence: exactly one sentence terminator, and it ends the line.
  const trimmed = text.trim();
  const terminators = (trimmed.match(/[.!?]/g) || []).length;
  if (terminators !== 1 || !/[.!?]$/.test(trimmed)) {
    fail("entry must be exactly one sentence ending in . ! or ?");
  }

  // Write the entry byte-identical, then read the output back and refuse
  // to exit cleanly unless the bytes match exactly.
  mkdirSync(outDir, { recursive: true });
  writeFileSync(outPath, raw);
  const written = readFileSync(outPath);
  if (!written.equals(raw)) {
    fail("output does not match entry.txt byte for byte");
  }

  console.log(`ok: wrote ${chars} characters (${words} words) to ${outPath}`);
}

main();
