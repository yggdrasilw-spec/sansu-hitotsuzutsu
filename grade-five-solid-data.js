"use strict";

const GradeFiveSolidData = (() => {
  const box="s5-volume", cubeUnit="tb-me5-volume-unit", capacity="tb-me5-volume-capacity";
  const volumeProp="tb-me5-volume-prop", prism="tb-g5-prism-cylinder", net="tb-g5-prism-net";
  const order=(options,seed)=>options.map((_,i)=>options[(i+seed)%options.length]);
  const equation=(answer,other,seed)=>({answer,choices:order([answer,other],seed)});
  const prismName=n=>({0:"円柱",3:"三角柱",4:"四角柱",5:"五角柱",6:"六角柱"}[n]);
  const shapeName=n=>({0:"円",3:"三角形",4:"四角形",5:"五角形",6:"六角形"}[n]);

  const hints={
    "unit-cubes":["1辺が 1 cmの 立方体を 目印にしよう。","同じ 大きさの 立方体を、重ならないよう 1こずつ 置く。",
      "同じ 形の 立方体1この 体積は 1 cm³。","見本。単位の 立方体を 4個 並べた 体積は 4 cm³。"],
    "layer-grid":["手前の 1列だけで 終わりか、奥を 見よう。","底面を 同じ長さの 列で うめて、列の数を 数える。",
      "1列の 個数 × 列の 数 ＝ 1段の 個数。","見本。1列に 4個、奥に 3列あれば 1段は 12個。"],
    stack:["下にある 1段と、今ある 段の数を 見よう。","同じ 1段を、すき間なく 上に 重ねる。",
      "必要な 高さを、1 cmの 立方体が 何段かで 考える。","見本。1段が 6個、上へ 3段なら 18個。"],
    "volume-layer":["正面から 数えた 個数と、奥を含む 1段の 個数を 比べよう。","1段だけを 上から 見ると、列と行で 数えられる。",
      "底面の たて × 横 で 1段を 数える。","見本。底面2 cmと 5 cmなら、1段は 10個。さらに3段なら 30個。"],
    "volume-formula":["底面の 1段に いくつ 入るかを 考えよう。","1段を 高さの 段数だけ 重ねたのが 全体。",
      "たて × 横 × 高さ。cmで 測ったとき、体積の単位は cm³。","見本。たて2 cm、横4 cm、高さ3 cmなら 2×4×3＝24 cm³。"],
    "volume-proportion":["2つの 箱の どの 辺が 変わったかを くらべよう。","1段が同じなら、高さの 段だけが 変わる。",
      "高さを 2倍にすると 同じ段が 2倍。","見本。底面が12 cm²、高さが 2 cmから 6 cmになると、体積は24から72 cm³。"],
    "volume-unit":["長さではなく、立方体が 何個 入るかを 考えよう。","たても 横も 高さも、1 mは 100 cm。",
      "1 m³の 中は、100個×100列×100段。","見本。2 m³は 2,000,000 cm³。100倍を1回だけでは 足りない。"],
    "volume-capacity":["箱の 外側と、中に 入る ところは どこかな。","入る 量は 内のりの たて、横、高さで 求める。",
      "内側の 体積1 cm³は 1 mL。1000 mLは 1 L。","見本。内のり 10 cm・5 cm・4 cmなら 200 cm³、つまり 200 mL。"],
    "base-faces":["底面は、下を 向いた 面だけを 指すのではありません。","同じ 形・大きさで、向かい合う 平行な 2つの 面。",
      "立体を 横に しても、同じ 2つの 面が 底面。","見本。三角柱を ねかせても、両はしの 2枚の 三角形が 底面。"],
    "prism-kind":["側面より 先に、両はしの 底面の 形を 見よう。","角柱の 名前は、底面の 多角形の 名前から 決まる。",
      "底面が 円なら 円柱。底面は 2つある。","見本。底面が 六角形の 角柱は 六角柱。"],
    "side-count":["底面を ぐるっと 囲む 辺に 注目しよう。","底面の 辺 1本につき、側面が 1枚 つながる。",
      "角柱の 側面の 数は、底面の 辺の 数と 同じ。","見本。六角柱なら、底面の 辺は6本、側面は6枚。"],
    "prism-edges":["上と下の 底面に ある 辺と、つなぐ 辺を 分けよう。","底面の 辺は 2組。その 頂点どうしを 結ぶ 辺が もう1組。",
      "辺の 数は 底面の 辺の 数の 3倍。","見本。六角柱なら 6＋6＋6＝18本。"],
    "attach-net":["側面を 並べた 帯と、底面を つける 場所を 見よう。","帯の 上と下は、組み立てたときに 反対側の はしに なる。",
      "2枚を 同じ側に つけると、片方の はしが あく。","見本。3枚の 長方形の 帯に、同じ 三角形を 上と下の 辺へ 1枚ずつ つなぐ。"],
    "fold-net":["帯の 形と、両はしに なる 底面を 見よう。","開いた面を もどすと、帯が 周りを 囲んで、2つの 底面が はしを ふさぐ。",
      "円柱の 曲がった 側面は、開くと 1枚の 長方形。","見本。円を 2枚と 長方形を 1枚 合わせると、円柱の 展開図に なる。"],
    "cylinder-width":["円の 端と 端を 結ぶ 直径か、ふちを 1周した 長さかを 見分けよう。","長方形の 一方の 辺は、底面の 円の ふちに ぐるっと 合う。",
      "開いた 帯の 横の 長さは、直径ではなく 円周。","見本。円柱の 側面に 紙を 1周 巻くと、紙の 横が 円周と 同じに なる。"],
  };

  function volume(kind,seed,solo=false) {
    const width=2+seed%4, rows=2+Math.floor(seed/3)%3, height=2+Math.floor(seed/7)%4;
    const shape={family:"solid",kind:"cubes",width,rows,height};
    if (kind==="unit-cubes") {
      const count=3+seed%3;
      return {kind,guided:seed===1,model:{...shape,kind,rows:1,width:count,height:1},control:kind,answer:count,
        story:"1辺が 1 cmの 立方体 1こは、1 cm³です。",prompt:count+" cm³に なるよう、立方体を 1こずつ 置こう。"};
    }
    if (kind==="layer-grid") return {kind,model:{...shape,kind,height:1},control:kind,
      story:"横に "+width+"こ。奥に "+rows+"列 入る 底面です。",prompt:"列を 置いて、1段を うめよう。"};
    if (kind==="stack") return {kind,model:{...shape,kind},control:kind,
      story:"横 "+width+"こ、奥 "+rows+"列の 1段が あります。",prompt:"同じ 大きさの 段を 重ねて、高さを "+height+" cmに しよう。"};
    if (kind==="volume-layer") return {kind,model:{...shape,kind,height:1},unit:"こ",answer:width*rows,
      story:"横に "+width+"こ。奥に "+rows+"列。",prompt:"手前と 奥を あわせて、1段に 何こある？"};
    if (kind==="volume-formula") {
      const a=3+seed%7,b=2+Math.floor(seed/3)%5,c=2+Math.floor(seed/5)%4;
      const edge=3+seed%5;
      const [x,y,z]=seed%3===0?[edge,edge,edge]:[a,b,c];
      return {kind,model:solo?null:{family:"solid",kind:"box-outline",width:x,rows:y,height:z},unit:"cm³",answer:x*y*z,
        story:(x===y&&y===z?"1辺が "+x+" cmの 立方体です。":"たて "+y+" cm、横 "+x+" cm、高さ "+z+" cmの 直方体です。"),
        prompt:"体積は いくつ？",equation:equation(x+" × "+y+" × "+z,x+" × "+y,seed)};
    }
    if (kind==="volume-proportion") {
      const ratio=2+seed%3;
      return {kind,model:solo?null:{family:"solid",kind:"volume-proportion",width,rows,height,ratio},
        story:"底面は たて "+rows+" cm、横 "+width+" cmです。高さを "+height+" cmから "+height*ratio+" cmに 変えます。",
        prompt:"底面を 変えないとき、体積は 何倍？",unit:"倍",answer:ratio};
    }
    if (kind==="volume-unit") {
      const n=3+seed;
      return seed%2?{kind,model:solo?null:{family:"solid",kind:"units",inverse:false},story:n+" m³を cm³に 直します。",
        prompt:"何 cm³？",unit:"cm³",answer:n*1e6,equation:equation(n+" × 100 × 100 × 100",n+" × 100",seed)}:
        {kind,model:solo?null:{family:"solid",kind:"units",inverse:true},story:n*1e6+" cm³を m³に 直します。",
          prompt:"何 m³？",unit:"m³",answer:n,equation:equation(n*1e6+" ÷ 1000000",n*1e6+" ÷ 100",seed)};
    }
    const a=10+seed,b=4+seed%5,c=3+seed%7;
    return {kind,model:solo?null:{family:"solid",kind:"capacity",width:a,rows:b,height:c},
      story:"箱の 内のりは "+a+" cm、"+b+" cm、"+c+" cm。外のりは "+(a+2)+" cm、"+(b+2)+" cm、"+(c+1)+" cm。",
      prompt:"この箱の 容積は 何 mL？",unit:"mL",answer:a*b*c,
      equation:equation(a+" × "+b+" × "+c,(a+2)+" × "+(b+2)+" × "+(c+1),seed)};
  }

  function solids(kind,seed,solo=false) {
    const n=[3,4,5,0][seed%4];
    const turned=seed%2===0;
    const [top,bottom,side]=order(["A","B","C"],Math.floor(seed/2));
    const shape={family:"solid",kind:"prism",n,turned,faces:order(["A","B","C"],seed),bases:[top,bottom],side};
    if (kind==="base-faces") {
      const guided=seed===1;
      return {kind,guided,model:{...shape,kind,guide:guided},control:kind,
        story:guided?"同じ 形の 2つの 底面を、印の ついた 面から 見つけます。":"立体の 向きに かかわらず、同じ 形の 面を さがします。",
        prompt:"2つの 底面を えらぼう。"};
    }
    if (kind==="prism-kind") return {kind,model:shape,
      story:"底面が "+shapeName(n)+"の 立体です。",prompt:"なんと いう 立体？",
      choices:order(["三角柱","四角柱","五角柱","円柱"],seed),answer:prismName(n)};
    if (kind==="side-count" || kind==="prism-edges") {
      const polygon=3+seed%4;
      return {kind,model:solo?null:{...shape,n:polygon},story:"底面は "+shapeName(polygon)+"の 角柱です。",
        prompt:kind==="side-count"?"側面の 長方形は 何枚？":"上・下・つなぐ 辺を あわせて 何本？",
        unit:kind==="side-count"?"枚":"本",answer:kind==="side-count"?polygon:3*polygon};
    }
    if (kind==="attach-net") {
      const count=3+seed%3, guide=seed===13;
      return {kind,guided:guide,model:{...shape,kind,n:count,guide},control:kind,
        story:"側面の 帯に、同じ "+shapeName(count)+"の 底面を 2枚 つなぎます。",
        prompt:"組み立てたときに 両はしを ふさぐよう、2つの 辺に つなごう。"};
    }
    if (kind==="fold-net") return {kind,model:{...shape,kind},control:kind,
      prompt:"展開図を 開き、組み立てると 何に なるか たしかめよう。",
      choices:order(["三角柱","四角柱","五角柱","円柱"],seed),answer:prismName(n)};
    return {kind,model:solo?null:{...shape,kind,n:0},
      story:"底面の 直径が "+(4+seed%9)+" cm、高さが "+(7+Math.floor(seed/4))+" cmの 円柱です。側面を ひらくと 長方形に なります。",
      prompt:"丸めて 円に 合わせる 辺の 長さは、何と 同じ？",
      choices:order(["底面の 円周","底面の 直径","円柱の 高さ"],seed),answer:"底面の 円周"};
  }

  const stage=(title,topics,create,pairs,solo=false)=>({title,topics,create,pairs,solo,rows:pairs.map(pair=>create(...pair,solo))});
  const V=(title,topics,kind,seeds)=>stage(title,topics,volume,seeds.map(seed=>[kind,seed]));
  const S=(title,topics,kind,seeds)=>stage(title,topics,solids,seeds.map(seed=>[kind,seed]));
  const courses={
    "box-volume":{title:"直方体や立方体の体積",stages:[
      V("1 cm³の 立方体を 1こずつ 置く",[box,cubeUnit],"unit-cubes",[1,2,3]),
      V("奥へ 列を ならべ、底面を うめる",[box],"layer-grid",[4,5,6]),
      V("1段を 重ねて 高さを 作る",[box,volumeProp],"stack",[7,8,9]),
      stage("1段から 全体の 体積を 求める",[box],volume,
        [["volume-layer",10],["volume-formula",11],["volume-formula",12],["volume-formula",13]]),
      V("底面は 同じ、高さだけ 変える",[volumeProp],"volume-proportion",[14,15,16]),
      V("cm³と m³を つなぐ",[cubeUnit],"volume-unit",[17,18,19]),
      V("内のりから 容積を 求める",[capacity,box],"volume-capacity",[20,21,22]),
      stage("別の 箱や 立方体で たしかめる",[box,cubeUnit,capacity],volume,
        [["volume-layer",23],["volume-formula",24],["volume-formula",25],["volume-unit",26],["volume-capacity",27],["volume-proportion",28]],true),
    ]},
    "prisms-cylinders":{title:"角柱と円柱",stages:[
      S("両はしの 同じ 形を えらぶ",[prism],"base-faces",[1,4,2]),
      S("底面の 形から 名前を 求める",[prism],"prism-kind",[5,7,8]),
      stage("側面と 辺を 数える",[prism],solids,[["side-count",9],["side-count",10],["prism-edges",11],["prism-edges",12]]),
      S("底面を つないで 展開図を 作る",[net,prism],"attach-net",[13,14,15]),
      S("開いて もどし、立体を たしかめる",[net,prism],"fold-net",[16,17,19]),
      S("円柱を ひらいた 帯の 長さ",[prism,net],"cylinder-width",[19,20,21]),
      stage("向きや 底面が ちがう 図で たしかめる",[prism,net],solids,
        [["base-faces",22],["prism-kind",23],["side-count",24],["attach-net",25],["fold-net",26],["cylinder-width",27]],true),
    ]},
  };
  function variant(stage,index,recovery,legacyVolumePractice=false) {
    const [kind,seed]=stage.pairs[index];
    const practiceShift=kind==="volume-unit" && !legacyVolumePractice ? 20 : 19;
    return stage.create(kind,seed+(recovery==="practice"?practiceShift:38),recovery==="retry");
  }
  return {courses,hints,variant,prismName};
})();
if (typeof module!=="undefined") module.exports=GradeFiveSolidData;
