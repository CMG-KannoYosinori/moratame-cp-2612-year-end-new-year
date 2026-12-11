---
description: HTML と CSS のクラス名はモダンBEMで書く
paths:
  - "dist/**/*.{html,css}"
---

# モダンBEM

クラス名はモダンBEMにする。ユーティリティの連打（`pt100` `fs24`）や、要素の要素（`block__item__title`）は作らない。

```html
<section class="point">
  <h2 class="point__title">全員タメしてモラえるチャンス</h2>
  <a class="point__login button button--gold" href="https://api.moratame.net/login/">ログインして確認する</a>
</section>
```

```css
.point {}
.point__title {}
.button {}
.button--gold {}
.point.is-open {}
```

- ブロックは単語をハイフンでつなぐ（`daily-campaign`）
- エレメントは `__`、モディファイアは `--`
- 状態は `is-*`（`is-open`）。モディファイアにはしない
- 見た目が既存フッターと同じスクショ貼り付けは、既存の HTML を使う
