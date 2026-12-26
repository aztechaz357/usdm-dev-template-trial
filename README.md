# usdm-dev-template

Issue 駆動と USDM の要求仕様書で開発を進めるための、リポジトリのひな形です。[mermaid-canvas](https://github.com/aztechaz357/mermaid-canvas) と [plantuml-canvas](https://github.com/aztechaz357/plantuml-canvas) の進め方を切り出しました。

## 入っているもの

| もの | 場所 |
|---|---|
| Issue・PR のひな形 | `.github/` |
| CI（`just all` と `just site`）と、GitHub Pages への公開 | `.github/workflows/` |
| 要求仕様書（USDM）の見本と、文書・トレーサビリティマトリクスを作る道具 | `spec/` |
| 設計書・テスト設計書・公開のしかた・main の保護・用語集の見本 | `docs/`、`GLOSSARY.md` |
| 仕様・実装・テストのつながりを示す、小さなコードの見本 | `src/core/` |
| ラベル・Pages・ロードマップ・main の保護を作るスクリプト | `setup/` |
| 名前など、道具が使う値 | `project.json` |

## 使い方

Node.js 24、[just](https://github.com/casey/just)、[GitHub CLI](https://cli.github.com/)（`gh`）が必要です。`持ち主` と `名前` は、作るリポジトリのものに替えます。

### 1. リポジトリを作る

```powershell
gh repo create 持ち主/名前 --template aztechaz357/usdm-dev-template --public --clone
```

作ったフォルダに移り、ブランチを切って、依存を入れます。

```powershell
git switch -c chore/init
```

```powershell
just install
```

### 2. 名前を置き換える

名前を置き換え、テンプレートだけに要るもの（`template/` と、この README）を消します。GitHub は変えません。

```powershell
node template/init.ts 持ち主/名前 "1 行の説明"
```

`just all` を通してから、コミットします。

```powershell
just all
```

### 3. GitHub を設定する

ロードマップを作るには、`gh` に Project の権限が要ります。なければ、はじめに `gh auth refresh -s project` を動かします。

足りないものを出します。まだ何も変えません。

```powershell
just github
```

内容がよければ、実際に変えます。途中で失敗したときは、もう一度動かすと、残りだけを行います。

```powershell
just github --apply
```

| 作るもの | 内容 |
|---|---|
| ラベル | `優先度: 高`・`中`・`低` と `epic` |
| Pages | GitHub Actions から公開する |
| ロードマップ | [もとの Project](https://github.com/users/aztechaz357/projects/14) の欄と表示を複製した、**公開の** Project |
| main の保護 | PR と CI を必須にし、強制 push と削除を禁止する |

非公開のリポジトリでは、GitHub の料金プランによって、Pages と main の保護を使えません。

### 4. はじめの PR を出す

`chore/init` を push し、PR を作ってマージします。マージすると、文書のサイトが公開されます。

その後、見本（`src/core/`、`spec/usdm/10_title.yaml`、文書の `〈…〉`）を自分の内容に置き換えます。開発の進め方は、置き換えた後の README にあります。

## 変えるとき

| 変えたいもの | 場所 |
|---|---|
| 印を探すフォルダ、CI の必須の処理、ロードマップの「対象」 | `project.json` |
| テストの段階（`UT`・`ST`・`SA`） | `spec/tools/documents.ts` の `LEVELS` |
| サイトに載せる文書 | `spec/tools/site.ts` の `pages` |
| 部品ごとの、使ってよい外の部品 | `spec/tests/layers.test.ts` |
| ビルドやブラウザのテスト | `justfile` に足し、`all` に加える。Playwright のフォルダは `project.json` の `playwright` に書く |

このテンプレート自体を直すときも、Issue → ブランチ → PR の順に進めます。`Template` の CI が、置き換えた後も動くことを確かめます。
