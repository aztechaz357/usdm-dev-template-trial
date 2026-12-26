set windows-shell := ["powershell.exe", "-NoLogo", "-NoProfile", "-Command"]

# 手元と CI の共通の入口。互いに依存しないので、同時に動かす（ビルドやブラウザのテストを作ったら、ここに足す）
[parallel]
all: check typecheck test trace-check

# 依存を入れる
install:
    npm install

# 整形と静的解析
check:
    npm run check

# 整形と、自動で直せる指摘の修正
fix:
    npm run fix

typecheck:
    npm run typecheck

test:
    npm run test

# 要求仕様書・仕様書・テスト仕様書・トレーサビリティマトリクスを作る
trace:
    node spec/tools/generate.ts

# つながりの抜けと、生成した文書が古くないかを調べる
trace-check:
    node spec/tools/generate.ts --check

# 文書とカバレッジを 1 つのサイトにまとめる（dist-site/index.html）
site: trace-check
    npm run coverage
    node spec/tools/site.ts

# GitHub の設定（ラベル・Pages・ロードマップ・main の保護）の、足りないものを出す。--apply を付けると、実際に変える
github *args:
    node setup/github.ts {{args}}
