"use strict";

const assert = require("node:assert/strict");
const {stages,expected} = require("../time-data.js");

module.exports = async ({hash,wait,evalIn,dimensions,noOverflow,focus,enter,touch,text,send,shot}) => {
  const key = async selector => { await focus(selector); await enter(); };
  const check = () => key("#time-check");
  const position = () => evalIn('Number(document.querySelector("#time-position").value)');
  const input = async (i,value) => {
    await focus("#time-value-"+i);
    await evalIn('document.querySelector("#time-value-'+i+'").select()');
    await send("Input.insertText",{text:String(value)});
  };
  const arrow = async (name,code) => {
    for (const type of ["keyDown","keyUp"]) await send("Input.dispatchKeyEvent",
      {type,key:"Arrow"+name,code:"Arrow"+name,windowsVirtualKeyCode:code});
  };
  await dimensions(320,760,true);
  await evalIn('location.hash = "#time"');
  await wait('location.hash === "#time" && !!document.querySelector(".time-lesson details")');
  assert.equal(await evalIn('document.querySelectorAll(".time-lesson li").length'),7);
  let questions = 0, checks = 0;
  for (const [i,stage] of stages.entries()) {
    if(i===0){
      await hash("#time/1","#time-demo");
      assert.equal(await evalIn('document.querySelectorAll(".time-classify-example .time-face").length'),1);
      await touch("#time-demo");
      await send("Page.reload");
      await wait('document.readyState === "complete" && !!document.querySelector("#time-demo")');
      assert.equal(await evalIn('document.querySelectorAll(".time-classify-example .time-face").length'),2);
      assert.match(await text("#time-prompt"),/20分.*あいだ/);
      assert.ok(await noOverflow());
      await key("#time-demo");
      await wait('document.querySelector("#lesson-action-note")?.dataset.actionCue === "choose"');
      assert.equal(await evalIn('document.querySelectorAll("[data-answer-kind=choice][data-lesson-target=choose]").length'),2);
      assert.match(await text("#lesson-action-note"),/えらぶ/);
    } else if(i<6) {
      await hash("#time/"+(i+1),"#time-trace-demo");
      const moves=i===4?3:2;
      for(let turn=0;turn<moves;turn++){
        await (turn%2 ? key : touch)("#time-trace-demo");
        if(i===1 && turn===0){
          assert.match(await text("#time-prompt"),/9時0分/);
          await send("Page.reload");
          await wait('document.readyState === "complete" && !!document.querySelector("#time-trace-demo")');
          assert.match(await text("#time-prompt"),/9時0分/);
        }
      }
      assert.match(await text("#time-prompt"),[/./,/20分間/,/8時5分/,/3時50分/,/1時間10分/,/午後 12時15分/][i]);
      await key("#time-trace-demo");
      await wait('!!document.querySelector("#time-check")');
      assert.equal(await position(),0);
      assert.match(await text(".time-slider"),/つまみ/);
    } else await hash("#time/"+(i+1),"#time-check");
    for (const [j,q] of stage.rows.entries()) {
      const answer = expected(q);
      if (stage.solo) {
        await dimensions(j%2 ? 390 : 1024,768,true);
        assert.ok(await evalIn('!document.querySelector("#time-hint,#time-position,.time-face,.time-model,.time-span,[data-guide]")'));
      }
      if (q.kind === "classify") {
        if (!i && !j) {
          await touch("#time-span");
          await check();
          assert.match(await text("#time-help"),/ひとところ/);
        }
        if(stage.solo&&!j){
          await touch("#time-point");
          await check();
          assert.equal(await evalIn('document.querySelector("#time-check").disabled'),true);
          await touch("#time-practice");
          assert.match(await text("#time-prompt"),/図書室が 開いた/);
          assert.ok(await evalIn('!!document.querySelector("#time-hint")'));
          await touch("#time-point");
          await check();
          await key("#time-retry");
          assert.match(await text("#time-prompt"),/図書室で 本を 読んだ/);
          assert.ok(await evalIn('!document.querySelector("#time-hint,#time-trace-demo,#time-span[aria-pressed=true]")'));
          await send("Page.reload");
          await wait('document.readyState === "complete" && !!document.querySelector("#time-check")');
          assert.match(await text("#time-prompt"),/図書室で 本を 読んだ/);
        }
        await touch("#time-"+answer);
      } else {
        if (!stage.solo) {
          if (!j && i === 1) {
            await check();
            assert.match(await text("#time-help"),/あと すこし/);
            await key("#time-hint-more");
            assert.ok(await evalIn('!!document.querySelector(".time-line .boundary")'));
            await key("#time-hint-more");
            assert.ok(await evalIn('document.querySelector("#time-more").hasAttribute("data-guide")'));
            await key("#time-hint-more");
            assert.match(await text("#time-help"),/6時55分/);
            await shot("time-h4-320");
            await key("#time-hint");
            await focus("#time-position");
            await arrow("Right",39);
            assert.equal(await position(),5);
            await send("Page.reload");
            await wait('document.readyState === "complete" && !!document.querySelector("#time-position")');
            assert.equal(await position(),5);
            await key("#time-undo");
            assert.equal(await position(),0);
            await evalIn('document.querySelector("#time-position").scrollIntoView({block:"center"})');
            const {x,y,width} = await evalIn('JSON.stringify(document.querySelector("#time-position").getBoundingClientRect())').then(JSON.parse);
            const center = x+width/2;
            await send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[{x:center,y:y+24}]});
            for (const offset of [20,38,58]) await send("Input.dispatchTouchEvent",{type:"touchMove",touchPoints:[{x:center+offset,y:y+24}]});
            await send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});
            assert.ok(await position() >= 15,"finger tracing moves the clock");
            assert.ok(await evalIn('!!document.querySelector(".time-arc")'));
            await key("#time-undo");
            assert.equal(await position(),0);
          }
          if (!j && i === 3) {
            await touch("#time-more");
            await check();
            assert.match(await text("#time-help"),/反対/);
          }
          if (!j && i === 4) {
            await touch("#time-group");
            assert.match(await text("#time-help"),/60分に とどいて/);
          }
          while (await position() < q.offset) await touch("#time-more");
          while (await position() > q.offset) await key("#time-less");
          if (q.kind === "bundle") {
            await key("#time-group");
            assert.match(await text(".time-exchange"),/1時間/);
          }
          await check();
          checks++;
          await wait('!!document.querySelector("#time-value-0")');
        }
        if (q.period) {
          if (!stage.solo && j === 0) {
            await input(0,"午前１２時１５分");
            await check();
            assert.match(await text("#time-help"),/お昼の 12時/);
          }
          const period = q.start+q.offset < 720 ? "午前" : "午後";
          await input(0,period+answer[0]+"時"+answer[1]+"分");
        } else if (!stage.solo && i === 1 && !j) {
          await touch("#time-keys");
          await focus("#time-value-0");
          await touch("#time-digit-2");
          await touch("#time-digit-5");
          await touch("#time-erase");
          await touch("#time-digit-5");
        } else {
          for (const [n,value] of answer.entries()) await input(n,value);
        }
      }
      await check();
      checks++;
      await wait('!!document.querySelector("#time-next")');
      assert.ok(await noOverflow(),"time "+(i+1)+"/"+(j+1)+" fits");
      await key("#time-next");
      questions++;
    }
    assert.match(await text("#time-prompt"),/おしまい/);
    if (stage.solo) {
      assert.match(await text(".time-lesson"),/4 \/ 5 もん/);
      assert.match(await text(".time-lesson"),/別の 問題で 自分で できたのは 1問/);
      assert.ok(await evalIn('JSON.parse(localStorage.getItem("sansu-hitotsuzutsu-time-v1"))[6].results[0].retryIndependent'));
    }
  }
  assert.equal(questions,23);
  assert.equal(checks,38);
  console.log("Time: 23 items, 38 successful checks, H0–H4, touch drag, keys, restart persistence and solo checks.");
};
