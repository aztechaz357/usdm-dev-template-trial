import { globSync, readFileSync } from 'node:fs';
import { basename } from 'node:path';
import { describe, expect, it } from 'vitest';

/** `src` の下のフォルダごとの、使ってよい外の部品。フォルダを足したら、ここにも足す。 */
const ALLOWED: Record<string, readonly string[]> = {
  core: [],
};

const packageOf = (specifier: string) =>
  specifier.split('/', specifier.startsWith('@') ? 2 : 1).join('/');

const importsOf = (code: string) =>
  [...code.matchAll(/(?:\bfrom\s+|^\s*import\s+|\bimport\()['"]([^'"\n]+)['"]/gm)]
    .map((m) => m[1] ?? '')
    .filter((name) => !name.startsWith('.'))
    .map(packageOf);

// @verifies SPEC-ARCH-001
describe('SA-LAYER 部品の依存の向き', () => {
  it('いろいろな書き方の import を見つける', () => {
    const code = [
      "import a from 'react-dom/client';",
      "import type { B } from '@xyflow/react/x';",
      "import {\n  c,\n} from 'vscode';",
      "import 'd';",
      "export * from 'e';",
      "const f = await import('f');",
      "import g from './g.ts';",
    ].join('\n');
    expect(importsOf(code)).toEqual(['react-dom', '@xyflow/react', 'vscode', 'd', 'e', 'f']);
  });

  it('どのフォルダにも、使ってよい部品を決めてある', () => {
    const folders = globSync('src/*/').map((folder) => basename(folder));
    expect(folders.sort()).toEqual(Object.keys(ALLOWED).sort());
  });

  it.each(Object.entries(ALLOWED))('%s は、決めた部品だけを使う', (name, allowed) => {
    const files = globSync(`src/${name}/**/*.{ts,tsx}`).filter((f) => !f.endsWith('.test.ts'));
    expect(files.length).toBeGreaterThan(0);
    const used = files.flatMap((file) =>
      importsOf(readFileSync(file, 'utf8')).map((specifier) => ({ file, specifier })),
    );
    expect(used.filter(({ specifier }) => !allowed.includes(specifier))).toEqual([]);
  });
});
