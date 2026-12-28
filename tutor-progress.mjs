import {bands,otherBands} from './tutor-strips.mjs?v=4'
import {alternate} from './tutor-variants.mjs?v=2'

// Separate practice clearance from first-encounter evidence. Neither is the
// tutor's independent numerical check. Never select a numerical check here.
export const extraItems={
 'strip/align':[[1,3,4,9],[1,3,2,6],[1,4,2,12],[1,5,3,10],[2,3,1,9],[1,4,3,8],[1,4,3,12],[2,5,1,10]],
 'strip/collect':[[1,7,3,7],[2,6,1,6],[3,8,3,8],[1,5,2,5],[2,9,4,9],[3,7,1,7]],
 'strip/pair':[[2,3,1,4],[1,4,3,6],[1,6,3,4],[1,4,4,6],[2,4,1,6]],
 'carry/1':[[9,7],[6,7],[8,9],[2,9]],
 'carry/2':[[8,9],[2,9],[9,7],[6,7]]
}
const operation=(route,item)=>route==='strip/align'?item[3]/item[1]:route
export function practiceProgress(job,route,currentRound,baseRows){
 const options=extraItems[route]
 const [unit,part]=route.split('/')
 const at=Number(part)-1
 const items=r=>r.extra!=null?[options[r.extra]]:unit==='strip'?(r.set?otherBands:bands)[part]:
   r.set?alternate('carry',at):baseRows
 const cleared=new Map()
 const visited=new Set()
 function include(round,current){
  const program=items(round)
  round.rows.forEach((row,i)=>{
   const item=program[i],key=item.join(',')
   const example=round.extra==null&&i===0
   const clean=!example&&row.clean&&!row.retry&&!row.help&&!row.prerequisite
   const fresh=clean&&!round.repeated&&!visited.has(key)
   if(current)Object.assign(row,{item:key,example,firstClean:fresh})
   visited.add(key)
   if(clean&&!cleared.has(key))cleared.set(key,{item:key,op:operation(route,item),firstClean:fresh})
  })
 }
 for(const r of job.rounds){
  if(r.route!==route)continue
  if(r.progress)for(const x of r.progress)cleared.set(x.item,x)
  include(r,false)
 }
 include(currentRound,true)
 const progress=[...cleared.values()]
 const missing=route==='strip/align'?[3,2].find(n=>!progress.some(x=>x.op===n)):null
 const ready=progress.length>=2&&!missing
 const pool=options.map((item,index)=>({index,key:item.join(','),op:operation(route,item)}))
  .filter(x=>!missing||x.op===missing)
 // Distinct values first, then explicitly labelled rehearsal if exhausted.
 const prior=job.tried||[]
 const used=x=>visited.has(x.key)||prior.some(k=>k.endsWith('#item:'+x.key))
 const extra=pool.find(x=>!used(x))||pool.find(x=>!visited.has(x.key))||
  pool.find(x=>!cleared.has(x.key)&&x.index!==job.extra)||pool.find(x=>!cleared.has(x.key))||pool[0]
 return {progress,ready,next:extra.index,replay:used(extra)}
}
