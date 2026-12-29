"use strict";

const assert = require("node:assert/strict");
const {pathToFileURL} = require("node:url");
const path = require("node:path");
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || "playwright");
const Queue = require("../queue-data.js");
const {items:relative} = require("../foundation-operations-data.js")["relative-place"];
const base = pathToFileURL(path.join(__dirname,"../index.html")).href;

async function exercise(browser, width, touch) {
  const context = await browser.newContext({viewport:{width,height:844},hasTouch:touch,isMobile:touch});
  try {
    await context.route(/^https?:/,route=>route.abort());
    const page = await context.newPage();
    page.setDefaultTimeout(5000);
    const go = id=>page.goto(base+"#"+id,{waitUntil:"domcontentloaded"});
    const find = selector=>page.locator(selector).first();
    const press = selector=>touch ? find(selector).tap() : find(selector).press("Enter");
    const action = name=>'[data-action="'+name+'"]';
    const visible = selector=>find(selector).isVisible();
    const expectGuide = async pattern=>{
      const cue = find(".lesson-panel [data-action-cue]");
      await cue.waitFor();
      assert.match(await cue.innerText(),pattern);
      await find("#lesson-action-note").waitFor({state:"detached"});
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    };
    const check = action("check"), next = action("next"), hint = action("hint");

    await go("relative-place/1");
    for (const [i,item] of relative.entries()) {
      await expectGuide(/おく とき.*◇から かごを みて/);
      const correct = action("place-"+item.put);
      await press(i<2 ? action("place-"+(2-item.put)) : correct);
      await press(action("read-"+item.other));
      await press(check);
      if (i<2) {
        assert.equal(await visible(next),false);
        if (i===0) {
          await press(hint);
          assert.equal(await find(hint).getAttribute("aria-expanded"),"true");
        }
        await press(correct);
        if (i===0) assert.equal(await find(hint).getAttribute("aria-expanded"),"false");
        assert.equal(await find("#fo-status").innerText(),"");
        await press(check);
      }
      await press(next);
    }
    const resultText = await find(".lesson-panel").innerText();
    assert.match(resultText,/自力で[^\n]*2 \/ 3/);
    assert.match(resultText,/やり直して/);
    await page.reload();
    assert.equal(await find(".lesson-panel").innerText(),resultText);

    for (const id of [1,2,7]) {
      await go("queue/"+id);
      await press("#queue-try");
      while (await visible("#queue-mark-model")) await press("#queue-mark-model");
      await press("#queue-begin");
      const stage = Queue.stages[id-1];
      for (const [i] of stage.rows.entries()) {
        const q = Queue.problem(stage,i);
        for (const step of q.phases) {
          if (step.kind==="start") {
            await expectGuide(/「まえは」.*むき/);
            if (i===2) {
              assert.equal(q.groups[0].edge,"right");
              await press(".queue-start-actions button");
              await press("#queue-check");
              assert.ok(await visible("#queue-help"));
            }
            await press("#queue-tile-"+step.targets[0]);
            assert.equal(await visible("#queue-help"),false);
            assert.equal(await find("#queue-feedback").innerText(),"");
          } else if (step.kind==="who") {
            await expectGuide(/1人めに して/);
            const board = page.locator(".queue-tiles");
            const labels = await board.getByRole("button",{name:/^しるし \S の 人/}).all();
            const snapshot = await board.ariaSnapshot();
            assert.equal(labels.length,q.groups[0].count);
            assert.doesNotMatch(snapshot,/ばんめ/);
            const names = await Promise.all(labels.map(async item=>{
              const mark = await item.locator(".queue-person-id").innerText();
              const name = await item.getAttribute("aria-label");
              assert.ok(name.startsWith("しるし "+mark+" の 人"));
              return name;
            }));
            assert.equal(new Set(names).size,names.length);
            await press("#queue-tile-"+step.targets[0]);
          } else if (await visible("#queue-value")) {
            await find("#queue-value").fill(String(q.answer));
          } else if (step.options) {
            await press("#queue-option-"+step.options.indexOf(step.targets[0]));
          } else {
            if (await visible("#queue-enclosure-0")) await press("#queue-enclose-mode");
            for (const target of step.targets) await press("#queue-tile-"+target);
          }
          await press("#queue-check");
          assert.equal(await find("#queue-feedback").innerText(),"");
        }
        await press("#queue-next");
      }
    }

    await go("g2-number-range/1");
    while (await visible(action("intro"))) await press(action("intro"));
    const inside = [[2,3],[1,5],[1,3,5]];
    for (const [i,indices] of inside.entries()) {
      await expectGuide(/以上.*入る.*より.*入れない/);
      for (let j=0;j<6;j++) await press(action("range-"+j+"-"+(i===0&&j===0 || indices.includes(j)?"in":"out")));
      await press(check);
      if (i===0) {
        assert.equal(await visible(next),false);
        await press(hint);
        assert.equal(await find(hint).getAttribute("aria-expanded"),"true");
        await press(action("range-0-out"));
        assert.equal(await find(hint).getAttribute("aria-expanded"),"false");
        await press(check);
      }
      await press(next);
    }
    await page.evaluate(()=>{
      const host = document.createElement("div");
      host.id = "guide-fixture";
      host.innerHTML = '<section class="lesson-panel"><div><button type="button" id="sample-left">Left</button><button type="button" id="sample-right">Right</button></div></section>';
      document.body.append(host);
      SansuActionGuide.attach(host);
      host.querySelector("section").append(document.createElement("p"));
    });
    const fixture = page.locator("#guide-fixture");
    const generated = fixture.locator("#lesson-action-note");
    await generated.waitFor();
    assert.equal(await generated.getAttribute("data-action-cue"),"choose");
    assert.doesNotMatch(await generated.innerText(),/Left|Right/);
    for (const name of ["left","right"]) {
      const button = fixture.locator("#sample-"+name);
      assert.equal(await button.getAttribute("aria-describedby"),"lesson-action-note");
    }
    await fixture.locator("#sample-left").evaluate(button=>{button.hidden=true;});
    await fixture.locator('#lesson-action-note[data-action-cue="action"]').waitFor();
    assert.match(await generated.innerText(),/Right/);
    assert.equal(await fixture.locator("#sample-left").getAttribute("aria-describedby"),null);
    await fixture.evaluate(host=>host.remove());

    console.log(width+"px "+(touch?"touch":"keyboard")+": 16 questions");
  } finally {
    await context.close();
  }
}

(async()=>{
  const browser = await chromium.launch({channel:"chrome"});
  try {
    await exercise(browser,390,true);
    await exercise(browser,1024,false);
  } finally {
    await browser.close();
  }
})().catch(error=>{console.error(error);process.exitCode=1;});
