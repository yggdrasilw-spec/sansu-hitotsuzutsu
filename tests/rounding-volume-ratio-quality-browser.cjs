"use strict";

const assert = require("node:assert/strict");
const path = require("node:path");
const {pathToFileURL} = require("node:url");
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || "playwright");
const {courses,variant} = require("../grade-five-data");
const {units} = require("../grade6-volume-ratio-data");

(async () => {
  const browser = await chromium.launch({channel:"chrome"});
  const context = await browser.newContext({viewport:{width:320,height:870},hasTouch:true});
  await context.route("https://**/*", route => route.abort());
  const page = await context.newPage();
  const file = pathToFileURL(path.resolve(__dirname, "../index.html")).href;
  const at = id => page.locator("#"+id);
  const text = id => at(id).innerText();
  const tap = id => at(id).tap();
  const enter = id => at(id).press("Enter");
  const focus = () => page.evaluate(() => document.activeElement.id);
  const read = (id,index) => page.evaluate(([id,i]) =>
    JSON.parse(localStorage.getItem("sansu-hitotsuzutsu-"+id+"-v1"))[i], [id,index]);
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  async function go(id) {
    await page.goto(file+"#"+id, {waitUntil:"domcontentloaded"});
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth>innerWidth), false, id);
  }

  async function numeric(id,value) {
    await at(id).fill(String(value));
    await enter(id);
  }

  async function answerVolume(item,touch) {
    const act = touch ? tap : enter;
    const builds = {
      "unit-cubes":["unit",0,item.model?.width],
      "layer-grid":["row",0,item.model?.rows],
      stack:["layer",1,item.model?.height],
    };
    if (builds[item.control]) {
      const [tool,start,end] = builds[item.control];
      const add = "g5-solid-"+tool+"-add";
      const back = "g5-solid-"+tool+"-back";
      assert.ok(await at(back).isDisabled());
      for (let n=start;n<end;n++) await act(add);
      assert.ok(await at(add).isDisabled());
      assert.equal(await focus(), "g5-solid-progress");
      assert.match(await text("g5-solid-progress"), new RegExp(String(end)));
      await page.keyboard.press("Enter");
      assert.equal(await at("g5-next").count(), 0);
      await tap(back);
      assert.ok(await at(add).isEnabled());
      await act(add);
      await act("g5-check");
      return;
    }
    if (item.equation) await act("g5-check-choice-"+item.equation.choices.indexOf(item.equation.answer));
    await numeric("g5-value",item.answer);
  }

  try {
    await go("rounding/7");
    const guide = await text("g4next-prompt");
    await tap("g4next-trace");
    assert.ok((await text("g4next-prompt")).startsWith(guide.split(" 下の")[0]));
    await go("rounding/8");
    assert.match(await text("g4next-prompt"), /百の 位まで/);
    await tap("g4next-trace");
    await tap("g4next-next");
    const original = await text("g4next-prompt");
    assert.match(original, /195.*十の 位まで.*200/);
    assert.equal(await page.locator(".g4measure-art .point-mark, .g4measure-art .closed").count(), 0);
    await tap("g4next-option-1");
    await enter("g4next-check");
    assert.equal(await text("g4next-prompt"), original);
    await tap("g4next-hint");
    await enter("g4next-more");
    assert.equal(await page.locator(".g4measure-art").getAttribute("aria-label"), "195以上、205未満。調べる数は 195。");
    const limits = await page.locator(".g4measure-art .closed, .g4measure-art .open").count();
    assert.equal(limits, 2);
    await tap("g4next-option-0");
    await enter("g4next-check");
    await tap("g4next-next");
    assert.notEqual(await text("g4next-prompt"),original);
    assert.equal(await page.locator(".g4measure-art .closed, .g4measure-art .open").count(),0);
    await tap("g4next-option-0");
    await enter("g4next-check");
    await tap("g4next-next");
    const first = (await read("rounding",7)).results[0];
    assert.equal(first.first.kind,"supported");
    assert.equal(first.retry.kind,"independent");
    console.log("Rounding criterion, number-line endpoints, retained question, and independent retry passed.");

    const volume = courses["box-volume"];
    let count=0;
    for (const [i,stage] of volume.stages.entries()) {
      await go("box-volume/"+(i+1));
      for (const item of stage.rows) {
        await answerVolume(item,count%2===0);
        await tap("g5-next");
        count++;
      }
      assert.equal((await read("box-volume",i)).results.length, stage.rows.length);
    }
    await page.evaluate(()=>localStorage.removeItem("sansu-hitotsuzutsu-box-volume-v1"));
    await go("box-volume/8");
    await page.reload({waitUntil:"domcontentloaded"});
    const stage = volume.stages[7];
    const current = stage.rows[0];
    const prompt = await text("g5-prompt");
    await numeric("g5-value",current.answer+1);
    assert.equal(await text("g5-prompt"),prompt);
    assert.match(await text("g5-attempt"),new RegExp(String(current.answer+1)));
    await tap("g5-practice");
    for (const mode of ["practice","retry"]) {
      const next = variant(volume,stage,0,mode);
      assert.equal(next.unit,current.unit);
      await answerVolume(next,false);
      await tap("g5-next");
    }
    assert.equal((await read("box-volume",7)).results[0].retry,"independent");
    console.log(count+" original volume problems, checked after deliberate submission, plus recovery.");

    await go("ratio/2");
    for (const q of units.ratio.stages[1].rows) {
      const diagram = page.locator(".vr-ratio [role=img]");
      const rightFirst = q.reverse ? q.labels[1] : q.labels[0];
      const [first,last] = q.reverse ? [q.b,q.a] : [q.a,q.b];
      assert.ok((await diagram.getAttribute("aria-label")).startsWith(rightFirst+" "+first));
      assert.deepEqual(await diagram.locator(".vr-blocks").evaluateAll(rows => rows.map(row=>row.childElementCount)),[first,last]);
      if (q.reverse) {
        await numeric("g6-value",last+":"+first);
        assert.equal(await at("g6-next").count(),0);
        assert.equal(await at("g6-value").inputValue(),last+":"+first);
      }
      await numeric("g6-value",first+":"+last);
      await tap("g6-next");
    }
    console.log("Ratio strip order, pattern grouping, wrong-order rejection, and three repetitions passed.");
    assert.deepEqual(errors,[]);
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode=1; });
