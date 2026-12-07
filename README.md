# Go!Go!やまずん

山下 友輔（やまずん）の個人サイト兼ブログ（<https://55ymzn.com/>）のリポジトリ。  
[AstroPaper](https://github.com/satnaing/astro-paper) ベース / Astro + Tailwind CSS + Pagefind / Cloudflare Pages 配信。以下は自分向けの運用備忘録。

## 前提・よく使うコマンド

Node.js は `.node-version`（26）、パッケージマネージャは `pnpm`。

```bash
pnpm install             # 依存インストール
pnpm run dev             # 開発サーバー（http://localhost:4321）
pnpm run build           # astro check + build + Pagefind インデックス生成（dist/ と public/pagefind/）
pnpm run preview         # dist/ をローカルプレビュー
pnpm run check:links     # dist/ 内の内部リンク・アンカー・アセット検証
pnpm run lint            # ESLint
pnpm run format:check    # Prettier チェック
pnpm run format          # Prettier 自動整形
pnpm run sync            # Astro 型定義生成
```

### PR 前の基本セット

PR 時の GitHub Actions（`.github/workflows/ci.yml`）では `lint` → `format:check` → `build` → `check:links` が走る。ローカルでまとめて確認するなら：

```bash
pnpm run lint && pnpm run format:check && pnpm run build && pnpm run check:links
```

---

## よく触る場所

```text
/
├── src/
│   ├── data/
│   │   ├── blog/            # ブログ記事（/posts/*）※ケバブケース推奨
│   │   ├── me/              # 思考・哲学・登壇実績（/me/*）
│   │   ├── work/            # 仕事依頼案内（/work/*）
│   │   └── profile.md       # プロフィール（/profile）
│   ├── assets/              # 画像・SVG アイコン・OG 用フォント（NotoSansJP-Bold.ttf）
│   ├── components/          # UI コンポーネント
│   ├── layouts/             # レイアウト
│   ├── pages/               # ルーティング・RSS・robots.txt・OG 画像生成
│   ├── config.ts            # サイト設定（タイトル・1ページ件数など）
│   ├── constants.ts         # SNS / シェアリンク設定
│   └── content.config.ts    # コンテンツコレクション定義
├── public/
│   ├── _headers             # Cloudflare Pages セキュリティヘッダー（CSP 含む）
│   ├── _redirects           # Cloudflare Pages 301 リダイレクト
│   ├── assets/og.png        # 固定 OG 画像
│   ├── favgoma.svg          # ファビコン
│   ├── pagefind/            # ビルド時に自動生成（.gitignore 対象）
│   └── toggle-theme.js      # ライト / ダークテーマ切替
├── scripts/
│   └── check-links.mjs      # 静的リンク・アンカー・アセット検証
└── e2e-test/                # 独立した E2E テスト環境（ESLint / Prettier / tsc 対象外）
    ├── context.md           # エージェントに渡すサイト仕様
    ├── e2e.config.ts        # desktop / mobile ターゲット & default / client エージェント
    ├── tests/               # E2E テスト（*.e2e.ts）
    └── .e2e/cache/          # リプレイキャッシュ（ここだけ Git 追跡対象）
```

### コンテンツ更新メモ

- **記事スラッグを変えたら** `public/_redirects` に 301 リダイレクト（記事本体・末尾 `/`・`index.png`）を足す。
- **Pagefind 検索対象は `/posts/*` のみ**（`data-pagefind-body`）。`/profile`・`/work`・`/me` は対象外。`pnpm run dev` で検索を試す場合も一度 `pnpm run build` が必要。

---

## E2E テスト（`e2e-test/`）

`e2e` + `@e2e-dev/web`（Playwright）による独立パッケージ構成。`APP_URL` 未指定時はローカルの `astro preview`（`http://127.0.0.1:0`）を自動起動し、`desktop` / `mobile`（390×844）の 2 ターゲットで実行する。

### 初回セットアップ

```bash
cp e2e-test/.env.example e2e-test/.env   # GOOGLE_GENERATIVE_AI_API_KEY を設定（.gitignore 済み）
pnpm --dir e2e-test install
pnpm --dir e2e-test run doctor           # 任意: 設定とモデル疎通確認
```

### 実行コマンド

```bash
# 通常の高速チェック（リプレイキャッシュ使用・LLM 呼び出し 0 回）
# ※ サイト変更後は先にルートで `pnpm run build` を実行する
pnpm --dir e2e-test run test:cached

# キャッシュ再記録 / 通常実行（UI 変更等で REPLAY_STALE が出たとき）
pnpm --dir e2e-test test

# AI による探索的テスト（定性・UX 確認）
pnpm --dir e2e-test run explore          # default（QA 視点）
pnpm --dir e2e-test run explore:client   # client（初回依頼者視点）
pnpm --dir e2e-test run explore:mobile   # mobile 幅

# キャッシュ管理
pnpm --dir e2e-test exec e2e cache ls
pnpm --dir e2e-test exec e2e cache stats
pnpm --dir e2e-test exec e2e cache clear
```

外部 URL（本番やプレビュー）に向けたい場合は `APP_URL=https://55ymzn.com` を環境変数または `e2e-test/.env` で指定する（デフォルトはローカル）。

### 現在のテスト（4 ファイル / 15 ケース × 2 ターゲット = 30 ペア）

`scripts/check-links.mjs` で守れない**実ブラウザの JS・状態・導線**に絞っている。

- `tests/search.e2e.ts`: Pagefind 検索、`?q=` URL 同期、ブログ外（`/work`）語句の除外、`Clear` 消去、`Go back` での検索復元
- `tests/theme.e2e.ts`: ライト → ダーク切替、別ページ遷移後の `localStorage` 永続化、OS ダーク設定からのライト戻し（`mobile` では `Open Menu` 経由）
- `tests/posts-navigation.e2e.ts`: `/posts` ページネーション、`Tags` → `/tags/qa` とヘッダー `Posts` のアクティブ表示、初期ロードからの `Go back` 復元、`Back To Top`
- `tests/work-funnel.e2e.ts`: トップ CTA → `/work` と Google フォーム CTA の属性確認（外部遷移・送信なし）、`/me/speaking_engagements` 遷移と `Profile` アクティブ表示、404 からの復帰

### 運用メモ / ハマりどころ

- **`astro preview` は `dist/` を配信する**: 変更が反映されていないと思ったら `pnpm run build` のし忘れを確認する。
- **キャッシュをコミットする前提**: `e2e-test/.gitignore` は `.e2e/cache/` のみ追跡対象（`report.json`・`results/`・`logs/` は除外）。`pnpm --dir e2e-test test` で更新したらキャッシュも一緒にコミットする。
- **キャッシュキーが変わる条件**: テスト名・ファイル名・`agent.act` の文言・`params`・`e2e-test/context.md` を変えるとキャッシュミスする（古い不要ファイルが残ったら `cache clear` → 再記録が確実）。
- **テスト追加時のルール**:
  - `agent.assert` / `agent.waitFor` / `agent.extract` は毎回 LLM を呼ぶので、`test:cached` 用のテストでは `agent.act` + 決定的な `expect(...)` のみ使う。
  - 新記事投稿で `REPLAY_STALE` にならないよう、最新記事タイトルや総記事件数・総ページ数に依存させない。
  - 定性・UX 評価は `explore` / `explore:client` に任せる。
- **Pagefind UI のラベル**: `<html lang="ja">` でも `@pagefind/default-ui` は実行時に英語ラベル（`Search` / `Clear` / `No results for ...`）で描画される。日本語化したら `tests/search.e2e.ts` も更新する。
- **CSP / リダイレクトはローカル `astro preview` では効かない**: `public/_headers` と `public/_redirects` は Cloudflare Pages 側の機能なので、実挙動はプレビュー環境や `wrangler pages dev` 等で確認する。

---

## 環境変数（任意）

ルート `.env`（Search Console 所有権確認タグを出す場合のみ）：

```bash
PUBLIC_GOOGLE_SITE_VERIFICATION=your-google-site-verification-value
```

## ライセンス

ベーステンプレート [AstroPaper](https://github.com/satnaing/astro-paper)（Copyright © 2023 Sat Naing）の [MIT License](./LICENSE) に準拠。
