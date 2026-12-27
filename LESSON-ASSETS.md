# 算数ステップと教材で使う見本・図の接続メモ

概念IDは `db-links.js` の既存ID。算数ステップ側の `docs/visual-renderer.js` には、問題文の記号をりんごや四角の静止画にする表示がある。今回の出発点はそのまま使える場面を残し、ものを選ぶ・移す・対応づける見本だけを教材側で足すこと。算数ステップからは、該当の練習ルートを開けば現在の実装を使える。

| 練習ルート・概念ID | 入力と出力 | 実装と依存 |
| --- | --- | --- |
| `#group/1` · `s1-count-visual` / `s1-match-visual` | 一意な位置の果物と空の丸をひとつずつ選び、組に同じ番号を表示。同じりんご→大小のりんご→種類・配置の違う果物と進む。種類やSVGの表示幅は採点に使わない。見本は同じ大きさのみかん2個。 | `group-app.js` の `markBoard` / `markExample` / `fruitIcon`。果物はインラインSVG、見た目は `group.css`。組の配列と判定は既存の `group-data.js`。 |
| `#group/2–6` · `tb-d1-picture` / `s1-count-visual` / `as-sub-basic` / `a-complement` / `s1-compare-visual` / `s1-match-visual` / `s1-order` | `kind` と見本の段番号 `0–2` から、形の分類、印による計数、全体と残り、ペア比較、数の順序を別々に表示。本問の行は見本に渡さない。 | `group-app.js` の `example` と `group.css`。段の状態・結果は呼び出し元の教材が持つ。 |
| `#sort/1–4` · `tb-d1-picture` / `s1-match-visual` | 種類ラベル、カード、列と場所を対応づける。始点をそろえ、同じ位置を1組として、相手がいない絵に印を付ける。 | `sort-app.js` の `starterExample` / `board`、`sort.css`、`sort-data.js` の枠と判定。既存の図アイコンを共用。本問の図と見本は別データ。 |
| `#capacity/1` · `tb-me1-capacity-compare` | 元の容器・移す先と水の量から、移す前後と水面を表示。同じ量を保持する。 | `capacity-app.js` と `capacity.css`、容器寸法・水面計算は `capacity-data.js`。 |
| `#measure-tiles/1` · `tb-me1-arbitrary-unit` | 帯の始点・長さ、こまの長さ、各こまの始点を受け取り、同じ尺度で重なり・隙間をSVGに描く。 | `foundation-operations.js` の `stripDiagram` と `foundation-operations.css`。操作と採点は既存の練習が担当。 |
| `#sugoroku/1–3` · `s1-order` / `a-basic` | 開始位置、移動数、現在位置から盤を表示。0マスはその場で確認。 | `sugoroku-app.js` と `sugoroku.css`。数列と採点は `sugoroku-data.js`。 |
| `#half/1–2` · `tb-me1-clock` | ちょうどと半の二つの時刻から、短針または長針を強調した別の文字盤を表示する。 | `half-app.js` の `handModel` と `half.css`。盤面は既存の `app.js` の `clock` を再利用。 |
| `#minutes/1–5` · `tb-me1-clock` | 場面別に長針の移動を段階表示。短針との位置関係、5分の目盛り、1分の目盛り、59分から0分、長針の位置指定を見本にする。初回の後は別の時計で判定する。 | `minute-app.js` の `starterModel`、既存の `dial` と `clock`。問題・再確認の銀行は `minute-data.js`。 |
| `#remain/1–4` · `as-sub-basic` / `tb-x1-picture-to-expression` | 取る前・取った物・残りを、絵と×・○で対応し、式の3項に結ぶ。最後の独立段階は文章と入力だけ。 | `remain-app.js` の `starterExample`、`board`、`objectArt`。取った位置と残りの判定は既存の状態・データを使用。 |
| `#three/1–4` · `s1-three-add` / `tb-x1-picture-to-expression` | はじめ・途中・最後を、同じカウント単位と2回の移動で表示。最後の段階は式から計算。 | `three-app.js` の `moveModel` と既存カード操作。途中・最後の計算は `three-data.js`。 |
| `#shape/1–5` · `tb-g1-compose-decompose` | 分解、回転、組み立て、棒の両端、点つなぎをそれぞれ別の見本で示す。見本の段番号だけを持ち、問題の配置や正答は参照しない。 | `shape-app.js` の `starterModel`。既存の三角形・輪郭・線のSVG関数と、`shape-data.js` の形・面積の判定を再利用。 |

## 線で囲む

`#group/4`（`as-sub-basic` / `a-complement`）では `enclosure-input.js` の `attach(svg, objects, onLoop)` を使用する。描画面と、`data-enclose-object` に一意な整数IDを置いたHTML要素を渡す。ポインターと要素の中心は同じCSSピクセル座標で比較し、線だけを 1000×1000 のSVG座標に変換する。始点から22 CSS px以内の終点を許容する。ほぼ面積のない線・閉じていない線は `null`、対象が入らない閉ループは空配列、対象を含む閉ループはID配列を返す。途中のタッチキャンセルは結果を返さない。

選んだID、複数の囲みの累積、取り消し履歴、補助モードで実際に選んだかの記録は呼び出し元の教材が持つ。描画面内では描画が優先になり、外からはページをスクロールできる。小1の教材では再開時に選択済みの印を復元する。ブラウザの絵の大きさが変わっても、選択IDはそのまま使う。

`#early-tens/1`（`s1-tens`）では新しいわで選択を置き換える。一つのわに10個入ったと確かめてから、十の束1本に交換する。囲みのコアは個数を判断せず、判定は `early-tens-data.js` が担当する。

`#queue/1–7` の囲む段階（既存概念IDは `db-links.js` と `queue-data.js` の `topics`）は、列ごとの描画面に `attach` をつけ、複数の輪のIDを重複なしで足す。IDは `行番号×20＋列内の番号`。各フェーズの対象集合と厳密に比較する。狭幅では描画面の外の左右ボタンで図を送れる。算数ステップで再利用するときは、同じ `selection(points, targets, closingDistance)` と `attach(svg, objects, onLoop)` に、描画面と安定IDを渡す。個数や範囲の採点、取り消し、既存記録への保存は各教材で持つ。

`#ordinal/5`（`s1-order` / `s1-count-visual`）は、序数の一人を選択する入力と、人数の輪を分ける。対象IDは元の列の0始まりの位置。`ordinal-data.js` の `fromStart` と `range` が始点からの対象を求め、`check` は選択集合を照合する。一つの輪で置き換え、終点指定の補助は支援記録に残す。見本は既存の `ordinal-app.js` の `line` を利用する。

`#combine/1`、`#carry/1–2`、`#capacity/2` では、既存のまとまり・10の枠・カップの描画を使う。合体は枠全体の選択、繰り上がりは10のまとまりの確定、かさは組に入らないカップの印が出力。判定は各教材に既存の入力を渡す。

現時点のHTML描画は各練習コントローラ内にあり、JavaScriptの公開APIは設けていない。埋め込みが必要になった場合は、まず図だけを既存の表示モデルから切り出せる。現在の練習状態、判定、支援履歴の保存はそれぞれの呼び出し元で管理する。見本を最初から表示した問題は支援ありで記録し、次の別問題は見本なしで判定する。診断の自力記録には見本付き練習の結果を転記しない。

## 小1の追加見本
- numbers/1,3（s1-tens、tb-n1-two-digit）。別例の10個と2個が、束1つとばら2個になる。numbers-practice-app.js の passiveGroup に束とばらの個数を渡す。
- borrow/1、ten-bridge/1（as-sub-transfer）。別例で束をほどいてブロックを取る。borrow-app.js の frame、pile、bridgeSteps を利用。
- early-tens/5–6（tb-o1-addsub-2digit-simple）、make-ten/1（a-complement）、take-ten/1（as-sub-ten）。early-tens-app.js の pieces、tenFrame、subtractionFrame に個数と操作後の状態を渡す。
- solid/1–3。solid-app.js の picture(item,turn) と description(item,turn) に同じ別例の立体と異なる向きを渡して並べる。

## 長さ、順序、合体と位の別例

- length/1–3 は、同一尺度の帯を描く lane に長さ、始点、こまの個数を渡す。初回だけ、移動で始点をそろえる・同じ長さを写す・等長こまを端から置く手順を別例で見せる。length/4 はガイドなしで3種類の比較を確認する。
- ordinal/1–4 は line の表示専用モードに別の列・方向・番号を渡す。見本の番号は途中の順位を表す。児童が選んだ位置と開いているヒントの採点は既存の状態が持つ。
- combine/2–5 は既存の group に別例のグループと数量を渡す。式にする前に移動後の状態を表示し、文章の不要なグループは大きな枠の外に残す。
- numbers の13段階に置いた別例は、独立の問題バンクから採点されない固定の数を使う。初回問題で開いた場合は支援を記録し、別問題で初見の確認をする。位、数直線、10本と100の束、加減は既存の表示モデルを使う。

## 小1の最終点検

時計は別時刻の2本を描き、30分経過後の短針を長針と同時に観察する。列の見本は、前後、縦の対応、合計と差、本人1人の数え方を分ける。十と一の記入と数直線の比較は別例を置く。繰り上がりは十を作るために移した数と余った数を式につなげ、繰り下がりは十から残る分と元のばらを区別する。

補助教材は、等分の一手、位置を読む基準、図形を覆ったかどうかを図または文字で示す。式を場面に戻す教材の最初の置く・取る・見る操作と後続の自力問題は維持した。
