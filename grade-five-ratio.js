"use strict";

const GradeFiveRatio = (() => {
  const {texts}=typeof module!=="undefined" ? require("./grade-five-ratio-data.js") : GradeFiveRatioData;
  const isTask=item=>Object.hasOwn(texts,item.kind);
  const axis=(x,y,end)=>'<line class="g5-ratio-axis" x1="'+x+'" y1="'+y+'" x2="'+end+'" y2="'+y+'"/>';
  const tick=(x,y,style="")=>'<line class="'+style+'" x1="'+x+'" y1="'+(y-6)+'" x2="'+x+'" y2="'+(y+6)+'"/>';
  const label=(x,y,content)=>'<text x="'+x+'" y="'+y+'">'+content+'</text>';
  const dot=(x,y,style="")=>'<circle class="'+style+'" cx="'+x+'" cy="'+y+'" r="5"/>';
  const svg=(description,body,height)=>'<svg class="g5-geometry g5-ratio-svg" viewBox="0 0 290 '+height+
    '" role="img" aria-label="'+description+'">'+body+'</svg>';
  const box=(width,style)=>'<div class="g5-ratio-tape '+style+'" style="width:'+width+'%"></div>';

  // The scale and unit depend only on the two percentages given in the story.
  function comparison({p,part}) {
    let unit=100, rest=p;
    while(rest) [unit,rest]=[rest,unit%rest];
    const baseCount=100/unit, count=p/unit;
    const one=part/count;
    const value=Number.isInteger(one) ? " ＝ "+one+" cm" : "";
    return {unit,baseCount,count,
      caption:unit+"%ずつに 分けると、上は "+baseCount+"こ分、下は "+count+"こ分。",
      one:unit+"%の 長さは、"+part+(count===1?" cm。":" ÷ "+count+value+"。")};
  }

  function originalTapes(model,state) {
    const {p,part}=model;
    const {unit,caption}=comparison(model);
    const tape=(percent,style)=>{
      const cells=state.split ? percent/unit : 1;
      return '<div class="g5-ratio-tape '+style+'" style="width:'+percent*100/Math.max(p,100)+'%" aria-hidden="true">'+
        '<span></span>'.repeat(cells)+'</div>';
    };
    return '<div class="g5-ratio-tapes g5-original">'+
      '<p data-read-question>もとの 長さ　100%（□ cm）</p>'+
      '<div class="g5-origin"><b>0</b>'+tape(100,"g5-ratio-base")+'</div>'+
      '<p data-read-question>わかる 長さ　'+p+'%（'+part+' cm）</p>'+
      '<div class="g5-origin"><b>0</b>'+tape(p,"g5-ratio-part")+'</div>'+
      '<p role="status" data-read-question>'+(state.split ? caption : "左の 0を そろえたよ。")+'</p></div>';
  }

  function originalHelp(model,level) {
    const {p,part}=model;
    const {one,baseCount}=comparison(model);
    return [
      "下の "+part+" cmは "+p+"%。上の 100%は、下より "+(p>100?"短く":"長く")+"なるよ。",
      one+(baseCount===1?" この 1こ分が 100%だよ。":" 同じ 長さを "+baseCount+"こ 集めると 100%だよ。"),
      p+"%は "+p/100+"倍。□ × "+p/100+" ＝ "+part+" だから、逆に "+part+" ÷ "+p/100+" で もどすよ。",
    ][level-1];
  }

  function tapes(model,state,hint) {
    if(model.unknown==="original") return originalTapes(model,state);
    const largest=Math.max(model.base,model.unknown==="compared"?0:model.part);
    const width=n=>n/largest*100;
    const base=model.base+" cm";
    const part=model.unknown==="compared"?"□ cm":model.part+" cm";
    const isTrace=model.trace===true;
    return '<div class="g5-ratio-tapes">'+
      '<p data-read-question>もとの 量　'+base+(state.base||!isTrace?"（1＝100%）":"")+'</p>'+
      box(width(model.base),"g5-ratio-base")+
      '<p>くらべる 量　'+part+'</p>'+
      (model.unknown==="compared"?"":box(width(model.part),"g5-ratio-part"))+
      (hint>=2 && model.unknown!=="compared"?'<p>両方の テープを 左の 0から くらべます。</p>':"")+
      '</div>';
  }

  function remainingTape(model,state) {
    return '<figure class="g5-unit-tape"><figcaption>もとの リボン '+model.base+' cm（100%）</figcaption>'+
      '<div class="g5-model-track" style="--unit-width:'+model.removed+'%" aria-hidden="true">'+
      '<span class="g5-model-cut"'+(state.removed?' data-removed':'')+'></span></div>'+
      '<p class="g5-model-result" data-read-question>'+(state.removed ?
        "切った "+model.removed+"%を はずしたよ。右の 色が ついた 部分が 残り。" :
        "左の しまの 部分は 切る "+model.removed+"%。")+'</p></figure>';
  }

  function referenceTapes(model,s,interactive) {
    const max=Math.max(model.base,model.part);
    function tape(name,cm,role) {
      const tag=interactive?"button":"div";
      const active=s.reference===role;
      const attrs=interactive?' type="button" id="g5-ratio-model-base-'+role+'" data-geometry="model-base-'+role+
        '" aria-pressed="'+active+'"':"";
      const baseLabel=active&&role==="blue"?"（1＝100%）":"";
      return '<'+tag+' class="g5-reference-tape"'+attrs+' style="--ref-length:'+100*cm/max+'%">'+
        '<span class="g5-reference-label">'+name+' '+cm+' cm'+baseLabel+'</span>'+
        '<span aria-hidden="true" class="g5-reference-strip g5-reference-'+role+'"></span></'+tag+'>';
    }
    return '<figure class="g5-unit-tape g5-reference-board" data-action-cue="tap">'+
      '<figcaption>'+(interactive?"もとに する テープを おそう。":"テープの 左はしを そろえて くらべる。")+'</figcaption>'+
      tape("青",model.base,"blue")+tape("緑",model.part,"green")+
      (s.reference==="green"?'<p class="g5-model-result">文では 青を もとに します。青の テープを おそう。</p>':
        s.reference==="blue"?'<p class="g5-model-result">青の 右はしが 1＝100%。その 長さを もとに 緑を くらべる。</p>':"")+'</figure>';
  }

  function percentGrid(model,s,interactive) {
    const grids=Array.from({length:model.sheets},(_,sheet)=>{
      const base=sheet*100, cells=Array.from({length:100},(_,i)=>{
        const n=base+i+1;
        return '<i'+(interactive?' data-geometry="model-percent-cell-'+n+'"':"")+
          (n<=(s.cells||0)?' data-filled':"")+'></i>';
      }).join("");
      return '<div><p>'+ (sheet+1)+'枚目（100ます）</p><div class="g5-percent-grid" aria-hidden="true">'+cells+'</div></div>';
    }).join("");
    const filled=s.cells||0;
    const quantity=model.kind==="percent-portion";
    const caption=quantity?model.base+" cmが 100%。1ますは "+model.base/100+" cm（1%）。":
      "100ますが 1。1ますは 0.01（1%）。";
    return '<figure class="g5-unit-tape g5-percent-model" data-action-cue="tap">'+
      '<figcaption>'+caption+
      (interactive?"左上から 色を ぬる 最後の ますを おそう。":"")+'</figcaption>'+grids+
      (quantity?'<p class="g5-model-result" role="status">ぬった ます '+filled+'こ（'+filled+'%）</p>':
        filled?'<p class="visually-hidden">色を ぬった ます：'+filled+'</p>':"")+'</figure>';
  }

  function previewControls(item,s,button) {
    const kind=item.model?.kind;
    if(kind==="tapes" && item.model.unknown==="original") {
      return button("ratio-model-compare",s.split ? "区切りを 消す" : "2本を "+comparison(item.model).unit+"%ずつに 分ける",
        ' data-geometry="model-compare" aria-pressed="'+Boolean(s.split)+'"');
    }
    if(kind==="percent-grid" || kind==="percent-portion") {
      const count=s.cells||0, limit=item.model.sheets*100;
      const split=kind==="percent-portion" ? button("ratio-model-portion-split",
        s.split?"分ける 前に もどす":"もとの 量を 100等分する",
        ' data-geometry="model-portion-split" aria-pressed="'+Boolean(s.split)+'"'):"";
      return split+(kind==="percent-portion"&&!s.split?"": '<div class="written-tools">'+[[10,"10ます ぬる"],[1,"1ます ぬる"],[-1,"1ます けす"],[-10,"10ます けす"]].map(([delta,label])=>
        button("ratio-model-percent-step-"+delta,label,' data-geometry="model-percent-step-'+delta+'"'+
          (delta>0&&count===limit || delta<0&&count===0?" disabled":""))).join("")+'</div>');
    }
    if(item.model?.kind!=="remaining-tape") return "";
    return '<div class="written-tools">'+button("ratio-model-remove",s.removed?"切る 前に もどす":"切った 部分を はずす",
      ' data-geometry="model-remove" aria-pressed="'+Boolean(s.removed)+'"')+'</div>';
  }

  function roles(model,hint) {
    const max=Math.max(model.older,model.newer);
    return '<div class="g5-ratio-tapes"><p>前回　'+model.older+'本</p>'+box(model.older/max*100,"g5-ratio-part")+
      '<p>今回　'+model.newer+'本</p>'+box(model.newer/max*100,"g5-ratio-part")+
      (hint>=2?'<p>文で「もとに」と いっている 回の 右端を 1に します。</p>':"")+'</div>';
  }

  const ratioX=value=>34+value*144;
  function ratioLine(model,state,hint,interactive=false) {
    const x=ratioX;
    const baseX=x(1), comparedX=x(model.p/100), end=x(1.5);
    const available=[0,.5,1,1.5];
    const description = "上の テープは "+model.part+" cm。下の 割合の 数直線で 1は "+model.base+" cmの 位置です。";
    return svg(description+(hint?"1と 100%は 同じ 位置です。":""),
      label(baseX,21,model.base+" cmが 1")+
      '<line class="g5-ratio-line-part" x1="'+x(0)+'" y1="49" x2="'+comparedX+'" y2="49"/>'+
      (hint>=2?'<line class="geo-guide" x1="'+baseX+'" y1="29" x2="'+baseX+'" y2="88"/>':"")+
      axis(x(0),93,end)+model.ticks.map(value=>tick(x(value),93)).join("")+
      available.map(value=>label(x(value),112,value)).join("")+
      (hint || model.direct ? label(baseX,132,"100%") : "")+
      (state.pick===undefined?"":(model.direct?
        '<line class="geo-guide" x1="'+x(state.pick)+'" y1="55" x2="'+x(state.pick)+'" y2="88"/>':"")+
        dot(x(state.pick),93,"geo-move-point"))+
      (interactive&&model.direct?'<rect data-ratio-axis x="24" y="69" width="236" height="52" fill="transparent" aria-hidden="true"/>':""),
      hint||model.direct?144:129);
  }

  function fractionLine(model,state,hint) {
    const limit=model.ticks.at(-1);
    const x=i=>21+i/limit*248;
    const major=model.ticks.filter(i=>i%model.d===0);
    const selected=model.trace?state.steps:state.pick;
    const highlight=hint>=2||model.trace;
    return svg("0から "+limit/model.d+"までの 数直線。1を "+model.d+"つに 等分。"+
      (selected===undefined?"":"0から "+selected+"区切り目に 点。"),
      axis(x(0),66,x(limit))+
      model.ticks.map(i=>tick(x(i),66,i%model.d===0?"g5-ratio-major":"")).join("")+
      major.map(i=>label(x(i),89,i/model.d)).join("")+
      (highlight?line(x(0),x(1),39,"g5-ratio-explain")+label((x(0)+x(1))/2,25,"1/"+model.d):"")+
      (selected===undefined?"":dot(x(selected),66,"geo-move-point")),111);
  }

  function quotient(model,hint) {
    if (hint<2) return "";
    const count=Math.min(model.denominator,14);
    return '<div class="g5-ratio-notes"><p>全部の 量　'+model.numerator+' L</p><p>'+
      model.denominator+'人に 同じ 量ずつ 分ける</p><div class="g5-ratio-divide" aria-hidden="true">'+
      "<span></span>".repeat(count)+'</div><p>わる 数は 下の 欄（分母）へ。</p></div>';
  }

  function notation(model,hint) {
    if (hint<2) return "";
    if (model.kind==="integer-fraction") {
      return '<div class="g5-ratio-notes"><p>1つぶんには '+model.divisor+'区切り。'+
        model.integer+'つぶんの 区切りを まとめて 数えよう。</p></div>';
    }
    if (model.kind==="compare") {
      return '<div class="g5-ratio-notes"><p>左は '+(model.n*100)+' / '+(model.d*100)+
        '、右は '+(model.decimal100*model.d)+' / '+(model.d*100)+'。</p><p>分母を そろえ、分子を くらべよう。</p></div>';
    }
    return '<div class="g5-ratio-notes"><p>'+(model.fromFraction?"分子を 分母で わると、小数の 値になります。":
      "小数の けたを 見て、10や100の 分母で 表してみよう。")+'</p></div>';
  }

  function line(a,b,y,style) {
    return '<line class="'+style+'" x1="'+a+'" y1="'+y+'" x2="'+b+'" y2="'+y+'"/>';
  }

  function draw(model,state,hint,interactive=false) {
    switch(model.kind) {
      case "tapes":return tapes(model,state,hint);
      case "remaining-tape":return remainingTape(model,state);
      case "reference-tapes":return referenceTapes(model,state,interactive);
      case "percent-grid":return percentGrid(model,state,interactive);
      case "percent-portion":return state.split ? percentGrid(model,state,interactive) :
        '<figure class="g5-unit-tape"><figcaption>もとの 量 '+model.base+' cm（100%）</figcaption>'+
        '<div class="g5-model-track" aria-hidden="true"></div></figure>';
      case "roles":return roles(model,hint);
      case "ratio-line":return ratioLine(model,state,hint,interactive);
      case "fraction-line":return fractionLine(model,state,hint);
      case "quotient":return quotient(model,hint);
      default:return notation(model,hint);
    }
  }

  function controls(item,s,button) {
    const tool=(id,text,attrs="")=>button("ratio-"+id,text,' data-geometry="'+id+'"'+attrs);
    const check=attrs=>button("check","たしかめる",attrs,"primary");
    if (item.control==="base-trace") {
      return '<div class="written-tools">'+tool("set-base",s.base?"1に 合わせた":"全体を 1に 合わせる",
        s.base?" disabled":"")+check(s.base?"":" disabled")+"</div>";
    }
    if (item.control==="fraction-trace") {
      const completed=(s.steps||0)>=item.answer;
      return '<div class="written-tools">'+tool("trace-step","1区切り 進む",completed?" disabled":"")+
        tool("trace-back","1区切り もどす",s.steps?"":" disabled")+check(completed?"":" disabled")+'</div>';
    }
    if (item.control==="ratio-line" || item.control==="fraction-line") {
      const ratio=item.control==="ratio-line";
      const marks=item.model.ticks.map((value,i)=>tool("mark-"+i,ratio?value+"":value+"区切り",
        (ratio?' data-guide-role="choice"':'')+' aria-pressed="'+(s.pick===value)+'"')).join("");
      const choice=ratio&&item.model.direct?'<p class="g5-ratio-keys" data-action-cue="tap">下の 数の ボタンでも えらべます。'+
        (s.pick===undefined?"":' <output>いま 選んだ 目盛 '+s.pick+'</output>')+'</p>':"";
      return choice+'<div class="g5-ratio-marks">'+marks+'</div><div class="written-tools">'+check(s.pick===undefined?" disabled":"")+'</div>';
    }
    return "";
  }

  function axisChoice(model,axis,event) {
    const figure=axis.ownerSVGElement, matrix=figure.getScreenCTM();
    if(!matrix) return -1;
    const point=figure.createSVGPoint();
    point.x=event.clientX;
    point.y=event.clientY;
    const x=point.matrixTransform(matrix.inverse()).x;
    return model.ticks.reduce((best,value,i)=>
      Math.abs(ratioX(value)-x)<Math.abs(ratioX(model.ticks[best])-x)?i:best,0);
  }

  function act(state,action,model) {
    if(model?.unknown==="original" && action==="model-compare") return {...state,split:!state.split};
    if(model?.kind==="reference-tapes" && (action==="model-base-blue" || action==="model-base-green")) {
      const role=action.slice("model-base-".length);
      return {...state,reference:state.reference===role?null:role,mistake:role==="green"};
    }
    if(model?.kind==="percent-portion" && action==="model-portion-split") {
      return {...state,split:!state.split,cells:0};
    }
    if(model?.kind==="percent-grid" || model?.kind==="percent-portion" && state.split) {
      const cell=action.match(/^model-percent-cell-(\d+)$/), step=action.match(/^model-percent-step-(-?\d+)$/);
      if(cell || step) {
        const before=state.cells||0;
        const next=cell ? (+cell[1]===before?before-1:+cell[1]) : before+Number(step[1]);
        return {...state,cells:Math.max(0,Math.min(model.sheets*100,next))};
      }
    }
    if (action==="model-remove" && model.kind==="remaining-tape") return {...state,removed:!state.removed};
    if (action==="set-base") return {...state,base:true};
    if (action==="trace-step") return {...state,steps:Math.min(model.n,(state.steps||0)+1)};
    if (action==="trace-back") return {...state,steps:Math.max(0,(state.steps||0)-1)};
    if (action.startsWith("mark-")) return {...state,pick:model.ticks[Number(action.slice(5))]};
    return state;
  }

  function check(item,s) {
    switch(item.control) {
      case "base-trace":return s.base===true;
      case "fraction-trace":return s.steps===item.answer;
      case "ratio-line":
      case "fraction-line":return s.pick===item.answer;
      default:return false;
    }
  }

  const warnings={
    "ratio-base":"もとに するのは どちらか、文に もどって 見よう。",
    "ratio-line":"1の 位置と テープの 右はしを くらべよう。",
    rate:"くらべる 量と もとの 量の、わる 順を 見よう。",
    "percent-convert":"1と 100%は 同じ 大きさ。答えの 表し方を 見よう。",
    compared:"もとの 量は 分かっています。割合は 小数で かけよう。",
    original:"分かる長さは 何%ぶんかな。1に 当たる 長さへ もどそう。",
    remaining:"聞かれたのは 減った 長さか、残った 長さかを 見よう。",
    "fraction-line":"1を いくつに 分けたかと、0から いくつ 進むかを 見よう。",
    "division-fraction":"わられる 数は 上、わる 数は 下。分数で 書こう。",
    "integer-fraction":"分母だけ 区切って 1。整数ぶんの 区切りを 数えよう。",
    "fraction-decimal":"分子を 分母で わろう。小数点の 位置も たしかめよう。",
    "decimal-fraction":"小数の けたを 数え、同じ 大きさの 分数に しよう。",
    "fraction-compare":"丸める前の 値を、同じ 分母で くらべよう。",
  };
  return {draw,controls,originalHelp,previewControls,axisChoice,act,check,warnings,isTask};
})();
if (typeof module!=="undefined") module.exports=GradeFiveRatio;
