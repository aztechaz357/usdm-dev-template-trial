/**
 * テンプレートから作ったリポジトリで、1 度だけ動かす。
 * 名前を置き換え、テンプレートだけに要るものを消す。GitHub の設定は変えない。
 *
 * 使い方: node template/init.ts <持ち主>/<名前> "<1 行の説明>"
 */
import { execFileSync } from 'node:child_process';
import { readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const USAGE = '使い方: node template/init.ts <持ち主>/<名前> "<1 行の説明>"';
const root = resolve(import.meta.dirname, '..');
const inRoot = (file: string) => resolve(root, file);
const git = (...args: string[]) => execFileSync('git', args, { cwd: root, encoding: 'utf8' });

function init(target: string, summary: string): void {
  const [, owner, name] = /^([A-Za-z0-9-]+)\/([A-Za-z0-9._-]+)$/.exec(target) ?? [];
  if (!owner || !name || summary === '') throw new Error(USAGE);
  if (git('status', '--porcelain') !== '') {
    throw new Error('コミットしていない変更がある。戻せるように、先にコミットする');
  }

  const project = JSON.parse(readFileSync(inRoot('project.json'), 'utf8'));
  const year = new Date().getFullYear();
  const pairs: Record<string, string> = {
    [`${project.owner}.github.io`]: `${owner.toLowerCase()}.github.io`,
    [`${project.owner}/${project.name}`]: `${owner}/${name}`,
    [project.name]: name,
    'ここに 1 行の説明': summary,
    'Copyright (c) 2026 aztechaz357': `Copyright (c) ${year} ${owner}`,
  };
  // 長いものから 1 度だけ探す。新しい名前がもとの名前を含んでも、二重に置き換わらない
  const pattern = new RegExp(
    Object.keys(pairs)
      .sort((a, b) => b.length - a.length)
      .map(RegExp.escape)
      .join('|'),
    'g',
  );
  const replace = (text: string) => text.replaceAll(pattern, (found) => pairs[found] ?? found);

  for (const file of git('ls-files', '-z').split('\0').filter(Boolean)) {
    // 置き換える前の持ち主は、ロードマップの複製のもととして project.json に残る
    if (file === 'project.json' || file === 'README.md') continue;
    const before = readFileSync(inRoot(file), 'utf8');
    const after = replace(before);
    if (after !== before) writeFileSync(inRoot(file), after);
  }
  const written = { ...project, owner, name, summary };
  writeFileSync(inRoot('project.json'), `${JSON.stringify(written, null, 2)}\n`);

  // npm の名前には、大文字を使えない
  for (const file of ['package.json', 'package-lock.json']) {
    const text = readFileSync(inRoot(file), 'utf8');
    writeFileSync(
      inRoot(file),
      text.replaceAll(`"name": "${name}"`, () => `"name": "${name.toLowerCase()}"`),
    );
  }

  renameSync(inRoot('template/README.md'), inRoot('README.md'));
  rmSync(inRoot('.github/workflows/template.yml'));
  rmSync(inRoot('template'), { recursive: true });
  const biome = inRoot('node_modules/@biomejs/biome/bin/biome');
  execFileSync(process.execPath, [biome, 'format', '--write', 'project.json'], { cwd: root });
  console.log(
    `${owner}/${name} に置き換えた。git diff で確かめ、just all を通してからコミットする`,
  );
}

try {
  init(process.argv[2] ?? '', process.argv[3]?.trim() ?? '');
} catch (error) {
  console.error((error as Error).message);
  process.exitCode = 1;
}
