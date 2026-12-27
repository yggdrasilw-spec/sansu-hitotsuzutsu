"use strict";

const assert = require("node:assert/strict");
const { stages, problem } = require("../prep-data.js");

module.exports = async function ({ click, hash, send, wait, evalIn, dimensions, noOverflow, focus, enter, touch, text, shot, mouseClick }) {
  const read = stage => evalIn("JSON.parse(localStorage.getItem('sansu-hitotsuzutsu-prep-v1')).stages["+stage+"]");
  async function fill(id, value) {
    await focus(id);
    await send("Input.insertText",{text:String(value)});
  }
  const mouse = mouseClick;
  await send("Emulation.setEmulatedMedia",{features:[{name:"prefers-reduced-motion",value:"no-preference"}]});
  await dimensions(320,740,true);
  let questions = 0, checks = 0;
  for (const [s, lesson] of stages.entries()) {
    await hash("#prep/"+(s+1),"#prep-progress");
    assert.equal(await text("#stage-title"),lesson.title);
    assert.ok(await noOverflow());
    assert.equal(await evalIn('!!document.querySelector("#prep-form")'),false);
    await touch("#prep-intro");
    if(s===1){
      await send("Page.reload");
      await wait('document.readyState==="complete"&&!!document.querySelector("#prep-intro")');
      assert.match(await text("#prep-prompt"),/ばらは7こ/);
    }
    assert.ok(await noOverflow());
    assert.deepEqual((await read(s)).outcomes,[]);
    await focus("#prep-intro"); await enter();
    await wait('!!document.querySelector("#prep-form")');
    for (const [i, row] of lesson.rows.entries()) {
      const q = problem(row);
      assert.equal(await text("#prep-progress"),(i+1)+" / 4");
      if (i===0 && s===0) {
        await mouse("#prep-digit-0-0");
        await touch("#prep-digit-1-1");
        await click("#prep-check");
        assert.match(await text("#prep-result"),/右はし/);
        assert.ok(await evalIn("!document.querySelector('.prep-support')"));
        await touch("#prep-hint");
        await touch("#prep-more");
        await touch("#prep-more");
        assert.equal(await evalIn("document.querySelectorAll('.prep-guide').length"),1);
        await touch("#prep-more");
        await touch("#prep-demo-next");
        assert.ok(await evalIn("document.querySelector('.prep-gathered')"));
        await touch("#prep-demo-next");
        assert.match(await text("#prep-model-text"),/27/);
        assert.ok(await evalIn("document.querySelector('.prep-example-move').getAnimations().length"));
        await send("Emulation.setEmulatedMedia",{features:[{name:"prefers-reduced-motion",value:"reduce"}]});
        assert.equal(await evalIn("document.querySelector('.prep-example-move').getAnimations().length"),0);
        await touch("#prep-demo-back");
        assert.ok(await evalIn("document.querySelector('.prep-gathered')"));
        await touch("#prep-hint");
        assert.equal(await evalIn("document.querySelector('#prep-digit-0-0').getAttribute('aria-pressed')"),"true");
        assert.ok(await noOverflow());
      }
      for (const [n, part] of q.parts.entries()) {
        if (s===0 && i===0 && n===1) continue;
        await focus("#prep-digit-"+n+"-"+(part.length-1));
        await enter();
      }
      await touch("#prep-check");
      checks++;
      assert.equal((await read(s)).open,false);
      if (s===0 && i===0) {
        await fill("#prep-number",q.answer);
        await enter();
        assert.match(await text("#prep-result"),/ぜんたい/);
        assert.ok(await evalIn("!document.querySelector('.prep-support')"));
        await touch("#prep-hint");
        await touch("#prep-more");
        assert.ok(await evalIn("document.querySelector('.prep-count')"));
        await send("Page.reload");
        await wait("document.readyState==='complete'&&document.querySelector('#prep-number')?.value==="+JSON.stringify(String(q.answer)));
        await evalIn("document.querySelector('#prep-number').select()");
      }
      await fill("#prep-number",q.loose);
      await enter();
      checks++;
      if (s>0) {
        if (q.carry) {
          if (s===1 && i===0) {
            await click("#prep-keep");
            assert.match(await text("#prep-result"),/10こ/);
            await touch("#prep-tile-0");
            await click("#prep-exchange");
            assert.match(await text("#prep-result"),/ぴったり/);
            await send("Page.reload");
            await wait("document.readyState==='complete'&&document.querySelector('#prep-tile-0[aria-pressed=true]')");
            await click("#prep-clear");
            assert.equal((await read(s)).tiles.length,0);
            await shot("prep-exchange-320");
          }
          for (let j=q.loose-10;j<q.loose;j++) await click("#prep-tile-"+j);
          await mouse("#prep-exchange");
          assert.equal(await evalIn("document.querySelectorAll('.prep-ones .place-tile').length"),q.left);
        } else {
          await click("#prep-exchange");
          assert.match(await text("#prep-result"),/たばを 作れる/);
          await touch("#prep-keep");
        }
        checks++;
        assert.equal(await evalIn("document.querySelectorAll('.prep-tens .place-tile').length"),q.tens+q.carry);
        if (s===1 && i===0) {
          await fill("#prep-tens",q.tens);
          await fill("#prep-ones","０");
          await enter();
          assert.match(await text("#prep-result"),/ふえた/);
          await evalIn("document.querySelector('#prep-tens').select()");
        } else {
          await fill("#prep-ones",q.left);
        }
        await fill("#prep-tens",q.tens+q.carry);
        await enter();
        checks++;
        assert.match(await text(".prep-partial"),new RegExp("＝ "+q.answer+"$"));
      }
      assert.ok(await noOverflow());
      assert.match(await text("#prep-prompt"),/できた/);
      await touch("#prep-next");
      questions++;
    }
    assert.match(await text("#prep-progress"),/4もん/);
    const history = (await read(s)).outcomes;
    assert.equal(history.length,4);
    assert.ok(history.every(record => record.length===lesson.phases.length));
    if (s===0) {
      assert.deepEqual(history[0],[4,2]);
      assert.deepEqual(history.slice(1),[[0,0],[0,0],[0,0]]);
    }
  }
  assert.equal(questions,12);
  assert.equal(checks,40);
  await send("Emulation.setEmulatedMedia",{features:[]});
  await dimensions(1366,768);
  console.log("Column preparation questions and decisions:",questions,checks);
};
