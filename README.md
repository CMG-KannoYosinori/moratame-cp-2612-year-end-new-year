# モラタメ 2025-2026 年末年始キャンペーン

未ログイン（`index.html`）とログイン後（`login.html`）の静的LPです。共通部分は Astro のレイアウトにまとめ、ビルド結果は `dist/` に出します。

## 必要環境

- Node.js 22 系
- npm

## コマンド

```sh
npm install
npm run dev
```

開発サーバーは http://127.0.0.1:4321/ です。ログイン後のページは http://127.0.0.1:4321/login です。

```sh
npm run build
npm run preview
```

`npm run build` で `dist/index.html` と `dist/login.html` を更新します。CSS・画像・JS も `dist/` にコピーされます。パスは相対のままなので、サブディレクトリに置いても `css/` `img/` `js/` を読めます。

```sh
npm run format:css
```

`style.css`、`common.css`、`news.css`、`contact.css` のプロパティを、外側の配置から内側の文字へ向かう視覚順（`concentric-css`）に並べます。`destyle.css` などのライブラリは対象外です。

## 編集する場所

| 場所 | 内容 |
| --- | --- |
| `src/layouts/Campaign.astro` | 両ページ共通のHTML |
| `src/pages/index.astro` | 未ログインの「タメした回数」枠（ログイン導線） |
| `src/pages/login.astro` | ログイン後の「タメした回数」枠（回数表示） |
| `public/css/` `public/js/` `public/img/` | スタイル、スクリプト、画像 |

`dist/` はビルド結果です。ここを直接直すと、次の `npm run build` で上書きされます。

PC 表示は幅 768px 以上、それより狭い幅はスマホ表示です。スマホの指定はメディアクエリの外に書き、パソコンだけ対象セレクタの中で `@media (width >= 768px)` を使って上書きします。

## PC幅の伸縮（fluid-1920）

チャットで `/fluid-1920` と入力し、対象のセレクタを指定すると、その PC の長さだけを画面幅に合わせて伸ばします。スマホ側の指定は変えません。

PC では 1rem は 10px です。中に置いた内容は画面幅 1200px でカンプの寸法になり、それ以上は rem で止めます。`.container` の中の長さや、キャッチの中の文字サイズと余白がこれです。768px 以上 1200px 未満は `calc(px / 1200 * 100vw)` です。背景、アーチ、画面の左右に付く装飾だけが画面の端に沿い、768px 以上 1920px 未満を `calc(px / 1920 * 100vw)`、1920px 以上を rem にします。メインビジュアルでも、背景と左右の飾り以外は 1200px 側です。

```css
@media (width >= 768px) {
  width: calc(300 / 1200 * 100vw);
}
@media (width >= 1200px) {
  width: 30rem;
}
```

## AI エディタのルール（Cursor / Claude Code）

AI エディタは Claude Code をメインに使います。ルールやスキルを足したり直したりするときは `.claude/` 側を編集してください。Cursor 側は同期で追従させます。

同じルールを Cursor と Claude Code の両方に置いています。どちらを編集しても、もう片方へ自動で反映されます。

| Cursor | Claude Code |
| --- | --- |
| `.cursor/rules/<name>.mdc` | `.claude/rules/<name>.md` |
| `.cursor/skills/<name>/` | `.claude/skills/<name>/` |

ルールの frontmatter は変換します。Cursor の `alwaysApply: true` は Claude では `paths` なし（常に読み込み）、`globs` は `paths` になります。スキルはそのままコピーします。

同期は `scripts/sync-ai-rules.mjs` が行い、Claude Code（`.claude/settings.json`）と Cursor（`.cursor/hooks.json`）のフックからファイル編集のたびに呼ばれます。エディタで手で直したときなど、反映されていなければ手動で実行します。

```sh
npm run sync:rules
```

前回同期した内容は `scripts/sync-ai-rules.state.json` に残し、変わった側を正にします。追加・削除も反映します。両方を別々に直していた場合は上書きせずに止まるので、片方に揃えてから再実行してください。ルールを変えたら、両側のファイルと state ファイルを一緒にコミットします。
