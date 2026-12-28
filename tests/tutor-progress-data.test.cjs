const test=require('node:test')
const assert=require('node:assert/strict')
const carry=require('../carry-data.js')
const row=clean=>({clean,help:clean?0:1})
const set=(n,a,b,repeated=false)=>({set:n,repeated,rows:[row(false),row(a),row(b)]})
const one=(i,clean,repeated=false)=>({set:0,extra:i,repeated,rows:[row(clean)]})
async function practice(route){
 const {practiceProgress}=await import('../tutor-progress.mjs')
 const job={rounds:[],tried:[]}
 return round=>{
  round.route=route
  const result=practiceProgress(job,route,round,carry.stages[Number(route.slice(-1))-1]?.rows)
  if(round.extra!=null)job.tried.push(route+'#item:'+round.rows[0].item)
  job.rounds.push({...round,...result})
  return result
 }
}
test('Two sets with only two-way cuts still need a three-way split',async()=>{
 const submit=await practice('strip/align')
 assert(!submit(set(0,false,true)).ready)
 const b=submit(set(1,true,false))
 assert.deepEqual(b.progress.map(x=>x.op),[2,2])
 assert(!b.ready)
 const fixed=one(b.next,false)
 const again=submit(fixed)
 assert(!again.ready&&again.next!==b.next)
 assert(!fixed.rows[0].firstClean)
 const repaired=one(again.next,true)
 const pass=submit(repaired)
 assert(pass.ready&&repaired.rows[0].firstClean)
 assert.equal(pass.progress.at(-1).op,3)
})
test('Two different unaided examples across sets clear practice, no forced third set',async()=>{
 for(const name of ['strip/align','strip/collect','strip/pair','carry/1','carry/2']){
  const submit=await practice(name)
  const a=set(0,false,true)
  assert(!submit(a).ready)
  assert(a.rows[0].example&&!a.rows[0].firstClean)
  const replay=set(0,false,true,true)
  assert.equal(submit(replay).progress.length,1)
  assert(!replay.rows.some(r=>r.firstClean))
  const b=set(1,false,true)
  const pass=submit(b)
  assert(pass.ready)
  assert.equal(pass.progress.filter(r=>r.firstClean).length,2)
 }
})
test('An unaided rehearsal can support progress but never adds first-seen evidence',async()=>{
 const submit=await practice('strip/collect')
 submit(set(0,false,false))
 const b=set(0,true,true,true)
 const pass=submit(b)
 assert(pass.ready&&pass.progress.every(x=>!x.firstClean))
 const retry=await practice('carry/1')
 const r=retry(set(0,false,true))
 const follow=one(r.next,true)
 assert(retry(follow).ready)
 assert(!follow.rows[0].example&&follow.rows[0].firstClean)
})
test('Every supplementary problem fits its diagram and excludes numerical checks',async()=>{
 const {extraItems}=await import('../tutor-progress.mjs')
 const {sizes,bands,otherBands}=await import('../tutor-strips.mjs')
 const occupied=new Set([...Object.values(bands).flat(),...Object.values(otherBands).flat(),
  [1,4,1,8],[1,3,2,9],[1,2,1,6],[1,5,1,10],[1,3,1,9],[1,4,1,6],[1,2,3,8],[1,5,1,3],[1,2,1,5],[1,3,1,6]].map(String))
 for(const [route,items] of Object.entries(extraItems)){
  for(const item of items){
   if(route.startsWith('carry/')){
    assert(item.every(n=>n>0&&n<10)&&item[0]+item[1]>10)
    assert(![96,68,98,79,99,56,88,59,77,78,47,84,76].includes(10*item[0]+item[1]))
    continue
   }
   assert(!occupied.has(String(item)))
   occupied.add(String(item))
   const [a,b,c,d]=item,{m,up,low}=sizes(item)
   assert(up*b===a*m&&low*d===c*m&&up+low<m&&m<=12)
   if(route==='strip/align')assert(m===d&&[2,3].includes(m/b))
   if(route==='strip/collect')assert(b===d)
   if(route==='strip/pair')assert([m/b,m/d].every(n=>[2,3,4,5].includes(n)))
  }
 }
})
