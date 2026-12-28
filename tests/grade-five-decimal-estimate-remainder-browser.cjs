"use strict";

const assert=require("node:assert/strict");
const path=require("node:path");
const {pathToFileURL}=require("node:url");
const {chromium}=require(process.env.PLAYWRIGHT_MODULE || "playwright");
const {courses,variant}=require("../grade-five-division-fraction-data");
const stages=courses["decimal-division"].stages;
const key="sansu-hitotsuzutsu-decimal-division-v1";
const home=pathToFileURL(path.resolve(__dirname,"../index.html")).href;

async function verify(){
  const browser=await chromium.launch({channel:"chrome"});
  try{
    const page=await browser.newPage({viewport:{width:320,height:820},hasTouch:true,isMobile:true});
    page.setDefaultTimeout(12000);
    await page.route(/^https?:/,route=>route.abort());
    const errors=[];
    page.on("pageerror",error=>errors.push(error.message));
    const by=id=>page.locator("#g5-"+id);
    const record=i=>page.evaluate(({key,i})=>JSON.parse(localStorage.getItem(key))[i],{key,i});
    const result=page.locator(".g5-lesson > .g5-df-board .g5-df-remainder-track [role=status]");
    const fit=()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth);
    async function open(i){
      await page.goto(home+"#decimal-division");
      await page.locator('a[href="#decimal-division/'+(i+1)+'"]').first().tap();
      await by("prompt").waitFor();
    }
    async function sample(message){
      const example=page.locator(".g5-worked-example");
      await example.locator("summary").tap();
      await example.getByText(message,{exact:false}).waitFor();
      for(let i=0;i<2;i++) await example.locator("#g3-example-next").tap();
      await example.locator("summary").tap();
    }
    async function screenshot(name){
      if(process.env.QA_SHOTS) await page.screenshot({path:path.join(process.env.QA_SHOTS,name+".png"),fullPage:true});
    }
    async function tryDigit(digit){
      const field=by("df-value");
      await field.fill(String(digit));
      await field.press("Enter");
    }
    async function finishTrial(item){
      await tryDigit(item.answer);
      await by("next").tap();
    }
    const move=()=>by("df-remainder-back").tap();
    async function finishRemainder(item){
      for(let i=0;i<item.model.shift;i++) await move();
      assert.equal((await result.innerText()).trim(),item.answer+" m");
      await by("check").press("Enter");
      await by("next").tap();
    }
    const trial=stages[3], current=trial.rows[0];
    await open(3);
    await sample("8.4 ÷ 1.6");
    await tryDigit(current.answer-1);
    assert.match(await page.locator(".g5-df-warning").innerText(),/大きく/);
    await tryDigit(current.answer+1);
    assert.match(await page.locator(".g5-df-warning").innerText(),/小さく/);
    const alignment=await page.locator(".g5-lesson > .g5-df-board .g5-df-column-grid").evaluate(board=>{
      const divisor=board.querySelector(".g5-df-column-divisor");
      const dividend=board.querySelector(".g5-df-column-dividend");
      const a=divisor.getBoundingClientRect(), b=dividend.getBoundingClientRect();
      return Math.abs(a.y+a.height/2-(b.y+b.height/2));
    });
    assert.ok(alignment<8,"the divisor and dividend should be on the same line");
    await screenshot("decimal-trial-320");
    assert(await fit());
    await by("df-value").fill(String(current.answer).replace(/[0-9]/g,n=>String.fromCharCode(0xff10+Number(n))));
    await page.reload();
    assert.notEqual(await by("df-value").inputValue(),String(current.answer));
    await by("df-value").press("Enter");
    await by("next").tap();
    await by("practice").tap();
    await finishTrial(variant(trial,0,"practice"));
    assert.equal(await by("hint").count(),0);
    await finishTrial(variant(trial,0,"retry"));
    assert.deepEqual((await record(3)).results[0],{outcome:"supported",practice:true,retry:"independent"});
    await finishTrial(trial.rows[1]);
    assert.equal((await record(3)).results[1].outcome,"independent");

    await page.evaluate(({key,value})=>{
      const history=JSON.parse(localStorage.getItem(key));
      history[3]={results:history[3].results,keys:false,value,help:0,phase:0,visible:false,firstMiss:false,usedHelp:false,passed:false,done:false,recovery:""};
      localStorage.setItem(key,JSON.stringify(history));
    },{key,value:String(trial.rows[2].answer)});
    await page.reload();
    assert.equal(await by("value").inputValue(),String(trial.rows[2].answer));
    await by("value").press("Enter");
    await by("next").tap();
    assert.equal((await record(3)).results.length,3);

    const remainder=stages[6], initial=remainder.rows[0];
    assert.equal(initial.model.shift,2);
    await page.setViewportSize({width:390,height:820});
    await open(6);
    await sample("2.72 mを 0.65 mずつ");
    assert.match(await result.innerText(),/ cm/);
    await move();
    assert.match(await result.innerText(),/ dm/);
    await by("check").tap();
    assert.match(await by("status").innerText(),/まだ m/);
    await by("hint").tap();
    assert.equal(await by("help").count(),1);
    await by("hint").tap();
    assert.equal(await by("help").count(),0);
    await page.reload();
    assert.equal((await record(6)).geometry.back,1);
    assert.match(await result.innerText(),/ dm/);
    await move();
    assert.equal((await result.innerText()).trim(),initial.answer+" m");
    await screenshot("decimal-remainder-390");
    assert(await fit());
    await by("check").tap();
    await by("next").tap();
    await by("practice").tap();
    await finishRemainder(variant(remainder,0,"practice"));
    assert.equal(await by("hint").count(),0);
    const fresh=variant(remainder,0,"retry");
    assert.equal(await by("df-remainder-back").count(),0);
    await by("value").fill(String(fresh.answer));
    await by("value").press("Enter");
    await by("next").tap();
    assert.deepEqual((await record(6)).results[0],{outcome:"supported",practice:true,retry:"independent"});

    await page.setViewportSize({width:1024,height:820});
    assert.equal(remainder.rows[1].model.shift,1);
    await move();
    await move();
    await by("check").press("Enter");
    assert.match(await by("status").innerText(),/通りすぎ/);
    await by("df-remainder-undo").press("Enter");
    assert.match(await result.innerText(),/ m$/);
    await by("check").press("Enter");
    await by("next").press("Enter");
    assert.equal(await by("practice").count(),1);
    await page.evaluate(key=>{
      const entries=JSON.parse(localStorage.getItem(key));
      entries[6]={results:entries[6].results,keys:false,value:"",help:0,phase:0,visible:false,firstMiss:false,usedHelp:false,
        passed:false,done:false,recovery:"retry",geometry:{back:1}};
      localStorage.setItem(key,JSON.stringify(entries));
    },key);
    await page.reload();
    await by("df-remainder-back").waitFor();
    assert.equal((await record(6)).geometry.back,1);
    assert.equal(await by("value").count(),0);
    assert(await fit());
    assert.deepEqual(errors,[]);
    console.log("Decimal /4 and /7: estimate correction both ways, place/unit under- and overshoot, drafts, legacy input, practice and new independent items. Chrome 320/390/1024.");
  }finally{await browser.close();}
}
verify().catch(error=>{console.error(error);process.exitCode=1;});
