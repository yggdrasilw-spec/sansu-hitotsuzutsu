// Short bridge between the native strip splitter and solving with numerals.
export const bands={
 align:[[1,2,1,4],[1,2,2,6],[1,4,2,8]],
 collect:[[2,5,1,5],[1,6,3,6],[2,8,3,8]],
 pair:[[1,2,2,5],[1,3,1,4],[1,4,2,6]]
}
export const otherBands={
 align:[[1,4,1,12],[1,5,2,10],[1,3,3,9]],
 collect:[[3,7,2,7],[2,6,3,6],[1,8,4,8]],
 pair:[[1,3,2,4],[1,6,2,4],[1,2,1,3]]
}
export function sizes([a,b,c,d]){
 let m=b
 while(m%d)m+=b
 return {m,up:a*m/b,low:c*m/d}
}
export function stripPractice(app,part,job,save,complete,extra,replayed=false){
 const initial=results=>({results,round:0,moved:0,help:0,open:false,wrong:false,passed:false})
 const program=extra?[extra]:(job.set===1?otherBands:bands)[part]
 let s=job.work||initial([])
 const btn=(action,label,primary=false)=>`<button class="${primary?'primary':'quiet-button'}" type="button" data-strip="${action}" data-kind="${/^(cut|count)-/.test(action)?'choice':action}">${label}</button>`
 const seq=n=>Array.from({length:n},(_,i)=>i)
 function bar(d,up,low,offset=0){
  return `<div class="strip-row" style="--cells:${d}" role="img" aria-label="${d}等分、色が ${up+low}こ">${seq(d).map(i=>`<span class="${i<up?'upper':i>=up+offset&&i<up+low+offset?'lower':''}"></span>`).join('')}</div>`
 }
 function draw(focus=false){
  if(s.results.length===program.length)return complete(s.results)
  const i=s.results.length,item=program[i],[a,b,c,d]=item
  const {m,up,low}=sizes(item)
  const rows=part==='pair'?2:part==='align'?1:0
  const split=s.round<rows,top=s.round>=1?m:b,bottom=s.round>=2?m:d
  const factor=m/(s.round?d:b)
  const dest=s.round?'下':'上'
  const joining=!split&&s.moved<low
  const example=!extra&&i===0
  const mark=example&&!s.round&&!s.moved&&!s.help
  const offset=extra?(a+c+d)%3:i
  let prompt,actions,tip
  if(split){
   prompt=part==='pair'?`両方を ${m}等分にします。${dest}の 1切れを いくつに 分ける？`:'下と 幅を そろえよう。上の 1切れを いくつに 分ける？'
   tip=`${dest}の 1切れに、細い わくが ${factor}こ。${factor}つずつに 分けよう。`
   actions=(part==='align'?[2,3]:[2,3,4,5]).map(n=>btn('cut-'+n,n+'つずつ',mark&&n===factor)).join('')
  }else if(joining){
   prompt='下の しまもようを、上の 色の となりへ。'
   tip='しまもようを 1切れずつ うつそう。色のついた 長さは 変わらないよ。'
   actions=btn('move','1切れ うつす',true)
  }else{
   prompt=`${m}分の1 が いくつ分？`
   tip=`上の帯で 色と しまもようを 左から 数えよう。${up}こと ${low}こだね。`
   actions=[up,up+low,m].sort((x,y)=>x-y).map((n,j,arr)=>btn('count-'+arr[(j+offset)%3],arr[(j+offset)%3]+'こ')).join('')
  }
  if(s.passed){
   prompt=`${m}分の1 が ${up+low}こ。合わせて ${m}分の${up+low} だね。`
   actions=btn('next',i===program.length-1?'ふりかえる':'つぎの 帯へ',true)
  }
  const guide=split&&(s.open||mark)
  const strip=(den,n,k,which,gap=0)=>`<div class="strip-box">${bar(den,n,k,gap)}${guide&&dest===which?'<div class="strip-ghost" aria-hidden="true">'+bar(m,0,0)+'</div>':''}</div>`
  const summary=`${b}分の${a} ＋ ${d}分の${c}`
  app.innerHTML=`<section class="lesson-panel step-strips">
   <small>${extra?'もう 1もん':(i+1)+' / 3'}　${example?'みほんと いっしょ':s.help?'ヒント・やりなおし':replayed?'おさらい':'じぶんで ためそう'}<br>帯1本が 1</small><h2>${summary}</h2>
   <h3 id="strip-task" data-action-cue="strip" tabindex="-1">${prompt}</h3>
   ${strip(top,a*top/b,s.moved,'上')}${strip(bottom,0,c*bottom/d-s.moved,'下',s.moved)}
   <aside role="status">${s.passed?'':s.open||mark?tip:'　'}</aside>
   <div class="strip-buttons">${actions}</div>
   <div>${s.passed?'':btn('hint',s.open?'ヒントを とじる':'ヒント')+btn('reset','やりなおす')}${btn('listen','よみあげ')}</div>
  </section>`
  if(focus)app.querySelector('h3').focus({preventScroll:true})
  app.querySelector('.step-strips').onclick=event=>{
   const action=event.target.closest('[data-strip]')?.dataset.strip
   if(!action)return
   if(action==='listen'){SansuLearningControls.speak(summary+'。'+prompt+(s.open||mark?tip:''));return}
   if(mark){s.help=1;s.open=true}
   if(action==='hint'){s.help=1;s.open=mark||!s.open}
   else if(action==='reset'){s={...initial(s.results),help:1,wrong:s.wrong}}
   else if(action==='next'){
    s=initial([...s.results,{outcome:s.help?'supported':'independent',help:s.help,retry:s.wrong}])
   }else{
    let ok=false
    if(split){
     const model={factor}
     const state=GradeFiveDivisionFraction.act({},'split-'+action.slice(4),model)
     ok=GradeFiveDivisionFraction.check({control:'frac-split',model},state)
     if(ok)s.round++
    }else if(joining){ok=action==='move';if(ok)s.moved++}
    else{ok=action==='count-'+(up+low);s.passed=ok}
    s.open=!ok
    if(!ok){s.help=1;s.wrong=true}
   }
   job.work=s
   save()
   draw(true)
  }
 }
 draw()
}
