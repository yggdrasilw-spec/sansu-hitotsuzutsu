"use strict";

const assert = require("node:assert/strict");
const test = require("node:test");
const {courses,hintSets,variant,parseNumber} = require("../grade-five-data.js");

test("小数の倍: 基準、0.1倍の操作、3種類の未知量を独立に検算する",()=>{
  const course=courses["decimal-times"];
  const found=new Set();
  for (const stage of course.stages) {
    stage.rows.forEach((row,index)=>{
      for (const item of [row,variant(course,stage,index,"practice"),variant(course,stage,index,"retry")]) {
        const inputs=[...item.story.matchAll(/(\d+(?:\.\d+)?)\s*(cm|倍)/g)].map(match=>Number(match[1]));
        switch(item.kind) {
          case "base": {
            const [,reference]=item.prompt.match(/は (\S+)の テープの 何倍/);
            assert.equal(item.answer,reference);
            assert.equal(new Set(item.choices).size,2);
            break;
          }
          case "scale": {
            const [multiplier]=item.prompt.match(/\d+\.\d+(?=倍に)/);
            assert.equal(item.answer,Math.round(Number(multiplier)*10));
            assert.ok(item.answer>0 && item.answer<10);
            break;
          }
          case "product": assert.equal(item.answer,Number((inputs[0]*inputs[1]).toFixed(2))); break;
          case "factor": assert.ok(Math.abs(item.answer-inputs[1]/inputs[0])<1e-12); break;
          case "original": assert.ok(Math.abs(item.answer-inputs[0]/inputs[1])<1e-12); break;
        }
        if (item.equation) {
          const [a,op,b]=item.equation.answer.split(" ");
          assert.ok(Math.abs(item.answer-(op==="×"?Number(a)*Number(b):Number(a)/Number(b)))<1e-12);
          assert.equal(new Set(item.equation.choices).size,2);
        }
        if (item.kind==="factor") found.add(Math.sign(item.answer-1));
        assert.equal(hintSets[item.kind].length,4);
      }
    });
  }
  assert.deepEqual(found,new Set([-1,1]));
});

test("図形の角: 三角形・四角形・凸多角形の角と分割を検算する",()=>{
  const course=courses["shape-angles"];
  for (const stage of course.stages) {
    stage.rows.forEach((row,index)=>{
      for (const item of [row,variant(course,stage,index,"practice"),variant(course,stage,index,"retry")]) {
        const angles=[...item.story.matchAll(/(\d+)°/g)].map(match=>Number(match[1]));
        switch(item.kind) {
          case "tri": assert.equal([...angles,item.answer].reduce((a,b)=>a+b,0),180); break;
          case "quad": assert.equal([...angles,item.answer].reduce((a,b)=>a+b,0),360); break;
          case "shape": {
            if (item.story.includes("正三角形")) assert.equal(item.answer*3,180);
            else if (item.prompt.includes("反対")) assert.equal(item.answer,angles[0]);
            else assert.equal(item.answer+angles[0],180);
            break;
          }
          case "split": assert.deepEqual(item.answer,item.choices.slice(1,-1)); break;
          case "sum":
          case "regular": {
            const n=Number(item.story.match(/\d+/)[0]);
            const sum=item.kind==="regular"?n*item.answer:item.answer;
            assert.equal(sum,180*n-360);
            break;
          }
        }
        if (item.unit==="°") assert.ok(Number.isInteger(item.answer) && item.answer>0);
        assert.equal(hintSets[item.kind].length,4);
      }
    });
  }
});

test("初回の固有問題と自力確認、再練習に出す問題は別の問題として扱う",()=>{
  for (const course of [courses["decimal-times"],courses["shape-angles"]]) {
    const rows=course.stages.flatMap(stage=>stage.rows);
    const signature=item=>JSON.stringify([item.kind,item.story,item.prompt,item.model?.n,item.model?.rotation]);
    assert.equal(new Set(rows.map(signature)).size,22);
    for (const stage of course.stages) {
      stage.rows.forEach((item,index)=>{
        const practice=variant(course,stage,index,"practice");
        const retry=variant(course,stage,index,"retry");
        assert.notEqual(signature(practice),signature(item));
        assert.notEqual(signature(retry),signature(item));
        assert.notEqual(signature(retry),signature(practice));
        if (!["tri","quad","base","scale","split","shape"].includes(retry.kind)) assert.equal(retry.model,null);
      });
    }
  }
});

test("全角、小数点、空白、適合する単位を受理し、異なる単位や不正数は拒否する",()=>{
  for (const [input,unit,value] of [["１２．５０ ｃｍ","cm",12.5],["．５倍","倍",0.5],["１３５度","°",135],
    ["２つ","つ",2],["３°","°",3],["2mm","cm",null],[" -2 ","°",null],["2e2","°",null],["","°",null],["2倍3","倍",null]]) {
    assert.equal(parseNumber(input,unit),value);
  }
});
