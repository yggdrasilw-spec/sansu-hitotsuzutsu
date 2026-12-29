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
  await dimensions(320,800,true);
  await hash("#time-calc",".time-calc-lesson .group-menu");
  assert.equal(await evalIn('document.querySelectorAll(".time-calc-lesson li").length'),9);
  let questions = 0, checks = 0;
  for (const [i,stage] of data.stages.entries()) {
    await hash("#time-calc/"+(i+1),stage.splitAtHour ? "#time-split-demo" : stage.jumpTime ? "#time-jump-demo" : "#time-check");
    if (stage.splitAtHour) {
      await touch("#time-split-demo");
      assert.match(await text(".time-split-current"),/8時/);
      await send("Page.reload");
      await wait('document.readyState==="complete" && !!document.querySelector("#time-split-demo")');
      assert.match(await text(".time-split-parts"),/9分/);
      await key("#time-split-demo");
      assert.match(await text("#time-prompt"),/21分間/);
      await key("#time-split-demo");
      assert.ok(await evalIn('!document.querySelector("#time-position,.time-split-parts")'));
      await wait('!!document.querySelector("#time-stop-14[data-lesson-target]")');
      assert.ok(await evalIn('!document.querySelector(".time-split-line .lesson-action-note")'));
    }
    if (stage.jumpTime) {
      const back = stage.rows[0].kind === "earlier";
      await touch("#time-jump-demo");
      assert.match(await text("#time-prompt"),back ? /4時/ : /8時/);
      await key("#time-jump-demo");
      assert.match(await text("#time-prompt"),back ? /3時41分/ : /8時15分/);
      await key("#time-jump-demo");
      assert.ok(await evalIn('!document.querySelector("#time-position")'));
    }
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
        if (stage.splitAtHour) {
          const stops = data.splitStops(q);
          if (j === 0) {
            await touch("#time-stop-"+q.offset);
            assert.match(await text("#time-help"),/ちょうどの 時/);
            await key("#time-hint-more");
            assert.ok(await evalIn('!!document.querySelector(".time-split-mark [data-guide]")'));
            await key("#time-hint-more");
            await key("#time-hint-more");
            assert.match(await text("#time-help"),/1時48分/);
            await shot("time-calc-across-h4-320");
            await key("#time-hint");
            await touch("#time-stop-"+stops[0]);
            assert.match(await text(".time-split-current"),/10時/);
            await send("Page.reload");
            await wait('document.readyState==="complete" && !!document.querySelector("#time-undo")');
            assert.match(await text(".time-split-parts"),/14分/);
            await key("#time-undo");
            assert.match(await text(".time-split-current"),/9時46分/);
          }
          for (const stop of stops) {
            const selector = "#time-stop-"+stop;
            await (j === 0 ? touch(selector) : key(selector));
          }
          assert.match(await text(".ruler-fields"),/分/);
          if (j === 2) {
            assert.ok(await evalIn('!document.querySelector(".time-split-parts,#time-help")'));
            assert.ok(await noOverflow());
            await shot("time-calc-independent-1024");
          }
        } else if (stage.jumpTime && q.kind === "earlier") {
          if (j === 0) {
            await touch("#time-jump-right");
            assert.match(await text("#time-help"),/反対/);
            assert.ok(await evalIn('!document.querySelector("#time-advance-1")'));
            await touch("#time-jump-left");
            assert.ok(await evalIn('!document.querySelector("#time-help")'));
            await check();
            assert.match(await text("#time-help"),/のこって/);
            await key("#time-advance-60");
            await check();
            assert.match(await text("#time-help"),/もどりすぎ/);
            await touch("#time-undo");
            assert.match(await text(".time-jump-progress"),/6時48分.*のこり 23分/);
            for (const n of [10,10,1,1,1]) await touch("#time-advance-"+n);
          } else if (j === 1) {
            await touch("#time-jump-left");
            await touch("#time-advance-hour");
            await send("Page.reload");
            await wait('!!document.querySelector("#time-advance-hour")');
            assert.match(await text(".time-jump-progress"),/3時0分.*のこり 16分/);
            for (const n of [10,5,1]) await key("#time-advance-"+n);
          } else {
            await key("#time-jump-left");
            assert.ok(await evalIn('!document.querySelector(".time-jump-progress,#time-advance-hour,#time-help")'));
            for (const n of [60,10,5]) await key("#time-advance-"+n);
            assert.match(await text(".time-readout"),/75分 もどった/);
            await shot("time-calc-earlier-two-hours-1024");
          }
          assert.ok(await noOverflow());
          await check();
          checks++;
          await wait('!!document.querySelector("#time-value-0")');
        } else if (stage.jumpTime) {
          if (j === 0) {
            await touch("#time-advance-60");
            await check();
            assert.match(await text("#time-help"),/行きすぎ/);
            await key("#time-undo");
            assert.match(await text(".time-jump-progress"),/あと 23分/);
            await key("#time-hint");
            await touch("#time-advance-10");
            await send("Page.reload");
            await wait('!!document.querySelector("#time-advance-10")');
            assert.match(await text(".time-jump-progress"),/あと 13分/);
            await touch("#time-advance-10");
            for (let n=0;n<3;n++) await key("#time-advance-1");
          } else if (j === 1) {
            await touch("#time-advance-hour");
            assert.match(await text(".time-jump-progress"),/いま 10時0分 ・ あと 18分/);
            for (const n of [10,5,1,1,1]) await touch("#time-advance-"+n);
          } else {
            assert.ok(await evalIn('!document.querySelector(".time-jump-progress,#time-advance-hour,#time-help")'));
            for (const n of [60,10,10,10]) await key("#time-advance-"+n);
            assert.match(await text(".time-readout"),/90分/);
            await shot("time-calc-finish-two-hours-1024");
          }
          assert.ok(await noOverflow());
          await check();
          checks++;
          await wait('!!document.querySelector("#time-value-0")');
        } else if (!stage.solo) {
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
        if (i === 2 && j === 0) {
          await input(0,"３３分");
          await check();
          assert.match(await text("#time-help"),/時を またぐ/);
          assert.match(await text(".time-split-parts"),/14分.*13分/s);
          await touch("#time-keys");
          await input(0,"");
          await touch("#time-digit-2");
          await touch("#time-digit-9");
          await touch("#time-erase");
          await touch("#time-digit-7");
        } else if (stage.jumpTime && q.kind === "earlier" && j === 0) {
          await input(0,answer[0]-1);
          await input(1,answer[1]);
          await check();
          assert.match(await text("#time-help"),/長い はり/);
          await input(0,answer[0]);
        } else if (stage.jumpTime && j === 0) {
          await input(0,answer[0]);
          await input(1,q.offset);
          await check();
          assert.match(await text("#time-help"),/長い はり/);
          await input(1,answer[1]);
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
    if (stage.splitAtHour) assert.match(await text(".time-lesson"),/2 \/ 3 もん/);
    if (stage.jumpTime) assert.match(await text(".time-lesson"),/2 \/ 3 もん/);
    if (stage.solo) assert.match(await text(".time-lesson"),/10 \/ 10 もん/);
  }
  assert.equal(questions,34);
  assert.equal(checks,52);
  await evalIn(`(() => {
    const key = "sansu-hitotsuzutsu-time-calc-v1";
    const saved = JSON.parse(localStorage.getItem(key));
    saved[2] = {
      results:[{level:1,wrong:false}], keys:false, phase:"answer", position:35,
      grouped:false, hint:0, level:0, issue:"", wrong:false, values:["3",""],
      field:0, selection:"", period:""
    };
    localStorage.setItem(key,JSON.stringify(saved));
  })()`);
  await hash("#time-calc/3","#time-value-0");
  assert.equal(await evalIn('document.querySelector("#time-value-0").value'),"3");
  await input(0,35);
  await check();
  await key("#time-next");
  assert.ok(await evalIn('!!document.querySelector("#time-stop-8") && !document.querySelector("#time-split-demo")'));
  await evalIn(`(() => {
    const key = "sansu-hitotsuzutsu-time-calc-v1";
    const saved = JSON.parse(localStorage.getItem(key));
    saved[3] = {
      results:[], keys:false, phase:"trace", position:13, previous:{position:12,grouped:false},
      grouped:false, hint:0, level:0, issue:"", wrong:false, values:["",""],
      field:0, selection:"", period:""
    };
    localStorage.setItem(key,JSON.stringify(saved));
  })()`);
  await hash("#time-calc/4","#time-position");
  assert.equal(await position(),13);
  await key("#time-undo");
  assert.equal(await position(),12);
  await move(23);
  await check();
  await input(0,3);
  await input(1,52);
  await check();
  await key("#time-next");
  assert.ok(await evalIn('!!document.querySelector("#time-advance-hour") && !document.querySelector("#time-jump-demo")'));
  await evalIn(`(() => {
    const key = "sansu-hitotsuzutsu-time-calc-v1";
    const saved = JSON.parse(localStorage.getItem(key));
    saved[4] = {
      results:[], keys:false, phase:"trace", position:-11, previous:{position:-10,grouped:false},
      grouped:false, hint:0, level:0, issue:"", wrong:false, values:["",""],
      field:0, selection:"", period:""
    };
    localStorage.setItem(key,JSON.stringify(saved));
  })()`);
  await hash("#time-calc/5","#time-position");
  assert.equal(await position(),-11);
  await key("#time-undo");
  assert.equal(await position(),-10);
  console.log("Grade 3 time: 34 questions, 52 successful checks plus 7 landmark moves, H0–H4, 320/390/1024px, touch, keys, persistence and 10 solo questions.");
};
