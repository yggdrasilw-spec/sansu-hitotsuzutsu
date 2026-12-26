"use strict";

const assert = require("node:assert/strict");
const { test } = require("node:test");
const { stages, problem, issue } = require("../prep-data.js");

test("horizontal addition conserves quantity when ten ones become one ten", () => {
  const rows = stages.flatMap(stage => stage.rows);
  assert.equal(new Set(rows.map(row => row.join("+"))).size,12);
  for (const row of rows) {
    const q = problem(row);
    assert.equal(10*(q.tens+q.carry)+q.left,row[0]+row[1]);
    assert.ok(q.left<10 && q.tens+q.carry<10);
  }
  assert.ok(stages[1].rows.map(problem).every(q => q.carry));
  const mixed = stages[2].rows.map(problem);
  assert.deepEqual([...new Set(mixed.map(q => q.carry))].sort(),[0,1]);
  assert.ok(mixed.some(q => q.left===0));
});

test("place, whole sum, exchange and carried-ten errors each have actionable feedback", () => {
  const q = problem([46,14]);
  assert.equal(issue(q,"pick",{picks:[0,1]}),"place");
  assert.equal(issue(q,"pick",{picks:[1,1]}),null);
  assert.equal(issue(q,"count",{number:"60"}),"whole");
  assert.equal(issue(q,"trade",{tiles:[]},"keep"),"needsTrade");
  assert.equal(issue(q,"trade",{tiles:Array(11)},"exchange"),"ten");
  assert.equal(issue(problem([42,35]),"trade",{tiles:[]},"keep"),null);
  assert.equal(issue(q,"write",{digits:["5","0"]}),"extraTen");
  assert.equal(issue(q,"write",{digits:["6",""]}),"empty");
  assert.equal(issue(q,"write",{digits:["6","0"]}),null);
});

test("short preparation and independent sets use fresh place-value calculations", () => {
  const {stages,followups,problem} = require("../prep-data.js");
  const original = stages.flatMap(s=>s.rows);
  const practice = followups.practice.rows;
  const solo = followups.solo.rows;
  const keys = [...original,...practice,...solo].map(row=>[...row].sort((a,b)=>a-b).join("+"));
  assert.equal(new Set(keys).size,keys.length);
  assert.deepEqual(followups.solo.phases,["pick","write"]);
  for (const bank of [practice,solo]) {
    assert.deepEqual(bank.map(row=>problem(row).carry),[1,0]);
    for (const row of bank) {
      const q = problem(row);
      assert.equal((q.tens+q.carry)*10+q.left,row[0]+row[1]);
    }
  }
});
