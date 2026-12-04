---
name: fluid-1920
description: >-
  PCの長さを、幅768px以上では1920pxカンプのpxをビューポート比例にし、1920px以上はremで止める。
  ユーザーが fluid-1920 と言ったとき、またはこの伸縮を指定したセレクタに使う。
disable-model-invocation: true
---

# fluid-1920

指定されたセレクタの PC の長さだけを、次の2段にする。SP の指定は変えない。関係ないルールは触らない。ファイル全体をフォーマットしない。

PC は幅 768px 以上。1920px のとき 1rem = 10px。メディアクエリはセレクタの中にネストし、幅は不等号で書く。

## 変換

1920px 時点の px を決める。

- `@media (width >= 768px)` にある rem は、その数値 × 10 が px
- PC でしか使わない指定で、ベースの rem が 1920px の実寸なら、それも同じく px にする
- SP 用のベース rem は px にしない

768px 以上 1920px 未満:

```css
calc(<px> / 1920 * 100vw)
```

1920px 以上は rem で止める。rem は px ÷ 10。割り切れない px はその小数のまま（584.5px → 58.45rem）。

負の値は符号を calc の中に置く。`calc(-38 / 1920 * 100vw)` と `-3.8rem`。

`line-height` の倍率、`font-weight`、`aspect-ratio`、`object-fit`、`display`、`auto`、`%` は長さではないので、この変換をしない。

## 形

```css
.coupon__osusume {
  position: absolute;
  top: -2.5rem;
  right: 1.7rem;
  margin: 0;
  width: 21.8rem;
  height: auto;
  @media (width >= 768px) {
    top: calc(-38 / 1920 * 100vw);
    right: calc(25 / 1920 * 100vw);
    width: calc(300 / 1920 * 100vw);
  }
  @media (width >= 1920px) {
    top: -3.8rem;
    right: 2.5rem;
    width: 30rem;
  }
}
```

768px 未満の `-2.5rem` / `1.7rem` / `21.8rem` は SP のまま残す。768px 以上の長さは vw に置き換え、1920px 以上で元の rem に戻す。
