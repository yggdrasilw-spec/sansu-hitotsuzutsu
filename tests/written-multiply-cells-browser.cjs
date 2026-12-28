"use strict";

const assert=require("node:assert/strict");
const path=require("node:path");
const {pathToFileURL}=require("node:url");
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||"playwright");
const {stages,phases,partialCells,independent}=require("../written-multiply-data.js");
const url=pathToFileURL(path.resolve(__dirname,"../index.html")).href;
const key="sansu-hitotsuzutsu-written-multiply-v1";

async function test(){
  const browser=await chromium.launch({channel:"chrome"});
  try {
    const page=await browser.newPage({viewport:{width:320,height:850},hasTouch:true,isMobile:true});
    page.setDefaultTimeout(14000);
    await page.route(/^https?:/,r=>r.abort());
    const errors=[];
    page.on("pageerror",e=>errors.push(e.message));
    const by=id=>page.locator("#wm-"+id);
    const board=page.locator(".wm-board");
    const storage=i=>page.evaluate(({key,i})=>JSON.parse(localStorage.getItem(key))[i],{key,i});
    const tap=id=>by(id).tap();
    const value=async n=>{await by("value").fill(String(n));await by("value").press("Enter");};
    const open=async i=>{
      await page.goto(url+"#written-multiply");
      await page.locator('a[href="#written-multiply/'+(i+1)+'"]').tap();
      await by("prompt").waitFor();
    };
    async function finish(i,p,start=0,column=0){
      const plan=phases(stages[i].kind,p);
      for(let at=start;at<plan.length;at++){
        const q=plan[at];
        if(q.type==="factor"||q.type==="shift") await tap("place-"+q.answer);
        else if(q.type==="line"){
          for(const cell of partialCells(p,q.row).slice(at===start?column:0)){
            assert.equal(await board.locator("input").count(),1);
            await value(cell.digit);
          }
        }else await value(q.answer);
      }
      await tap("next");
    }
    async function shot(name){
      if(process.env.QA_SHOTS) await page.screenshot({path:path.join(process.env.QA_SHOTS,name+".png"),fullPage:true});
    }
    const fit=()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth);
    const hints=async()=>{await tap("hint");await tap("more");};
    const rowIndex=(i,p,t,row)=>phases(stages[i].kind,p).findIndex(q=>q.type===t&&q.row===row);

    await open(3);
    const base=stages[3].rows[0];
    assert.equal(await board.locator(".written-result input").count(),1);
    await value(6);
    assert.equal(await board.locator(".written-memo input").count(),1);
    await value(4);
    assert.match(await by("status").innerText(),/まとまり/);
    await hints();
    assert.equal(await page.locator(".wm-carry-group[data-ten-bundle]").count(),5);
    assert(await fit());
    await shot("multiply-carry-cell-320");
    await by("value").fill("５");
    await page.evaluate(key=>{
      const records=JSON.parse(localStorage.getItem(key));
      records[3].cellVersion=1;
      localStorage.setItem(key,JSON.stringify(records));
    },key);
    await page.reload();
    assert.equal(await by("value").inputValue(),"５");
    assert.equal(await board.locator(".written-memo input").count(),1);
    await by("value").press("Enter");
    await value(8);
    assert.match(await by("status").innerText(),/くり上げ/);
    await finish(3,base,2);
    assert.equal(await by("hint").count(),0);
    assert.equal(await page.locator(".wm-model").count(),0);
    await finish(3,independent(3,0));
    assert.equal((await storage(3)).results[0].retry,"independent");
    await finish(3,stages[3].rows[1]);
    assert.equal((await storage(3)).results[1].support,0);

    await page.setViewportSize({width:390,height:850});
    await open(5);
    const first=stages[5].rows[0];
    await tap("place-1");
    assert.match(await by("status").innerText(),/位/);
    await tap("place-0");
    await value(8);
    await value(0);
    assert.match(await by("status").innerText(),/一つ/);
    await hints();
    assert.match(await page.locator(".wm-model").innerText(),/3 × 4 ＝/);
    await by("value").fill("２");
    await page.reload();
    assert.equal((await storage(5)).lineDone,1);
    assert.equal(await by("value").inputValue(),"２");
    await shot("multiply-first-row-390");
    await finish(5,first,1,1);
    assert.equal(await by("hint").count(),0);
    await finish(5,independent(5,0));
    assert.equal((await storage(5)).results[0].retry,"independent");
    await finish(5,stages[5].rows[1]);

    await page.setViewportSize({width:1024,height:850});
    await open(6);
    const second=stages[6].rows[0];
    await tap("place-0");
    for(const item of partialCells(second,0)) await value(item.digit);
    await tap("place-1");
    await tap("place-0");
    assert.match(await by("status").innerText(),/十の位から/);
    await tap("place-1");
    assert.equal(await board.locator('[aria-label="一の位は0"]').count(),1);
    assert.match(await by("value").getAttribute("aria-label"),/二行目 十の位/);
    await hints();
    assert.match(await page.locator(".wm-model").innerText(),/23 × 30/);
    await shot("multiply-tens-row-1024");
    await finish(6,second,rowIndex(6,second,"line",1));
    await finish(6,independent(6,0));
    assert.equal((await storage(6)).results[0].retry,"independent");
    assert(await fit());

    const old=stages[6].rows[1];
    await page.evaluate(({key,value})=>{
      const data=JSON.parse(localStorage.getItem(key));
      data[6]={results:data[6].results,keys:false,part:1,answers:[0],value,selected:null,level:0,
        max:0,open:false,wrong:"",tries:[],traced:[],trace:false,done:false};
      localStorage.setItem(key,JSON.stringify(data));
    },{key,value:String(old.a*(old.b%10))});
    await page.reload();
    assert.equal(await board.locator("input").count(),0);
    assert.equal(await by("value").inputValue(),String(old.a*(old.b%10)));
    await by("value").press("Enter");
    await finish(6,old,2);
    assert.equal((await storage(6)).results.length,2);

    // Independent final check retains the shared external input.
    await open(9);
    const [solo]=phases(stages[9].kind,stages[9].rows[0]);
    assert.equal(await board.locator("input").count(),0);
    await value(solo.answer);
    await tap("next");
    assert.equal((await storage(9)).results.length,1);
    assert.deepEqual(errors,[]);
    console.log("Written multiplication /4, /6, /7: carry/memo, right-to-left rows, shifts, independent retry and old/new drafts, plus /10 regression. Chrome 320/390/1024.");
  }finally{await browser.close();}
}
test().catch(e=>{console.error(e);process.exitCode=1;});
