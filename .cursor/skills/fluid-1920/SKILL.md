---
name: fluid-1920
description: >-
  PCの長さを画面幅に比例させる。コンテナの中は1200pxで止め、画面幅に沿う背景や装飾は1920pxで止める。
  ユーザーが fluid-1920 と言ったとき、またはこの伸縮を指定したセレクタに使う。
disable-model-invocation: true
---

# fluid-1920

指定されたセレクタの PC の長さだけを、次の2段にする。SP の指定は変えない。関係ないルールは触らない。ファイル全体をフォーマットしない。

PC は幅 768px 以上。PC では 1rem = 10px。メディアクエリはセレクタの中にネストし、幅は不等号で書く。

## 基準幅

`.container` は PC で最大 1200px（`max-width: 120rem`）。中にある長さは、画面幅 1200px でカンプの px になり、それ以上は rem で止める。セクションの上下余白も、中身がコンテナに入っていればこちら。

画面幅いっぱいに沿う長さは 1920px でカンプの px になり、1920px 以上は rem で止める。対象はメインビジュアル、アーチ、セクション背景、画面端の装飾。

カンプで測った px はそのまま使う。変えるのは割る数と、rem に戻す画面幅だけ。

## 変換

カンプの px を決める。

- `@media (width >= 768px)` にある rem は、その数値 × 10 が px
- PC でしか使わない指定で、ベースの rem がカンプの実寸なら、それも同じく px にする
- SP 用のベース rem は px にしない

コンテナの中、768px 以上 1200px 未満:

```css
calc(<px> / 1200 * 100vw)
```

1200px 以上は rem で止める。rem は px ÷ 10。

画面幅に沿う長さ、768px 以上 1920px 未満:

```css
calc(<px> / 1920 * 100vw)
```

1920px 以上は rem で止める。

割り切れない px はその小数のまま（584.5px → 58.45rem）。

負の値は符号を calc の中に置く。`calc(-38 / 1200 * 100vw)` と `-3.8rem`。

`line-height` の倍率、`font-weight`、`aspect-ratio`、`object-fit`、`display`、`auto`、`%`、`cqi` は長さではないので、この変換をしない。768px と止まりのあいだに 1024px などの段があるときは、その段の px を残し、止まりの幅だけを基準幅に合わせる。

## 形

コンテナの中:

```css
.coupon__osusume {
  position: absolute;
  top: -2.5rem;
  right: 1.7rem;
  margin: 0;
  width: 21.8rem;
  height: auto;
  @media (width >= 768px) {
    top: calc(-38 / 1200 * 100vw);
    right: calc(25 / 1200 * 100vw);
    width: calc(300 / 1200 * 100vw);
  }
  @media (width >= 1200px) {
    top: -3.8rem;
    right: 2.5rem;
    width: 30rem;
  }
}
```

768px 未満の `-2.5rem` / `1.7rem` / `21.8rem` は SP のまま残す。768px 以上の長さは vw に置き換え、コンテナの中なら 1200px 以上、画面幅に沿う長さなら 1920px 以上で rem に戻す。
