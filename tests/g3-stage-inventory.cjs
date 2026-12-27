'use strict';
const fs=require('node:fs');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const db=require('../db-links.js');
const grade=fs.readFileSync(path.join(__dirname,'../contents.js'),'utf8').split('\n').find(line=>line.includes('g3-motif'));
const units=[...grade.matchAll(/\["[^"]+","([^"]+)"\]/g)].flatMap(match=>match[1].split(' '));
const selected=process.env.G3_AUDIT_UNITS?.split(',')||units;
const stages=selected.flatMap(unit=>db.exerciseSteps.filter(([id])=>id.startsWith(unit+'/')));
const base=pathToFileURL(path.join(__dirname,'../index.html')).href;
const evidence=process.env.G3_EVIDENCE;
const chosen=new Set(['division/1','division/2','division-remainder/1','written-multiply/1','triangle/1','circle/1','weight/1','measure-length/1','time-calc/1','large-number/1','decimal-add-sub/1','fraction-three/1','bar-table/1']);
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
  const page=await browser.newPage({viewport:{width:390,height:845},hasTouch:true});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(base+'#home',{waitUntil:'domcontentloaded'});
  for (const [route,title,...trial] of stages){
   if(evidence&&chosen.has(route))errors.length=0;
   await page.evaluate(async next=>{
    await new Promise(resolve=>{
     window.addEventListener('hashchange',resolve,{once:true});
     location.hash=next;
    });
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
   },route);
   const result=await page.evaluate(()=>{
    const root=document.querySelector('.lesson-panel')||document.querySelector('#app');
    const clean=s=>(s||'').replace(/\s+/g,' ').trim();
    const parts=[...root.querySelectorAll('p,h3,legend')].filter(el=>el.getClientRects().length);
    const hint=[...root.querySelectorAll('button')].find(b=>!b.disabled&&/^ヒント/.test(clean(b.textContent)));
    const primary=[...root.querySelectorAll('[data-lesson-target]')].filter(el=>el.getClientRects().length);
    const art=[...root.querySelectorAll('svg,img,[role=img]')].filter(el=>el.getClientRects().length&&!el.closest('.lesson-action-note,button'));
    return {
     heading:clean(root.querySelector('h2')?.textContent),
     instruction:parts.map(p=>clean(p.textContent)).filter(s=>s.length>7&&!s.startsWith('もくじ')).slice(0,6),
     cue:clean(root.querySelector('[data-action-cue]')?.textContent),
     model:[...root.querySelectorAll('[class*=model],[class*=example],[id*=example],[id*=model]')].filter(el=>el.getClientRects().length).map(x=>x.id||String(x.className)).slice(0,8),
     controls:[...new Set(primary.map(el=>el.dataset.lessonTarget))],
     artwork:art.length,
     figureWidth:Math.max(0,...art.map(el=>Math.round(el.getBoundingClientRect().width))),
     hasHint:!!hint, overflow:document.documentElement.scrollWidth-innerWidth
    };
   });
   if(evidence&&process.env.G3_CAPTURE_BASELINE&&chosen.has(route))await page.screenshot({path:path.join(evidence,'baseline-'+route.replace('/','-')+'.png'),fullPage:true,timeout:8000});
   let example='';
   const model=page.locator('.g3-first-example');
   if(await model.count()){
    await model.locator('summary').tap();
    const next=model.locator('#g3-example-next');
    await next.press('Enter');
    example=await model.innerText();
    if(!example||!example.includes('はじめから 見る'))throw Error(route+' example did not advance');
    if(evidence&&chosen.has(route))await model.screenshot({path:path.join(evidence,'after-'+route.replace('/','-')+'.png')});
    await model.locator('summary').press('Enter');
    if(await model.getAttribute('open')!==null)throw Error(route+' example did not close');
   }
   let hintText='';
   if(result.hasHint){
    const h=page.getByRole('button',{name:/^ヒント/}).first();
    await h.click({timeout:4000}).catch(()=>{});
    hintText=await page.evaluate(()=>{
     const source=document.activeElement;
     const found=source?.matches('[id*=help],[class*=help],[id*=hint]')?source:
      [...document.querySelectorAll('.lesson-panel [id$="-help"],.lesson-panel [id$="-hint-text"],.lesson-panel [class$="-help"]')].find(x=>x.getClientRects().length);
     return found?.textContent.trim().replace(/\s+/g,' ')||'';
    });
   }
   console.log(JSON.stringify({route,title,trial,...result,example,hintText,errors:[...errors]}));
   errors.length=0;
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
