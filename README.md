# こどもドリームハウス 3D (Kids Dream House 3D)

子どもが描いた家の絵を外部AI（ChatGPT / Gemini / Claude など）でJSON化し、そのJSONを読み込んで3Dの家を建築・カスタマイズ・キャラクター操作で探検できるWebアプリです。

## 主な機能

- **JSONから3D建築**: 外部AIが出力したJSON（コードブロック付きでも可）を貼り付けるか、`.json` ファイルを読み込むだけで3Dの家を自動生成します。
- **外部AI用プロンプト内蔵**: アプリ内の「🤖 AIプロンプト」タブからプロンプトをワンクリックでコピーできます（[ai-prompt.md](./ai-prompt.md) にも収録）。
- **あとから選べるカスタマイズ**:
  - 外観カラーパターン（プリセット4種＋壁・屋根・ドア・窓枠の個別変更）
  - 内装パターン（ナチュラル / カラフルポップ / ゆめかわ / モダン）
  - お庭パターン（お花畑 / もりと木 / プール付き / 公園ふう / しばふのみ）
  - かたちの微調整（屋根の形・階数・煙突・バルコニー）
- **3Dビュー＆キャラクター探検**:
  - 外観ビュー（360度回転・ズーム・屋根のカットアウェイ表示）
  - キャラ探検（三人称視点）＆ めせん探検（一人称視点）で、`WASD` / 矢印キー / 画面十字キーを使って玄関から家の中を自由に歩き回れます。

## 使い方

1. `index.html` をブラウザで開きます（ビルド不要・単体HTMLで動作します）。
2. 「🤖 AIプロンプト」タブからプロンプトをコピーし、外部AIに子どもの絵と一緒に送信してJSONを生成してもらいます。
3. 生成されたJSONを「📥 JSON読込」タブに貼り付けて「🏗️ JSONから家を建てる」を押します。

## ファイル構成

- `index.html` — アプリ本体（WebGL 3Dエンジン内蔵・単体動作）
- `ai-prompt.md` — 外部AIに貼り付ける用のプロンプト
- `sample-house.json` — サンプルの家JSONデータ
- `.github/workflows/deploy-cloudflare-pages.yml` — Cloudflare Pages 自動デプロイ用 GitHub Actions ワークフロー

## Cloudflare Pages への自動デプロイ

`main` ブランチへのプッシュ時に自動で Cloudflare Pages へデプロイされるワークフロー（`.github/workflows/deploy-cloudflare-pages.yml`）が含まれています。

### 方法1: GitHub Actions を使う場合
1. Cloudflare で Pages プロジェクト（デフォルト名: `kids-dream-house-3d`）を作成します。
2. GitHub リポジトリの **Settings → Secrets and variables → Actions** に以下を登録します：
   - **Secrets**:
     - `CLOUDFLARE_API_TOKEN`（Cloudflare Pages: Edit 権限付き API トークン）
     - `CLOUDFLARE_ACCOUNT_ID`（Cloudflare アカウント ID）
   - **Variables（任意）**:
     - `CLOUDFLARE_PAGES_PROJECT`（プロジェクト名を変更したい場合のみ）
3. `main` にプッシュ（または Actions タブから手動実行）すると自動デプロイされます。

### 方法2: Cloudflare ダッシュボードから直接 Git 連携する場合
- **Framework preset**: `None`
- **Build command**: （空欄）
- **Build output directory**: `.`

