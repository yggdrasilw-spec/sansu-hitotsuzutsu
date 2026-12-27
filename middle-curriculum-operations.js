"use strict";

const MiddleCurriculumOperations = (() => {
  const units={
    "g3-group-products":{
      title:"かけ算の 先に まとめる 数を かえる",topics:["tb-m-model"],
      hint:"かける 数の 順は そのまま。どの 二つを 先に かけるかで、丸の まとめ方だけが 変わるよ。",
      items:[
        {kind:"group-product",factors:[3,2,4]},
        {kind:"group-product",factors:[2,5,3]},
        {kind:"group-product",factors:[4,2,3]},
      ],
    },
    "g3-metric-compare":{
      title:"長さ・かさ・重さの キロと ミリを くらべる",
      topics:["tb-me3-metric-structure","tb-me3-metric-prefix"],
      hint:"キロは、もとの 単位の 1000こ分。ミリは、もとの 単位を 1000に 分けた 一つ分。",
      items:[
        {kind:"metric-pattern",units:[
          ["道のり","km","m",2,"k"],["水の かさ","L","mL",3,"m"],["荷物の 重さ","kg","g",4,"k"],
        ]},
        {kind:"metric-pattern",units:[
          ["ひもの 長さ","m","mm",4,"m"],["水そうの かさ","kL","L",2,"k",true],["米の 重さ","kg","g",3,"k"],
        ]},
        {kind:"metric-pattern",units:[
          ["通った 道のり","km","m",3,"k"],["牛乳の かさ","L","mL",5,"m",true],["粉の 重さ","g","mg",2,"m"],
        ]},
      ],
    },
    "g4-build-general-rule":{
      title:"数量の 組を 調べて、きまりの 式を 作る",topics:["tb-x4-formula-generalize","tb-x4-symbol-expression"],
      hint:"□が 1ふえると △は いくつ 変わる？ □が 0なら、△には 何が のこるかな。",
      items:[
        {kind:"general-rule",place:"カードを 同じ 数ずつ 入れた ふくろと、ふくろに 入れていない カードがあります。",
          input:"ふくろの 数",output:"カードの 全部",rate:4,offset:2,counts:[0,1,3],test:5,
          fixed:"ふくろに 入れていない カードの 数"},
        {kind:"general-rule",place:"鉛筆を 同じ 本数ずつ 入れた 箱と、箱に 入れていない 鉛筆があります。",
          input:"箱の 数",output:"鉛筆の 全部",rate:3,offset:5,counts:[1,2,4],test:6,
          fixed:"箱に 入れていない 鉛筆の 数"},
        {kind:"general-rule",place:"台紙には 同じ 数ずつ シールが あります。どの場合も、はじめに 3まい 使います。",
          input:"台紙の 数",output:"のこった シールの 数",rate:5,offset:-3,counts:[1,3,4],test:7,
          fixed:"はじめに 使った シールの 数"},
      ],
    },
    "g4-combined-chart":{
      title:"棒と 折れ線を 同じ グラフで 読む",topics:["tb-d4-multiseries","tb-d4-line"],
      hint:"ぼうと 点を 見分けよう。どちらの 目盛りを 読むか、凡例と 単位を たしかめよう。",
      items:[
        {kind:"combined-chart",title:"花だんを 観察した 4日間",days:["月","火","水","木"],
          bar:["降った 雨","mm",[5,15,10,20]],line:["朝の 気温","℃",[24,16,32,8]],at:[1,2],trend:[0,2]},
        {kind:"combined-chart",title:"読書室を 開けた 4日間",days:["月","火","水","木"],
          bar:["来た 人数","人",[10,20,5,15]],line:["室内の 気温","℃",[18,28,12,24]],at:[2,1],trend:[1,2]},
        {kind:"combined-chart",title:"校庭を 観察した 4日間",days:["火","水","木","金"],
          bar:["降った 雨","mm",[15,10,20,5]],line:["昼の 気温","℃",[28,32,16,20]],at:[0,3],trend:[0,3]},
      ],
    },
  };

  const starters={
    "group-product":()=>({side:0,visited:[false,false]}),
    "metric-pattern":()=>({direction:[null,null,null]}),
    "general-rule":()=>({shown:[],expression:[null,null,null,null,null],slot:0}),
    "combined-chart":()=>({series:[null,null],dates:[null,null],probe:0}),
  };
  const handled=q=>Object.hasOwn(starters,q.kind);
  const state=q=>starters[q.kind]();
  const requested={
    "group-product":["inside0","inside1","whole0","whole1"],
    "metric-pattern":["amount0","amount1","amount2","kilo","milli"],
    "general-rule":["coefficient","constant","test"],
    "combined-chart":["number0","number1","trend"],
  };
  const fields=q=>requested[q.kind];
  const eq=(d,key,value)=>d.answers[key]===String(value);
  const rule=(q,n)=>q.rate*n+q.offset;
  const same=(a,b)=>a.length===b.length&&a.every((token,i)=>token===b[i]);
  const validRule=(q,expr)=>{
    const sign=q.offset<0?"−":"＋", n=String(q.rate), rest=String(Math.abs(q.offset));
    return same(expr,["□","×",n,sign,rest])||same(expr,[n,"×","□",sign,rest]);
  };
  function correct(q,d){
    const s=d.curriculum;
    if(q.kind==="group-product"){
      const [a,b,c]=q.factors;
      return s.visited.every(Boolean)&&eq(d,"inside0",a*b)&&eq(d,"inside1",b*c)&&
        [0,1].every(i=>eq(d,"whole"+i,a*b*c));
    }
    if(q.kind==="metric-pattern"){
      return q.units.every(([,,,n,,reverse],i)=>s.direction[i]===Number(Boolean(reverse))&&eq(d,"amount"+i,reverse?n:n*1000))&&
        eq(d,"kilo",0)&&eq(d,"milli",1);
    }
    if(q.kind==="general-rule"){
      return s.shown.length===q.counts.length&&validRule(q,s.expression)&&eq(d,"coefficient",0)&&
        eq(d,"constant",1)&&eq(d,"test",rule(q,q.test));
    }
    const [first,last]=q.trend;
    const trend=Math.sign(q.line[2][last]-q.line[2][first])+1;
    return q.at.every((at,i)=>s.series[i]===i&&s.dates[i]===at&&eq(d,"number"+i,[q.bar,q.line][i][2][at]))&&eq(d,"trend",trend);
  }

  const row=html=>'<div class="fo-entry">'+html+'</div>';
  const box=(label,html)=>'<fieldset><legend>'+label+'</legend>'+html+'</fieldset>';
  const options=(d,toggle,key,labels)=>row(labels.map((label,i)=>
    toggle("midanswer-"+key+"-"+i,label,eq(d,key,i))).join(""));
  const copies=(n,make)=>Array.from({length:n},(_,i)=>make(i)).join("");

  function groupProduct(q,d,{toggle,input}){
    const s=d.curriculum,[a,b,c]=q.factors;
    const dot=()=>'<span class="fo-group-dots">'+copies(a,()=>'<i></i>')+'</span>';
    const block=(html,label)=>'<span class="fo-group-bracket" aria-label="'+label+'">'+html+'</span>';
    const nested=s.side===0?copies(c,()=>block(copies(b,dot),"大きい くみ")):
      block(copies(b*c,dot),"すべての 小さい くみ");
    const formulas=["("+a+" × "+b+") × "+c,a+" × ("+b+" × "+c+")"];
    const entries=formulas.map((formula,i)=>s.visited[i]?box(formula,row(
      input(d,"inside"+i,"かっこの 中は？",3)+input(d,"whole"+i,"ぜんぶの 積は？",3))):"").join("");
    return '<p>'+a+'この 丸が 入った 小さい くみを、'+b+'くみずつ '+c+'つ ならべました。</p>'+
      '<p>数の 順は かえず、どちらを 先に まとめるか えらぼう。両方で 積を 求めよう。</p>'+
      row(formulas.map((formula,i)=>toggle("midgroup-"+i,formula,s.side===i&&s.visited[i])).join(""))+
      (s.visited[s.side]?'<p>'+(s.side===0?"小さい くみを "+b+"つずつ かこむ。":"小さい くみを "+b+" × "+c+"くみと 見る。")+
        '</p><div class="fo-group-picture" role="img" aria-label="'+formulas[s.side]+'の 点の ならび">'+nested+'</div>':'')+entries;
  }

  function metricPattern(q,d,{toggle,input}){
    const rows=q.units.map(([thing,large,small,n,,reverse],i)=>{
      const from=reverse?small:large,to=reverse?large:small,inputNumber=reverse?n*1000:n;
      const selected=d.curriculum.direction[i];
      const visual=selected===null?"":'<div class="fo-metric-band"><span>'+inputNumber+' '+from+
        '</span><span>'+(selected===0?"× 1000":"÷ 1000")+' → </span><span>□ '+to+'</span></div>';
      return box(thing+"　"+inputNumber+" "+from,'<p>'+to+'で 表すと 数は？</p>'+row(
        ["1000倍に なる","1000分の1に なる"].map((label,j)=>toggle("midmetric-"+i+"-"+j,label,selected===j)).join(""))+
        visual+input(d,"amount"+i,to+"で 表した 数",5));
    }).join("");
    return '<p>長さ・かさ・重さの 単位を 並べ、数の 変わり方を たしかめよう。</p>'+
      '<div class="g2-number-boards">'+rows+'</div>'+
      box("もとの たんいに キロが つくと？",options(d,toggle,"kilo",["1000倍の 大きさ","1000分の1の 大きさ"]))+
      box("もとの たんいに ミリが つくと？",options(d,toggle,"milli",["1000倍の 大きさ","1000分の1の 大きさ"]));
  }

  const formulaTokens=["□","×","＋","−","rate","offset","other"];
  const token=(q,t)=>({rate:String(q.rate),offset:String(Math.abs(q.offset)),other:String(q.rate+Math.abs(q.offset)+1)})[t]||t;
  function generalRule(q,d,{button,toggle,input}){
    const s=d.curriculum;
    const pairs='<table class="g4track-table"><thead><tr><th scope="col">□ '+q.input+
      '</th><th scope="col">△ '+q.output+'</th></tr></thead><tbody>'+
      q.counts.map((n,i)=>'<tr><th scope="row">'+n+'</th><td>'+(s.shown.includes(i)?rule(q,n):
        button("midpair-"+i,"この 組を 調べる"))+'</td></tr>').join("")+'</tbody></table>';
    const assembly='<p>いつでも 使える ように、△ ＝ の 右を 作ろう。</p>'+
      row('<strong>△ ＝</strong>'+s.expression.map((t,i)=>button("midslot-"+i,t||"・",
        'aria-label="'+(i+1)+'番目 '+(t||"空")+'" aria-pressed="'+(s.slot===i)+'"')).join(""))+
      row(formulaTokens.map((t,i)=>button("midtoken-"+i,token(q,t))).join("")+
        button("midclear","この マスを 空に する"));
    return '<p>'+q.place+'</p>'+pairs+(s.shown.length<q.counts.length?"":assembly+
      box("かける 数は 何を 表す？",options(d,toggle,"coefficient",["□が 1ふえる ときに 増える 分","最後に 足すか 引く 分","□に 入れる 数"]))+
      box("最後に "+(q.offset<0?"引く":"足す")+" 数は 何を 表す？",options(d,toggle,"constant",[
        "□が 1ふえる ときに 増える 分",q.fixed,q.input]))+
      input(d,"test","□が "+q.test+"の とき、△は いくつ？",3)+
      '<p>□と △は 何を 表す？ 作った 式が 別の 数でも 使える 理由を、表を 見ながら 話そう。</p>');
  }

  const colorBar="#2b688d",colorLine="#a14423";
  function chart(q,s){
    const base=151,top=31,px=i=>68+61*i,py=(n,max)=>base-(base-top)*n/max;
    const grid=copies(5,i=>{
      const y=py(i,4);
      return '<line x1="42" x2="278" y1="'+y+'" y2="'+y+'" stroke="#bac4cf"/>'+
        '<text x="33" y="'+(y+4)+'" text-anchor="end" fill="'+colorBar+'">'+5*i+'</text>'+
        '<text x="288" y="'+(y+4)+'" fill="'+colorLine+'">'+10*i+'</text>';
    });
    const active=s.probe, date=s.dates[active], series=s.series[active];
    const cursor=date===null?"":'<rect x="'+(px(date)-19)+'" y="'+top+'" width="38" height="'+
      (base-top)+'" fill="#e5edf4"/>';
    const bars=q.bar[2].map((n,i)=>'<rect class="fo-combo-bar" x="'+(px(i)-12)+'" y="'+py(n,20)+
      '" width="24" height="'+(base-py(n,20))+'" fill="'+colorBar+'"'+
      (date===i&&series===0?' stroke="#15334d" stroke-width="2"':"")+'/>').join("");
    const points=q.line[2].map((n,i)=>[px(i),py(n,40)]);
    return '<svg class="fo-combo-chart" viewBox="0 0 322 180" role="img" aria-label="'+q.title+'。左は 棒、右は 折れ線の 目盛り。下に データ表があります。">'+
      '<text x="32" y="16" text-anchor="end" fill="'+colorBar+'">'+q.bar[1]+'</text>'+
      '<text x="288" y="16" fill="'+colorLine+'">'+q.line[1]+'</text>'+cursor+grid+bars+
      '<polyline class="fo-combo-line" points="'+points.map(p=>p.join(",")).join(" ")+'" fill="none" stroke="'+colorLine+'" stroke-width="3"/>'+
      points.map(([x,y],i)=>'<circle cx="'+x+'" cy="'+y+'" r="'+(date===i&&series===1?7:4)+
        '" fill="#fff" stroke="'+colorLine+'" stroke-width="2"/>').join("")+
      q.days.map((day,i)=>'<text x="'+px(i)+'" y="173" text-anchor="middle">'+day+'</text>').join("")+'</svg>';
  }
  function combinedChart(q,d,{toggle,input}){
    const s=d.curriculum;
    const keys=[q.bar,q.line];
    const probes=keys.map(([label,unit],i)=>box(q.days[q.at[i]]+"の "+label,
      row(["棒を 読む","折れ線を 読む"].map((name,k)=>
        toggle("midseries-"+i+"-"+k,name,s.series[i]===k)).join(""))+
      row(q.days.map((day,k)=>toggle("middate-"+i+"-"+k,day,s.dates[i]===k)).join(""))+
      input(d,"number"+i,"読み取った 数（"+unit+"）",3))).join("");
    const [first,last]=q.trend;
    const table='<details><summary>データを 表で 読む</summary><table class="g4track-table"><thead><tr><th>曜日</th>'+
      q.days.map(day=>'<th scope="col">'+day+'</th>').join("")+'</tr></thead><tbody>'+
      keys.map(([label,unit,values])=>'<tr><th scope="row">'+label+'（'+unit+'）</th>'+
        values.map(n=>'<td>'+n+'</td>').join("")+'</tr>').join("")+'</tbody></table></details>';
    return '<p>'+q.title+'</p><p>■ 棒 '+q.bar[0]+'（左）　● 折れ線 '+q.line[0]+'（右）</p>'+
      chart(q,s)+table+probes+box(q.days[first]+"から "+q.days[last]+"へ、"+q.line[0]+"は？",
        options(d,toggle,"trend",["下がった","同じ","上がった"]));
  }

  const views={"group-product":groupProduct,"metric-pattern":metricPattern,
    "general-rule":generalRule,"combined-chart":combinedChart};
  const activity=(q,d,controls)=>views[q.kind](q,d,controls);
  function act(q,d,op,first,second){
    const s=d.curriculum,i=Number(first),k=Number(second);
    if(op==="midanswer"&&fields(q).includes(first))d.answers[first]=String(k);
    if(op==="midgroup"&&s.visited&&(i===0||i===1)){
      s.side=i;
      s.visited[i]=true;
    }
    if(op==="midmetric"&&s.direction&&i>=0&&i<3&&(k===0||k===1)){
      if(s.direction[i]!==k)delete d.answers["amount"+i];
      s.direction[i]=k;
    }
    if(op==="midpair"&&s.shown&&i>=0&&i<q.counts.length&&!s.shown.includes(i)){
      s.shown.push(i);
      if(s.shown.length===q.counts.length)return {focus:'[data-action="midslot-0"]'};
    }
    if(op==="midslot"&&s.expression&&i>=0&&i<s.expression.length)s.slot=i;
    if(op==="midtoken"&&s.expression&&formulaTokens[i]){
      s.expression[s.slot]=token(q,formulaTokens[i]);
      s.slot=Math.min(s.slot+1,s.expression.length-1);
    }
    if(op==="midclear"&&s.expression)s.expression[s.slot]=null;
    if(op==="midseries"&&s.series&&i>=0&&i<2&&(k===0||k===1)){s.series[i]=k;s.probe=i;}
    if(op==="middate"&&s.dates&&i>=0&&i<2&&q.days[k]){s.dates[i]=k;s.probe=i;}
    return {};
  }
  return {units,handled,state,correct,fields,activity,act};
})();
if(typeof module==="object")module.exports=MiddleCurriculumOperations;
