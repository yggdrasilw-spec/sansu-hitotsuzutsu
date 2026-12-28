const test=require('node:test')
const assert=require('node:assert/strict')
test('Practice marks retain help, retry and independence separately',async()=>{
 const {marks}=await import('../tutor-session.mjs')
 assert.deepEqual(marks('carry',[[0,1,0],[0,0],[2,3]]).map(r=>r.clean),[false,true,false])
 assert.deepEqual(marks('division',[{support:0},{support:2},{support:0,retried:true}]).map(r=>r.clean),[true,false,false])
 assert.deepEqual(marks('fraction',[{outcome:'supported'},{outcome:'independent'}]).map(r=>r.clean),[false,true])
})
test('Strips preserve both lengths, have distinct choices and require varying cuts',async()=>{
 const {sizes,bands,otherBands}=await import('../tutor-strips.mjs')
 const all=[...Object.values(bands),...Object.values(otherBands)].flat()
 assert.equal(new Set(all.map(r=>JSON.stringify(r))).size,18)
 for(const item of all){
  const [a,b,c,d]=item,{m,up,low}=sizes(item)
  assert.equal(up*b,a*m)
  assert.equal(low*d,c*m)
  assert(up>0&&low>0&&up+low<m&&m<=12)
  assert([m,up,low].every(Number.isInteger))
  for(const k of [m/b,m/d])assert(k>=1&&k<=5)
 }
 assert.deepEqual(bands.align.map(r=>sizes(r).m/r[1]),[2,3,2])
 assert(bands.collect.every(r=>r[1]===r[3]))
 const {stripPractice}=await import('../tutor-strips.mjs')
 const app={querySelector:()=>({})}
 for(const part of ['align','pair','collect']){
  const work={results:[{}],round:0,moved:part==='collect'?3:0}
  stripPractice(app,part,{work},()=>{},()=>{})
  assert.match(app.innerHTML,/data-action-cue="strip"/)
  const choices=app.innerHTML.match(/data-strip="(?:cut|count)-\d+" data-kind="choice"/g)
  assert(choices?.length>=2)
 }
 assert(bands.pair.every(r=>sizes(r).m>Math.max(r[1],r[3])))
})
test('Second sets retain the operation with new examples',async()=>{
 const {alternate}=await import('../tutor-variants.mjs')
 const d=require('../division-data.js'),c=require('../carry-data.js'),f=require('../grade-five-division-fraction-data.js')
 const sumRows=c.stages.slice(0,3).flatMap((s,i)=>s.rows.concat(alternate('carry',i,s)))
 assert.equal(new Set(sumRows.map(String)).size,18)
 assert(sumRows.every(([a,b])=>a+b>10&&Math.max(a,b)<10))
 for(const [i,stage] of d.stages.slice(0,5).entries()){
  const other=alternate('division',i,stage,d)
  other.forEach((r,k)=>{
   assert.equal(r.mode,stage.rows[k].mode)
   assert.equal(r.d*r.q,d.total(r))
   assert.deepEqual(d.phases(stage,r),d.phases(stage,stage.rows[k]))
   assert(r.story.includes(String(r.q*r.d)))
   assert(r.d*r.q<=24)
   assert(!stage.rows.some(p=>r.d===p.d&&r.q===p.q))
  })
 }
 const stage=f.courses['fraction-add-subtract'].stages[0]
 for(const {model:m} of alternate('fraction-add-subtract',0,stage,d,f)){
  assert(m.n<m.d&&m.d*m.factor<=24)
  assert(!stage.rows.some(p=>p.model.d===m.d&&p.model.n===m.n))
 }
})
