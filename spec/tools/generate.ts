/** 使い方: `just trace`（`--check` なら書かずに、つながりの抜けと、古くないかだけを調べる） */
import { execFile } from 'node:child_process';
import { existsSync, globSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { relative, resolve } from 'node:path';
import { promisify } from 'node:util';
import { parse } from 'yaml';
import { requirementsSpec, specification, testSpec, traceabilityMatrix } from './documents.ts';
import { project } from './project.ts';
import {
  allSpecs,
  findProblems,
  type Group,
  readTags,
  type TestCase,
  type TraceData,
} from './trace.ts';

const root = resolve(import.meta.dirname, '../..');
const toPath = (file: string) => relative(root, file).replaceAll('\\', '/');
const read = (file: string) => readFileSync(resolve(root, file), 'utf8');
const find = (pattern: string) =>
  globSync(pattern, { cwd: root })
    .map((f) => f.replaceAll('\\', '/'))
    .sort();

/** テストの道具に一覧を出させる。名前をコードから読み取るより確か。 */
async function list(folder: string, tool: string, args: readonly string[]): Promise<string> {
  const cwd = resolve(root, folder);
  const options = { cwd, maxBuffer: 64 * 1024 * 1024 };
  const bin = resolve(cwd, 'node_modules', tool);
  return (await promisify(execFile)(process.execPath, [bin, ...args], options)).stdout;
}

const idOf = (title: string, pattern: RegExp) => pattern.exec(title)?.[0] ?? '';

/** 出力の前に、道具の知らせが混ざることがある。 */
const parseJson = (text: string, start: RegExp) => JSON.parse(text.slice(text.search(start)));

async function vitestCases(): Promise<TestCase[]> {
  type Item = { name: string; file: string };
  const output = await list('.', 'vitest/vitest.mjs', ['list', '--json']);
  const items: Item[] = parseJson(output, /^\[/m);
  const cases = new Map<string, TestCase & { details: string[] }>();
  for (const { name, file: path } of items) {
    const file = toPath(path);
    const at = name.indexOf(' > ');
    const suite = at < 0 ? name : name.slice(0, at);
    const key = `${file} ${suite}`;
    let found = cases.get(key);
    if (!found) {
      const lines = read(file).split(/\r?\n/);
      const line = lines.findIndex((l) => l.startsWith(`describe('${suite}'`)) + 1;
      const tags = readTags(lines.join('\n'), 'verifies').filter((t) => t.line === line);
      const id = idOf(suite, /^(UT|SA)-[A-Z]+(?= )/);
      const title = suite.slice(id.length).trim();
      found = { id, title, file, specs: tags.flatMap((t) => t.specs), details: [] };
      cases.set(key, found);
    }
    found.details.push(at < 0 ? name : name.slice(at + 3));
  }
  return [...cases.values()];
}

async function playwrightCases(folder: string): Promise<TestCase[]> {
  type Suite = {
    specs?: { title: string; file: string; line: number }[];
    suites?: Suite[];
  };
  const output = await list(folder, '@playwright/test/cli.js', [
    'test',
    '--list',
    '--reporter=json',
  ]);
  const report: { config: { rootDir: string }; suites: Suite[] } = parseJson(output, /^\{/m);
  const flatten = (s: Suite): NonNullable<Suite['specs']> => [
    ...(s.specs ?? []),
    ...(s.suites ?? []).flatMap(flatten),
  ];
  return report.suites.flatMap(flatten).map(({ title, file: name, line }) => {
    const file = toPath(resolve(report.config.rootDir, name));
    const id = idOf(title, /^ST-[A-Z]+-\d{2}(?= )/);
    const tags = readTags(read(file), 'verifies').filter((t) => t.line === line);
    return {
      id,
      title: title.slice(id.length).trim(),
      file,
      specs: tags.flatMap((t) => t.specs),
    };
  });
}

const code = project.code
  .flatMap(find)
  .filter((file) => !file.endsWith('.test.ts'))
  .flatMap((file) =>
    readTags(read(file), 'trace').map(({ symbol, specs }) => ({ symbol, file, specs })),
  );
const tests = (await Promise.all([vitestCases(), ...project.playwright.map(playwrightCases)]))
  .flat()
  .sort((a, b) => a.id.localeCompare(b.id, 'en') || a.file.localeCompare(b.file, 'en'));
const groups = find('spec/usdm/*.yaml').map((file): Group => parse(read(file)));
const data: TraceData = { groups, tests, code };
const problems = findProblems(data);

const isCheck = process.argv.includes('--check');
mkdirSync(resolve(root, 'spec/generated'), { recursive: true });
for (const [name, make] of Object.entries({
  'requirements-spec': requirementsSpec,
  specification,
  'test-spec': testSpec,
  'traceability-matrix': traceabilityMatrix,
})) {
  const file = `spec/generated/${name}.md`;
  const content = make(data);
  if (!isCheck) writeFileSync(resolve(root, file), content);
  else if (!existsSync(resolve(root, file)) || read(file).replaceAll('\r\n', '\n') !== content) {
    problems.push(`${file} が古い。just trace で作り直す`);
  }
}
for (const problem of problems) console.error(problem);
console.log(
  `仕様 ${allSpecs(groups).length} 件、テスト ${tests.length} 件、問題 ${problems.length} 件`,
);
if (problems.length > 0) process.exitCode = 1;
