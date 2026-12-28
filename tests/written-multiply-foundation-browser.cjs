"use strict";

const assert=require("node:assert/strict");
const path=require("node:path");
const {pathToFileURL}=require("node:url");
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||"playwright");
const {stages,phases,independent}=require("../written-multiply-data.js");
const home=pathToFileURL(path.resolve(__dirname,"../index.html")).href;
const key="sansu-hitotsuzutsu-written-multiply-v1";

async function verify(){
 const browser=await chromium.launch({channel:"chrome"});
 try{
  const page=await browser.newPage({viewport:{width:320,height:850},hasTouch:true,isMobile:true});
  page.setDefaultTimeout(14000);
  await page.route(/^https?:/,r=>r.abort());
  const errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  const by=id=>page.locator("#wm-"+id);
  const board=page.locator(".wm-board");
  const read=i=>page.evaluate(({key,i})=>JSON.parse(localStorage.getItem(key))[i],{key,i});
  const tap=id=>by(id).tap();
  const type=async v=>{await by("value").fill(String(v));await by("value").press("Enter");};
  async function open(i){
   await page.goto(home+"#written-multiply");
   await page.locator('a[href="#written-multiply/'+(i+1)+'"]').tap();
   await by("prompt").waitFor();
  }
  async function shot(name){
   if(process.env.QA_SHOTS)await page.screenshot({path:path.join(process.env.QA_SHOTS,name+".png"),fullPage:true});
  }
  async function solve(i,task,phase=0){
   for(const q of phases(stages[i].kind,task).slice(phase)){
    if(q.type==="align")await tap("place-"+q.answer);
    else if(q.type==="bundle"){
     await tap("bundle-"+q.answer);
     await tap("bundle-"+q.to);
    }else{
     if(["digit","memo","last"].includes(q.type))assert.equal(await board.locator("input").count(),1);
     await type(q.answer);
    }
   }
   await tap("next");
  }
  async function retry(i,j){
   assert.equal(await by("hint").count(),0);
   assert.match(await page.locator(".written-progress").innerText(),/別の 問題/);
   await solve(i,independent(i,j));
   const stored=(await read(i)).results[j];
   assert.equal(stored.retry,"independent");
   assert.ok(stored.retries.length);
  }
  const fit=()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth);

  await open(0);
  assert.match(await by("place-0").getAttribute("aria-label"),/2を 一の位/);
  await tap("place-1");
  assert.match(await by("status").innerText(),/右はし/);
  await tap("hint");
  await tap("more");
  assert.equal(await by("help").count(),1);
  await tap("place-0");
  assert.equal(await by("help").count(),0);
  assert.equal(await board.locator(".written-result input").count(),1);
  assert(await fit());
  await shot("multiply-foundations-align-320");
  await solve(0,stages[0].rows[0],1);
  await retry(0,0);

  await open(1);
  assert.match(await by("value").getAttribute("aria-label"),/一の位/);
  await type(9);
  assert.match(await by("status").innerText(),/数字/);
  await by("value").fill("６");
  await page.reload();
  assert.equal(await by("value").inputValue(),"６");
  await by("value").press("Enter");
  assert.match(await by("value").getAttribute("aria-label"),/十の位/);
  await type(8);
  await tap("next");
  await retry(1,0);

  await page.setViewportSize({width:390,height:850});
  await open(2);
  await type(18);
  await tap("bundle-0");
  assert.equal((await read(2)).selected,0);
  await page.reload();
  assert.equal(await by("bundle-0").getAttribute("aria-pressed"),"true");
  await tap("bundle-0");
  assert.match(await by("status").innerText(),/左どなり/);
  await tap("bundle-1");
  assert.equal(await page.locator(".wm-exchanged-loose i").count(),8);
  assert.match(await page.locator(".wm-exchanged").getAttribute("aria-label"),/十の位に 1まとまり/);
  assert(await fit());
  await shot("multiply-foundations-exchange-390");
  await solve(2,stages[2].rows[0],2);
  assert.equal(await page.locator(".wm-exchanged").count(),0);
  await retry(2,0);

  await page.setViewportSize({width:1024,height:850});
  await open(4);
  const problem=stages[4].rows[2];
  await page.evaluate(({key,answer})=>{
   const all=JSON.parse(localStorage.getItem(key));
   all[4]={results:[{support:0,retries:[],trace:[]},{support:0,retries:[],trace:[]}],
    keys:false,part:0,answers:[],value:String(answer),selected:null,level:0,max:0,open:false,
    wrong:"",tries:[],traced:[],trace:false,done:false,lineDone:0,cellVersion:1,legacyLine:false};
   localStorage.setItem(key,JSON.stringify(all));
  },{key,answer:6});
  await page.reload();
  assert.equal(await board.locator("input").count(),0);
  assert.equal(await by("value").inputValue(),"6");
  await by("value").press("Enter");
  assert.equal(await board.locator(".written-memo input").count(),1);
  await type(5);
  await type(0);
  assert.match(await by("status").innerText(),/くり上げ/);
  await tap("hint");
  await tap("more");
  assert.match(await page.locator(".wm-model").innerText(),/0 × 7 ＋ 5/);
  assert(await fit());
  await shot("multiply-foundations-hundreds-1024");
  await solve(4,problem,2);
  await retry(4,2);
  assert.equal((await read(4)).results.length,3);

  await open(9);
  assert.equal(await board.locator("input").count(),0);
  assert.equal(await by("hint").count(),0);
  const item=stages[9].rows[0];
  await type(item.a*item.b);
  await tap("next");
  assert.equal((await read(9)).results[0].retry,undefined);
  assert.deepEqual(errors,[]);
  console.log("Written multiply /1–3 and /5: placement, right-to-left writing, one group of ten, zero plus carry, legacy draft and distinct retries. /10 remains independent. Chrome 320/390/1024.");
 }finally{await browser.close();}
}
verify().catch(err=>{console.error(err);process.exitCode=1});
