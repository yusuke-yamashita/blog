# Go!Go!やまずん

山下 友輔（やまずん）の個人サイト兼ブログ（<https://55ymzn.com/>）のリポジトリです。  
[AstroPaper](https://github.com/satnaing/astro-paper) をベースに構築し、Cloudflare Pages へデプロイしています。

## ディレクトリ構成

```text
/
├── public/
│   ├── _headers            # Cloudflare Pages のセキュリティヘッダー（CSP 含む）
│   ├── _redirects          # Cloudflare Pages の 301 リダイレクト設定
│   ├── assets/             # 固定パスで配信する画像（og.png）
│   ├── favgoma.svg         # ファビコン
│   ├── pagefind/           # ビルド時に自動生成（.gitignore 対象）
│   └── toggle-theme.js     # ライト / ダークテーマ切替スクリプト
├── scripts/
│   └── check-links.mjs     # ビルド成果物の内部リンク・アセット検証
├── e2e-test/               # 独立した E2E テスト環境
├── src/
│   ├── assets/
│   │   ├── fonts/          # OG 画像生成用フォント（ビルド時のみ使用）
│   │   ├── icons/          # SVG アイコン
│   │   ├── IconYamazun.png
│   │   ├── goma.png
│   │   └── yamazun_real4.jpg
│   ├── components/
│   ├── data/
│   │   ├── blog/           # ブログ記事（/posts/*）
│   │   ├── me/             # 思考・哲学・登壇実績（/me/*）
│   │   ├── work/           # 仕事依頼案内（/work/*）
│   │   └── profile.md      # プロフィール（/profile）
│   ├── layouts/
│   ├── pages/
│   ├── styles/
│   ├── utils/
│   ├── config.ts           # サイト設定
│   ├── constants.ts        # SNS / シェアリンク設定
│   └── content.config.ts   # コンテンツコレクション定義
└── astro.config.ts
```

## 技術スタック

- **Framework**: [Astro](https://astro.build/)（Node.js 24 / pnpm）
- **Language**: [TypeScript](https://www.typescriptlang.org/)
- **Styling**: [Tailwind CSS](https://tailwindcss.com/)
- **Search**: [Pagefind](https://pagefind.app/)
- **OG Image**: [Satori](https://github.com/vercel/satori) + `@resvg/resvg-js`
- **Icons**: [Tabler Icons](https://tabler.io/icons)
- **Lint / Format**: [ESLint](https://eslint.org/) / [Prettier](https://prettier.io/)
- **Hosting**: [Cloudflare Pages](https://pages.cloudflare.com/)

## 開発コマンド

Node.js のバージョンは `.node-version`（24）を使用します。

| Command                 | Action                                                   |
| :---------------------- | :------------------------------------------------------- |
| `pnpm install`          | 依存パッケージをインストール                             |
| `pnpm run dev`          | ローカル開発サーバーを起動（`http://localhost:4321`）    |
| `pnpm run build`        | 型チェック・ビルド・Pagefind インデックス生成（`dist/`） |
| `pnpm run preview`      | `dist/` のビルド結果をローカルでプレビュー               |
| `pnpm run check:links`  | `dist/` 内の内部リンク・アンカー・アセット参照を検証     |
| `pnpm run lint`         | ESLint でコードチェック                                  |
| `pnpm run format:check` | Prettier でフォーマット確認                              |
| `pnpm run format`       | Prettier で自動整形                                      |
| `pnpm run sync`         | Astro の型定義ファイルを生成                             |

### E2E テスト

`e2e-test/` は独立したパッケージ構成になっています。利用する場合は `e2e-test/.env.example` を参考に `e2e-test/.env` を作成し、`e2e-test/` ディレクトリ内で `pnpm install` のうえ実行してください。

## 環境変数（任意）

Google Search Console の所有権確認タグを出力する場合は `.env` に設定します。

```bash
PUBLIC_GOOGLE_SITE_VERIFICATION=your-google-site-verification-value
```

## 参考ドキュメント

ベーステンプレートの仕様は [AstroPaper 公式ドキュメント](https://astro-paper.pages.dev/) を参照してください。

## ライセンス

ベーステンプレート [AstroPaper](https://github.com/satnaing/astro-paper)（Copyright © 2023 Sat Naing）の [MIT License](./LICENSE) に準拠します。
