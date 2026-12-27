"use strict";
const fs = require("node:fs");
const path = require("node:path");
const {pathToFileURL} = require("node:url");
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || "playwright");
const db = require("../db-links.js");
const grade = fs.readFileSync(path.resolve(__dirname,"../contents.js"),"utf8").split("\n").find(line=>line.includes("g4-tile"));
const units = [...grade.matchAll(/\["[^"]+","([^"]+)"\]/g)].flatMap(match=>match[1].split(" "));
const stages = units.flatMap(unit=>db.exerciseSteps.filter(([id])=>id.startsWith(unit+"/")));
stages.push(["grade-four-review","4年の まとめ"]);
const file = process.env.G4_APP_PATH || path.resolve(__dirname,"../index.html");
const base = pathToFileURL(file).href;
const selected = process.env.G4_AUDIT_UNITS?.split(",");
const evidence = process.env.G4_EVIDENCE;
const representative = new Set(["parallel-shapes/1","area-measure/1","angle-size/2","decimal-divide/1","fraction-add-sub/7","division-column/4",
  "line-graph/1","solid-space/4","rounding/1","grade-four-review","cross-classification/1"]);
const variant = process.env.G4_CAPTURE_TAG || "current";
(async()=>{
  const browser = await chromium.launch({channel:"chrome"});
  try {
    const page = await browser.newPage({viewport:{width:390,height:845},hasTouch:true});
    const errors = [];
    page.on("pageerror",error=>errors.push(error.message));
    await page.goto(base+"#home",{waitUntil:"domcontentloaded"});
    for (const [route,title,...topics] of stages) {
      if (selected && !selected.includes(route.split("/")[0])) continue;
      await page.evaluate(async route=>{
        await new Promise(resolve=>{
          window.addEventListener("hashchange",resolve,{once:true});
          location.hash=route;
        });
        await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
      },route);
      if (evidence && representative.has(route))
        await page.screenshot({path:path.join(evidence,variant+"-"+route.replace("/","-")+".png"),fullPage:true});
      const observed = await page.evaluate(()=>{
        const root = document.querySelector(".lesson-panel") || document.querySelector("#app");
        const text = item => item?.textContent.trim().replace(/\s+/g," ") || "";
        const visible = item => item.getClientRects().length>0;
        const art = [...root.querySelectorAll("svg,img,[role=img]")].filter(item=>visible(item)&&!item.closest("button,.lesson-action-note"));
        const guide = !!root.querySelector("#g4-guide-next,#g4next-trace");
        const result = {
          heading:text(root.querySelector("h2")),
          mode:guide ? "見本" : root.querySelector("#g4review-prompt") ? "自力と復習" : "問題",
          prompt:[...root.querySelectorAll("h3,p[data-read-question]")].filter(visible).map(text).slice(0,3),
          cue:text(root.querySelector("[data-action-cue]")),
          guideCue:guide ? [...root.querySelectorAll(".g4next-guide")].map(text) : [],
          artwork:art.length,
          figureWidth:Math.max(0,...art.map(item=>Math.round(item.getBoundingClientRect().width))),
          actions:[...new Set([...root.querySelectorAll("[data-lesson-target]")].filter(visible).map(item=>item.dataset.lessonTarget))],
          overflow:Math.max(0,document.documentElement.scrollWidth-innerWidth)
        };
        let moves = 0;
        while (root.querySelector("#g4next-trace") && moves<40) {
          root.querySelector("#g4next-trace").click();
          moves++;
        }
        if (root.querySelector("#g4next-next")?.textContent.includes("自分で")) root.querySelector("#g4next-next").click();
        let marks = 0;
        while(root.querySelector("#g4-guide-next[aria-disabled=true]") && marks++<10)
          (root.querySelector("#g4-mark[aria-disabled=false]") || root.querySelector("#g4-tool"))?.click();
        if(root.querySelector("#g4-guide-next[aria-disabled=false]")) root.querySelector("#g4-guide-next").click();
        result.guideTransition = guide ? !root.querySelector("#g4-guide-next,#g4next-trace") : null;
        const hint = [...root.querySelectorAll("button")].find(btn=>visible(btn)&&/^(?:ん？ )?ヒント(?:を 開く)?$/.test(text(btn)));
        result.hints=[];
        if(hint){
          const after = ()=>[...root.querySelectorAll("#g4next-help,#g4-help,.carry-help,[id$='-hint-text']")].find(visible);
          const more = ()=>root.querySelector("#g4next-more,#g4-hint-more");
          const take=()=>({
            text:(after()?.innerText.replace(/\s+/g," ").trim() || "").slice(0,370),
            worked:!!after()?.querySelector(".g4-worked-step,.g4-worked-full"),
            visual:!!after()?.querySelector("svg,figure,[role=img],.g4op-paper,.g4fr-strip")
          });
          hint.click();
          result.hints.push(take());
          for(let i=0; i<3 && more(); i++){
            more().click();
            result.hints.push(take());
            result.overflow=Math.max(result.overflow,document.documentElement.scrollWidth-innerWidth);
          }
          result.openHint=!!after();
        }
        return result;
      });
      if (!observed.heading) throw Error(route+" did not load");
      console.log(JSON.stringify({route,title,topics,...observed,errors:errors.splice(0)}));
    }
  } finally {
    await browser.close();
  }
})().catch(error=>{console.error(error); process.exitCode=1;});
