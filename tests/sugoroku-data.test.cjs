"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { stages, example, boardNumbers, issueFor } = require("../sugoroku-data.js");
const check = (q,kind,position,value="") => issueFor(q,kind,{position,value});

test("sugoroku routes require progressively less support and use distinct number pairs", () => {
  assert.deepEqual(stages.map(s => s.phases), [["start","move"],["move","land"],["move","equation"],["equation"]]);
  assert.deepEqual(stages.map(s => s.rows.length),[3,3,3,3]);
  assert.equal(stages[3].solo,true);
  const pairs = [example,...stages.flatMap(s => s.rows)].map(q => [...q].sort((a,b) => a-b).join("+"));
  assert.equal(new Set(pairs).size,pairs.length);
});

test("each displayed position is graded against the count of adjacent gaps", () => {
  for (const q of [example,...stages.flatMap(s => s.rows)]) {
    const [start,moves] = q;
    const cells = boardNumbers(q);
    const origin = cells.indexOf(start);
    for (const [i,position] of cells.entries()) {
      assert.equal(!check(q,"start",position),i === origin);
      assert.equal(!check(q,"move",position),i === origin+moves);
      assert.equal(!check(q,"land",null,String(position)),i === origin+moves);
      assert.equal(!check(q,"equation",null,start+"+"+moves+"="+position),i === origin+moves);
    }
    assert.ok(cells.length <= 7);
    assert.ok(cells.every((n,i) => !i || n-cells[i-1] === 1));
  }
});

test("wrong starts, off-by-one jumps and the three equation roles get distinct feedback", () => {
  const q = [7,3];
  assert.equal(check(q,"start",null),"choose");
  assert.equal(check(q,"move",9),"countedStart");
  assert.equal(check(q,"move",11),"extra");
  assert.equal(check(q,"move",8),"short");
  assert.equal(check(q,"land",null,"３"),"distance");
  assert.equal(check(q,"land",null,"７"),"startRead");
  assert.equal(check(q,"equation",null,"3+7=10"),"first");
  assert.equal(check(q,"equation",null,"7+10=3"),"second");
  assert.equal(check(q,"equation",null,"7−3=4"),"operator");
  assert.equal(check(q,"equation",null,"7+3"),"format");
  assert.equal(check(q,"equation",null,"７ ＋ ３ ＝ １０"),"");
  assert.equal(check([6,0],"move",6),"");
  assert.equal(check([6,0],"move",7),"extra");
});
