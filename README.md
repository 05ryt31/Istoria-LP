# ISTORIA ランディングページ

ISTORIAの紹介ページです。《アルノルフィーニ夫妻像》の物語ガイドを体験でき、iPhoneアプリの配信開始のお知らせに事前登録できます。

- `index.html` にページのHTML、CSS、JavaScriptがあります。
- `assets/frames/` の61枚は、ヒーローのスクロール演出に使います。
- `functions/api/waitlist.js` が登録を受け付け、`migrations/` に保存先のD1スキーマがあります。

## ローカルで確認する

リポジトリのルートで実行します。Wranglerがローカルに作るD1を使います。

```sh
node scripts/build.mjs
npx wrangler d1 migrations apply WAITLIST_DB --local --config wrangler.local.jsonc
npx wrangler pages dev dist --d1 WAITLIST_DB=00000000-0000-0000-0000-000000000000 --compatibility-date 2026-11-11
```

ターミナルに表示されたURLを開きます。ページを編集したら、再ビルドしてWranglerを再起動します。

ローカルの登録データを読むには、次を実行します。

```sh
npx wrangler d1 execute WAITLIST_DB --local --config wrangler.local.jsonc \
  --command "SELECT email, created_at FROM waitlist ORDER BY created_at"
```

## Cloudflare Pagesで公開する

1. ISTORIAのCloudflareアカウントで事前登録用のD1データベースを作成します。
2. 対象のD1に `migrations/0001_waitlist.sql` を適用します。
3. Pagesのビルドコマンドに `node scripts/build.mjs`、出力先に `dist` を指定します。Pagesの本番環境でD1をバインディング名 `WAITLIST_DB` に接続します。プレビューで登録を試す場合は、プレビュー専用のD1を接続します。
4. 公開ドメインの `POST /api/waitlist` にレート制限を適用します。同じAPIにアクセスできる別ホスト名にも制限を適用するか、公開ドメインへ転送します。
5. デプロイ後、テスト用メールアドレスで1件登録し、D1への保存を確認します。

D1にはメールアドレスと登録日時を保存します。同一アドレスの再送は1件にまとまります。配信開始のお知らせの送信は別工程です。

[PagesのD1バインディング](https://developers.cloudflare.com/pages/functions/bindings/#d1-databases) ・ [Cloudflareのレート制限](https://developers.cloudflare.com/waf/rate-limiting-rules/)
