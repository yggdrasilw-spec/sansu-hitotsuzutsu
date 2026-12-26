"use strict";

const GradeFiveProportionExtensionData = (() => {
  const proportion="tb-r5-simple-prop", assumption="tb-r5-proportional-assumption";
  const situations=[
    {each:"1箱に",what:"タイル",label:"箱の数",output:"タイルの数",x:"箱",y:"枚"},
    {each:"1袋に",what:"紙の輪",label:"袋の数",output:"輪の数",x:"袋",y:"こ"},
    {each:"1枚に",what:"シール",label:"台紙の数",output:"シールの数",x:"枚",y:"枚"},
    {each:"1人に",what:"色紙",label:"人数",output:"色紙の数",x:"人",y:"枚"},
  ];
  const transferScenes=[
    {each:"1箱に",what:"植木鉢",label:"箱の数",output:"植木鉢の数",x:"箱",y:"こ"},
    {each:"1袋に",what:"色えんぴつ",label:"袋の数",output:"えんぴつの数",x:"袋",y:"本"},
    {each:"1枚に",what:"ボタン",label:"見本カードの数",output:"ボタンの数",x:"枚",y:"こ"},
    {each:"1人に",what:"投票用紙",label:"人数",output:"投票用紙の数",x:"人",y:"枚"},
  ];
  const choice=(answer,options,seed)=>({answer,choices:options.map((_,i)=>options[(i+seed)%options.length])});
  const hints={
    "prop-load":["同じ大きさのまとまりを、一つずつ置こう。","どのまとまりにも、同じ数が入っているよ。","一つ分の数を、まとまりの数だけ足そう。","別の例。1箱に星が3こ。2箱では3+3で6こ。"],
    "prop-table":["上の段と下の段を、たてに組にして読もう。","1の下は、一まとまり分の数だよ。","まとまりの数 × 一まとまり分。","別の例。袋の数が1・2・3、1袋に6こなら、品物の数は6・12・18。"],
    "prop-scale":["上の数を何倍にしたかを考えよう。","上の数が同じまとまりを2回分なら、下の数も2回分。","まとまりの数が何倍かを、そのまま下の段に使えるよ。","別の例。2袋から6袋は3倍。品物も8こから24こで3倍。"],
    "prop-rule":["一まとまり分と、まとまりの数を探そう。","全部の数は、一まとまり分を 何回分か 集めた数。","一まとまり分 × まとまりの数 で、全部を求められるよ。","別の例。1箱に4こなら、全部の数＝4 × 箱の数。"],
    "prop-inverse":["全部と一まとまり分から、まとまりの数を考えよう。","一まとまり分ずつ分けると、何組できるかな。","全部の数 ÷ 一まとまり分 で、まとまりの数。","別の例。全部35本で1組5本なら、35 ÷ 5＝7組。"],
    "prop-assess":["一方を2倍または3倍にすると、もう一方はどうなるかな。","どの列も、下の数 ÷ 上の数が同じかを調べよう。","はじめからある分が別にあると、同じ数ずつ増えても比例しないことがある。","別の例。1日3枚なら1・2・3日で3・6・9枚。最初に2枚あると5・8・11枚。"],
  };
  function problem(kind,seed,review,transfer) {
    const scenes=transfer?transferScenes:situations;
    const scene=scenes[seed%scenes.length], per=2+seed%7;
    const target=(review?6:3)+seed%4;
    const story=scene.each+" "+scene.what+"が "+per+scene.y+"ずつ あるよ。";
    const model={family:"proportion-extension",kind,scene,per,target};
    if(kind==="prop-load") return {kind,model,control:kind,guided:seed===1&&!review,story,
      prompt:target+scene.x+"分を 置こう。",answer:per*target};
    if(kind==="prop-table") {
      return {kind,model:{...model,rows:[1,2,target].filter((n,i,ns)=>ns.indexOf(n)===i),missing:target},
        story,prompt:target+scene.x+"分の "+scene.what+"は 全部で何"+scene.y+"？",answer:target*per,unit:scene.y};
    }
    if(kind==="prop-scale") {
      const a=2+seed%3, factor=2+seed%2;
      return {kind,model:{...model,rows:[a,a*factor],missing:a*factor},
        story:a+scene.x+"分の "+scene.what+"は "+a*per+scene.y+"。同じ数ずつの "+scene.label+"が "+a*factor+scene.x+"になったよ。",
        prompt:"全部の "+scene.what+"は、前の何倍？",answer:factor,unit:"倍"};
    }
    if(kind==="prop-rule") {
      const correct=scene.output+"＝"+per+" × "+scene.label;
      return {kind,model:review?null:model,story,prompt:"全部の数を表す ことばの式を 選ぼう。",
        ...choice(correct,[correct,scene.output+"＝"+per+" ＋ "+scene.label,scene.output+"＝"+scene.label+" ÷ "+per],seed)};
    }
    if(kind==="prop-inverse") return {kind,model:review?null:model,
      story:scene.each+scene.what+"が "+per+scene.y+"ずつ。全部で "+(per*target)+scene.y+" あるよ。",
      prompt:scene.label+"は いくつ？",answer:target,unit:scene.x};
    const initial=seed%2===0?0:1+seed%4;
    const ns=[1,2,3], amounts=ns.map(n=>per*n+initial);
    return {kind,model:{...model,rows:ns,amounts},
      story:"毎日 "+scene.what+"を "+per+scene.y+"ずつ 集める。はじめに "+initial+scene.y+" 持っていたよ。",
      prompt:"集める日数が 2倍、3倍になると、持っている数も 2倍、3倍に なる？",
      ...choice(initial?"ならない":"なる",["なる","ならない"],seed)};
  }
  const stages=[
    ["prop-load","同じまとまりを置く",[proportion],4,1],
    ["prop-table","表のたての組を読む",[proportion],4,5],
    ["prop-scale","一方が何倍かを表でみる",[proportion],4,9],
    ["prop-rule","ことばの式に表す",[proportion],4,13],
    ["prop-inverse","全部からまとまりの数を求める",[proportion],4,17],
    ["prop-assess","同じ増え方でも比例するか",[proportion,assumption],4,21],
    ["prop-review","新しい場面で比例をたしかめる",[proportion,assumption],5,30],
  ];
  const reviewKinds=["prop-table","prop-scale","prop-rule","prop-inverse","prop-assess"];
  function itemFor(stage,index,offset=0) {
    const kind=stage.kind==="prop-review"?reviewKinds[index]:stage.kind;
    return problem(kind,stage.seed+index+offset,stage.solo||offset>0,stage.solo);
  }
  const variant=(stage,index,recovery)=>itemFor(stage,index,recovery==="practice"?17:41);
  function course(title,entries) {
    return {title,stages:entries.map(([kind,title,topics,count,seed])=>{
      const stage={kind,title,topics,count,seed,solo:kind.endsWith("-review")};
      return {...stage,rows:Array.from({length:count},(_,i)=>itemFor(stage,i))};
    })};
  }
  const courses={"simple-proportion":course("比例",stages)};
  return {courses,hints,variant};
})();
if(typeof module!=="undefined") module.exports=GradeFiveProportionExtensionData;
