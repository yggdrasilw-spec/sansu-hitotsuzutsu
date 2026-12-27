"use strict";
const fs = require("node:fs");
const path = require("node:path");
const {pathToFileURL} = require("node:url");
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || "playwright");
const db = require("../db-links.js");
const grade = fs.readFileSync(path.resolve(__dirname,"../contents.js"),"utf8").split("\n").find(line=>line.includes("g5-choose-unit"));
const units = [...grade.matchAll(/\["[^"]+","([^"]+)"\]/g)].flatMap(match=>match[1].split(" "));
const stages = units.flatMap(unit=>db.exerciseSteps.filter(([id])=>id.startsWith(unit+"/")));
stages.push(["grade-five-checkup","5年の まとめ"]);
const file = process.env.G5_APP_PATH || path.resolve(__dirname,"../index.html");
const base = pathToFileURL(file).href;
const selected = process.env.G5_AUDIT_UNITS?.split(",");
const evidence = process.env.G5_EVIDENCE;
const representative = new Set(['percentage-ratio/1','percentage-ratio/3','unit-speed/1','polygon-area/1','polygon-area/4','average/1','fraction-add-subtract/1','grade-five-checkup']);
const variant = process.env.G5_CAPTURE_TAG || "current";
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
        const art = [...root.querySelectorAll("svg,img,[role=img],.g5-ratio-tapes,.g5-strips,.g5-ng-cups,.g5-df-tape,.g5-density") ].filter(item=>visible(item)&&!item.closest("button,.lesson-action-note,.g5-worked-example"));
        const guide = !!GradeFiveData.courses[location.hash.slice(1).split("/")[0]]?.stages[Number(location.hash.split("/")[1])-1]?.rows[0]?.guided;
        const result = {
          heading:text(root.querySelector("h2")),
          mode:guide ? "見本" : root.querySelector("#g5-checkup-start") ? "自力と復習" : "問題",
          prompt:[...root.querySelectorAll("h3,p[data-read-question]")].filter(visible).map(text).slice(0,3),
          cue:text(root.querySelector("[data-action-cue]")),
          guideCue:guide ? [...root.querySelectorAll(".g4next-guide")].map(text) : [],
          artwork:art.length,
          figureWidth:Math.max(0,...art.map(item=>Math.round(item.getBoundingClientRect().width))),
          actions:[...new Set([...root.querySelectorAll("[data-lesson-target]")].filter(visible).map(item=>item.dataset.lessonTarget))],
          overflow:Math.max(0,document.documentElement.scrollWidth-innerWidth)
        };
        const [unit,pos]=location.hash.slice(1).split("/");
        const stage=GradeFiveData.courses[unit]?.stages[Number(pos)-1];
        result.kinds=[...new Set(stage?.rows.map(row=>row.kind))];
        result.solo=stage?.solo??null;
        result.controlKinds=[...new Set(stage?.rows.map(row=>row.control).filter(Boolean))];
        result.worked=result.guideCue;
        const model=root.querySelector(".g5-worked-example");
        result.example="";
        if(model){
          await new Promise(resolve=>{model.addEventListener("toggle",resolve,{once:true});model.querySelector("summary").click();});
          model.querySelector("button").click();
          result.example=(model.innerText||"").replace(/\s+/g," ").trim();
          await new Promise(resolve=>{model.addEventListener("toggle",resolve,{once:true});model.querySelector("summary").click();});
        }
        const hint = root.querySelector("#g5-hint,#g5t-hint");
        result.hints=[];
        if(hint){
          const after = ()=>[...root.querySelectorAll("#g5-help,.written-help,[id$='-hint-text']")].find(visible);
          const more = ()=>root.querySelector("#g5-more-hint");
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
