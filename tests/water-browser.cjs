"use strict";

const assert = require("node:assert/strict");
const {stages, nextAction} = require("../water-data.js");
const answers = [[3,6,8,7],[2,0,1],[17,370,[1,8],240,[2,6]],[[3,5],[2,3],[5,5]],[[4,3],[1,5],[4,0]],[1650,[6,3],[1,5]]];

module.exports = async ({hash,wait,evalIn,dimensions,noOverflow,focus,enter,touch,text,send,shot}) => {
  const key = async selector => { await focus(selector); await enter(); };
  const check = () => key("#water-check");
  const issue = async expected => assert.match(await text("#water-status"),expected);
  const value = async (j,value) => {
    await focus("#water-value-"+j);
    await evalIn('document.querySelector("#water-value-'+j+'").select()');
    await send("Input.insertText",{text:String(value)});
  };
  let judged = 0;
  await dimensions(320,720,true);
  await evalIn('location.hash = "#water"');
  await wait('location.hash === "#water" && !!document.querySelector(".water-lesson details")');
  assert.equal(await evalIn('document.querySelectorAll(".water-lesson .group-menu li").length'),6);
  await key(".water-lesson summary");
  assert.match(await text(".water-lesson details"),/どちらが おおい/);
  await key('a[href="#water/1"]');
  await wait('!!document.querySelector("#water-demo")');
  const poured = () => evalIn('document.querySelectorAll(".water-gauge")[1].querySelectorAll(".water-filled").length');
  assert.equal(await poured(),0);
  assert.ok(await evalIn('document.querySelector("#water-demo .water-scale")!==null'));
  await touch("#water-demo");
  await send("Page.reload");
  await wait('document.readyState === "complete" && !!document.querySelector("#water-demo")');
  assert.equal(await poured(),1);
  await key("#water-demo");
  assert.equal(await poured(),2);
  await key("#water-demo");
  await wait('!!document.querySelector("#water-pour")');
  assert.equal(await poured(),0);
  for (const [i,stage] of stages.entries()) {
    if (i===1) {
      await dimensions(1024,768);
      await hash("#water/2","#water-demo");
      assert.equal(await evalIn('document.querySelectorAll(".water-unit-examples li").length'),3);
      assert.equal(await evalIn('document.querySelectorAll("[data-answer-kind]").length'),0);
      await key("#water-demo");
      await wait('document.querySelector("#lesson-action-note")?.dataset.actionCue === "choose"');
      assert.equal(await evalIn('document.querySelectorAll("[data-answer-kind][data-lesson-target=choose]").length'),3);
      assert.match(await text("#lesson-action-note"),/えらぶ/);
      await dimensions(320,720,true);
    } else if(i>=2 && i<=4) {
      await hash("#water/"+(i+1),"#water-demo");
      const amounts = () => evalIn('Array.from(document.querySelectorAll(".water-model-demo section:last-child .visually-hidden"), el=>el.textContent)');
      if(i===3) await key("#water-demo"); else await touch("#water-demo");
      assert.deepEqual(await amounts(),[["0L","13dL"],["2L","2dL"],["1L","2dL"]][i-2]);
      await send("Page.reload");
      await wait('document.readyState === "complete" && !!document.querySelector("#water-demo")');
      assert.deepEqual(await amounts(),[["0L","13dL"],["2L","2dL"],["1L","2dL"]][i-2]);
      await key("#water-demo");
      await wait('!!document.querySelector("#water-check")');
      assert.ok(await noOverflow());
    } else if(i) await hash("#water/"+(i+1),"#water-check");
    for (const [j,q] of stage.rows.entries()) {
      const answer = answers[i][j];
      if (stage.solo) {
        await dimensions(j ? 390 : 1024,768,true);
        assert.ok(await evalIn('!document.querySelector("#water-hint, .water-tray, .water-gauge, [data-guide]")'));
        if (!j) {
          await value(0,165); await check(); await issue(/もう一度/);
          await shot("water-independent-1024");
          await key("#water-practice");
          await touch("#water-exchange"); await check();
          await value(0,1020); await check(); await key("#water-retry");
          assert.ok(await evalIn('!document.querySelector("#water-hint, .water-model-demo, .water-tray")'));
          await value(0,2470); await check();
          await send("Page.reload");
          await wait('document.readyState === "complete" && !!document.querySelector("#water-return")');
          await key("#water-return");
          assert.equal(await evalIn('document.querySelector("#water-value-0").value'),"165");
        }
      } else if (q.mlReading) {
        assert.ok(await evalIn('!document.querySelector("#water-hint, #water-exchange, #water-ml-demo")'));
        assert.match(await text('label:has(#water-value-0)'),/mL/);
        assert.ok(await evalIn('document.querySelector(".water-ml-cylinder").getAttribute("aria-label").includes("40mL")'));
        await shot("water-ml-independent");
      } else if (q.independent && q.kind === "change") {
        assert.ok(await evalIn('!document.querySelector("#water-hint, #water-exchange, .water-tray")'));
        assert.match(await text('label:has(#water-value-0)'),/L/);
        assert.match(await text('label:has(#water-value-1)'),/dL/);
      } else if (q.independent) {
        assert.ok(await evalIn('!document.querySelector("#water-hint, #water-pour, #water-unpour, #water-demo")'));
        assert.equal(await evalIn('document.querySelectorAll(".water-gauge .water-filled").length'),7);
        const unit = await text('label:has(#water-value-0)');
        assert.match(unit,/dL/);
        await shot("water-dl-independent-320");
      } else if (q.kind === "measure") {
        assert.ok(await evalIn('document.querySelector("#water-pour .water-scale")!==null'));
        if (!j) {
          await check(); await issue(/すきま/);
          await touch("#water-hint"); await key("#water-more"); await key("#water-more");
          assert.ok(await evalIn('document.querySelector("#water-pour").hasAttribute("data-guide")'));
          await key("#water-more");
          assert.match(await text("#water-help"),/2dL/);
          await shot("water-measure-h4-320");
          await touch("#water-hint");
        }
        for (let n=0; n<q.amount+Number(!j); n++) await touch("#water-pour");
        if (!j) {
          const aligned = () => evalIn('[...document.querySelectorAll(".water-scale")].every((scale,_,all)=>Math.abs(scale.getBoundingClientRect().top-all[0].getBoundingClientRect().top)<1)');
          assert.ok(await aligned());
          await check(); await issue(/こえて/);
          await key("#water-unpour");
          await send("Page.reload");
          await wait('document.readyState === "complete" && !!document.querySelector("#water-unpour")');
          assert.equal(await evalIn('document.querySelectorAll(".water-gauge")[1].querySelectorAll(".water-filled").length'),q.amount);
        }
        await check(); judged++;
      } else if (q.kind === "unit") {
        if (!j) {
          await key("#water-unit-0"); await check(); await issue(/入れもの/);
        }
        await touch("#water-unit-"+answer);
      } else {
        if (q.exchange === "openDl") {
          const level = () => evalIn('document.querySelector(".water-ml-cylinder").getAttribute("aria-label")');
          assert.match(await level(),/20mL/);
          await touch("#water-ml-demo");
          assert.match(await level(),/120mL/);
          await key("#water-ml-demo");
          assert.match(await level(),/70mL/);
          await check(); await issue(/水が のこって/);
          await touch("#water-exchange");
          assert.match(await level(),/170mL/);
          await send("Page.reload");
          await wait('document.readyState==="complete"&&!!document.querySelector("#water-exchange")');
          assert.match(await level(),/170mL/);
          await key("#water-undo");
          assert.match(await level(),/70mL/);
          await shot("water-ml-transfer");
        }
        if (i === 4 && !j) {
          await touch("#water-exchange"); await issue(/10こ/);
        }
        const model = () => evalIn('JSON.parse(localStorage.getItem("sansu-hitotsuzutsu-water-v1"))['+i+'].model');
        if (i===2 && q.exchange==="pack") {
          assert.equal(await evalIn('document.querySelectorAll("#water-exchange .cup").length'),10);
          assert.equal(await evalIn('document.querySelectorAll(".water-dl-groups > .water-litres-pieces .cup").length'),8);
          await touch("#water-exchange");
          assert.deepEqual((await model()).tank,[1,8,0]);
          await send("Page.reload");
          await wait('document.readyState==="complete"&&!!document.querySelector("#water-undo")');
          assert.deepEqual((await model()).tank,[1,8,0]);
          await key("#water-undo");
          assert.deepEqual((await model()).tank,[0,18,0]);
          await shot("water-litres-pack");
        }
        if (!j) {
          await check(); await issue(i === 2 ? /そろえ/ : /のこって/);
          await touch("#water-hint"); await key("#water-more"); await key("#water-more");
          const id = "#water-"+nextAction(q,await model());
          assert.ok(await evalIn('document.querySelector("'+id+'").hasAttribute("data-guide")'));
          await key("#water-more");
          assert.match(await text("#water-help"),/べつの/);
          await touch("#water-hint");
          await key(id); await key("#water-undo");
        }
        if (i === 4 && j === 1) {
          await touch("#water-move-1"); await key("#water-move-1");
          await touch("#water-move-1"); await issue(/たりない/);
          await touch("#water-exchange");
          await shot("water-borrow-320");
        }
        for (let n=0;;n++) {
          assert.ok(n < 30);
          const action = nextAction(q,await model());
          if (action === "check") break;
          await (n%2 ? key : touch)("#water-"+action);
        }
        await check(); judged++;
        if (q.exchange === "openDl") {
          await value(0,"370dL"); await check(); await issue(/たんい/);
          await value(0,"70mL"); await check(); await issue(/はじめから/);
          await value(0,"300mL"); await check(); await issue(/ふくめよう/);
        }
      }
      if (q.kind === "unit") {
        await check(); judged++;
      } else {
        const nums = [answer].flat();
        if (i === 4 && !j) {
          await focus("#water-value-0"); await touch("#water-keys"); await touch("#water-digit-4");
          await focus("#water-value-1"); await key("#water-digit-3");
        } else {
          for (const [k,n] of nums.entries()) await value(k,i === 2 && !j ? "１７ｄＬ" : n);
        }
        if (i === 4 && !j) await check();
        else await enter();
        assert.ok(await evalIn('!!document.querySelector("#water-next")'),
          "stage "+(i+1)+", question "+(j+1)+": "+await text("#water-status"));
        judged++;
      }
      assert.ok(await noOverflow());
      await wait('!!document.querySelector("#water-next")');
      await key("#water-next");
    }
    assert.match(await text("#water-prompt"),/おしまい/);
    if (i===0) assert.deepEqual(await evalIn('JSON.parse(localStorage.getItem("sansu-hitotsuzutsu-water-v1"))[0].results.at(-1)'),[0]);
  }
  assert.match(await text(".water-lesson"),/じぶんで できた ところ 2 \/ 3/);
  assert.match(await text(".water-lesson"),/べつの 問題で はじめの こたえで できたのは 1問/);
  assert.equal(judged,33);
  console.log("Water: 21 questions, 33 checks, H0–H4, 320/390/1024px, touch, keys and resume");
};
