"use strict";

const GradeFiveDivisionFraction = (() => {
  const data=typeof module!=="undefined"?require("./grade-five-division-fraction-data.js"):GradeFiveDivisionFractionData;
  const decimal=typeof module!=="undefined"?require("./grade-five-decimal-structure-data.js"):GradeFiveDecimalStructureData;
  const ratio=typeof module!=="undefined"?require("./grade-five-ratio-data.js"):GradeFiveRatioData;
  const isTask=item=>Object.hasOwn(data.hints,item.kind);
  const wrap=body=>'<div class="g5-df-board">'+body+'</div>';

  function strips(n,d,label,mark=()=> "") {
    return '<div class="g5-df-stripe"><span>'+label+'</span><div class="g5-df-tape" style="--piece-count:'+d+'" aria-hidden="true">'+
      Array.from({length:d},(_,i)=>'<i class="'+(i<n?"filled":"")+mark(i)+'"></i>').join("")+'</div></div>';
  }
  // Match the portfolio's equal-width tapes: regroup the pieces while keeping the painted length.
  function reductionTape(n,d,group=0) {
    const totalLeft=group ? d%group : 0;
    const paintedLeft=group ? n%group : 0;
    const canGroup=group && !totalLeft && !paintedLeft;
    const message=!group ? "左から 同じ数ずつ まとめよう。" :
      totalLeft ? "全部の 帯の 右はしに "+totalLeft+"こ 余るよ。別の 数を ためそう。" :
      paintedLeft ? "色の はしで "+paintedLeft+"こ 余るよ。別の 数を ためそう。" :
      "色の ある 組は "+n/group+"つ。全部の 組は "+d/group+"つ。色の はしは 同じ ばしょ。";
    return '<div class="g5-df-reduction"><p data-read-question>全部 '+d+'こ。色の ある 小片は '+n+'こ。</p>'+
      strips(n,d,"もとの 帯")+(canGroup ? strips(n/group,d/group,group+"こずつ まとめた 帯") : "")+
      '<p role="status" data-read-question>'+message+'</p></div>';
  }

  function reductionExample(step,button) {
    const shown=step===1;
    return '<h3 id="g5-prompt" tabindex="-1">お手本　8/12 を 約分する</h3>'+
      reductionTape(8,12,shown ? 4 : 0)+
      '<div class="written-tools">'+
      (shown ? button("reduce-start","れんしゅうへ","","primary") :
        button("reduce-example","4こずつ まとめる",' data-geometry="model-reduce-example"',"primary")+
        button("reduce-start","お手本を とばす"))+'</div>';
  }

  function reductionPractice(model,state,button) {
    const group=state.reduceGroup || 0;
    return reductionTape(model.n,model.d,group)+
      '<div class="written-tools" role="group" aria-label="小片を まとめる">'+
      [2,3,4].map(n=>button("reduce-"+n,n+"こずつ まとめる",
        ' data-geometry="model-reduce-'+n+'" aria-pressed="'+(group===n)+'"')).join("")+
      (group ? button("reduce-reset","ばらばらに 戻す",' data-geometry="model-reduce-reset"') : "")+'</div>';
  }

  function commonTapes(m,s) {
    const a=s.commonA||1, b=s.commonB||1;
    const top=m.d*a, bottom=m.e*b;
    const message=top!==bottom ? "上は "+top+"区切り。下は "+bottom+"区切り。少ない方を、もう一度 分けよう。" :
      top===m.common ? "両方が "+top+"区切りに そろったね。少ない数から 進めると、最初に そろうのは ここ。" :
      "両方とも "+top+"区切りで そろうね。もっと 少ない 区切りでも そろうよ。";
    return '<div class="g5-df-reduction g5-df-common"><p>どちらも 左はしから 右はしまでが 1。</p>'+
      strips(m.n*a,top,"上の 帯　"+data.fmt([m.n,m.d])+"　→　"+top+"区切り")+
      strips(m.p*b,bottom,"下の 帯　"+data.fmt([m.p,m.e])+"　→　"+bottom+"区切り")+
      '<p role="status" data-read-question>'+message+'</p></div>';
  }

  const commonSample={d:2,e:3,n:1,p:1,common:6};
  function commonExample(s,button) {
    const finished=s.commonA===3 && s.commonB===2;
    return '<h3 id="g5-prompt" tabindex="-1">お手本　1/2 と 1/3 の 区切りを そろえる</h3>'+
      commonTapes(commonSample,s)+'<div class="written-tools">'+
      (finished ? button("common-start","れんしゅうへ","","primary") :
        button("common-example","少ない方を もう一度 分ける",' data-geometry="model-common-example"',"primary")+
        button("common-start","お手本を とばす"))+'</div>';
  }

  function commonPractice(m,s,button) {
    const a=s.commonA||1, b=s.commonB||1;
    const tool=(side,caption,n,count)=>button("common-"+side,caption+"を ＋"+n+"区切り",
      ' data-geometry="model-common-'+side+'"'+(count>=2*m.common?" disabled":""));
    return commonTapes(m,s)+'<div class="written-tools" role="group" aria-label="帯を 分ける">'+
      tool("a","上",m.d,a*m.d)+tool("b","下",m.e,b*m.e)+
      (a+b>2 ? button("common-reset","はじめの 区切りに 戻す",' data-geometry="model-common-reset"') : "")+'</div>';
  }

  const arithmeticSamples={
    "frac-add":{kind:"frac-add",n:1,d:2,p:1,e:7,common:14},
    "frac-sub":{kind:"frac-sub",n:3,d:4,p:1,e:6,common:12},
    "frac-mixed":{kind:"frac-mixed",whole:1,subtract:true,n:1,d:2,p:2,e:3,common:6},
  };

  const isSubtraction=m=>m.kind==="frac-sub" || m.subtract;
  const leftNumerator=m=>(m.whole||0)*m.d+m.n;

  function arithmeticResult(first,second,common,subtract) {
    const total=subtract ? first-second : first+second;
    // Keep a fully removed whole visible in a subtraction.
    const rows=Math.max(1,Math.ceil((subtract ? first : total)/common));
    return '<div class="g5-df-arithmetic-result" aria-label="計算した 帯">'+
      Array.from({length:rows},(_,row)=>{
        const start=row*common;
        const painted=Math.max(0,Math.min(common,total-start));
        const label=rows>1 ? "答えの 帯 "+(row+1)+"本目" : "答えの 帯";
        return strips(painted,common,label,i=>{
          const cell=start+i;
          if(subtract) return total<=cell && cell<first ? " g5-df-removed" : "";
          return first<=cell && cell<total ? " g5-df-added" : "";
        });
      }).join("")+'</div>'+
      '<p role="status" data-read-question>'+first+(subtract?" − ":" ＋ ")+second+" ＝ "+total+
      "こ。1こ分の 大きさは 1/"+common+"の まま。</p>";
  }

  function arithmeticTapes(m,s,button,example=false) {
    const subtract=isSubtraction(m);
    const c=m.common;
    const n=leftNumerator(m);
    if(m.whole && !s.arithmeticConverted) return '<div class="g5-df-reduction g5-df-arithmetic g5-df-mixed">'+
      Array.from({length:m.whole},(_,i)=>strips(1,1,(i+1)+"本目の 1")).join("")+
      strips(m.n,m.d,"上の 帯の はんぱ　"+data.fmt([m.n,m.d]))+
      strips(m.p,m.e,"下の 帯　"+data.fmt([m.p,m.e]))+
      button("arithmetic-convert","1の 帯も "+m.d+"等分する",' data-geometry="model-arithmetic-convert"',"primary")+'</div>';
    const first=n*(c/m.d), second=m.p*(c/m.e);
    const left=s.arithmeticLeft || m.d===c, right=s.arithmeticRight || m.e===c;
    const ready=left && right;
    const applied=s.arithmeticApplied===true;
    const tape=(side,numerator,d,aligned,label)=>{
      const pieces=aligned?numerator*c/d:numerator, partitions=aligned?c:d;
      const rows=Math.max(1,Math.ceil(pieces/partitions));
      return '<div class="g5-df-arithmetic-operand">'+
        '<p data-read-question>'+label+"　"+data.fmt([numerator,d])+
        (aligned && d!==c?"　→　"+data.fmt([pieces,c]):"")+'</p>'+
        Array.from({length:rows},(_,row)=>strips(Math.min(partitions,pieces-row*partitions),
          partitions,rows>1?(row+1)+"本目":"")).join("")+
        (aligned?"":button("arithmetic-"+side,label+"を "+c+"等分する",
          ' data-geometry="model-arithmetic-'+side+'"'))+'</div>';
    };
    const out=applied ? arithmeticResult(first,second,c,subtract) :
      ready ? button("arithmetic-apply",subtract ? "下の 帯の 色の 分を、上から 取る" : "下の 帯の 色の 分を、上に つなぐ",
        ' data-geometry="model-arithmetic-apply"',"primary") :
        '<p>2本とも 同じ '+c+'等分に してから '+(subtract?"取ろう。":"つなごう。")+'</p>';
    return '<div class="g5-df-reduction g5-df-arithmetic"><p>帯1本の 長さは どちらも 1。</p>'+
      (m.whole?'<p data-read-question>1の 帯も 分けると、上は 1/'+m.d+'が '+n+'こ。</p>':"")+
      tape("left",n,m.d,left,"上の 帯")+tape("right",m.p,m.e,right,"下の 帯")+out+
      (!example && (s.arithmeticConverted||s.arithmeticLeft||s.arithmeticRight||applied) ?
        button("arithmetic-reset","はじめの 帯に 戻す",' data-geometry="model-arithmetic-reset"') : "")+'</div>';
  }

  function arithmeticExampleTitle(kind) {
    const m=arithmeticSamples[kind];
    return "お手本　"+(m.whole?m.whole+" と ":"")+data.fmt([m.n,m.d])+
      (isSubtraction(m)?" − ":" ＋ ")+data.fmt([m.p,m.e]);
  }

  function arithmeticExample(kind,s,button) {
    return '<h3 id="g5-prompt" tabindex="-1">'+arithmeticExampleTitle(kind)+'</h3>'+
      arithmeticTapes(arithmeticSamples[kind],s,button,true)+button("arithmetic-start",
        s.arithmeticApplied?"れんしゅうへ":"お手本を とばす","",s.arithmeticApplied?"primary":"quiet-button");
  }

  function equivalent(m,s,level) {
    if(m.kind==="frac-result") return wrap(Array.from({length:Math.ceil(m.n/m.d)},(_,i)=>
      strips(Math.min(m.d,m.n-i*m.d),m.d,i===0 ? "同じ 幅の 小片" : "次の 1の 帯")).join(""));
    if(m.kind==="frac-split") {
      const factor=s.factor||1;
      return wrap(strips(m.n,m.d,"元の帯 "+data.fmt([m.n,m.d]))+
        strips(m.n*factor,m.d*factor,"分けた帯 "+data.fmt([m.n*factor,m.d*factor]))+
        '<p aria-live="polite">'+(factor===1?"まだ分けていないよ。":"一つの区切りを "+factor+"つに分けたよ。")+'</p>'+
        (level>=2?'<p>色の長さは、上の帯も下の帯も同じだよ。</p>':""));
    }
    if(level<2) return "";
    if(m.kind==="frac-reduce") return wrap(strips(8,12,"別の例 8/12")+strips(2,3,"まとめた例 2/3"));
    const tip=m.kind==="frac-common"?"二つの分母のどちらでもわり切れる数を、小さいほうから探そう。":
      "一つの帯を "+m.common+"等分すれば、同じ大きさの区切りになるよ。";
    return wrap(strips(m.n,m.d,data.fmt([m.n,m.d]))+strips(m.p,m.e,data.fmt([m.p,m.e]))+
      (level>=3?"<p>"+tip+"</p>":""));
  }

  function scale(m,s,level) {
    const a=s.a||0,b=s.b||0;
    const row=(label,source,shift)=>'<tr><th scope="row">'+label+'</th><td>'+source+'</td>'+
      '<td class="g5-df-live-number">'+decimal.valueAt(source,shift)+'</td><td>'+10**shift+'倍</td></tr>';
    const divisor=decimal.valueAt(m.b,b);
    const whole=!divisor.includes(".");
    const status=a!==b?"二つの 倍率が ちがうよ。":b>m.shift?"整数に なった 位を 通りすぎたよ。":
      whole?"わる数が 整数に なったよ。":"二つとも 同じ 倍率。";
    const guide=level>=2&&typeof GradeFiveDecimalStructure!=="undefined"?
      '<p>わる数の 位を 見よう。</p>'+
      GradeFiveDecimalStructure.draw({kind:"decimal-move",source:m.b},{shift:b},level):"";
    return wrap('<table class="g5-df-scale-table"><thead><tr><th scope="col">数</th><th scope="col">もと</th>'+
      '<th scope="col">いま</th><th scope="col">何倍</th></tr></thead><tbody>'+
      row("わられる数",m.a,a)+row("わる数",m.b,b)+'</tbody></table>'+
      '<p role="status">'+status+'</p>'+guide);
  }

  function comparison(m) {
    if(Number(m.a)===0) return wrap('<p>はじめの 量は 0。わる数が 変わっても、分ける 量は 0の まま。</p>');
    const divisor=Number(m.b);
    if(m.example) {
      const total=Number(m.a), count=total/divisor;
      return wrap(strips(total,total,"1ずつ分けると "+total+"つ")+
        strips(count,count,m.b+"ずつ分けると "+count+"つ"));
    }
    const px=n=>12+n*104;
    const title='同じ 左はしから、1 と '+m.b+' の 長さを くらべる 図';
    const bar=(n,y,color)=>'<rect x="12" y="'+y+'" height="13" width="'+n*104+
      '" rx="2" fill="'+color+'" stroke="#23446c"/>';
    return wrap('<svg class="g5-df-compare" viewBox="0 0 '+Math.max(232,px(Math.max(1,divisor))+10)+' 83" role="img" aria-label="'+title+'">'+
      bar(1,9,"#eef4fb")+bar(divisor,49,"#bbdeef")+
      '<line x1="'+px(1)+'" x2="'+px(1)+'" y1="7" y2="65" stroke="#23446c" stroke-dasharray="3 2"/>'+
      '<text x="12" y="37">1ずつ 分ける</text><text x="12" y="79">'+m.b+'ずつ 分ける</text></svg>'+
      '<p>同じ 量を 分けるとき、どちらが 多く 入るかな？</p>');
  }

  function scaleFeedback(item,s) {
    const a=s.a||0,b=s.b||0;
    if(a!==b) return "わられる数と わる数の「何倍」を そろえよう。";
    return b<item.model.shift?"わる数に まだ 小数点が あるよ。二つを あと 一つずつ 動かそう。":
      "はじめて 整数に なった 位を 通りすぎたよ。「もとに 戻す」から やり直そう。";
  }

  function choiceFeedback(item,selected) {
    if(item.kind==="div-equivalent" && item.model) {
      const [a,b]=selected.split(" ÷ ");
      const unchanged=a===item.model.a?"わられる数":b===item.model.b?"わる数":"";
      if(unchanged) return unchanged+"が 元の まま。二つとも 同じ 倍に なっているかな？";
    }
    if(item.kind==="div-compare" && item.model) {
      if(Number(item.model.a)===0) return "はじめに 分ける 量は 0だよ。";
      return "1ずつ 分ける ときと、"+item.model.b+"ずつ 分ける ときを くらべよう。";
    }
    return "";
  }
  const columnControl=item=>["div-column","div-zero"].includes(item.control);

  const quotientEntry=(label)=>'<input id="g5-df-value" class="g5-df-cell-entry" form="g5-df-digit-form" type="text" '+
    'inputmode="numeric" autocomplete="off" maxlength="2" placeholder="□" aria-label="'+label+'">';
  const digitControl=item=>columnControl(item)||item.control==="div-trial";
  const digitForm=label=>'<form id="g5-df-digit-form" class="written-tools"><button type="submit" class="primary">'+label+'</button></form>';
  function paper(m,s,level,interactive) {
    const index=s.step||0, now=m.steps[index], prior=m.steps[index-1];
    const point=m.transformed.split(".")[0].length;
    const pointTask=m.kind==="div-zero";
    const choosingPoint=pointTask && !s.point && interactive;
    const chosenPoint=pointTask ? s.point : true;
    const digits=[...m.transformed.replace(".","")];
    const count=Math.max(digits.length,(now??prior)?.column+1||0);
    const completed=Object.fromEntries(m.steps.slice(0,index).map(step=>[step.column,step.digit]));
    const mark='<b class="g5-df-point" aria-hidden="true">.</b>';
    const cell=(label,inner="")=>'<span'+label+'>'+inner+'</span>';
    const row=draw=>Array.from({length:count},(_,i)=>draw(i)).join("");
    const quotient=row(i=>{
      const dot=chosenPoint && i+1===point ? mark : "";
      if(choosingPoint) {
        return cell("",'<button type="button" id="g5-df-point-'+(i+1)+'" data-geometry="point-'+(i+1)+
          '" aria-label="左から '+(i+1)+'けた目の 右に 小数点を 置く">・</button>');
      }
      if(now?.column===i && !choosingPoint) {
        const entry=interactive ? quotientEntry("商の "+(index+1)+"けた目") : "□";
        return cell(" data-current-digit",entry+dot);
      }
      return cell("",(completed[i]??"")+dot);
    });
    const dividend=row(i=>cell((i+1===point && level>=2?' data-point-guide':'')+
      (i===now?.column?' data-current-digit':''),(digits[i]??"0")+(i+1===point?mark:"")));
    const priorRows=prior ? [[m.divisor*prior.digit,prior.column],[now?.amount??prior.remainder,now?.column??prior.column]]
      .map(([value,column],k)=>{
        const text=String(value);
        const start=column+1-text.length;
        return '<div class="g5-df-digit-row'+(k?"":" g5-df-product-row")+'">'+
          row(i=>cell(k && now && i===column?" data-current-digit":"",text[i-start]??""))+'</div>';
      }).join("") : "";
    const action=choosingPoint ? '<p data-action-cue="tap">商の 小数点を 置く 場所を おそう。</p>' : "";
    const cue=now && !choosingPoint ? '<p data-action-cue="type">商の □に 一けた 書こう。</p>' : "";
    const guidance=now && !choosingPoint ?
      '<div class="g5-df-paper-step"><p>いま見る数 '+now.amount+'。'+m.divisor+'は 何回 入る？</p>'+
      (prior?'<p class="g5-df-worked">'+prior.amount+' − '+m.divisor*prior.digit+' ＝ '+prior.remainder+'</p>':"")+
      (now.extra?'<p>右に 0を 一つ 補って おろしたよ。</p>':"")+'</div>' : "";
    return wrap(action+cue+'<div class="g5-df-column-grid" style="--df-digits:'+count+'">'+
      '<span class="g5-df-column-divisor">'+m.divisor+'</span><div>'+
      '<div class="g5-df-digit-row g5-df-column-quotient">'+quotient+'</div>'+
      '<div class="g5-df-digit-row g5-df-column-dividend">'+dividend+'</div>'+priorRows+'</div></div>'+
      (index===0?'<p>元の 式の 両方を '+10**m.shift+'倍して、わる数を 整数に したよ。</p>':"")+guidance+
      (s.feedback?'<p role="status" class="g5-df-warning">'+s.feedback+'</p>':"")+
      (!now?'<p>すべての 位を 決めたよ。小数点の 位置を 確かめよう。</p>':"")+
      (level>=2?(choosingPoint?'<p>整数に 直した 式で、下の 小数点の 真上を 見よう。</p>':
        '<p>引いた 残りが 0以上で、わる数より 小さければ 進めるよ。</p>'):""));
  }
  function trialBoard(m,s,level,interactive) {
    const {divisor,amount,shift}=m;
    const width=Math.max(String(amount).length,String(divisor*9).length);
    const digit=s.tried;
    const tested=Number.isInteger(digit);
    const product=tested?divisor*digit:0;
    const left=amount-product;
    const row=(value)=>String(value).padStart(width).split("").map(x=>"<span>"+x.trim()+"</span>").join("");
    const entry=interactive?quotientEntry("仮の 商 一けた"):(tested?digit:"□");
    const rows='<div class="g5-df-digit-row g5-df-column-quotient">'+
      '<span></span>'.repeat(width-1)+'<span data-current-digit>'+entry+'</span></div>'+
      '<div class="g5-df-digit-row g5-df-column-dividend">'+row(amount)+'</div>'+
      (tested?'<div class="g5-df-digit-row g5-df-product-row">'+row(product)+'</div>':"");
    const evidence=tested?
      '<p data-read-question>試した 計算　'+divisor+' × '+digit+' ＝ '+product+'</p>'+
      (left>=0?'<p data-read-question>'+amount+' − '+product+' ＝ '+left+'</p>':""):"";
    const feedback=s.feedback?'<p class="g5-df-warning" role="status">'+s.feedback+'</p>':"";
    const hint=level>=2?'<p>かけた 数が 大きすぎず、引いた 残りが '+divisor+' より 小さく なれば いいよ。</p>':"";
    const cue=interactive?'<p data-action-cue="type">商の □に 一けた 書こう。</p>':"";
    return wrap('<p data-read-question>両方を '+10**shift+'倍すると、'+amount+' ÷ '+divisor+'。</p>'+cue+
      '<div class="g5-df-column-grid g5-df-trial-grid" style="--df-digits:'+width+'"><span class="g5-df-column-divisor">'+divisor+
      '</span><div>'+rows+'</div></div>'+evidence+feedback+hint);
  }

  function remainderBoard(m,s,level) {
    const back=s.back||0;
    const restored=decimal.valueAt(String(m.scaledR),-back);
    const scaledUnit=m.shift===1?"dm":"cm";
    if(m.independent) return wrap('<p>計算した あまり　<strong>'+m.scaledR+' '+scaledUnit+'</strong></p>');
    const original=back===m.shift;
    const currentUnit=back>m.shift?"":original?"m":m.shift-back===1?"dm":"cm";
    const factor=10**m.shift;
    return wrap('<p data-read-question>整数に した 式　'+decimal.valueAt(m.a,m.shift)+' ÷ '+decimal.valueAt(m.b,m.shift)+'</p>'+
      '<p>長さの 単位を 変えても、商は '+m.q+' の まま。</p>'+
      '<div class="g5-df-remainder-track" aria-label="あまりの 単位を もどす">'+
        '<div><small>計算した あまり</small><strong>'+m.scaledR+' '+scaledUnit+'</strong></div>'+
        '<span aria-hidden="true">→</span>'+
        '<div><small>'+(back>m.shift?"mを 通りすぎた":original?"もとの あまり":"いまの あまり")+'</small><strong role="status">'+restored+' '+currentUnit+'</strong></div>'+
      '</div>'+
      (level>=2?'<p>'+decimal.valueAt(m.a,m.shift)+' − '+decimal.valueAt(m.b,m.shift)+' × '+m.q+' ＝ '+m.scaledR+' '+scaledUnit+'</p>'+
        '<p>もとの 単位は m。1 m ＝ '+factor+' '+scaledUnit+'。</p>'+
        '<p>'+m.a+' m ＝ '+m.b+' m × '+m.q+' ＋ □ m</p>':""));
  }
  function draw(m,s,level,interactive=false) {
    if(m.kind.startsWith("frac-")) return equivalent(m,s,level);
    if(m.kind==="div-scale") return scale(m,s,level);
    if(m.kind==="div-compare") return level>=1?comparison(m):"";
    if(m.kind==="div-column" || m.kind==="div-zero" && (interactive||s.point)) return paper(m,s,level,interactive);
    if(m.kind==="div-remainder") return remainderBoard(m,s,level);
    if(m.kind==="div-trial" && (interactive||s.tried!==undefined||level>=2)) return trialBoard(m,s,level,interactive);
    if(level<2) return "";
    if(m.kind==="div-equivalent") return wrap('<div class="g5-df-pair"><span>わられる数</span><span>わる数</span>'+
      '<strong>'+m.a+'</strong><strong>'+m.b+'</strong><span>同じ倍率</span><span>同じ倍率</span></div>');

    return wrap('<div class="g5-df-paper"><span class="g5-df-quotient">商 □</span>'+
      '<span class="g5-df-divisor">'+m.divisor+'</span><span class="g5-df-dividend">'+m.transformed+'</span></div>'+
      '<p>小数点は上にそろえる。商の中の0も位を書こう。</p>');
  }
  function controls(item,s,button) {
    const m=item.model;
    const tool=(key,label,off=false)=>button("df-"+key,label,' data-geometry="'+key+'"'+(off?" disabled":""));
    const check=ready=>button("check","たしかめる",ready?"":" disabled","primary");
    if(item.control==="div-scale") {
      const a=s.a||0,b=s.b||0;
      return '<div class="written-tools">'+tool("scale-both","両方を10倍",a>=2||b>=2||item.guided&&b===m.shift)+
        (!item.guided?tool("scale-left","わられる数だけ10倍",a>=2)+tool("scale-right","わる数だけ10倍",b>=2):"")+
        tool("reset","もとに戻す",a+b===0)+check(a+b>0&&(!item.guided||b===m.shift))+'</div>';
    }
    if(item.control==="div-remainder") {
      const back=s.back||0;
      return '<div class="written-tools">'+tool("remainder-back","あまりを 1/10に",back>=2)+
        tool("remainder-undo","一つ 戻す",!back)+check(back>0)+'</div>';
    }
    if(item.control==="div-trial") return digitForm("かけて たしかめる");
    if(columnControl(item)) {
      const step=m.steps[s.step||0];
      const choosingPoint=item.control==="div-zero" && !s.point;
      const action=step && !choosingPoint ?
        digitForm("この けたを たしかめる") :
        !step ? check(true) : "";
      return action+'<div class="written-tools">'+tool("reset","はじめから",!s.step&&!s.point&&!s.feedback&&!s.draft)+'</div>';
    }
    if(item.control==="frac-split") {
      const factor=s.factor||1;
      return '<div class="written-tools">'+[2,3].map(n=>tool("split-"+n,n+"つずつに 分ける",item.guided&&n!==m.factor)).join("")+
        tool("reset","もとに戻す",factor===1)+check(factor>1)+'</div>';
    }
    return "";
  }
  function act(s,action,m) {
    if(action==="reset") return {};
    if(m.kind==="frac-reduce") {
      if(action==="model-reduce-example") return {...s,reduceExample:1};
      if(action==="model-reduce-reset") return {...s,reduceGroup:0};
      if(/^model-reduce-[234]$/.test(action)) return {...s,reduceGroup:Number(action.at(-1))};
    }
    if(action==="remainder-back") return {back:Math.min(2,(s.back||0)+1)};
    if(action==="remainder-undo") return {back:Math.max(0,(s.back||0)-1)};
    if(action.startsWith("split-")) return {...s,factor:Number(action.slice(6))};
    if(action.startsWith("point-") && m.kind==="div-zero" && !s.point) {
      if(Number(action.slice(6))!==m.transformed.split(".")[0].length)
        return {...s,mistake:true,feedback:"下の 小数点の 真上を 確かめよう。"};
      return {...s,point:true,mistake:false,feedback:""};
    }
    if(action.startsWith("digit-")) {
      if(m.kind==="div-zero" && !s.point) return s;
      const raw=action.slice(6).normalize("NFKC").trim();
      if(!/^\d$/.test(raw)) return {...s,feedback:"この 位の 数字を 一つだけ 書こう。"};
      const digit=Number(raw);
      if(m.kind==="div-trial") {
        const left=m.amount-digit*m.divisor;
        const feedback=left<0?"かけた 数が 大きすぎるよ。仮の 商を 小さく してみよう。":
          left>=m.divisor?"残りから もう 1回 引けるよ。仮の 商を 大きく してみよう。":"";
        return {...s,tried:digit,feedback,mistake:Boolean(feedback)};
      }
      const i=s.step||0, current=m.steps[i];
      if(!current) return s;
      const left=current.amount-digit*m.divisor;
      if(left<0) return {...s,mistake:true,feedback:"引く数が大きすぎるよ。小さい数字を試そう。"};
      if(left>=m.divisor) return {...s,mistake:true,feedback:"まだ一つ分以上残るよ。大きい数字を試そう。"};
      return {...s,step:i+1,draft:"",mistake:false,feedback:""};
    }
    if(m.kind==="frac-common" && action.startsWith("model-common-")) {
      const a=s.commonA||1, b=s.commonB||1;
      const side=action.slice("model-common-".length);
      if(side==="reset") return {...s,commonA:1,commonB:1};
      if(side==="example") {
        if(a*commonSample.d<b*commonSample.e) return {...s,commonA:a+1};
        if(a*commonSample.d>b*commonSample.e) return {...s,commonB:b+1};
        return s;
      }
      if(side==="a" && a*m.d<2*m.common) return {...s,commonA:a+1};
      if(side==="b" && b*m.e<2*m.common) return {...s,commonB:b+1};
      return s;
    }
    if(Object.hasOwn(arithmeticSamples,m.kind) && action.startsWith("model-arithmetic-")) {
      if(action==="model-arithmetic-reset") return {arithmeticStarted:true};
      const q=s.arithmeticStarted ? m : arithmeticSamples[m.kind];
      if(action==="model-arithmetic-convert" && q.whole) return {...s,arithmeticConverted:true};
      if(q.whole && !s.arithmeticConverted) return s;
      if(action==="model-arithmetic-left") return {...s,arithmeticLeft:true};
      if(action==="model-arithmetic-right") return {...s,arithmeticRight:true};
      if(action==="model-arithmetic-apply") {
        if((s.arithmeticLeft || q.d===q.common) && (s.arithmeticRight || q.e===q.common))
          return {...s,arithmeticApplied:true};
      }
      return s;
    }
    if(action.startsWith("scale-")) {
      const a=s.a||0,b=s.b||0;
      return {a:a+(action!=="scale-right"?1:0),b:b+(action!=="scale-left"?1:0)};
    }
    return s;
  }
  function check(item,s) {
    if(item.control==="div-trial") return s.tried===item.answer && !s.feedback;
    if(item.control==="div-scale") return s.a===item.model.shift&&s.b===item.model.shift;
    if(columnControl(item)) return s.step===item.model.steps.length && (item.control!=="div-zero" || s.point===true);
    if(item.control==="div-remainder") return s.back===item.model.shift;
    if(item.control==="frac-split") return s.factor===item.model.factor;
    return false;
  }
  const warnings={
    "div-scale":"わる数が整数になるように、二つを同じ倍率で動かそう。",
    "div-remainder":"整数に直した式のあまりを、元の単位に戻してから書こう。",
    "div-stop-q":"商を 指定された 位まで 書こう。次の 位は 書かずに 止めよう。",
    "div-stop-r":"指定された 位までの 商を 使い、元の 数から わる数×商を 引こう。",
    "div-zero":"商の途中で一つ分も入らない位には、0を書こう。",
    "frac-split":"問題で決めた数だけ、一つ一つの区切りを同じ数に分けよう。",
    "frac-common":"二つの分母でわり切れる、一番小さい数を探そう。",
    "frac-reduce":"分母と分子の両方を、同じ数でわってさらに小さくできないか考えよう。",
  };
  function fractionAnswer(raw,item) {
    const text=raw.normalize("NFKC").trim();
    if(/^\d{1,7}$/.test(text)) return Number(text)*item.answer[1]===item.answer[0];
    const same=ratio.fractionMatch(text,item.answer);
    if(same!==true||!item.simplest) return same;
    const denominator=Number(text.match(/\d+$/)?.[0]);
    return denominator===item.answer[1];
  }
  return {isTask,draw,controls,act,check,columnControl,digitControl,scaleFeedback,choiceFeedback,warnings,fractionAnswer,
    reductionExample,reductionPractice,commonExample,commonPractice,arithmeticExampleTitle,arithmeticExample,arithmeticTapes};
})();
if(typeof module!=="undefined") module.exports=GradeFiveDivisionFraction;
