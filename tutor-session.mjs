// Step owns the itinerary. The native lessons own every question, hint and mark.
// Only the explicit same-origin lesson entry uses this adapter.
import {alternate} from './tutor-variants.mjs?v=2'
import {stripPractice} from './tutor-strips.mjs?v=4'
import {extraItems,practiceProgress} from './tutor-progress.mjs?v=4'
const back='../shogakusansu-trial/tutor-lab/'
const allowed={
 carry:['carry/1','carry/2','carry/3'],
 division:['division/1','division/2','division/5','division/3','division/4'],
 fraction:['fraction-add-subtract/1','strip/align','strip/collect','strip/pair']
}
const nav=(id,token)=>back+'?lesson='+id+'&ticket='+token
export function marks(id,results){
 return results.map(r=>{
  if(id==='carry')return {help:Math.max(...r),clean:r.length>0&&r.every(v=>v===0)}
  if(id==='division')return {help:r.support||0,clean:!r.retried&&!r.support,retry:!!r.retried}
  return {help:r.help??(r.outcome==='independent'?0:1),clean:r.outcome==='independent',retry:r.retry||false}
 })
}
export function openPractice(app,id,continued=false){
 const key='sansu.step.practice.v2:'+id
 const token=new URLSearchParams(location.search).get('ticket')
 const read=()=>JSON.parse(localStorage.getItem(key))
 const job=read()
 if(!Object.hasOwn(allowed,id)||!job||!/^[a-f0-9]{32}$/.test(token)||token!==job.ticket||
    job.id!==id||job.status!=='active'||!Number.isInteger(job.at)||
    JSON.stringify(job.routes)!==JSON.stringify(allowed[id])||!job.routes[job.at]||
    new URLSearchParams(location.search).has('run'))throw Error('expired practice')
 const detour=!!job.detour&&id==='carry'
 const route=detour?'make-ten/1':job.routes[job.at]
 if(location.hash!=='#'+route)history.replaceState(null,'','#'+route)
 const [unit,part]=route.split('/'),index=Number(part)-1
 const strips=unit==='strip'
 const stage=detour?EarlyTensData.makeTen.stages[0]:strips?null:(id==='carry'?CarryData:id==='division'?DivisionData:GradeFiveData.courses[unit]).stages[index]
 const original=stage?.rows
 const targeted=Object.hasOwn(extraItems,route)
 const extra=targeted&&job.extra!=null?extraItems[route][job.extra]:null
 const set=detour?0:job.set||0
 const roundKey=extra?route+'#item:'+extra.join(','):route+'#'+set
 job.tried??=[]
 const seen=job.tried.includes(roundKey)||!!extra&&job.tried.some(k=>k.endsWith('#item:'+extra.join(',')))
 if(!strips&&!detour&&job.set===1)stage.rows=alternate(unit,index,stage,DivisionData,GradeFiveDivisionFractionData)
 if(extra&&stage)stage.rows=[extra]
 const count=extra?1:strips?3:stage.rows.length
 const head=document.createElement('div')
 head.className='shell step-head'
 const css=document.createElement('link')
 css.rel='stylesheet';css.href='tutor-session.css?v=2'
 if(!continued)document.head.append(css)
 document.body.classList.add('step-mode')
 document.querySelector('#learning-audio').before(head)
 const position=()=>detour?'10を つくろう':`れんしゅう　${job.at+1} / ${job.routes.length}`
 const path=nav(id,token)
 head.innerHTML=`<strong>${position()}</strong><button type="button" class="quiet-button" id="lesson-pause">やすむ</button>`
 const existing=LessonRuns.storage
 const sourceGet=existing.getItem,sourceSet=existing.setItem
 const stateKey='sansu-hitotsuzutsu-'+unit+'-v1'
 let ending=false,blocked=false
 function commit(){
  if(blocked)return false
  try{
   const prior=read()
   if(!prior||prior.ticket!==token||prior.revision!==job.revision)throw Error()
   job.revision++
   sourceSet(key,JSON.stringify(job))
   return true
  }catch{
   blocked=true
   head.innerHTML=`<p role="alert">きろくできません。ほかの画面や 保存の設定を 確かめてね。</p><a href="${back}">レッスンに もどる</a>`
   return false
  }
 }
 function exit(status){
  job.status=status
  if(commit())location.replace(path)
 }
 function pause(){exit('paused')}
 head.querySelector('button').onclick=pause
 if(id==='carry'){
  const button=document.createElement('button')
  button.type='button';button.id='lesson-gap';button.className='quiet-button'
  button.textContent=detour?'もとの もんだいへ':'10を つくる おさらい'
  head.append(button)
  button.onclick=()=>{
   if(detour){
    job.work=job.detour.work;job.finished=job.detour.finished;job.detour=null
   }else{
    if(!job.finished){
     job.helpedRows??=[]
     job.helpedRows[job.work?.results?.length||0]=true
    }
    job.detour={work:job.work,finished:job.finished}
    job.work=null;job.finished=false
   }
   loadStage()
  }
 }
 if(!continued)addEventListener('pageshow',event=>{if(event.persisted)location.reload()})
 function loadStage(){
  stopSpeech()
  if(!commit())return
  if(stage)stage.rows=original
  existing.getItem=sourceGet
  existing.setItem=sourceSet
  head.remove()
  history.replaceState(null,'','#'+job.routes[job.at])
  openPractice(app,id,true)
 }
 function stopSpeech(){try{speechSynthesis.cancel()}catch{}}
 function complete(results){
  if(ending||results.length!==count)return
  ending=true
  stopSpeech()
  const rows=marks(id,results)
  if(!detour)rows.forEach((row,i)=>{
   if(job.helpedRows?.[i])Object.assign(row,{clean:false,prerequisite:true})
  })
  // An unaided operation on a possibly repeated practice item is
  // different from a first-seen independent check in the tutor.
  const clean=rows.filter(x=>x.clean).length
  const current={route,rows,set,repeated:seen,extra:extra?job.extra:null}
  const previous=job.finished&&job.rounds.findLast(r=>r.route===route)
  const progress=targeted?practiceProgress(job,route,current,original):null
  const ready=progress?progress.ready:!detour&&clean>=2
  if(!job.finished){
   if(!seen)job.tried.push(roundKey)
   job.rounds.push({...current,ready,progress:progress?.progress})
   if(job.rounds.length>48){
    // Preserve the most recent result per stage, even after many retries.
    const keep=[...job.routes,'make-ten/1'].flatMap(k=>[0,1].map(n=>job.rounds.findLast(r=>r.route===k&&r.set===n)))
    job.rounds=job.rounds.filter((r,i)=>i>=job.rounds.length-36||keep.includes(r))
   }
   job.finished=true
   commit()
  }
  if(previous&&progress&&!previous.progress){
   Object.assign(previous,{progress:progress.progress,ready})
   commit()
  }
  document.querySelector('#learning-audio').hidden=true
  if(detour){
   app.innerHTML='<section class="lesson-panel step-finish"><h2>10を つくれたね。</h2><button class="primary" id="lesson-return">もとの もんだいへ</button></section>'
   app.querySelector('button').onclick=()=>head.querySelector('#lesson-gap').click()
   app.querySelector('button').focus();scrollTo(0,0);return
  }
  const last=job.at===job.routes.length-1
  const one=progress&&!ready?`<button id="lesson-extra" type="button" class="primary">${progress.replay?'おさらいを 1もん':'べつの かずで 1もん'}</button>`:''
  const again=`<button id="lesson-other" type="button" class="${ready||one?'quiet-button':'primary'}">かずを かえて ${progress?'3もん':'やってみる'}</button><button id="lesson-repeat" type="button" class="quiet-button">${extra?'もとの 3もん':'おなじ もんだいを もういちど'}</button>`
  const feedback=progress?`${(previous?previous.repeated:seen)?'おさらい<br>':''}${!extra?'みほん 1もん　':''}${clean?'じぶんで '+clean+'もん':''}${count-clean-Number(!extra)>0?'<br>ヒント・やりなおし '+(count-clean-Number(!extra))+'もん':''}`:`おてほん・ヒント・おさらいなど　${count-clean}もん<br>手助けなしで できた 問題　${clean}もん`
  app.innerHTML=`<section class="lesson-panel step-finish"><h2 data-action-cue="finish" tabindex="-1">${count}もん できたね。</h2>
  <p>${feedback}</p>
  <p>${ready?last?'つぎは ちがう もんだいで ためそう。':reasons[job.routes[job.at+1]]:one?(strips?'帯で もう 1もん ためそう。':'ブロックで もう 1もん ためそう。'):'もう一度、同じやり方で ゆっくり ためそう。'}</p>
  <div>${ready?`<button type="button" class="primary" id="lesson-on">${last?'べつの もんだいへ':'つぎの れんしゅうへ'}</button>`:''}${one}${again}
  <button type="button" class="quiet-button" id="lesson-before">${job.at?'ひとつ まえへ':'みほんを みる'}</button></div></section>`
  app.querySelector('h2').focus();scrollTo(0,0)
  function move(delta,nextSet=0,extraIndex=null){
   job.extra=extraIndex
   job.set=nextSet;job.helpedRows=[]
   job.at+=delta;job.work=null;job.finished=false
   if(job.at===job.routes.length)return exit('ready')
   loadStage()
  }
  if(one)app.querySelector('#lesson-extra').onclick=()=>move(0,set,progress.next)
  app.querySelector('#lesson-repeat').onclick=()=>move(0,set)
  app.querySelector('#lesson-other').onclick=()=>move(0,1-set)
  app.querySelector('#lesson-before').onclick=()=>job.at?move(-1):exit('demo')
  if(ready)app.querySelector('#lesson-on').onclick=()=>move(1)
 }
 const reasons={
  'carry/2':'10に いれた あと、のこりを はこぼう。',
  'carry/3':'10に いれた かずと のこりを、しきに かこう。',
  'division/2':'今度は、いくつずつで 1組に するか 見よう。',
  'division/5':'数えるのは 1人分かな。組の数かな。',
  'division/3':'配った 図を 見て、式に しよう。',
  'division/4':'組を 作った 図を 式に しよう。',
  'strip/align':'上下の 1切れの 幅を そろえよう。',
  'strip/collect':'同じ幅の 小片を つないで 数えよう。',
  'strip/pair':'上下の帯に 自分で 区切りを 入れよう。'
 }
 if(strips){
  document.querySelector('#learning-audio').hidden=true
  return stripPractice(app,part,job,commit,complete,extra,seen)
 }
 // Use the existing serializers unchanged. Keep this lesson's work in the
 // request envelope, never overwrite a regular lesson or a repeat namespace.
 existing.getItem=k=>k===stateKey?(job.work?JSON.stringify({[index]:job.work}):null):sourceGet(k)
 existing.setItem=(k,v)=>{
  if(k!==stateKey)return sourceSet(k,v)
  job.work=JSON.parse(v)[index]
  commit()
  const results=detour?job.work.outcomes:job.work.results
  if(results.length===count)queueMicrotask(()=>complete(results))
 }
 const results=detour?job.work?.outcomes:job.work?.results
 if(results?.length===count)return complete(results)
 SansuLearningControls.startRoute(unit,part)
 const speak=SansuLearningControls.speak
 if(detour)EarlyTensLesson.route(app,0,speak,true,'make-ten')
 else if(id==='carry')CarryLesson.route(app,index,speak,true,true,!!extra,seen)
 else if(id==='division')DivisionLesson.route(app,index,speak,true)
 else GradeFiveLesson.route(app,unit,index,speak,true)
 scrollTo(0,0)
}
