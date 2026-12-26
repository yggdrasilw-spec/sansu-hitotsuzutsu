"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const clock = require("../half-data.js");

test("the half-clock progression and its recovery clocks cover the full domain without duplicates", () => {
  assert.deepEqual(clock.stages.map(stage => stage.kind), ["short","long","both","guided","read"]);
  assert.deepEqual(clock.stages.map(stage => stage.rows.length), [3,3,3,3,4]);
  const rows = [...clock.stages.flatMap(stage=>stage.rows),...clock.alternatives];
  assert.deepEqual(rows.map(([hour,minute])=>hour*60+minute).sort((a,b)=>a-b),
    Array.from({length:24},(_,i)=>60+i*30));
  assert.equal(clock.alternatives.length,2*clock.stages.at(-1).rows.length);
});

test("hands and written times agree with an independent clock oracle at each half hour", () => {
  for (let minute=0; minute<720; minute+=30) {
    const hour = Math.floor(minute/60)||12;
    const elapsed = minute%60;
    const row = [hour,elapsed];
    const dial = clock.hands(row);
    assert.equal(dial.short*15%360,minute/2);
    assert.equal(dial.long*30%360,elapsed*6);
    assert.equal(clock.check("both",row,dial),null);
    assert.equal(clock.check("read",row,{short:hour,long:elapsed}),null);
    for (let short=2;short<=25;short++) {
      assert.equal(clock.check("short",row,{short}) === null,short*15%360 === minute/2);
    }
    for (let long=1;long<=12;long++) {
      assert.equal(clock.check("long",row,{long}) === null,long*30%360 === elapsed*6);
    }
  }
});

test("missing, out-of-range and swapped entries are classified separately, including 12 and 0", () => {
  assert.equal(clock.check("read",[12,0],{short:"１２",long:"００"}),null);
  assert.deepEqual(clock.check("read",[12,0],{short:"12",long:""}),{name:"long",type:"blank"});
  assert.deepEqual(clock.check("read",[12,0],{short:"0",long:"0"}),{name:"short",type:"range"});
  assert.deepEqual(clock.check("read",[12,0],{short:"12",long:"60"}),{name:"long",type:"range"});
  assert.deepEqual(clock.check("read",[12,0],{short:"12",long:"30"}),{name:"long",type:"wrong"});
  assert.deepEqual(clock.check("both",[12,30],{short:2,long:6}),{name:"short",type:"wrong"});
  assert.deepEqual(clock.check("both",[12,30],{short:25,long:12}),{name:"long",type:"wrong"});
});
