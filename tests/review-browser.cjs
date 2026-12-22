"use strict";

const assert = require("node:assert/strict");
const { stages, question, range } = require("../review-data.js");

module.exports = async function ({ click, hash, send, wait, evalIn, dimensions, noOverflow, focus, enter, point, touch, text, shot }) {
  const saved = stage => evalIn("JSON.parse(localStorage.getItem('sansu-hitotsuzutsu-review-v1'))[" + stage + "]");
  async function mouse(selector) {
    await evalIn("document.querySelector(" + JSON.stringify(selector) + ").scrollIntoView({block:'center'})");
    const { x, y } = await point(selector);
    await send("Input.dispatchMouseEvent", { type: "mousePressed", x, y, button: "left", clickCount: 1 });
    await send("Input.dispatchMouseEvent", { type: "mouseReleased", x, y, button: "left", clickCount: 1 });
  }

  await dimensions(320,760,true);
  await hash("#review", ".review details");
  assert.equal(await text("#stage-title"), "2年生の まとめ");
  assert.ok(await noOverflow());
  let items = 0;

  for (const [stage, lesson] of stages.entries()) {
    await hash("#review/" + (stage+1), "#review-progress");
    assert.equal(await text("#stage-title"),lesson.title);
    for (const [index, row] of lesson.rows.entries()) {
      const q = question(lesson.key,row,index);
      assert.ok(await noOverflow(), lesson.key+" board overflows");
      assert.equal(await text("#review-progress"), (index+1)+" / 3もん");
      const marks = q.target.picks || range(q.target.count);
      if (!stage && !index) {
        await mouse("#review-mark-0");
        await touch("#review-check");
        assert.match(await text("#review-result"), /少ない/);
        await touch("#review-more");
        await touch("#review-more");
        assert.equal(await evalIn("document.querySelectorAll('.review-guide').length"),1);
        await touch("#review-more");
        assert.equal(await evalIn("document.activeElement.id"), "review-help");
        assert.match(await text(".review-demo"), /10こを ひと組/);
        await focus("#review-demo");
        await enter();
        assert.match(await text(".review-demo"), /10＋2＝12/);
        await send("Emulation.setEmulatedMedia",{features:[{name:"prefers-reduced-motion",value:"reduce"}]});
        assert.equal(await evalIn("document.querySelector('.review-demo .review-trade-in').getAnimations().length"),0);
        await touch("#review-hint");
        assert.equal(await evalIn("document.querySelector('#review-mark-0').getAttribute('aria-pressed')"),"true");
        await send("Page.reload");
        await wait("document.readyState==='complete'&&document.querySelector('#review-mark-0[aria-pressed=true]')");
        assert.equal((await saved(stage)).level,4);
        assert.equal((await saved(stage)).hint,false);
        await click("#review-hint");
        const link = await evalIn("document.querySelector('.review-practice').getAttribute('href')");
        assert.equal(link,"#place/1");
        await click(".review-practice");
        await wait("location.hash==='#place/1'&&document.querySelector('#stage-title')?.textContent==='ばらを 10の たばに'");
        await send("Runtime.evaluate",{expression:"history.back()"});
        await wait("location.hash==='#review/1'&&document.querySelector('#review-mark-0[aria-pressed=true]')");
      } else if (!index && [2,3,4,5].includes(stage)) {
        const wrong = 0;
        await touch("#review-mark-"+wrong);
        await touch("#review-check");
        assert.ok((await text("#review-result")).length > 0);
        await click("#review-mark-"+wrong);
      }
      for (const id of marks) {
        if (!stage && !index && id === 0) continue;
        await focus("#review-mark-"+id);
        await enter();
      }
      if (!index && stage === 2) await shot("review-shape-320");
      if (!index && stage === 4) await shot("review-time-320");
      await touch("#review-check");
      assert.equal((await saved(stage)).phase,1);
      assert.ok(await noOverflow(), lesson.key+" answer overflows");
      if (!index && stage === 0) {
        const wrong = q.options.findIndex(option => !option.correct);
        await click("#review-choice-"+wrong);
        await focus("#review-check");
        await enter();
        assert.equal(await text("#review-result"),q.options[wrong].note);
        assert.equal((await saved(stage)).level,1);
      }
      await touch("#review-choice-"+q.options.findIndex(option => option.correct));
      await touch("#review-check");
      assert.equal(await text("#review-prompt"),q.explain);
      if (!index && stage === 0) {
        await send("Page.reload");
        await wait("document.readyState==='complete'&&document.querySelector('#review-next')");
      }
      await touch("#review-next");
      items++;
    }
    const { outcomes } = await saved(stage);
    assert.deepEqual(outcomes.slice(1),[{levels:[0,0]},{levels:[0,0]}]);
    if (!stage) assert.deepEqual(outcomes[0],{levels:[4,1]});
    assert.match(await text("#review-prompt"), /おわった/);
  }
  assert.equal(items,18);
  await send("Emulation.setEmulatedMedia",{features:[]});
  console.log("Review: 18 questions and 36 checks at 320px");
};
