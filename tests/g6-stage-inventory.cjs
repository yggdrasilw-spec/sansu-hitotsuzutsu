"use strict";
const fs = require("node:fs");
const path = require("node:path");
const {pathToFileURL} = require("node:url");
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || "playwright");
const db = require("../db-links.js");
const grade = fs.readFileSync(path.resolve(__dirname,"../contents.js"),"utf8").split("\n").find(line=>line.includes("g6-study-conditions"));
const units = [...grade.matchAll(/\["[^"]+","([^"]+)"\]/g)].flatMap(match=>match[1].split(" "));
const stages = units.flatMap(unit=>db.exerciseSteps.filter(([id])=>id.startsWith(unit+"/")));
stages.push(["review-six","6年の まとめ"]);
const file = process.env.G6_APP_PATH || path.resolve(__dirname,"../index.html");
const base = pathToFileURL(file).href;
const selected = process.env.G6_AUDIT_UNITS?.split(",");
const evidence = process.env.G6_EVIDENCE;
const representative = new Set(["fraction-multiply/1","fraction-divide/1","circle-area/2","ratio/1","prism-volume/1","scale-drawings/1","proportional-change/1","data-investigation/1","review-six"]);
const variant = process.env.G6_CAPTURE_TAG || "current";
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
      const observed = await page.evaluate(async()=>{
        const root = document.querySelector(".lesson-panel") || document.querySelector("#app");
        const text = item => item?.textContent.trim().replace(/\s+/g," ") || "";
        const visible = item => item.getClientRects().length>0;
        const art = [...root.querySelectorAll("svg,img,[role=img],.fo-grid,.fo-tape,.vr-bundle,.rs-table") ].filter(item=>visible(item)&&!item.closest("button,.lesson-action-note,.g6-worked-example"));
        const guide = !!root.querySelector("#g6-plus,#g6-fold,#fo-plus");
        const result = {
          heading:text(root.querySelector("h2")),
          mode:guide ? "操作問題" : location.hash==="#review-six" ? "自力と復習" : "問題",
          prompt:[...root.querySelectorAll("h3,p[data-read-question]")].filter(visible).map(text).slice(0,3),
          cue:text(root.querySelector("[data-action-cue]")),
          artwork:art.length,
          figureWidth:Math.max(0,...art.map(item=>Math.round(item.getBoundingClientRect().width))),
          actions:[...new Set([...root.querySelectorAll("[data-lesson-target]")].filter(visible).map(item=>item.dataset.lessonTarget))],
          overflow:Math.max(0,document.documentElement.scrollWidth-innerWidth)
        };
        result.controlKinds=[...root.querySelectorAll("button[data-fo],button[data-geometry]")].filter(visible).slice(0,8).map(text);
        result.solo=Boolean(root.querySelector('a[href^="#grade/6/"]') && !root.querySelector("#g6-hint,#fo-hint") && root.querySelector("#g6-form,#fo-form"));
        const model=root.querySelector(".g6-worked-example");
        result.example="";
        if(model){
          await new Promise(resolve=>{model.addEventListener("toggle",resolve,{once:true});model.querySelector("summary").click();});
          result.overflow=Math.max(result.overflow,document.documentElement.scrollWidth-innerWidth);
          model.querySelector("button").click();
          result.overflow=Math.max(result.overflow,document.documentElement.scrollWidth-innerWidth);
          result.example=(model.innerText||"").replace(/\s+/g," ").trim();
          await new Promise(resolve=>{model.addEventListener("toggle",resolve,{once:true});model.querySelector("summary").click();});
        }
        const hint = root.querySelector("#g6-hint,#fo-hint,#cf-hint") ||
          [...root.querySelectorAll("button")].find(button=>visible(button)&&text(button)==="手がかり");
        result.hints=[];
        if(hint){
          const after = ()=>[...root.querySelectorAll("#g6-hint-text,#fo-hint-text,[id$='-hint-text'],#case-repair-guide,.conditions-help")].find(visible);
          const more = ()=>root.querySelector("#g6-more,#fo-more");
          const take=()=>({
            text:(after()?.innerText.replace(/\s+/g," ").trim() || "").slice(0,370),
            visual:!!after()?.querySelector("svg,figure,[role=img],.fo-tape,.vr-bundle,.rs-table")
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
