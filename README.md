# usdm-dev-template-trial

テンプレートの試し（消してよい）

## 文書

[文書のサイト](https://aztechaz357.github.io/usdm-dev-template-trial/)でも読めます。

| 文書 | 内容 |
|---|---|
| [要求仕様書](spec/generated/requirements-spec.md)・[仕様書](spec/generated/specification.md) | 何のために、何ができるのか（USDM） |
| [アーキテクチャ設計書](docs/design/architecture-design.md) | 構造と、そう決めた理由 |
| [テスト設計書](docs/design/test-design.md)・[テスト仕様書](spec/generated/test-spec.md) | どこで何をどう確かめるか、テストの一覧 |
| [トレーサビリティマトリクス](spec/generated/traceability-matrix.md) | 要求・仕様・実装・テストのつながり |
| [公開のしかた](docs/release.md) | 配る手順 |
| [main の保護と鍵の管理](docs/branch-protection.md)・[用語集](GLOSSARY.md) | 守る設定と、用語の意味 |

これからの作業は[ロードマップ](https://github.com/aztechaz357/usdm-dev-template-trial/projects)にあります。

## 開発

Node.js 24 と [just](https://github.com/casey/just) が必要です。

```sh
just install    # 依存を入れる
just all        # 整形・静的解析、型検査、テスト、つながりの検査（CI と同じ）
just trace      # 仕様とコードの印から、要求仕様書などを作り直す
just site       # 文書とカバレッジを dist-site にまとめる
just fix        # 整形と、自動で直せる指摘の修正
just github     # GitHub の設定で足りないものを出す（--apply で実際に変える）
```

名前・CI の必須の処理など、道具が使う値は `project.json` にまとめてあります。

### 進め方

1. Issue を立て、優先度のラベルを付けて、[ロードマップ](https://github.com/aztechaz357/usdm-dev-template-trial/projects)に載せます。1 Issue = 1 つの検証可能な変更とします。順番の数字が小さいものから進めます。
2. 最新の `main` から feature ブランチ（`feat/…`・`fix/…`・`docs/…`・`chore/…`）を切ります。`main` や、別の作業で使っているブランチには直接書きません。並行して作業するときは、`git worktree` で作業フォルダも分けます。
3. 仕様が変わるなら、先に `spec/usdm/*.yaml` を直します。失敗するテストを先に書き、実装します。テストには `// @verifies SPEC-…`、実装には `// @trace SPEC-…` の印を付け、`just trace` で文書を作り直します。
4. `just all` を通し、PR を作ります。本文に `Closes #番号` を書きます。
5. CI が通ったら、スカッシュでマージします。

コミットと PR の題は、`feat: …`・`fix: …`・`docs: …`・`test: …`・`chore: …` の形にします。
