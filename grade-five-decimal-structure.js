"use strict";

const GradeFiveDecimalStructure = (() => {
  const data=typeof module!=="undefined"?require("./grade-five-decimal-structure-data.js"):GradeFiveDecimalStructureData;
  const isTask=item=>Object.hasOwn(data.hints,item.kind);
  const compact={3:"千",2:"百",1:"十",0:"一",[-1]:"1/10",[-2]:"1/100",[-3]:"1/1000",[-4]:"1/1万",[-5]:"1/10万",4:"万",5:"10万"};

  function table(first,second,highlight) {
    const rowDigits=[first,second].filter(Boolean).map(data.digits);
    const powers=rowDigits.flat().map(token=>token.power);
    const left=Math.max(1,...powers), right=Math.min(-2,...powers);
    const cols=Array.from({length:left-right+1},(_,i)=>left-i);
    const mark=p=>p===0?' class="g5-dp-origin"':"";
    const cell=(p,digits,row)=>{
      const a=digits.find(token=>token.power===p);
      const emph=p===(Array.isArray(highlight)?highlight[row]:highlight)?' data-place-highlight="true"':"";
      return '<td'+mark(p)+emph+'>'+(a?.digit??"")+"</td>";
    };
    return '<div class="g5-dp-scroll"><table class="g5-dp-table"><thead><tr><th scope="col">位</th>'+
      cols.map(p=>'<th scope="col"'+mark(p)+' aria-label="'+data.names[p]+'の位">'+compact[p]+'</th>').join("")+
      '</tr></thead><tbody>'+rowDigits.map((row,i)=>'<tr><th scope="row">'+(i?"下":"上")+'</th>'+
      cols.map(p=>cell(p,row,i)).join("")+'</tr>').join("")+'</tbody></table></div>';
  }

  function decimal(m,s,level) {
    if(m.kind==="decimal-move") {
      const moved=s.shift||0;
      const value=data.valueAt(m.source,moved);
      // Follow one significant digit through the child's own move, including a wrong one.
      // The model's target shift is deliberately not consulted here.
      const first=data.digits(m.source).find(t=>t.digit!=="0");
      const tracked=moved&&first?[first.power,first.power+moved]:undefined;
      const motion=moved?"数字を "+(moved>0?"左":"右")+"へ "+Math.abs(moved)+"つ。 ":"";
      return '<div class="g5-dp-work"><p>上：元の数　下：動かした数</p>'+table(m.source,value,tracked)+
        '<p aria-live="polite">'+motion+'いまの数　'+value+'</p>'+
        (level>=2?'<p>小数点は、一の位と 1/10の位の間から 動かないよ。</p>':"")+'</div>';
    }
    if(level<2) return "";
    if(m.kind==="decimal-build") return '<div class="g5-dp-work"><p>別の例</p>'+table("9.01",null,-1)+'</div>';
    if(m.kind==="decimal-scale") { const example=m.source==="4.6"?"5.7":"4.6"; return '<div class="g5-dp-work"><p>別の例</p>'+table(example,data.valueAt(example,m.shift<0?-1:1))+'</div>'; }
    return '<div class="g5-dp-work">'+table(m.source,m.other,m.highlight)+'</div>';
  }

  function multiplication(m,s,level) {
    const a=s.a||0, b=s.b||0, back=s.back||0;
    if(m.kind==="mul-build") {
      const done=a===m.da&&b===m.db;
      const enlarged=data.valueAt(m.a,a)+" × "+data.valueAt(m.b,b);
      return '<div class="g5-dp-work"><p class="g5-dp-display" aria-live="polite">'+enlarged+'</p>'+
        '<p>左を '+10**a+'倍、右を '+10**b+'倍</p>'+
        (done?'<p>整数にした積　'+m.x*m.y+'</p><p>戻した積　'+data.valueAt(String(m.x*m.y),-back)+
          '（右へ '+back+'位）</p>':"")+
        (level>=2?'<p>左の位と右の位を合わせて、積の位を戻そう。</p>':"")+'</div>';
    }
    if(level<2) return "";
    if(m.kind==="mul-partial") {
      return '<div class="g5-dp-work"><p>別の例　23 × 14</p><table class="g5-dp-table"><tbody>'+
        '<tr><th scope="row">一の位の4</th><td>23 × 4</td><td>92</td></tr>'+
        '<tr><th scope="row">十の位の1</th><td>23 × 10</td><td>230</td></tr></tbody></table></div>';
    }
    return '<div class="g5-dp-work"><p>左は '+m.da+'けた、右は '+m.db+'けた。</p>'+
      '<p>二つの けた数を合わせて、整数の積の位を戻すよ。</p></div>';
  }

  function draw(model,s,level) {
    return model.kind.startsWith("mul-")?multiplication(model,s,level):decimal(model,s,level);
  }
  function controls(item,s,button) {
    const m=item.model;
    // Either direction can be chosen after the guided example. The first
    // enabled button is not a recommendation to move left.
    const tool=(key,label,off)=>button("dp-"+key,label,' data-geometry="'+key+'"'+
      (item.control==="decimal-move"&&!item.guided&&key.startsWith("move-")?' data-guide="choice"':"")+
      (off?" disabled":""));
    const check=ready=>button("check","たしかめる",ready?"":" disabled","primary");
    if(item.control==="decimal-move") {
      const shift=s.shift||0;
      return '<div class="written-tools">'+tool("move-left","左へ 1位",shift>=3||item.guided&&shift>=m.shift)+
        tool("move-right","右へ 1位",shift<=-3||item.guided)+
        tool("reset","もとの位に 戻す",shift===0)+check(shift!==0)+'</div>';
    }
    if(item.control==="mul-build") {
      const a=s.a||0, b=s.b||0, back=s.back||0;
      return '<div class="written-tools">'+tool("grow-a","左の数を10倍",a>=m.da)+
        tool("grow-b","右の数を10倍",b>=m.db||item.guided&&a<m.da)+
        tool("restore","積の位を一つ戻す",a!==m.da||b!==m.db||back>=m.da+m.db)+
        tool("reset","やり直す",a+b+back===0)+check(a===m.da&&b===m.db&&back>0&&(!item.guided||back===m.da+m.db))+'</div>';
    }
    return "";
  }

  function act(s,action,m) {
    if(action==="reset") return {};
    const shift=s.shift||0;
    switch(action) {
      case "move-left":return {...s,shift:Math.min(3,shift+1)};
      case "move-right":return {...s,shift:Math.max(-3,shift-1)};
      case "grow-a":return {...s,a:Math.min(m.da,(s.a||0)+1)};
      case "grow-b":return {...s,b:Math.min(m.db,(s.b||0)+1)};
      case "restore":return {...s,back:Math.min(m.da+m.db,(s.back||0)+1)};
      default:return s;
    }
  }
  function check(item,s) {
    if(item.control==="decimal-move") return item.model.shift===s.shift;
    const {da,db}=item.model;
    return s.a===da&&s.b===db&&s.back===da+db;
  }

  const warnings={
    "decimal-move":"10倍では上の位へ、1/10では下の位へ数字を動かすよ。",
    "decimal-build":"間にある0は、右の数字の位を保つ役目だよ。",
    "mul-build":"左と右を何けたずつ広げたかを足して、積の位を戻そう。",
    "mul-partial":"十の位でかけるときは、右の数字を何十として考えよう。",
  };
  return {isTask,draw,controls,act,check,warnings};
})();
if(typeof module!=="undefined") module.exports=GradeFiveDecimalStructure;
