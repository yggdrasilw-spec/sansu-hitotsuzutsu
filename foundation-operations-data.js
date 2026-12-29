"use strict";

const FoundationOperationsData = {
  "share-equally": {
    title:"おなじ かずずつ わける",
    hint:"おさらを ひとつずつ まわって、どのおさらにも 1こずつ おこう。",
    items:[
      {kind:"share",total:6,trays:2,name:"丸い シール",initial:[1,0]},
      {kind:"share",total:12,trays:3,name:"木の実"},
      {kind:"share",total:10,trays:2,name:"紙の 星"},
    ],
  },
  "relative-place": {
    title:"まえ・うしろと ひだり・みぎ、うえ・した",
    hint:"まんなかの しるしが もと。どちらで 見るかを たしかめよう。",
    items:[
      {kind:"relative",axis:0,anchor:"木",name:"赤い 玉",marker:"●",tone:"red",put:0,other:2},
      {kind:"relative",axis:1,anchor:"石",name:"小さな 旗",marker:"⚑",tone:"blue",put:2,other:0},
      {kind:"relative",axis:2,anchor:"棚の まんなかの 箱",name:"赤い 箱",marker:"■",tone:"red",put:0,other:2},
      {kind:"relative",axis:0,anchor:"いす",name:"青い 玉",marker:"●",tone:"blue",put:2,other:0},
    ],
  },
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
  "make-same-number": {
    title: "おなじ かずを たし算と ひき算で",
    items: [
      {kind:"same-number", goal:5, start:3, change:2, noun:"木の実", unit:"こ"},
      {kind:"same-number", goal:7, start:9, change:-2, noun:"シール", unit:"まい"},
      {kind:"same-number", goal:7, start:4, change:3, noun:"シール", unit:"まい"},
      {kind:"same-number", goal:7, start:2, change:5, noun:"シール", unit:"まい"},
      {kind:"same-number", goal:8, start:3, change:5, noun:"タイル", unit:"まい"},
      {kind:"same-number", goal:8, start:10, change:-2, noun:"タイル", unit:"まい"},
      {kind:"same-number", goal:8, start:6, change:2, noun:"タイル", unit:"まい"},
    ],
  },
  "which-subtraction-part": {
    title: "のこり・ちがい・たりない ぶん",
    items: [
      {kind:"sub-part", mode:"remain", whole:8, part:5, flip:false, story:"丸い シールが 8まい。5まいを わたしました。まだ あるのは どの ぶん？"},
      {kind:"sub-part", mode:"difference", whole:7, part:3, flip:true, story:"上の さらは 7こ。下の さらは 3こ。上の さらが 多いのは どの ぶん？"},
      {kind:"sub-part", mode:"shortage", whole:7, part:3, flip:false, story:"赤い 玉を 7こに します。まだ 3こです。たりないのは どの ぶん？"},
      {kind:"sub-part", mode:"remain", whole:7, part:3, flip:true, story:"カードが 7まい。3まいを わたしました。まだ あるのは どの ぶん？"},
      {kind:"sub-part", mode:"shortage", whole:9, part:6, flip:true, story:"タイルを 9まいに します。まだ 6まいです。たりないのは どの ぶん？"},
    ],
  },
  "which-equation-part": {
    title: "□は おはなしの どの かず？",
    items: [
      {kind:"equation-part", start:9, change:-4, unknown:1, name:"カード", unit:"まい"},
      {kind:"equation-part", start:8, change:-2, unknown:0, name:"しおり", unit:"まい"},
      {kind:"equation-part", start:8, change:-2, unknown:2, name:"しおり", unit:"まい"},
      {kind:"equation-part", start:8, change:-2, unknown:1, name:"しおり", unit:"まい"},
      {kind:"equation-part", start:3, change:4, unknown:2, name:"木の実", unit:"こ"},
      {kind:"equation-part", start:3, change:4, unknown:0, name:"木の実", unit:"こ"},
      {kind:"equation-part", start:3, change:4, unknown:1, name:"木の実", unit:"こ"},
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
