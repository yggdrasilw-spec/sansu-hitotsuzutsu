"use strict";

const GradeFiveProportionExtension = (() => {
  const data=typeof module!=="undefined"?require("./grade-five-proportion-extension-data.js"):GradeFiveProportionExtensionData;
  const isTask=item=>Object.hasOwn(data.hints,item.kind);
  function quantities(n,per) {
    const packet=()=>'<span class="g5-pr-packet" aria-hidden="true">'+"<i></i>".repeat(per)+"</span>";
    return '<div class="g5-pr-packets" aria-hidden="true">'+Array.from({length:n},packet).join("")+'</div>';
  }
  function table(m,level) {
    const {scene}=m;
    const left=m.kind==="prop-assess"?"集める日数（日）":scene.label+"（"+scene.x+"）";
    const columns=m.rows||[1,2,3];
    const values=m.amounts||columns.map(n=>n*m.per);
    return '<table class="g5-pr-table"><tbody><tr><th scope="row">'+left+'</th>'+
      columns.map((n,i)=>'<td'+(level>=2&&i===0?' class="g5-pr-mark"':"")+'>'+n+'</td>').join("")+
      '</tr><tr><th scope="row">'+scene.output+'（'+scene.y+'）</th>'+
      values.map((n,i)=>'<td'+(level>=2&&i===0?' class="g5-pr-mark"':"")+'>'+
        (columns[i]===m.missing?'<span aria-label="空らん">□</span>':n)+'</td>').join("")+'</tr></tbody></table>';
  }
  function draw(m,s,level) {
    if(m.kind==="prop-load") {
      const n=s.packs||0;
      return '<div class="g5-pr-work">'+quantities(n,m.per)+
        '<p aria-live="polite">'+m.scene.label+' '+n+' · '+m.scene.output+' '+n*m.per+m.scene.y+'</p>'+
        (level>=2?'<p>一まとまりは '+m.per+m.scene.y+'。どのまとまりも 同じだね。</p>':"")+'</div>';
    }
    if(m.rows) return table(m,level);
    if(level>=2) return '<div class="g5-pr-work"><p>一まとまりを 何回分か 集めるよ。</p>'+quantities(2,m.per)+table(m,level)+'</div>';
    return "";
  }
  function controls(item,s,button) {
    if(item.control!=="prop-load") return "";
    const n=s.packs||0;
    const tool=(key,label,disabled)=>button("pr-"+key,label,' data-geometry="'+key+'"'+(disabled?" disabled":""));
    return '<div class="written-tools">'+tool("add-pack","同じまとまりを 一つ置く",n===item.model.target)+
      tool("remove-pack","一つ もどす",n===0)+button("check","たしかめる",n===item.model.target?"":" disabled","primary")+'</div>';
  }
  function act(s,action,m) {
    const n=s.packs||0;
    if(action==="add-pack") return {...s,packs:Math.min(m.target,n+1)};
    if(action==="remove-pack") return {...s,packs:Math.max(0,n-1)};
    return s;
  }
  function check(item,s) {
    return s.packs===item.model.target&&s.packs*item.model.per===item.answer;
  }
  const warnings={
    "prop-scale":"二つの列の上の数をくらべ、何倍かを見つけよう。",
    "prop-assess":"上の数が2倍のとき、下の数も2倍かを確かめよう。",
    "prop-inverse":"全部を 一まとまり分ずつ 分けよう。",
  };
  return {isTask,draw,controls,act,check,warnings};
})();
if(typeof module!=="undefined") module.exports=GradeFiveProportionExtension;
