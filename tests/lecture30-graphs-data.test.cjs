const {test}=require('node:test')
const assert=require('node:assert/strict')
const {exerciseSteps,dbUrl,appUrl}=require('../db-links.js')
const stage=require('../grade-five-graph-pattern-data.js').courses['part-graphs'].stages[6]
test('part-graphs/7 teaches chart choice for a purpose without changing the default topic',()=>{
 const route='part-graphs/7',subject='tb-d5-stat-analyze'
 assert.deepEqual(stage.topics,['tb-d5-pie-band',subject])
 assert.deepEqual(exerciseSteps.find(row=>row[0]===route).slice(2),stage.topics)
 assert.deepEqual(stage.rows.map(row=>row.answer),['棒グラフ','円グラフ','帯グラフ'])
 assert.equal(new URL(dbUrl(route)).searchParams.get('topic'),stage.topics[0])
 assert.equal(new URL(dbUrl(route,subject)).searchParams.get('topic'),subject)
 assert.equal(new URL(appUrl(route,subject)).hash,'#'+route)
})
