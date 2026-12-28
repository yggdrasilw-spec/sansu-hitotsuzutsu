const assert = require('node:assert/strict')
const {test} = require('node:test')
const {exerciseSteps, appUrl, dbUrl} = require('../db-links.js')
for (const [route,primary,extra] of [
 ['group/4','as-sub-basic','tb-m-partwhole'],
 ['measure-length/6','tb-me3-length-measure','s3-km']
]) test(route+' keeps original entry and returns to '+extra,()=>{
 const [unit,step]=route.split('/')
 const stage=require('../'+unit+'-data.js').stages[step-1]
 const [,,...ids]=exerciseSteps.find(([id])=>id===route)
 assert.deepEqual(ids,stage.topics)
 assert.equal(ids[0],primary)
 assert.ok(ids.includes(extra))
 assert.equal(new URL(dbUrl(route)).searchParams.get('topic'),primary)
 assert.equal(new URL(dbUrl(route,extra)).searchParams.get('topic'),extra)
 const dest=new URL(appUrl(route,extra))
 assert.equal(dest.hash,'#'+route)
 assert.equal(dest.searchParams.get('topic'),extra)
})
