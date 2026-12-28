const test=require('node:test'),assert=require('node:assert/strict')
const {exerciseSteps,appUrl,dbUrl}=require('../db-links.js')
const {units}=require('../upper-curriculum-operations.js')
test('compare evidence using both denominators without changing the primary ratio route',()=>{
 const unit='g5-ratio-two-bases',route=unit+'/1',topic='tb-d5-stat-conclude'
 const {topics,items}=units[unit]
 assert.deepEqual(topics,['s5-base','s5-part','tb-d5-pie-band',topic])
 assert.deepEqual(exerciseSteps.find(r=>r[0]===route).slice(2),topics)
 assert.deepEqual(items.map(({whole,part,rows:[a,b]})=>Math.sign(a[part]*b[whole]-b[part]*a[whole])),[1,-1,0])
 assert.equal(new URL(dbUrl(route)).searchParams.get('topic'),'s5-base')
 assert.equal(new URL(dbUrl(route,topic)).searchParams.get('topic'),topic)
 assert.equal(new URL(appUrl(route,topic)).hash,'#'+route)
})
