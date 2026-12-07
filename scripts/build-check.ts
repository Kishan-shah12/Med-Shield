/**
 * @file Build verification script measuring raw and gzip-9 public asset sizes.
 * @author Kishan Sah (Owner)
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';

function walkDir(dir: string): string[] {
  const results: string[] = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) {
      results.push(...walkDir(full));
    } else {
      results.push(full);
    }
  }
  return results;
}

const files = walkDir('public');
let rawBytes = 0;
let gzip9Bytes = 0;
for (const file of files) {
  const buf = readFileSync(file);
  rawBytes += buf.length;
  gzip9Bytes += gzipSync(buf, { level: 9 }).length;
}
process.stdout.write(
  `${JSON.stringify({ publicFiles: files.length, rawBytes, gzip9Bytes })}\n`,
);
