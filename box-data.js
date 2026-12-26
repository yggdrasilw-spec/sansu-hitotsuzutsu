"use strict";

const BoxData = (() => {
  const title = "はこの形";
  const topic = "tb-g2-box-shape";
  const labels = ["ア", "イ", "ウ", "エ", "オ", "カ"];
  // The binary coordinates identify each part even after the box turns over.
  const faces = [[0,2,6,4], [1,5,7,3], [0,4,5,1], [2,3,7,6], [0,1,3,2], [4,6,7,5]];
  const edgeId = (a, b) => String(Math.min(a,b)) + Math.max(a,b);
  const vertices = Array.from({length:8}, (_,i) => String(i));
  const edges = vertices.flatMap((v,i) => [1,2,4].filter(bit => !(i & bit)).map(bit => edgeId(i,i ^ bit)));
  const ids = {face:faces.map((_,i) => String(i)), edge:edges, vertex:vertices};
  const words = {face:"面（めん）",edge:"辺（へん）",vertex:"ちょう点"};
  const totals = {face:6,edge:12,vertex:8};
  const view = back => (back ? [0,3,5] : [1,2,4]);
  const faceEdges = points => points.map((v,i) => edgeId(v,points[(i+1)%points.length]));
  function visible(kind, back) {
    if (kind === "face") return view(back).map(String);
    const pieces = view(back).flatMap(i => kind === "edge" ? faceEdges(faces[i]) : faces[i].map(String));
    return [...new Set(pieces)];
  }

  const models = [[142,58,114,44],[122,67,132,45],[128,63,128,49],[152,54,106,41]];
  const mark = (kind,model,back=false) => ({kind,model,back});
  const across = (face,model,back=false) => ({kind:"across",face,model,back});
  const net = (face,above,below,order) => ({kind:"net",face,above,below,order:Array.from(order,Number),model:2});
  const number = (part,model,back=false) => ({kind:"number",part,model,back});
  const name = (part,piece,model,back=false) => ({kind:"name",part,piece,model,back});
  const stages = [
    {title:"面に しるしを つける",rows:[mark("face",0),mark("face",1,true)]},
    {title:"辺を 1本ずつ たどる",rows:[mark("edge",3),mark("edge",1,true)]},
    {title:"ちょう点を ひとつずつ おす",rows:[mark("vertex",1),mark("vertex",0,true)]},
    {title:"むかいの 面を さがす",rows:[across(2,0),across(0,1,true),across(4,3)]},
    {title:"くみ立てた はこを そうぞうする",rows:[net(2,1,2,"350124"),net(5,2,0,"124503"),net(0,0,3,"250431")]},
    {title:"じぶんで たしかめよう",solo:true,rows:[
      name("edge","13",2),name("vertex","6",3,true),number("edge",0,true),number("vertex",3),
      net(1,3,1,"413052"),net(4,1,0,"501234"),
    ]},
  ];
  const isMark = kind => Object.hasOwn(ids,kind);
  const phases = q => ["edge","vertex"].includes(q.kind) ? [q.kind,"number"] : [q.kind];
  const prompts = {
    face:"たいらな 面を ぜんぶ おそう。",
    edge:"面と 面の あいだの 線を、1本ずつ たどろう。",
    vertex:"辺が あつまる ちょう点を、ぜんぶ おそう。",
    across:"★の 面と むかい合う 面を おそう。",
    net:"はこに すると、★の むかいは どの 面かな。",
    name:"太い しるしが ついた ところの 名前は？",
  };
  const prompt = (q,kind) => kind === "number" ? words[q.part || q.kind]+"は、はこに ぜんぶで いくつ？" : prompts[kind];
  const notes = {
    blank:"まだ しるしが ないよ。",
    turn:"うらがわにも あるよ。はこを まわそう。",
    more:"まだ しるしの ない ところを さがそう。まわしても いいよ。",
    start:"★は、はじめの 面。むかいの 面を さがそう。",
    adjacent:"その 面は ★の 面と ふちで つながるよ。",
    visible:"見えて いる ところだけを かぞえたかな。うらにも あるよ。",
    face:"それは たいらな ところの 数だよ。",
    edge:"それは 面と 面が つくる 線の 数だよ。",
    vertex:"それは 線が あつまる 点の 数だよ。",
    number:"すうじを いれよう。",
    count:"しるし 1つを、1と かぞえよう。",
    retry:"もういちど たしかめよう。",
  };

  function issueFor(q, kind, state) {
    if (isMark(kind)) {
      if (!state.marks.length) return "blank";
      if (state.marks.length === totals[kind]) return "";
      return visible(kind,!state.back).some(id => !state.marks.includes(id)) &&
        visible(kind,state.back).every(id => state.marks.includes(id)) ? "turn" : "more";
    }
    if (kind === "number") {
      const part = q.part || q.kind;
      const raw = state.value.normalize("NFKC").trim();
      if (!/^\d+$/.test(raw)) return "number";
      const value = Number(raw);
      if (value === totals[part]) return "";
      if (value === visible(part,state.back).length) return "visible";
      return Object.keys(totals).find(key => totals[key] === value) || "count";
    }
    if (!state.choice) return "blank";
    if (kind === "name") return state.choice === q.part ? "" : state.choice;
    return state.choice === String(q.face ^ 1) ? "" : state.choice === String(q.face) ? "start" : "adjacent";
  }

  return {title,topic,labels,faces,edgeId,faceEdges,ids,words,totals,view,visible,models,stages,isMark,phases,prompt,notes,issueFor};
})();

if (typeof module !== "undefined") module.exports = BoxData;
