"use strict";
const assert=require("node:assert/strict");
const {readFileSync,writeFileSync} = require("node:fs");
const {resolve} = require("node:path");
const {pathToFileURL} = require("node:url");
const {catalogue,classify} = require("./replay-audit.cjs");
const catalog = catalogue();
const entries = classify(catalog);
const base = process.env.LESSON_URL || pathToFileURL(resolve(__dirname,"../index.html")).href;
const count = bank => Array.isArray(bank) ? bank.length : null;
const lifecycle = new Map();
if (process.env.QA_LIFECYCLE_FILE) {
  const {results,failures} = JSON.parse(readFileSync(process.env.QA_LIFECYCLE_FILE,"utf8"));
  assert.deepEqual(failures,[]);
  for (const pass of results) {
    const key = pass.route+(pass.supported?":recovery":":independent");
    assert.ok(!lifecycle.has(key),key);
    lifecycle.set(key,pass.count);
  }
}
// Keep the two-path coverage separate from stages visited and from the round count.
const fixedLifecycle = new Map();
for (const file of (process.env.QA_FIXED_FILES||"").split(",").filter(Boolean)) {
  for (const evidence of JSON.parse(readFileSync(file,"utf8"))) {
    const id = evidence.route+"#"+evidence.position;
    assert.ok(!fixedLifecycle.has(id),id);
    fixedLifecycle.set(id,evidence);
  }
}
function inventory({route,stage,grade,reason,title}) {
  const [unit] = route.split("/");
  const fixed = [count(stage?.rows), count(stage?.questions), count(stage?.items), count(stage?.pairs), count(stage?.values)].find(n=>n!==null);
  const fixedActivity = catalog.foundation[unit]?.items?.length;
  const items = fixed ?? fixedActivity ?? stage?.count ??
    (stage?.build || unit === "numbers" ? 3 : null);
  const bankKind = stage?.build ? "runtime-generator" :
    unit==="column" || unit==="numbers" && !stage?.rows ? "controller-generator" :
    stage?.create ? "prebuilt-parameters" : stage?.mode==="seed" || stage?.seed ? "seed-bank" : "fixed-bank";
  const questions = Array.from({length:items??0},(_,i)=>{
    const position=i+1;
    const source = stage?.rows?.[i] ?? stage?.questions?.[i] ?? stage?.items?.[i] ??
      stage?.pairs?.[i] ?? stage?.values?.[i] ?? catalog.foundation[unit]?.items?.[i] ?? stage?.build?.(position);
    return {position,sourceType:source==null?"controller-count":"question-bank"};
  });
  return {route,grade,reason,title,items,questions,bankKind,generated:!!stage?.build,explicitRetries:count(stage?.retries)};
}
(async()=>{
  let rows = entries.map(inventory);
  const errors=[];
  if (process.env.QA_STATIC !== "1") {
    const {chromium}=require(process.env.PLAYWRIGHT_MODULE||"playwright");
    const browser=await chromium.launch({channel:"chrome"});
    try {
      const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
      await page.route(/^https?:/,r=>base.startsWith("https:") && new URL(base).origin===new URL(r.request().url()).origin?r.continue():r.abort());
      page.on("pageerror",e=>errors.push(e.message));
      await page.goto(base);
      const observations=await page.evaluate(async routes=>{
        const host=document.querySelector("#app");
        const visible=el=>el.getClientRects().length && !el.closest("[hidden],[inert],[aria-hidden=true], details:not([open]) *");
        const hint = text => /^(?:(?:もう少し|次の|つぎの|つぎへ) ?)?(?:ヒント|ひんと|手がかり|てがかり)(?:を ?(?:みる|見る|ひらく|開く))?$/u.test(text);
        const controls = pattern => [...host.querySelectorAll("button,summary")].filter(b=>visible(b)&&!b.disabled&&pattern(b.textContent.trim()));
        const lines=()=>host.innerText.split("\n").map(s=>s.trim()).filter(Boolean);
        const cues=()=>lines().filter(t=>/^(?:みほん|見本|べつの みほん|おてほん|まず.*みよう)。?$/u.test(t));
        const next = r=>new Promise(resolve=>{
          if (location.hash==="#"+r) return resolve();
          window.addEventListener("hashchange",resolve,{once:true});
          location.hash=r;
        });
        const output=[];
        for (const route of routes) {
          await next(route);
          const title=host.querySelector("#stage-title")?.textContent.trim() ?? "";
          const firstView=lines(), model=cues();
          const opening = t=>/^(?:れんしゅうへ|もんだいへ|練習へ|問題へ|次の うごきを 見る|つぎの (?:て|うごき)を みる|見本を なぞる|見本を見る)/u.test(t);
          let introClicks=0;
          let step;
          while (introClicks<12 && !controls(hint).length && (step=controls(opening)[0])) {
            const last=lines().join("|");
            step.click();
            introClicks++;
            if (last===lines().join("|")) break;
          }
          const initial=lines();
          const view=host.querySelector(".lesson-panel")?.className ?? "";
          const progress=initial.find(t=>/^\D{0,22}\d+\s*[/／]\s*\d+(?:\s*問|もん)?(?:$|[^\d])/.test(t)) ?? "";
          const opener=controls(hint)[0];
          const label=opener?.textContent.trim() ?? "";
          let opens=0, additions=[], closeLabel="", residual=[];
          if(opener) {
            const seen=new Set();
            let control=opener;
            while(control && opens<4) {
              const signature=lines().join("|");
              if(seen.has(signature)) break;
              seen.add(signature);
              control.click();
              opens++;
              control=controls(t=>/^(?:次の|つぎの|もう少し).*ヒント|^べつの (?:れい|みほん)|^別の例/u.test(t))[0];
            }
            additions = lines().filter(t=>!initial.includes(t));
            const closer=controls(t=>/(?:ヒント|ひんと|手がかり|てがかり|ガイド|みほん).*(?:とじる|閉じる)|^(?:とじる|閉じる)$/u.test(t))[0] ??
              [...host.querySelectorAll('[aria-expanded="true"]')].find(el=>visible(el)&&hint(el.textContent.trim()));
            closeLabel=closer?.textContent.trim() ?? "";
            if(closer) {
              closer.click();
              residual=lines().filter(t=>additions.includes(t) && !/(?:ヒント|ひんと)/u.test(t));
            }
          }
          output.push({title,view,progress,model,firstView, introClicks, label,opens,closeLabel,additions,residual});
        }
        return output;
      },rows.map(r=>r.route));
      rows=rows.map((row,i)=>({...row,browser:observations[i]}));
    } finally { await browser.close(); }
  }
  assert.equal(rows.length,933);
  assert.equal(new Set(rows.map(row=>row.route)).size,rows.length);
  assert.ok(rows.every(row=>row.items>0));
  if (process.env.QA_STATIC !== "1") assert.ok(rows.every(row=>row.browser?.title));
  assert.deepEqual(errors,[]);
  const validQuestions = new Set(rows.flatMap(r=>r.questions.map(q=>r.route+"#"+q.position)));
  for (const id of fixedLifecycle.keys()) assert.ok(validQuestions.has(id),"Evidence outside the inventory: "+id);
  for (const r of rows) {
    for (const mode of ["independent","recovery"]) {
      assert.ok((lifecycle.get(r.route+":"+mode)||0)<=r.questions.length,
        "Generated evidence exceeds the inventory: "+r.route);
    }
  }
  const passed = (r,q,mode) => {
    const e=fixedLifecycle.get(r.route+"#"+q.position);
    return e?.[mode]===true||q.position<=(lifecycle.get(r.route+":"+mode)||0);
  };
  const lifecycleRows = rows.reduce((total,r)=>total+r.questions.filter(q=>
    passed(r,q,"independent")&&passed(r,q,"recovery")).length,0);
  const questionRows=validQuestions.size;
  if(process.env.QA_REQUIRE_COMPLETE==="1") assert.equal(lifecycleRows,questionRows,"Question lifecycle evidence is incomplete");
  const tsv = [
    ["grade","route","title","bank_items","bank_kind","generated","explicit_retries","sequence","browser_title",
      "view","progress","model_labels","intro_button_clicks","hint_button","opened_controls","close_button","added_hint_text","text_remaining_after_close"],
    ...rows.map(r=>[r.grade,r.route,r.title,r.items??"",r.bankKind,Number(r.generated),r.explicitRetries??"",r.reason,
      r.browser?.title,r.browser?.model.join(" | "),r.browser?.introClicks,r.browser?.label,r.browser?.opens,r.browser?.closeLabel,
      r.browser?.additions.join(" | "),r.browser?.residual.join(" | ")])
  ].map(row=>row.map(cell=>String(cell??"").replace(/\s+/g," ")).join("\t")).join("\n");
  if(process.argv[2]) writeFileSync(process.argv[2],tsv+"\n");
  if(process.argv[3]) writeFileSync(process.argv[3],JSON.stringify(rows,null,2)+"\n");
  if(process.argv[4]) {
    const header="grade\troute\tquestion_index\tbank_kind\tstatic_source\tentry_scope\tlifecycle_without_help\tlifecycle_with_recovery\tindependent_limit\twrong_input_limit\toptional_hint_limit\tvariant_limit\tindependent_issue\trecovery_issue\n";
    const items=rows.flatMap(r=>r.questions.map(q=>{
      const e=fixedLifecycle.get(r.route+"#"+q.position);
      return [r.grade,r.route,q.position,r.bankKind,q.sourceType,
        q.position===1 && r.browser ? "stage-entry-only" : "unexercised",
        passed(r,q,"independent") ? "automated-browser" : "",passed(r,q,"recovery") ? "automated-browser" : "",
        e?.independentUnavailable,e?.wrongUnavailable,e?.hintUnavailable,e?.variantUnavailable,
        e?.independentIssue,e?.recoveryIssue].map(cell=>String(cell??"").replace(/[\t\r\n]/g," ")).join("\t");
    }));
    writeFileSync(process.argv[4],header+items.join("\n")+"\n");
  }
  console.log(JSON.stringify({
    stages: rows.length, routesUnique:new Set(rows.map(r=>r.route)).size,
    staticKnown:rows.filter(r=>r.items!==null).length,
    knownItems:rows.reduce((n,r)=>n+(r.items??0),0),
    questionRows, lifecycleRows, pendingLifecycleRows:questionRows-lifecycleRows,
    byBank: rows.reduce((totals,r)=>(totals[r.bankKind]=(totals[r.bankKind]||0)+r.items,totals),{}),
    lifecyclePasses: lifecycle.size,
    initialView:rows.filter(r=>r.browser?.title).length,
    introButtonClicks: rows.reduce((n,r)=>n+(r.browser?.introClicks??0),0),
    hintButton:rows.filter(r=>r.browser?.label).length,
    hintControlClicks:rows.reduce((n,r)=>n+(r.browser?.opens??0),0),
    hasCloseButton:rows.filter(r=>r.browser?.closeLabel).length,
    textualResidual:rows.filter(r=>r.browser?.residual.length).map(r=>r.route),
    errors:[...new Set(errors)]
  }));
})().catch(e=>{console.error(e);process.exitCode=1;});
