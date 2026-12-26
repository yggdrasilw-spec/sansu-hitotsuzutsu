"use strict";

const assert = require("node:assert/strict");
const {test} = require("node:test");
const {stages,anchor,faceNumber,nextHour,choices,exampleStart,check} = require("../minute-data.js");

test("five stages cover major ticks, fine ticks, and both sides of the hour", () => {
  assert.equal(stages.length,5);
  assert.equal(stages.flatMap(stage=>stage.rows).length,16);
  const boundary = stages[3].rows.slice(0,3).map(([row])=>row);
  assert.deepEqual(boundary,[[11,59],[12,0],[12,1]]);
  assert.equal(nextHour(12),1);
  for (let m=0;m<60;m++) {
    const start=anchor(m);
    assert.equal(start%5,0);
    assert.ok(start<=m && m-start<=4);
    assert.equal(faceNumber(m),Math.floor(m/5)||12);
  }
});

test("base, worked example and retry clocks are distinct with matching task difficulty", () => {
  const used = new Set();
  for (const {kind,rows} of stages) {
    for (const row of rows) {
      assert.equal(row.length,3);
      const [base,example,retry] = row;
      assert.notEqual(base[0],retry[0]);
      for (const [hour,minute] of row) {
        assert.ok(Number.isInteger(hour) && hour>=1 && hour<=12);
        assert.ok(Number.isInteger(minute) && minute>=0 && minute<=59);
        assert.ok(!used.has(hour+":"+minute));
        used.add(hour+":"+minute);
        assert.equal(minute===0,base[1]===0);
        assert.equal(minute===59,base[1]===59);
        assert.equal(minute%5===0,base[1]%5===0);
        assert.equal(check(kind,[hour,minute],{hour,minute}),null);
      }
      if (kind==="choose") {
        const options=choices(base[1]);
        assert.equal(new Set(options).size,3);
        assert.ok(options.includes(base[1]));
        assert.ok(options.every(n=>n%5===0 && n>=0 && n<60));
      }
      if (kind==="trace") {
        assert.ok(base[1]-anchor(base[1])>=1);
        assert.ok(retry[1]-anchor(retry[1])>=1);
      }
      const [startHour,startMinute] = exampleStart(example);
      if (example[1]===0) {
        assert.equal(startMinute,59);
        assert.equal(nextHour(startHour),example[0]);
      } else {
        assert.equal(startHour,example[0]);
        assert.ok(example[1]-startMinute>=1 && example[1]-startMinute<=5);
      }
    }
  }
});

test("checks numerical writing and rejects the next hour before the boundary", () => {
  assert.equal(check("read",[11,59],{hour:"１１",minute:"５９"}),null);
  assert.equal(check("read",[12,0],{hour:"12",minute:"00"}),null);
  assert.equal(check("read",[12,1],{hour:12,minute:1}),null);
  assert.deepEqual(check("read",[11,59],{hour:12,minute:59}),{name:"hour",type:"wrong"});
  assert.deepEqual(check("read",[12,0],{hour:12,minute:60}),{name:"minute",type:"range"});
  assert.deepEqual(check("trace",[7,21],{minute:""}),{name:"minute",type:"blank"});
  assert.deepEqual(check("place",[3,0],{minute:1}),{name:"minute",type:"wrong"});
});
