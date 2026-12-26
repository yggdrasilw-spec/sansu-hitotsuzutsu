"use strict";

const assert = require("node:assert/strict");
const data = require("../time-calc-data.js");

module.exports = async ({hash,wait,evalIn,dimensions,noOverflow,focus,enter,touch,text,send,shot}) => {
  const key = async selector => { await focus(selector); await enter(); };
  const check = () => key("#time-check");
  const position = () => evalIn('Number(document.querySelector("#time-position").value)');
  const move = n => evalIn('(()=>{const e=document.querySelector("#time-position");e.value='+n+
    ';e.dispatchEvent(new Event("input",{bubbles:true}));})()');
  const input = async (i,value) => {
    await focus("#time-value-"+i);
    await evalIn('document.querySelector("#time-value-'+i+'").select()');
    await send("Input.insertText",{text:String(value)});
  };
  const right = async () => {
    for (const type of ["keyDown","keyUp"]) await send("Input.dispatchKeyEvent",
      {type,key:"ArrowRight",code:"ArrowRight",windowsVirtualKeyCode:39});
  };

  await dimensions(320,800,true);
  await hash("#time-calc",".time-calc-lesson .group-menu");
  assert.equal(await evalIn('document.querySelectorAll(".time-calc-lesson li").length'),9);
  let questions = 0, checks = 0;
  for (const [i,stage] of data.stages.entries()) {
    await hash("#time-calc/"+(i+1),"#time-check");
    for (const [j,q] of stage.rows.entries()) {
      const answer = data.expected(q);
      await dimensions([320,390,1024][j%3],800,true);
      if (stage.solo) {
        assert.ok(await evalIn('!document.querySelector("#time-hint,#time-position,.time-face,.time-model,.time-span,[data-guide]")'));
      }
      assert.ok(await noOverflow(),"prompt fits at stage "+(i+1));
      if (q.kind === "classify") {
        if (!i && !j) {
          await touch("#time-span");
          await check();
          assert.match(await text("#time-help"),/ひとところ/);
        }
        await touch("#time-"+answer);
      } else {
        if (!stage.solo) {
          if (i === 2 && j === 0) {
            await check();
            assert.match(await text("#time-help"),/あと すこし/);
            await key("#time-hint-more");
            assert.ok(await evalIn('!!document.querySelector(".time-mark.boundary")'));
            await key("#time-hint-more");
            assert.ok(await evalIn('document.querySelector("#time-more-jump").hasAttribute("data-guide")'));
            await key("#time-hint-more");
            assert.match(await text("#time-help"),/1時48分/);
            await shot("time-calc-across-h4-320");
            await focus("#time-position");
            await right();
            assert.equal(await position(),1);
            await send("Page.reload");
            await wait('document.readyState==="complete" && !!document.querySelector(".time-calc-lesson #time-position")');
            assert.equal(await position(),1);
            await key("#time-undo");
            assert.equal(await position(),0);
            await evalIn('document.querySelector("#time-position").scrollIntoView({block:"center"})');
            const {x,y,width,height} = JSON.parse(await evalIn('JSON.stringify(document.querySelector("#time-position").getBoundingClientRect())'));
            await send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[{x:x+8,y:y+height/2}]});
            for (const fraction of [.2,.45,.65]) await send("Input.dispatchTouchEvent",
              {type:"touchMove",touchPoints:[{x:x+width*fraction,y:y+height/2}]});
            await send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});
            assert.ok(await position() > 10,"finger drag moves the clock");
            assert.ok(await evalIn('!!document.querySelector(".time-arc")'));
            await key("#time-undo");
            assert.equal(await position(),0);
          }
          if (i === 4 && j === 0) {
            await touch("#time-more");
            await check();
            assert.match(await text("#time-help"),/反対/);
            await touch("#time-less-jump");
            assert.equal(await position(),-9);
          }
          if (i === 7 && j === 0) {
            assert.ok(await evalIn('!!document.querySelector(".time-second-hand")'));
            await touch("#time-group");
            assert.match(await text("#time-help"),/一まわり/);
          }
          await move(q.offset);
          assert.equal(await position(),q.offset);
          if (data.canGroup(q)) {
            await touch("#time-group");
            assert.equal(await evalIn('document.querySelectorAll(".time-exchange strong").length'),Math.floor(q.offset/60));
            if (i === 7 && j === 0) await shot("time-calc-seconds-grouped-320");
          }
          await check();
          checks++;
          await wait('!!document.querySelector("#time-value-0")');
        }
        if (stage.solo && j === 1) {
          await input(0,999);
          await check();
          assert.match(await text("#time-status"),/もういちど/);
          assert.ok(await evalIn('!document.querySelector("#time-help,.time-face")'));
        }
        if (i === 2 && j === 0) {
          await input(0,"３３分");
          await check();
          assert.match(await text("#time-help"),/時を またぐ/);
          assert.match(await text(".time-readout"),/14分 ＋ 13分/);
          await touch("#time-keys");
          await input(0,"");
          await touch("#time-digit-2");
          await touch("#time-digit-9");
          await touch("#time-erase");
          await touch("#time-digit-7");
        } else if (data.periodAnswer(q)) {
          const period = data.reached(q) < 720 ? "午前" : "午後";
          if (i === 5 && j === 0) {
            await touch("#time-am");
            await input(0,"１２：０８");
            await check();
            assert.match(await text("#time-help"),/お昼の 12時/);
            await touch("#time-pm");
          } else {
            await input(0,period+answer[0]+"時"+answer[1]+"分");
          }
        } else if (i === 7 && j === 0) {
          await input(0,"１分１６秒");
        } else {
          if (i === 7 && j === 1) {
            await input(0,"２１５秒");
            await check();
            assert.match(await text("#time-help"),/100で/);
          }
          for (const [n,value] of answer.entries()) await input(n,value);
        }
      }
      await check();
      checks++;
      await wait('!!document.querySelector("#time-next")');
      assert.ok(await noOverflow(),"answer fits at stage "+(i+1));
      await key("#time-next");
      questions++;
    }
    assert.match(await text("#time-prompt"),/おしまい/);
    if (stage.solo) assert.match(await text(".time-lesson"),/9 \/ 10 もん/);
  }
  assert.equal(questions,34);
  assert.equal(checks,55);
  console.log("Grade 3 time: 34 questions, 55 successful checks, H0–H4, 320/390/1024px, touch, keys, persistence and 10 solo questions.");
};
