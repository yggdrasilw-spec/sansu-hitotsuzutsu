"use strict";

const FoundationOperationsData = {
  "equation-scene": {
    title: "しきに あう おはなし",
    hint: "ひだりの かずは はじめの かず。＋なら ふえる。−なら へるよ。",
    items: [
      {kind:"scene", start:7, change:-2, object:"星", icon:"★"},
      {kind:"scene", start:5, change:3, object:"丸い シール", icon:"●",
        options:[[3,5],[5,-3],[5,3]]},
      {kind:"scene", start:9, change:-4, object:"四角い カード", icon:"■",
        options:[[3,2],[9,-4],[9,-5]]},
    ],
  },
  "measure-tiles": {
    title: "こまを ならべて ながさを はかる",
    hint: "おびの はしから、こまの はしを ぴったり つなごう。同じ ばしょに 2まい おかないよ。",
    items: [
      {kind:"strip", start:1, size:2, length:6, pieces:[0,3,4]},
      {kind:"strip", start:2, size:3, length:6, pieces:[]},
      {kind:"strip", start:0, size:2, length:8, pieces:[]},
    ],
  },
  "cover-colour": {
    title: "いろの ついた ところの ひろさ",
    hint: "白い ところは ぬかそう。同じ 大きさの しかくを 1まいずつ おいて くらべよう。",
    items: [
      {kind:"area", left:[0,1,2,3,6], right:[0,1,3,4], tiles:[[0,1,2,3,4],[0,1,3,4]]},
      {kind:"area", left:[0,3,4,5], right:[0,1,2,4,7], tiles:[[],[]]},
      {kind:"area", left:[0,1,2,5,8], right:[1,3,4,5,7], tiles:[[],[]]},
    ],
  },
  "choose-operation": {
    title:"お話に 合う 計算を えらぶ",
    hint:"同じ 数の くみが いくつも あるか、二つを 合わせるか、取った のこりかを 考えよう。",
    items:[
      {kind:"operation",op:2,a:3,b:4,story:"わくが 4つ あります。どの わくにも、木の実が 3こずつ 入っています。ぜんぶで 何こ？"},
      {kind:"operation",op:0,a:7,b:5,story:"赤い 花が 7本、白い 花が 5本。二つを 合わせると 何本？"},
      {kind:"operation",op:2,a:5,b:3,story:"小さな 箱が 3つ あります。どの 箱にも、こまが 5こずつ 入っています。ぜんぶで 何こ？"},
      {kind:"operation",op:1,a:16,b:4,story:"カードが 16まい。4まいを わたすと、何まい のこる？"},
    ],
  },
  "make-units": {
    title: "じぶんで くみを 作って 数える",
    hint: "同じ 数ずつ えらんで くみに しよう。もう 一くみ 作れない ばらは、そのまま 数えるよ。",
    items: [
      {kind:"bundle", total:11, unit:4},
      {kind:"bundle", total:14, unit:3},
      {kind:"bundle", total:16, unit:5},
    ],
  },
};

if (typeof module === "object") module.exports = FoundationOperationsData;
