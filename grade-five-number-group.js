"use strict";

const GradeFiveNumberGroup = (() => {
  const data=typeof module!=="undefined"?require("./grade-five-number-group-data.js"):GradeFiveNumberGroupData;
  const isTask=item=>Object.hasOwn(data.hints,item.kind);
  const cupNames=["A","B","C","D"];
  const units=n=>'<span class="g5-ng-chips" aria-hidden="true">'+"<i></i>".repeat(n)+"</span>";
  const group=(n,label="")=>'<div class="g5-ng-box"'+(label?' aria-label="'+label+'"':"")+'>'+units(n)+'</div>';
  const strip=(body)=>'<div class="g5-ng-strip">'+body+'</div>';
  const tiles=values=>'<ul class="g5-ng-tiles">'+values.map(n=>'<li>'+n+'</li>').join("")+"</ul>";

  function pair(model,state) {
    const made=state.pairs||0;
    const left=model.total-made*2;
    return '<p>2この 組　'+made+'組</p>'+
      strip(Array.from({length:made},()=>group(2)).join(""))+
      '<p>組に なっていない 玉　'+left+'こ</p>'+units(left);
  }

  function groups(model,state) {
    const n=state.groups||0;
    return '<p>1組は '+model.unit+'こ。いま '+n+'組で '+(model.unit*n)+'こ。</p>'+
      strip(Array.from({length:n},()=>group(model.unit)).join(""));
  }

  function share(model,state) {
    if (!state.size) return '<p>全部で '+model.total+'こ</p>'+units(model.total);
    const count=Math.floor(model.total/state.size), rem=model.total%state.size;
    return '<p>'+state.size+'こずつ　'+count+'組</p>'+
      strip(Array.from({length:count},()=>group(state.size)).join(""))+
      '<p>余り　'+rem+'こ</p>'+units(rem);
  }

  function sequence(model,key,preview=false) {
    const n=model[key];
    if (model.type==="divisor") return data.divisors(n);
    const max=preview?n*5:Math.max(data.least(model.a,model.b),...model.candidates);
    return Array.from({length:Math.floor(max/n)},(_,i)=>(i+1)*n);
  }

  function common(model,state,hint) {
    const onlyHint=model.kind==="common-hint";
    if (onlyHint && hint<2) return "";
    const name=model.type==="multiple"?"倍数":"約数";
    return '<div class="g5-ng-common">'+["a","b"].map(key=>{
      const visible=onlyHint||Boolean(state[key]);
      return '<section aria-label="'+model[key]+'の '+name+'"><p>'+model[key]+'の '+name+'</p>'+
        (visible?tiles(sequence(model,key,onlyHint)):"")+'</section>';
    }).join("")+'</div>'+
      (onlyHint&&model.type==="multiple"?"<p>この先も、同じ 数ずつ 足して たどることが できます。</p>":"");
  }

  function records(model,hint) {
    const labels=model.values.map((value,i)=>'<li'+(hint>=2&&value!==null?' class="g5-ng-observed"':"")+'><span>'+(i+1)+'回目</span><strong'+
      (value===null?' class="g5-ng-missing"':"")+'>'+(value===null?"未測定":value+" cm")+"</strong></li>");
    return '<ul class="g5-ng-records">'+labels.join("")+"</ul>"+
      (hint>=2?"<p>未測定の 欄を 除きます。0 cmと 書いてある 欄は 数えます。</p>":"");
  }

  function balance(model,state,hint) {
    const values=state.values||model.values;
    const max=Math.max(...model.values);
    return '<div class="g5-ng-cups" aria-label="合計 '+values.reduce((amount,n)=>amount+n,0)+'こ">'+
      values.map((v,i)=>'<div class="g5-ng-cup'+(state.donor===i?" g5-ng-chosen":"")+'">'+
        '<span class="g5-ng-meter" style="--tower-height:'+max+'"><span style="height:'+
        v/max*100+'%"></span></span><strong>'+cupNames[i]+'　'+v+'こ</strong></div>').join("")+'</div>'+
      (hint>=2?'<p>選ぶ前も後も、合わせた 数は 同じ。</p>':"");
  }

  function draw(model,state,hint) {
    switch(model.kind) {
      case "pair":return pair(model,state);
      case "groups":return groups(model,state);
      case "share":return share(model,state);
      case "common-mark":
      case "common-hint":return common(model,state,hint);
      case "balance":return balance(model,state,hint);
      case "records":return records(model,hint);
      case "average-compare":return '<div class="g5-ng-compare"><div><p>A</p>'+records({values:model.a},0)+
        '</div><div><p>B</p>'+records({values:model.b},0)+'</div></div>';
      case "direction":return hint>=2?'<p>'+model.b+'を 何組か 集めた 全体が 倍数。'+
        model.b+'を 余りなく 分ける 1組ぶんが 約数です。</p>':"";
      default:return "";
    }
  }

  const controlsStrip=body=>'<div class="written-tools">'+body+'</div>';
  function controls(item,s,button) {
    const tool=(key,text,attrs="")=>button("ng-"+key,text,' data-geometry="'+key+'"'+attrs);
    const check=ready=>button("check","たしかめる",ready?"":" disabled","primary");
    const m=item.model;
    switch(item.control) {
      case "pair": {
        const full=(s.pairs||0)*2>=m.total-1;
        return controlsStrip(tool("pair-add","玉 2こを 組む",full?" disabled":"")+
          tool("pair-back","1組 もどす",s.pairs?"":" disabled"))+
          (full?controlsStrip(item.choices.map((text,i)=>tool("pair-kind-"+i,text,
            ' aria-pressed="'+(s.pick===i)+'"')).join("")+check(s.pick!==undefined)):"");
      }
      case "groups":
        return controlsStrip(tool("group-add","同じ 組を 1組 置く",(s.groups||0)===m.count?" disabled":"")+
          tool("group-back","1組 もどす",s.groups?"":" disabled")+check((s.groups||0)===m.count));
      case "share":
        return controlsStrip(m.sizes.map((n,i)=>tool("share-"+i,n+"こずつ",' aria-pressed="'+(s.size===n)+'"')).join(""))+
          (s.size?controlsStrip(item.choices.map((text,i)=>tool("share-answer-"+i,text,
            ' aria-pressed="'+(s.pick===i)+'"')).join("")+check(s.pick!==undefined)):"");
      case "common-mark": {
        const revealed=s.a&&s.b;
        return controlsStrip(tool("show-a",m.a+"から 調べる",' aria-pressed="'+Boolean(s.a)+'"')+
          tool("show-b",m.b+"から 調べる",' aria-pressed="'+Boolean(s.b)+'"'))+
          (revealed?controlsStrip(m.candidates.map((n,i)=>tool("common-"+i,n,' aria-pressed="'+(s.pick===i)+'"')).join("")+
            check(s.pick!==undefined)):"");
      }
      case "balance": {
        const values=s.values||m.values;
        const finished=values.every(n=>n===values[0]);
        const picking=s.donor!==undefined;
        return '<p>'+(finished?"どの 容器も 同じ 数に なった。":picking?"移す 先を えらぼう。":"1こ 取り出す 容器を えらぼう。")+
          '</p>'+controlsStrip(values.map((n,i)=>{
            const guide=item.guided&&!finished?(picking?n===Math.min(...values):n===Math.max(...values)):true;
            const allowed=guide&&!finished&&(picking?i!==s.donor:n>0);
            return tool("cup-"+i,cupNames[i]+"　"+n+"こ",(allowed?"":" disabled")+
              ' aria-pressed="'+(s.donor===i)+'"');
          }).join("")+tool("undo","一手 もどす",s.history?.length||picking?"":" disabled")+check(finished));
      }
      default:return "";
    }
  }

  function act(s,action,itemModel) {
    const m=itemModel;
    if(action.startsWith("pair-kind-")) return {...s,pick:Number(action.slice(10))};
    if(action.startsWith("share-answer-")) return {...s,pick:Number(action.slice(13))};
    if(action.startsWith("share-")) return {...s,size:m.sizes[Number(action.slice(6))],pick:undefined};
    if(action.startsWith("common-")) return {...s,pick:Number(action.slice(7))};
    if(action.startsWith("cup-")) {
      const cup=Number(action.slice(4)), values=s.values||m.values;
      if(s.donor===undefined) return values[cup]>0?{...s,donor:cup}:s;
      if(s.donor===cup) return {...s,donor:undefined};
      const next=values.map((n,i)=>n+(i===s.donor?-1:0)+(i===cup?1:0));
      return {...s,donor:undefined,values:next,history:[...(s.history||[]),values]};
    }
    switch(action) {
      case "pair-add":return {...s,pairs:Math.min(Math.floor(m.total/2),(s.pairs||0)+1),pick:undefined};
      case "pair-back":return {...s,pairs:Math.max(0,(s.pairs||0)-1),pick:undefined};
      case "group-add":return {...s,groups:Math.min(m.count,(s.groups||0)+1)};
      case "group-back":return {...s,groups:Math.max(0,(s.groups||0)-1)};
      case "show-a":return {...s,a:!s.a,pick:undefined};
      case "show-b":return {...s,b:!s.b,pick:undefined};
      case "undo":
        if(s.donor!==undefined) return {...s,donor:undefined};
        if(s.history?.length) return {...s,values:s.history.at(-1),history:s.history.slice(0,-1)};
        return s;
      default:return s;
    }
  }

  function check(item,s) {
    const m=item.model;
    switch(item.control) {
      case "pair":return s.pairs===Math.floor(m.total/2)&&item.choices[s.pick]===item.answer;
      case "groups":return s.groups===item.answer;
      case "share":return s.size===m.target&&item.choices[s.pick]===item.answer;
      case "common-mark":return s.a&&s.b&&m.candidates[s.pick]===item.answer;
      case "balance":return Boolean(s.values?.length&&s.values.every(n=>n===s.values[0]));
      default:return false;
    }
  }

  const warnings={
    pair:"玉を 2こずつ 組にして、あと 何こ 残るか 見よう。",
    share:"指定された 数ずつに 分けたあと、組に 入らない 玉を 見よう。",
    "common-mark":"片方の 印だけでは 共通と いえないよ。両方の 列を 見くらべよう。",
    direction:"倍数と 約数では、全体と 1組ぶんの 向きが 変わるよ。",
    gcd:"どちらも 余りなく 分けられる 数の 中から、一番 大きい ものを さがそう。",
    lcm:"二つの 周期が、今日より 後で 初めて 重なる 日を 見よう。",
    "average-missing":"実際に 測って 0だった ときは 個数に 入れ、未測定は 入れないよ。",
    "average-fraction":"平均の 長さは 小数でも いいよ。合計を 個数で わろう。",
    "average-inverse":"平均の 1回ぶんを、記録の 個数だけ 集めよう。",
  };

  return {isTask,draw,controls,act,check,warnings};
})();
if(typeof module!=="undefined") module.exports=GradeFiveNumberGroup;
