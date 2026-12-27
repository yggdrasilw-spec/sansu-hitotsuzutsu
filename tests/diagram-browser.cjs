"use strict";

const assert = require("node:assert/strict");
const { stages, problem } = require("../diagram-data.js");

module.exports = async ({ click, hash, send, wait, evalIn, dimensions, noOverflow, focus, enter, touch, text, shot, dragTo }) => {
  const visible = selector => evalIn('!!document.querySelector('+JSON.stringify(selector)+')');
  const fill = number => evalIn('(()=>{const field=document.querySelector("#diagram-number");field.value='+JSON.stringify(String(number))+
    ';field.dispatchEvent(new Event("input",{bubbles:true}));})()');
  const records = stage => evalIn('JSON.parse(localStorage.getItem("sansu-hitotsuzutsu-diagram-v1")).stages['+stage+']');
  const check = "#diagram-check";
  let questions = 0;
  for (const [s, stage] of stages.entries()) {
    await hash("#diagram/"+(s+1), "#diagram-progress");
    await wait('document.querySelector("#stage-title").textContent==='+JSON.stringify(stage.title));
    if(s<6){
      await dimensions(320,780,true);
      assert.equal(await visible("#diagram-form"),false);
      await touch("#diagram-intro-next");
      const blank=[0,2,1,1,2,0][s];
      const cells=()=>evalIn('Array.from(document.querySelectorAll(".diagram-band strong"),node=>node.textContent)');
      assert.equal((await cells())[blank],"□");
      if(s===2) {
        await send("Page.reload");
        await wait('document.readyState==="complete"&&!!document.querySelector("#diagram-intro-next")');
        assert.equal((await cells())[blank],"□");
      }
      assert.equal((await records(s)).aids.length,0);
      assert.ok(await noOverflow(),stage.title);
      await focus("#diagram-intro-next"); await enter();
      await wait('!!document.querySelector("#diagram-form")');
      assert.deepEqual((await records(s)).outcomes,[]);
      await dimensions(1366,900);
    } else {
      assert.equal(await visible("#diagram-intro-next"),false);
    }
    for (let i=0; i<stage.rows.length; i++) {
      const q = problem(stage,i);
      const first = s === 0 && i === 0;
      assert.equal(await text("#diagram-progress"), (i+1)+" / 4");
      assert.equal(await visible(".diagram-reading-clue"), false);
      assert.equal(await visible("#diagram-support:not([hidden])"), false);
      assert.equal(await visible("#diagram-number"), false);
      if (i === 0) {
        await dimensions(320,680,true);
        assert.ok(await noOverflow(), stage.title);
        await dimensions(640,800);
        await evalIn('document.body.style.zoom="200%"');
        assert.ok(await noOverflow(), stage.title+" at 200%");
        await evalIn('document.body.style.zoom=""');
        await dimensions(1366,900);
      }
      if (first) {
        await click(check);
        assert.match(await text("#diagram-result"),/名前/);
        await click("#diagram-whole-0");
        await click(check);
        assert.match(await text("#diagram-result"),/ぜんぶ/);
        assert.equal((await records(s)).aids[0].phase,0);
        await focus("#diagram-whole-"+q.whole);
        await enter();
      } else await click("#diagram-whole-"+q.whole);
      await click(check);
      assert.equal(await visible("#diagram-slot-0"),true);
      assert.equal(await visible("#diagram-equation-0"),false);
      if (first) {
        await dimensions(390,780,true);
        await touch("#diagram-slot-0");
        assert.match(await text("#diagram-result"),/カードを えらぼう/);
        for (const [slot,role] of [q.slots[1],q.slots[0],q.slots[2]].entries()) {
          await touch("#diagram-card-"+role);
          await touch("#diagram-slot-"+slot);
        }
        await touch(check);
        assert.equal(await visible("#diagram-equation-0"),false, "a correct calculation cannot bypass wrong placements");
        assert.match(await text("#diagram-result"),/ぜんぶ/);
        await touch("#diagram-more");
        assert.equal(await visible(".diagram-reading-clue"),true);
        await touch("#diagram-more");
        assert.equal(await text(".diagram-slot small"),"見本 □");
        await touch("#diagram-more");
        await touch("#diagram-demo-next");
        assert.equal(await visible(".diagram-demo-move.marked:not(.in-box)"),true);
        await shot("diagram-help");
        await touch("#diagram-demo-next");
        assert.equal(await visible(".diagram-demo-move.in-box"),true);
        await touch("#diagram-demo-back");
        await touch("#diagram-hint");
        await touch("#diagram-slot-0");
        await focus("#diagram-card-"+q.slots[1]);
        await enter();
        await send("Page.reload");
        await wait('document.readyState==="complete"&&!!document.querySelector("#diagram-card-'+q.slots[1]+'[aria-pressed=true]")');
        await focus("#diagram-slot-1"); await enter();
        await dimensions(1366,900);
        await dragTo("#diagram-card-"+q.whole,"#diagram-slot-0");
        assert.equal(await text("#diagram-slot-0 strong"),"□");
        await shot("diagram-built");
      } else {
        for (const [slot,role] of q.slots.entries()) {
          await click("#diagram-card-"+role);
          await click("#diagram-slot-"+slot);
        }
      }
      await click(check);
      assert.equal(await visible("#diagram-support:not([hidden])"),false);
      assert.equal(await visible("#diagram-number"),false);
      if (s === 3 && i === 0) {
        await send("Emulation.setEmulatedMedia",{features:[{name:"prefers-reduced-motion",value:"reduce"}]});
        await click("#diagram-hint");
        await click("#diagram-more"); await click("#diagram-more"); await click("#diagram-more");
        await click("#diagram-demo-next");
        assert.equal(await visible(".diagram-demo-move.in-box.marked"),true);
        await click("#diagram-demo-next");
        assert.equal(await visible(".diagram-demo-move.marked:not(.in-box)"),true);
        assert.equal(await evalIn('document.querySelector(".diagram-demo-move").getAnimations().length'),0);
        await send("Emulation.setEmulatedMedia",{features:[]});
      }
      const right = q.options.indexOf(q.equation);
      if (first) {
        await click("#diagram-equation-"+((right+1)%3));
        await click(check);
        assert.equal(await visible("#diagram-number"),false);
      }
      await click("#diagram-equation-"+right);
      await click(check);
      if (first) {
        await fill(q.answer+1);
        await click(check);
        assert.match(await text("#diagram-result"),/計算/);
        await fill(String(q.answer).replace(/\d/g, c => String.fromCharCode(c.charCodeAt(0)+0xfee0)));
        await focus("#diagram-number"); await enter();
      } else {
        await fill(q.answer);
        await click(check);
      }
      assert.match(await text("#diagram-result"),/できた/);
      const live = await records(s);
      assert.equal(live.checks.length,4);
      assert.deepEqual(live.checks.map(check => check.result), first ? ["support","support","support","support"] :
        s === 3 && i === 0 ? ["solo","solo","support","solo"] : ["solo","solo","solo","solo"]);
      await click("#diagram-next");
      questions++;
    }
    assert.match(await text("#diagram-progress"),/4もん/);
    assert.match(await text(".complete p"),s === 0 || s === 3 ? /じぶんで 3もん.*あり 1もん/ : /じぶんで 4もん.*あり 0もん/);
  }
  await hash("#diagram/999", "#diagram-progress");
  assert.equal(await text("#stage-title"),stages.at(-1).title);
  await hash("#diagram/0", "#diagram-progress");
  assert.equal(await text("#stage-title"),stages[0].title);
  console.log("Diagram stories and distinct whole/diagram/equation/calculation checks:",questions,questions*4);
};
