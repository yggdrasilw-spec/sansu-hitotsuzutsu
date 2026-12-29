"use strict";

const assert = require("node:assert/strict");
const {writeFileSync} = require("node:fs");
const {pathToFileURL} = require("node:url");
const path = require("node:path");
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || "playwright");
const {exerciseSteps} = require("../db-links");
const {catalogue} = require("./replay-audit.cjs");
const base = process.env.LESSON_URL || pathToFileURL(path.join(__dirname, "../index.html")).href;
const enclosureText = /(?:囲|かこ)(?:む|も|み|め|ま|ん|い)/u;

(async () => {
  const browser = await chromium.launch({channel:"chrome"});
  try {
    const page = await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.route("**/sonohoka/edu-feedback/**", request => request.abort());
    await page.goto(base);
    const rows = [];
    const {grade} = catalogue();
    for (const [route] of exerciseSteps) {
      const result = await page.evaluate(async route => {
        if (location.hash !== "#"+route) {
          const changed = new Promise(resolve => addEventListener("hashchange",resolve,{once:true}));
          location.hash = route;
          await changed;
        }
        await new Promise(requestAnimationFrame);
        const app = document.querySelector("#app");
        const visible = element => element.getClientRects().length && !element.closest("[hidden],details:not([open])") && getComputedStyle(element).visibility === "visible";
        const buttons = [...app.querySelectorAll('button,[role="button"],input:not([type=hidden]),select,textarea,[tabindex],svg [data-action]')].filter(visible);
        const unique = list => [...new Set(list)].join(" | ");
        const selectors = elements => unique(elements.map(e => [e.tagName.toLowerCase(),(e.id ? "#"+e.id.replace(/\d+/g,"*") : ""), [...e.classList].slice(0,2).map(c=>"."+c).join(""), e.getAttribute("data-action") || ""].join("")));
        const targets = [...app.querySelectorAll("[data-lesson-target]")].filter(visible);
        const mode = unique(targets.map(node=>node.dataset.lessonTarget));
        const pattern = unique([...app.querySelectorAll("[data-action-cue]")].filter(visible).map(e=>e.dataset.actionCue));
        if (buttons.length === 0) throw Error(route+" has no input controls");
        const instructions = app.innerText.split("\n").map(line=>line.trim()).filter(Boolean);
        return {cue:pattern, mode, controls:selectors(buttons),instructions,
          figures:selectors([...app.querySelectorAll("svg,canvas,[draggable=true]")].filter(visible)),
          label:document.querySelector("#stage-title")?.textContent.trim(),
          overflow:document.documentElement.scrollWidth > innerWidth};
      },route);
      assert.ok(result.label,route);
      if (process.argv[3]) {
        result.enclosureInitial = result.instructions.filter(line=>enclosureText.test(line));
        const hint = page.locator("#app").getByRole("button",{name:/^(ヒント|ひんと|ヒントを みる)$/u}).first();
        result.hasHint = await hint.isVisible() && await hint.isEnabled();
        if (result.hasHint) {
          await hint.evaluate(element=>element.click());
          result.enclosureHint = (await page.locator("#app").innerText()).split("\n").map(line=>line.trim())
            .filter(line=>enclosureText.test(line) && !result.enclosureInitial.includes(line));
        }
      }
      rows.push({route,grade:grade(route.split("/")[0]),...result});
    }
    assert.deepEqual(errors,[]);
    assert.equal(rows.length,923);
    const missing = rows.filter(row=>!row.cue);
    if (process.argv[2]) {
      const head = "grade\troute\tfirst-control\tvisible-input-modes\ttitle\n";
      const body = rows.map(({grade,route,cue,mode,label})=>[grade,route,cue,mode,label].join("\t")).join("\n");
      writeFileSync(process.argv[2],head+body+"\n");
    }
    if (process.argv[3]) {
      const head = "grade\troute\tinitial-enclosure-text\tfirst-hint-opened\tnew-first-hint-enclosure-text\n";
      const body = rows.map(({grade,route,enclosureInitial,hasHint,enclosureHint})=>
        [grade,route,enclosureInitial.join(" | "),Number(hasHint),enclosureHint?.join(" | ") || ""].join("\t")).join("\n");
      writeFileSync(process.argv[3],head+body+"\n");
    }
    console.log(JSON.stringify({stages:rows.length,missing:missing.map(row=>row.route),
      overflows:rows.filter(row=>row.overflow).map(row=>row.route)},null,2));
    assert.deepEqual(missing,[]);
    assert.deepEqual(rows.filter(row=>row.overflow),[]);
  } finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1;});
