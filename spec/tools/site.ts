/** 使い方: `just site`。文書とカバレッジを、`dist-site` に 1 つのサイトとしてまとめる。 */
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import mermaid from 'mermaid';
import { escapeHtml, layout, type Page, renderPage } from './pages.ts';
import { project, REPOSITORY } from './project.ts';

const root = resolve(import.meta.dirname, '../..');
const out = join(root, 'dist-site');

const pages: readonly Page[] = [
  {
    source: 'spec/generated/requirements-spec.md',
    path: 'requirements-spec.html',
    title: '要求仕様書',
    summary: '何のために、何ができるのか。要求 → 理由 → 仕様の順に書く（USDM）。',
  },
  {
    source: 'spec/generated/specification.md',
    path: 'specification.html',
    title: '仕様書',
    summary: '仕様ごとの定数・種別・検証の方法。',
  },
  {
    source: 'docs/design/architecture-design.md',
    path: 'architecture-design.html',
    title: 'アーキテクチャ設計書',
    summary: '構造と、そう決めた理由。',
  },
  {
    source: 'docs/design/test-design.md',
    path: 'test-design.html',
    title: 'テスト設計書',
    summary: 'どこで何をどう確かめるか。自動で確かめられないことも書く。',
  },
  {
    source: 'spec/generated/test-spec.md',
    path: 'test-spec.html',
    title: 'テスト仕様書',
    summary: 'テストの一覧と、それぞれが確かめる仕様。',
  },
  {
    source: 'spec/generated/traceability-matrix.md',
    path: 'traceability-matrix.html',
    title: 'トレーサビリティマトリクス',
    summary: '要求から仕様、実装、テストまでのつながり。コードを変えるときの影響も調べられる。',
  },
  {
    source: 'docs/release.md',
    path: 'release.html',
    title: '公開のしかた',
    summary: '版の番号の付け方と、配る手順。',
  },
  {
    source: 'docs/branch-protection.md',
    path: 'branch-protection.html',
    title: 'main の保護と鍵の管理',
    summary: 'main を守る設定と、鍵の置き場所、困ったときの戻し方。',
  },
  {
    source: 'GLOSSARY.md',
    path: 'glossary.html',
    title: '用語集',
    summary: '文書で使う用語の意味。',
  },
];

const read = (file: string) => readFileSync(join(root, file), 'utf8');
const write = (file: string, content: string) => writeFileSync(join(out, file), content);

type Ratio = { readonly pct: number };
const { total }: { total: { lines: Ratio; branches: Ratio } } = JSON.parse(
  read('coverage/coverage-summary.json'),
);

rmSync(out, { recursive: true, force: true });
mkdirSync(out);
cpSync(join(root, 'coverage'), join(out, 'coverage'), { recursive: true });
cpSync(join(root, 'site/style.css'), join(out, 'style.css'));

let count = 0;
/** 1 つのページに並べるので、図ごとに ID を変える */
const draw = async (source: string) => (await mermaid.render(`diagram-${++count}`, source)).svg;
for (const page of pages) {
  write(page.path, await renderPage(read(page.source), page, pages, draw));
}

const entry = (href: string, title: string, summary: string) =>
  `<div><dt><a href="${href}">${title}</a></dt><dd>${summary}</dd></div>`;
const body = `<h1>${project.name}</h1>
<p>${escapeHtml(project.summary)}</p>
<p class="actions"><a class="primary" href="${REPOSITORY}">GitHub</a><a href="${REPOSITORY}/issues">Issue</a><a href="${REPOSITORY}/projects">ロードマップ</a></p>
<h2>文書</h2>
<dl>
${pages.map((p) => entry(p.path, p.title, p.summary)).join('\n')}
${entry(
  'coverage/index.html',
  'カバレッジ',
  `画面を使わないテストが通ったコードの割合。行 ${total.lines.pct}%、分岐 ${total.branches.pct}%。`,
)}
</dl>`;
write('index.html', layout(project.name, body, pages, 'index.html'));
console.log(`${out} に ${pages.length} 件の文書をまとめた`);
