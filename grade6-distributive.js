"use strict";

const GradeSixDistributive = (() => {
  const topic = "tb-o6-frac-properties";
  const title = "分数の分配法則";
  const row = (name, a, b, n, d, phases, order = 0, intro = false) =>
    ({mode:"fraction-distributive", name, a, b, n, d, phases, order, intro});
  const guided = ["lawSplit","lawShade","lawExpand"];
  const stages = [
    {title:"面積図を分けて、二つの積にする", topics:[topic], solo:false, rows:[
      row("色紙", 4, 2, 1, 2, guided, 0, true),
      row("掲示板", 3, 5, 2, 3, guided, 1),
    ]},
    {title:"別の場面で、同じ量を表す式を選ぶ", topics:[topic], solo:true, rows:[
      row("二つのじょうろの水", 6, 10, 3, 5, ["lawExpand","lawReason"], 2),
      row("二巻のひも", 9, 6, 2, 7, ["lawCollect","lawReason"], 0),
      row("二袋の小麦粉", 5, 8, 4, 9, ["lawExpand","lawReason"], 1),
    ]},
  ];
  const units = {"fraction-distributive":{title,stages}};
  const factor = q => q.n + "/" + q.d;
  const whole = q => "(" + q.a + " ＋ " + q.b + ") × " + factor(q);
  const parts = q => q.a + " × " + factor(q) + " ＋ " + q.b + " × " + factor(q);
  const prompts = {
    lawSplit:"左右の長方形の境目に線を入れよう。",
    lawShade:"式と同じ広さになるように、色をつけるところを選ぼう。",
    lawExpand:"同じ量を、二つの積の和で表した式を選ぼう。",
    lawCollect:"同じ量を、一つの積で表した式を選ぼう。",
    lawReason:"二つの式で量が同じになる理由はどれですか。",
  };
  function options(q, key) {
    const f = factor(q);
    if (key === "lawSplit") return [["split","境目に線を入れる"]];
    if (key === "lawShade") {
      const both = ["both","左右に色をつける"];
      return q.intro ? [both] : [["left","左だけ"],["right","右だけ"],both];
    }
    const expressions = {
      lawExpand:[["sum",parts(q)],["left",q.a+" × "+f+" ＋ "+q.b],["right",q.a+" ＋ "+q.b+" × "+f]],
      lawCollect:[["sum",whole(q)],["right",q.a+" ＋ "+q.b+" × "+f],["left",q.a+" × "+f+" ＋ "+q.b]],
      lawReason:[["sum","左右それぞれに同じ割合をかけた分を足すから"],
        ["left","左にだけ割合をかければ、全体にもかけたことになるから"],
        ["add","二つの部分と割合を、そのまま足し合わせるから"]],
    };
    const choices = expressions[key];
    const offset = key === "lawReason" ? (q.order + 1) % choices.length : q.order;
    return [...choices.slice(offset),...choices.slice(0,offset)];
  }
  function check(q,key,value) {
    if (!value) return "empty";
    const expected = ({lawSplit:"split",lawShade:"both"})[key] ?? "sum";
    if (value === expected) return "";
    return value === "left" || value === "right" ? "lawOneSide" : "lawReason";
  }
  function draw(q, left, right, split) {
    const width = 216, start = 12, y = 10, height = width / (q.a + q.b);
    const leftWidth = width * q.a / (q.a + q.b), border = start + leftWidth;
    const fillHeight = height * q.n / q.d, top = y + height - fillHeight;
    const rectangle = (x,w) => '<rect class="geo-filled" x="'+x+'" y="'+top+'" width="'+w+'" height="'+fillHeight+'"/>';
    const sameHeight = left && right;
    const desc = "横 "+q.a+" cm と "+q.b+" cm、高さ 1 cm。"+(split?"境目に線が入っています。":"")+
      (sameHeight?"両側":left?"左側":right?"右側":"まだどちらにも")+
      (left||right?"に高さ "+factor(q)+" cm まで色がついています。":"色がついていません。");
    return '<figure class="geo-figure"><svg role="img" aria-label="'+desc+'" viewBox="0 0 240 78">'+
      '<rect class="geo-outline" x="'+start+'" y="'+y+'" width="'+width+'" height="'+height+'"/>'+
      (left?rectangle(start,leftWidth):"")+(right?rectangle(border,width-leftWidth):"")+
      (left||right?'<path class="geo-guide" d="M'+(left?start:border)+' '+top+' H'+(right?start+width:border)+'"/>':"")+
      (split?'<path class="geo-measure" d="M'+border+' '+y+' V'+(y+height)+'"/>':'<circle class="geo-dot" cx="'+border+'" cy="'+(y+height)+'" r="2"/>')+
      '<g class="geo-numbers" style="font-size: 10px"><text x="'+(start+leftWidth/2)+'" y="68">'+q.a+' cm</text><text x="'+(border+(width-leftWidth)/2)+'" y="68">'+q.b+' cm</text></g>'+
      '</svg><figcaption>'+desc+'</figcaption></figure>';
  }
  function information(q,key) {
    if (q.phases.includes("lawSplit")) return q.name+"。左右を合わせた横の長さは "+q.a+" ＋ "+q.b+" cm。"+(key==="lawSplit"?"":"ぬる高さは "+factor(q)+" cm。面積の式は "+whole(q)+" です。");
    const unit = q.name.includes("水")?"L":q.name.includes("ひも")?"m":"kg";
    return q.name+"の量は "+q.a+" "+unit+" と "+q.b+" "+unit+"。合わせた量の "+factor(q)+" を使います。"+(key==="lawReason"?" たしかめた式は "+whole(q)+" ＝ "+parts(q)+" です。": " この量を表す式の一つは "+(key==="lawCollect"?parts(q):whole(q))+" です。");
  }
  function picture(q,key,ctx) {
    if (!q.phases.includes("lawSplit")) return "";
    const split = ctx.done.some(entry=>entry.key==="lawSplit") || ctx.pick==="split";
    const shown = ctx.done.some(entry=>entry.key==="lawShade") ? "both" : key==="lawShade"?ctx.pick:"";
    return draw(q,shown==="left"||shown==="both",shown==="right"||shown==="both",split);
  }
  function support(q,key) {
    const example = row("別の面積図",2,5,1,4,guided);
    return {
      examples:[
        key==="lawSplit"?"横の長さが変わる境目にある小さな印を見よう。":"かっこの中にある二つの量を確かめよう。",
        "図を左右に分けて、ぬる高さを比べよう。分けても高さは変わりません。",
        "別の図です。左の横が 2 cm、ぬる高さが 1/4 cm なら、左の面積は 2 × 1/4 cm² です。",
        "別の図の右も高さは 1/4 cm。両方を足すと 2 × 1/4 ＋ 5 × 1/4。全体の横を先に足す式 (2 ＋ 5) × 1/4 と同じです。",
      ],
      visual:draw(example,true,true,true) + '<div class="action-row"><a href="#fraction-multiply/1">面積図のかけ算を練習</a><a href="#calculation-rules/11">整数で配列を分ける練習</a><a href="#kuku">九九を練習</a></div>',
    };
  }
  function variant(q, round, practice) {
    const shift = 2 * (round - 1);
    const n = 2 + (q.order + round) % 3;
    const order = (q.order + round) % 3;
    if (practice) return row("ラベル用の紙", 2 + q.a + shift, 1 + q.b, n, 8+n, guided, order);
    const name = q.name.includes("水") ? "二巻のひも" : q.name.includes("ひも") ? "二袋の小麦粉" : "二つのじょうろの水";
    return row(name, 3 + q.a + shift, 2 + q.b, n, 10+n, q.phases, order);
  }
  const visuals = {
    supports:q=>q.mode==="fraction-distributive",
    information,picture,support,
    solved:q=>whole(q)+" ＝ "+parts(q)+"。二つに分けても、両方にかける分数は同じです。",
  };
  return {units,prompts,options,check,variant,visuals};
})();
if (typeof module === "object") module.exports = GradeSixDistributive;
