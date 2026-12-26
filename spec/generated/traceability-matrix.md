<!-- spec/usdm/*.yaml と、コードの印から `just trace` で生成する。直接編集しない。 -->

# トレーサビリティマトリクス — usdm-dev-template-trial

要求から仕様、実装、テストまでのつながりを示す。抜けや食い違いがあると CI が失敗する。

- つながりの原本: `spec/usdm/*.yaml` と、コードの `// @trace`（実装）・`// @verifies`（検証）の印
- 関連文書: [要求仕様書](requirements-spec.md)、[テスト仕様書](test-spec.md)

## 1. 網羅の状況

| 対象 | 件数 | つながりあり |
|---|---|---|
| 実装済みの仕様 → テスト | 8 | 8 |
| 実装済みの仕様 → 実装（制約を除く） | 6 | 6 |
| テスト → 仕様 | 9 | 9 |
| 計画中の仕様 | 1 | — |

## 2. 要求 → 仕様 → 実装 → テスト

### TITLE — 題の表示（見本）

| 要求 | 仕様 | 実装 | テスト | 状態 |
|---|---|---|---|---|
| [REQ-TITLE-01](requirements-spec.md#title) | <a id="spec-title-001"></a>**SPEC-TITLE-001** `max_length`（20 文字）を超える題は、終わりを「…」にして上限に収める | [shorten](../../src/core/shorten.ts) | [UT-SHORTEN](../../src/core/shorten.test.ts) | ✅ |
| [REQ-TITLE-01](requirements-spec.md#title) | <a id="spec-title-002"></a>**SPEC-TITLE-002** 題の前後の空白は除く | [shorten](../../src/core/shorten.ts) | [UT-SHORTEN](../../src/core/shorten.test.ts) | ✅ |
| [REQ-TITLE-01](requirements-spec.md#title) | <a id="spec-title-003"></a>**SPEC-TITLE-003** 縮めた題をもう一度縮めても、変わらない | — | [UT-SHORTENTWICE](../../src/core/shorten.test.ts) | ✅ |
| [REQ-TITLE-02](requirements-spec.md#title) | <a id="spec-title-004"></a>**SPEC-TITLE-004** 縮めた題にカーソルを置くと、元の題を出す | — | — | 📝 計画 |

### ARCH — 構造と文書

| 要求 | 仕様 | 実装 | テスト | 状態 |
|---|---|---|---|---|
| [REQ-ARCH-01](requirements-spec.md#arch) | <a id="spec-arch-001"></a>**SPEC-ARCH-001** 部品ごとに決めたもの以外の、外の部品を使わない | — | [SA-LAYER](../../spec/tests/layers.test.ts) | ✅ |
| [REQ-ARCH-01](requirements-spec.md#arch) | <a id="spec-arch-002"></a>**SPEC-ARCH-002** 仕様・実装・テストのつながりの抜けと食い違いを見つけ、CI を失敗させる | [findProblems](../../spec/tools/trace.ts) | [UT-CONSTANT](../../spec/tests/constants.test.ts)<br>[UT-DOC](../../spec/tests/trace.test.ts)<br>[UT-TRACE](../../spec/tests/trace.test.ts) | ✅ |
| [REQ-ARCH-01](requirements-spec.md#arch) | <a id="spec-arch-003"></a>**SPEC-ARCH-003** 文書を 1 つのサイトにまとめる。文書どうしのリンクはサイトの中で、コードへのリンクは GitHub でつながる | [renderPage](../../spec/tools/pages.ts) | [UT-PAGE](../../spec/tests/pages.test.ts) | ✅ |
| [REQ-ARCH-02](requirements-spec.md#arch) | <a id="spec-arch-004"></a>**SPEC-ARCH-004** ラベル・Pages・ロードマップ・main の保護のうち、足りないものだけを作る。そろっていれば何もしない | [missingSteps](../../setup/settings.ts) | [UT-SETTINGS](../../spec/tests/settings.test.ts) | ✅ |
| [REQ-ARCH-02](requirements-spec.md#arch) | <a id="spec-arch-005"></a>**SPEC-ARCH-005** 指定がなければ、行うことを出すだけで、GitHub を変えない | [carryOut](../../setup/settings.ts) | [UT-SETTINGSRUN](../../spec/tests/settings.test.ts) | ✅ |

## 3. 仕様 × モジュール（XDDP 形式）

●は実装、○はテスト。数字は、印の付いた宣言とテストの ID の数。仕様を変えるときは行を横に見て影響するモジュールを、モジュールを変えるときは列を縦に見て確かめ直す仕様を探す。

| 仕様 | core | setup | spec | UT | SA |
|---|---|---|---|---|---|
| [SPEC-TITLE-001](#spec-title-001) | ●1 |  |  | ○1 |  |
| [SPEC-TITLE-002](#spec-title-002) | ●1 |  |  | ○1 |  |
| [SPEC-TITLE-003](#spec-title-003) |  |  |  | ○1 |  |
| [SPEC-ARCH-001](#spec-arch-001) |  |  |  |  | ○1 |
| [SPEC-ARCH-002](#spec-arch-002) |  |  | ●1 | ○3 |  |
| [SPEC-ARCH-003](#spec-arch-003) |  |  | ●1 | ○1 |  |
| [SPEC-ARCH-004](#spec-arch-004) |  | ●1 |  | ○1 |  |
| [SPEC-ARCH-005](#spec-arch-005) |  | ●1 |  | ○1 |  |

## 4. 実装 → 仕様

コードを変えるときに、どの仕様に影響するかを調べるための逆引き。

| ファイル | 仕様 |
|---|---|
| [setup/settings.ts](../../setup/settings.ts) | [SPEC-ARCH-004](#spec-arch-004)、[SPEC-ARCH-005](#spec-arch-005) |
| [spec/tools/pages.ts](../../spec/tools/pages.ts) | [SPEC-ARCH-003](#spec-arch-003) |
| [spec/tools/trace.ts](../../spec/tools/trace.ts) | [SPEC-ARCH-002](#spec-arch-002) |
| [src/core/shorten.ts](../../src/core/shorten.ts) | [SPEC-TITLE-001](#spec-title-001)、[SPEC-TITLE-002](#spec-title-002) |
