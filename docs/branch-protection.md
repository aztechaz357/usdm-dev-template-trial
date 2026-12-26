# main の保護と鍵の管理

`main` を守る設定と、困ったときの戻し方。設定の変更はリポジトリの持ち主が行う。

## 保護の内容

GitHub の[ルールセット](https://github.com/aztechaz357/usdm-dev-template-trial/rules)「main の保護」で守る。持ち主も例外にしない。

| ルール           | 内容                                                                                 |
| ---------------- | ------------------------------------------------------------------------------------ |
| PR が必須        | `main` に直接 push できない。必要な承認は 0 件（自分の PR は自分で承認できないため） |
| CI が必須        | GitHub Actions の `all` が成功するまで、マージできない |
| 強制 push の禁止 | `main` の履歴を書き換えられない                                                      |
| 削除の禁止       | `main` を消せない                                                                    |

`.github/workflows/ci.yml` の処理の名前（`all`）を変えるか、必須の処理を足すときは、`project.json` の `requiredChecks` も変え、次のコマンドでルールセットに反映する。違ったままだと、どの PR もマージできない。

```powershell
just github --apply
```

## 鍵の管理

**この保護に鍵は要らない。** GitHub Pages への公開も GitHub Actions の仕組みだけで行うので、はじめは管理する鍵がなく、`.env` もない。

鍵が必要になったときは、次のように置き場所を決める。

```mermaid
flowchart TD
  A[鍵が要りそう] --> B{鍵なしの方法がある?}
  B -->|ある| C[OIDC や gh のログインを使う]
  B -->|ない| D[権限と期限を最小にして作る]
  D --> E{どこで使う?}
  E -->|手元| F[.env に書く]
  E -->|GitHub Actions| G[Actions のシークレットに登録する]
  F --> H[控えをパスワード管理アプリに残す]
  G --> H
  H --> I[期限の前に作り直す]
```

`.env` は `.gitignore` に入っているので、コミットされない。鍵の値は、Issue・PR・チャットにも書かない。

## 鍵の復帰

消した鍵は控えから戻す。漏れたかもしれない鍵は、履歴から消すより先に無効にする。

```mermaid
flowchart TD
  A[鍵の問題に気づく] --> B{漏れたかもしれない?}
  B -->|はい| C[発行元ですぐ無効にする]
  C --> D[使われた形跡を調べる]
  D --> E[新しい鍵を作る]
  B -->|いいえ| F{控えがあり、期限内?}
  F -->|はい| G[控えから .env に戻す]
  F -->|いいえ| H[古い鍵を無効にする]
  H --> E
  E --> I[.env・シークレット・控えを入れ替える]
  G --> J[動くことを確かめる]
  I --> J
```

## main の復帰

保護を止めるのは、PR では直せないときだけにする。

```mermaid
flowchart TD
  A[main で困った] --> B{何が起きた?}
  B -->|直接 push して断られた| C[feature ブランチに移して PR を出す]
  B -->|誤った変更をマージした| D[PR の Revert で取り消しの PR を作る]
  D --> E[CI が通ったらマージする]
  B -->|CI が終わらず、マージできない| F{処理の名前がルールと同じ?}
  F -->|同じ| G[CI を直すか、やり直す]
  F -->|違う| H[project.json を直し、just github --apply]
  B -->|PR では直せない| I[ルールセットを Disabled にする]
  I --> J[直す]
  J --> K[すぐ Active に戻す]
  K --> L[効いていることを確かめる]
  B -->|ルールセットが消えた| M[just github --apply で作り直す]
  M --> L
```

画面では、リポジトリの **Settings → Rules → Rulesets** で切り替える。コマンドでは、はじめにルールセットの番号を調べる:

```powershell
gh api repos/aztechaz357/usdm-dev-template-trial/rulesets --jq '.[].id'
```

止めるとき（`番号` を、調べた番号に替える）:

```powershell
gh api -X PUT repos/aztechaz357/usdm-dev-template-trial/rulesets/番号 -f enforcement=disabled
```

元に戻すとき:

```powershell
gh api -X PUT repos/aztechaz357/usdm-dev-template-trial/rulesets/番号 -f enforcement=active
```

効いているルールを確かめるとき（4 つ出ればよい）:

```powershell
gh api repos/aztechaz357/usdm-dev-template-trial/rules/branches/main --jq '.[].type'
```
