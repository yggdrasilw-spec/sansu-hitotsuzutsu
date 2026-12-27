"use strict";

const FoundationOperationsData = {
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
