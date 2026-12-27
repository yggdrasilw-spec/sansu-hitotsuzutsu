"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright");
const root = process.env.LESSON_URL || pathToFileURL(path.resolve(__dirname, "../index.html")).href;
const representatives = [
  "half/1", "minutes/2", "numbers/2", "queue/2", "shape/1", "group/1",
  "ordinal/1", "combine/1", "sort/1", "early-tens/2", "three/1", "capacity/1",
  "carry/2", "borrow/2", "remain/1", "length/1", "solid/1", "sugoroku/3",
  "early-tens/5", "make-ten/1", "take-ten/1", "ten-bridge/1", "review-one/1",
];

async function go(page, route) {
  await page.evaluate(route => {
    document.querySelector("#app").firstElementChild?.setAttribute("data-old-audit", "");
    location.hash = route;
  }, route);
  await page.waitForFunction(route => location.hash === "#" + route &&
    document.querySelector("#app").firstElementChild &&
    !document.querySelector("#app").firstElementChild.hasAttribute("data-old-audit"), route);
}

async function capture(page, route, width) {
  if (!process.env.QA_SHOTS_DIR) return;
  const filename = route.replace("/", "-") + "-" + width + ".png";
  const main = await page.locator("#app").boundingBox();
  await page.screenshot({ path: path.join(process.env.QA_SHOTS_DIR, filename),
    clip: {x: 0, y: Math.max(0, Math.min(180, Math.floor(main.y))), width, height: 590} });
}

async function verifyChanges(page, activate) {
  const act = selector => activate(page.locator(selector));
  await go(page, "capacity/1");
  assert.match(await page.locator("#capacity-prompt").innerText(), /もとの いれもの/);
  await act("#capacity-source-0");
  assert.match(await page.locator("#capacity-prompt").innerText(), /うつす さき/);
  await act("#capacity-target-1");
  assert.match(await page.locator("#capacity-feedback").innerText(), /おなじ なまえ/);
  await page.reload();
  await page.locator("#capacity-source-0").waitFor();
  assert.equal(await page.locator("#capacity-source-0").getAttribute("aria-pressed"), "true");
  await act("#capacity-target-0");
  await act("#capacity-source-1");
  await act("#capacity-target-1");
  assert.match(await page.locator("#capacity-prompt").innerText(), /たしかめる/);
  await act("#capacity-undo");
  assert.match(await page.locator("#capacity-prompt").innerText(), /もとの いれもの/);
  await act("#capacity-source-1");
  await act("#capacity-target-1");
  await act("#capacity-check");
  assert.match(await page.locator("#capacity-prompt").innerText(), /どうして/);
  await act('[data-value="water"]');
  await act("#capacity-check");
  await act('[data-value="1"]');
  await act("#capacity-check");
  assert.ok(await page.locator("#capacity-next").isVisible());
  assert.equal(await page.evaluate(() => JSON.parse(LessonRuns.storage.getItem("sansu-hitotsuzutsu-capacity-v1"))[0].levels[0]), 1);

  await go(page, "sugoroku/3");
  assert.match(await page.locator("#sugoroku-prompt").innerText(), /0マス.*そのまま/);
  assert.equal(await page.locator("#sugoroku-forward").isVisible(), false);
  assert.equal(await page.locator(".sugoroku-board:not([data-model]) button").count(), 0);
  assert.ok(await page.locator(".sugoroku-example").isVisible());
  await act("#sugoroku-check");
  assert.equal(await page.evaluate(() => JSON.parse(LessonRuns.storage.getItem("sansu-hitotsuzutsu-sugoroku-v1"))[2].levels[0]), 1);
  await page.locator("#sugoroku-value").fill("6+0=0");
  await act("#sugoroku-check");
  assert.match(await page.locator("#sugoroku-status").innerText(), /かず|ばんごう/);
  await page.locator("#sugoroku-value").fill("6+0=6");
  await act("#sugoroku-check");
  await act("#sugoroku-next");
  assert.match(await page.locator("#sugoroku-prompt").innerText(), /1かい/);
  await act("#sugoroku-forward");
  assert.equal(await page.locator(".sugoroku-board [data-here]").getAttribute("data-cell"), "7");
  await act("#sugoroku-back");
  assert.equal(await page.locator(".sugoroku-board [data-here]").getAttribute("data-cell"), "6");

  await go(page, "measure-tiles/1");
  const piece = n => '[data-action="piece-' + n + '"]';
  const graph = page.locator(".fo-strip-board:not(.fo-strip-sample) .fo-measure-strip");
  assert.equal(await graph.locator("text").count(), 10);
  assert.match(await page.locator("[data-action-cue]").innerText(), /ばんごうの ボタン/);
  assert.equal(await page.locator(piece(4)).getAttribute("aria-describedby"), "fo-strip-start-instruction");
  const moving = await page.locator(piece(4)).boundingBox();
  assert.ok(moving.width >= 44 && moving.height >= 44, JSON.stringify(moving));
  await act('[data-action="hint"]');
  assert.equal(await page.locator(".fo-measure-strip").count(), 2);
  assert.match(await page.locator(".fo-strip-sample figcaption").innerText(), /みほん/);
  await page.locator('[data-answer="tiles"]').fill("3");
  await act('[data-action="check"]');
  assert.match(await page.locator("#fo-status").innerText(), /すきま.*かさなり/);
  for (const position of [0,4,1,5]) await act(piece(position));
  assert.equal(await graph.locator("[data-piece-start]").count(), 3);
  await act('[data-action="check"]');
  await act('[data-action="next"]');
  assert.equal(await page.locator('[data-action="hint"]').count(), 0);
  for (const position of [2,5]) await act(piece(position));
  await page.reload();
  await page.locator(piece(2)).waitFor();
  assert.equal(await page.locator(piece(2)).getAttribute("aria-pressed"), "true");
  assert.equal(await graph.locator("[data-piece-start]").count(), 2);
  await page.locator('[data-answer="tiles"]').fill("2");
  await act('[data-action="check"]');
  await act('[data-action="next"]');
  for (const position of [0,2,4,6]) await act(piece(position));
  await page.locator('[data-answer="tiles"]').fill("4");
  await act('[data-action="check"]');
  await act('[data-action="next"]');
  assert.match(await page.locator("[data-stage-complete]").innerText(), /2 \/ 2/);

  await go(page, "group/1");
  assert.match(await page.locator(".group-mark-example figcaption").innerText(), /はっぱ.*○/);
  await act("#group-right-2");
  assert.match(await page.locator("#group-feedback").innerText(), /えと くみに/);
  for (const [question,size] of [4,7,5].entries()) {
    for (let object = 0; object < size; object++) {
      await act("#group-left-"+object);
      assert.match(await page.locator("[data-action-cue]").innerText(), /○を/);
      if (question === 0 && object === 0) await page.reload();
      await act("#group-right-"+(object+1));
    }
    assert.match(await page.locator("[data-action-cue]").innerText(), /たしかめる/);
    await act("#group-check");
    await act("#group-next");
    assert.equal(await page.locator(".group-mark-example").count(), 0);
  }
  assert.match(await page.locator(".group-lesson").innerText(), /じぶんで 2もん.*てだすけあり 1もん/);
}

async function audit() {
  const browser = await chromium.launch({channel:"chrome"});
  try {
    const results = [];
    for (const width of [320, 1024]) {
      const touch = width === 320;
      const context = await browser.newContext({viewport:{width,height:800},hasTouch:touch,isMobile:touch});
      try {
        const page = await context.newPage();
        const errors = [];
        page.on("pageerror", error => errors.push(error.message));
        const activate = control => touch ? control.tap() : control.press("Enter");
        await page.goto(root + "#grade/1");
        await page.locator("#contents-grade").waitFor();
        const routes = await page.evaluate(() => SansuDbLinks.exerciseSteps
          .filter(([route]) => SansuContents.gradeOf(route.split("/")[0]) === 1).map(([id,title]) => ({id,title})));
        assert.equal(routes.length, 109);
        for (const {id, title} of routes) {
          await go(page, id);
          assert.ok(await page.locator("#stage-title").innerText(), id);
          if (representatives.includes(id)) await capture(page, id, width);
          const row = await page.locator("#app").evaluate((app,{id,title,width}) => {
            const visible = element => element.getClientRects().length > 0;
            const controls = [...app.querySelectorAll('button,input,select,textarea,[role="button"]')].filter(visible);
            return {id,title,width,titleShown:app.querySelector("#stage-title")?.textContent?.trim(),
              prompt:app.innerText.trim().split("\n").map(text=>text.trim()).filter(Boolean).slice(0,22).join(" / "),
              diagrams:[...app.querySelectorAll("svg,canvas,[role=img]")].filter(visible).length,
              operations:controls.map(element=>(element.getAttribute("aria-label")||element.textContent||element.id||element.tagName).trim()).slice(0,22),
              overflow:document.documentElement.scrollWidth>width};
          },{id,title,width});
          assert.equal(row.overflow, false, id);
          const hint = page.getByRole("button",{name:/^(ヒント|ひんと|ヒントを みる)$/}).first();
          if (await hint.isVisible() && await hint.isEnabled()) {
            await activate(hint);
            row.hintText = await page.locator("#app").innerText();
            assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, id + " hint");
          }
          results.push(row);
        }
        await page.goto(root + "#review-one/1");
        await page.getByRole("heading",{name:"1年生の まとめ"}).first().waitFor();
        await capture(page, "review-one/1", width);
        const ids = await page.evaluate(() => GradeOneReview.skills.map(([id]) => id));
        assert.equal(ids.length, 22);
        for (const id of ids) {
          await page.goto(root + "#review-one/" + id);
          await page.locator('#app a[href*="?review="]').first().waitFor();
        }
        await page.goto(root + "#review-one/mix");
        await page.locator("#app button").first().waitFor();
        assert.deepEqual(errors, []);
        console.log(width+"px: "+routes.length+" stage routes, "+
          results.filter(row=>row.width===width&&row.hintText).length+" hint buttons, 22 review entries, mixed review");
      } finally {
        await context.close();
      }
      const interactionContext = await browser.newContext({viewport:{width,height:800},hasTouch:touch,isMobile:touch});
      try {
        const page = await interactionContext.newPage();
        await page.goto(root + "#grade/1");
        await page.locator("#contents-grade").waitFor();
        await verifyChanges(page, control => touch ? control.tap() : control.press("Enter"));
        console.log(width+"px: 4 interaction regressions");
      } finally {
        await interactionContext.close();
      }
    }
    if (process.env.QA_AUDIT_FILE) fs.writeFileSync(process.env.QA_AUDIT_FILE, JSON.stringify(results,null,2));
  } finally {
    await browser.close();
  }
}

audit().catch(error=>{console.error(error);process.exitCode=1;});
