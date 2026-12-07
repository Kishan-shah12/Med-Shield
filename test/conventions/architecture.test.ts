/**
 * @file Automated convention tests for JSDoc headers, exports, layer hierarchy, and asset budget.
 * @author Kishan Sah (Owner)
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { gzipSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';

const ROOT = join(import.meta.dirname, '..', '..');

function walkFiles(dir: string, exts: readonly string[]): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) {
      out.push(...walkFiles(full, exts));
    } else if (exts.some((ext) => full.endsWith(ext))) {
      out.push(full);
    }
  }
  return out;
}

const LAYER_RULES: ReadonlyArray<readonly [string, number]> = [
  ['src/config/', 0],
  ['src/lib/', 1],
  ['src/middleware/', 2],
  ['src/features/inventory/', 3],
  ['src/features/forecasting/', 3],
  ['src/features/redistribution/', 4],
  ['src/features/procurement/', 4],
  ['src/features/assistant/', 5],
  ['src/app', 6],
  ['src/plan-builder', 6],
];

function getLayer(relPath: string): number {
  const norm = relPath.replace(/\\/g, '/');
  const match = LAYER_RULES.find(([prefix]) => norm.startsWith(prefix));
  return match ? match[1] : 7;
}

function checkFileImports(file: string): void {
  const rel = relative(ROOT, file).replace(/\\/g, '/');
  const fromLayer = getLayer(rel);
  const content = readFileSync(file, 'utf8');
  const importRegex = /from\s+['"](\.[^'"]+)['"]/g;
  let match: RegExpExecArray | null;
  while ((match = importRegex.exec(content)) !== null) {
    const spec = match[1];
    if (!spec) continue;
    const targetRel = relative(ROOT, join(file, '..', spec)).replace(/\\/g, '/');
    const toLayer = getLayer(targetRel);
    expect(
      toLayer <= fromLayer,
      `Layer violation: ${rel} (L${String(fromLayer)}) imports ${targetRel} (L${String(toLayer)})`,
    ).toBe(true);
    if (rel.startsWith('src/features/inventory/')) {
      expect(targetRel.startsWith('src/features/forecasting/')).toBe(false);
    }
    if (rel.startsWith('src/features/forecasting/')) {
      expect(targetRel.startsWith('src/features/inventory/')).toBe(false);
    }
    if (rel.startsWith('src/features/redistribution/')) {
      expect(targetRel.startsWith('src/features/procurement/')).toBe(false);
    }
    if (rel.startsWith('src/features/procurement/')) {
      expect(targetRel.startsWith('src/features/redistribution/')).toBe(false);
    }
  }
}

function checkFileExports(file: string): void {
  const lines = readFileSync(file, 'utf8').split('\n');
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i]?.trim() ?? '';
    const isExportDecl =
      /^export\s+(async\s+)?(function|const|class|interface|type)\s+/.test(line) &&
      !line.startsWith('export type {');
    if (isExportDecl) {
      const prev = lines[i - 1]?.trim() ?? '';
      expect(
        prev.endsWith('*/'),
        `${relative(ROOT, file)}:${String(i + 1)} export missing JSDoc`,
      ).toBe(true);
    }
  }
}

describe('Codebase Conventions & Layer Architecture', () => {
  const sourceFiles = [
    ...walkFiles(join(ROOT, 'src'), ['.ts']),
    ...walkFiles(join(ROOT, 'api'), ['.ts']),
    ...walkFiles(join(ROOT, 'public', 'js'), ['.js']),
  ];

  it('requires every source file to begin with a JSDoc @file header', () => {
    for (const file of sourceFiles) {
      const content = readFileSync(file, 'utf8').trimStart();
      expect(
        content.startsWith('/**'),
        `${relative(ROOT, file)} missing JSDoc header`,
      ).toBe(true);
      expect(content.slice(0, 300)).toContain('@file');
    }
  });

  it('requires every exported symbol to have a preceding doc comment', () => {
    for (const file of sourceFiles) {
      checkFileExports(file);
    }
  });

  it('enforces strict layered architecture with zero sideways Layer 3 imports', () => {
    const srcFiles = walkFiles(join(ROOT, 'src'), ['.ts']);
    for (const file of srcFiles) {
      checkFileImports(file);
    }
  });

  it('keeps total gzipped frontend payload under 30 KB', () => {
    const publicFiles = walkFiles(join(ROOT, 'public'), ['.html', '.css', '.js']);
    let totalGzipBytes = 0;
    for (const file of publicFiles) {
      totalGzipBytes += gzipSync(readFileSync(file)).byteLength;
    }
    expect(totalGzipBytes).toBeLessThan(30 * 1024);
  });
});
