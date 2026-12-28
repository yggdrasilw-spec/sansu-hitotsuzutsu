"use strict";

const assert=require("node:assert/strict");
const path=require("node:path");
const {pathToFileURL}=require("node:url");
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||"playwright");
const {stages,phases,partialCells,sumCells,independent}=require("../written-multiply-data.js");
const home=pathToFileURL(path.resolve(__dirname,"../index.html")).href;
const key="sansu-hitotsuzutsu-written-multiply-v1";

async function verify(){
  const chrome=await chromium.launch({channel:"chrome"});
  try{
    const page=await chrome.newPage({viewport:{width:320,height:850},hasTouch:true,isMobile:true});
    page.setDefaultTimeout(13000);
    await page.route(/^https?:/,route=>route.abort());
    const errors=[];
    page.on("pageerror",e=>errors.push(e.message));
    const by=id=>page.locator("#wm-"+id);
    const value=by("value");
    const notes=page.locator(".wm-sum-memo");
    const stored=i=>page.evaluate(({key,i})=>JSON.parse(localStorage.getItem(key))[i],{key,i});
    const tap=id=>by(id).tap();
    const type=async digit=>{await value.fill(String(digit));await value.press("Enter");};
    const fit=()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth);
    const board=page.locator(".wm-board");
    async function shot(name){
      if(process.env.QA_SHOTS)await page.screenshot({path:path.join(process.env.QA_SHOTS,name+".png"),fullPage:true});
    }
    async function open(i){
      await page.goto(home+"#written-multiply");
      await page.locator('a[href="#written-multiply/'+(i+1)+'"]').tap();
      await by("prompt").waitFor();
    }
    async function hints(){
      await tap("hint");await tap("more");
    }
    async function lines(i,p,start=0){
      for(const q of phases(stages[i].kind,p).slice(start)){
        if(q.type==="total")return;
        if(q.type==="line")for(const cell of partialCells(p,q.row))await type(cell.digit);
        else await tap("place-"+q.answer);
      }
    }
    async function total(p){
      for(const cell of sumCells(p)){
        assert.match(await value.getAttribute("aria-label"),/合計/);
        await type(cell.digit);
        if(cell.next){
          assert.equal(await notes.locator("input").count(),1);
          await type(cell.next);
        }
      }
      await tap("next");
    }
    const a=stages[7].rows[0];
    await open(7);
    const example=page.locator(".g3-first-example");
    await example.locator("summary").tap();
    await example.getByText("一行目は43を7組で301。",{exact:false}).waitFor();
    await example.locator("#g3-example-next").tap();
    await example.getByText("百の位は8＋3＝11。",{exact:false}).waitFor();
    await example.locator("summary").tap();
    await lines(7,a);
    await type(9);
    assert.match(await by("status").innerText(),/同じ 位/);
    await hints();
    assert.equal(await page.locator(".wm-product-groups .units").count(),6);
    assert.equal(await page.locator(".wm-product-groups .tens").count(),3);
    await shot("multiply-sum-reason-320");
    assert(await fit());
    await total(a);
    assert.equal(await by("hint").count(),0);

    const retry=independent(7,0);
    await lines(7,retry);
    const [one,ten,hundred,thousand]=sumCells(retry);
    await type(one.digit);
    await type(ten.digit);
    await type(hundred.digit);
    assert.equal(await notes.locator("input").count(),1);
    await value.fill("１");
    await page.reload();
    assert.equal(await value.inputValue(),"１");
    assert.equal((await stored(7)).sumCarry,true);
    await shot("multiply-sum-carry-320");
    await value.press("Enter");
    assert.equal(await notes.locator("small").innerText(),"1");
    await type(thousand.digit);
    await tap("next");
    assert.equal((await stored(7)).results[0].retry,"independent");
    assert.equal((await stored(7)).results[0].retries.length,1);

    await page.setViewportSize({width:390,height:850});
    const zero=stages[8].rows[0];
    await open(8);
    await tap("place-0");
    await type(3);
    assert.match(await by("status").innerText(),/0を かける/);
    await hints();
    assert.match(await page.locator(".wm-model").innerText(),/0組/);
    await type(0);
    assert.equal((await stored(8)).part,2);
    await tap("place-1");
    await tap("place-1");
    assert.equal(await board.locator('[aria-label="一の位は0"]').count(),1);
    await shot("multiply-zero-row-390");
    for(const cell of partialCells(zero,1))await type(cell.digit);
    await total(zero);
    const zeroRetry=independent(8,0);
    await lines(8,zeroRetry);
    await total(zeroRetry);
    assert.equal((await stored(8)).results[0].retry,"independent");
    assert(await fit());

    const ending=stages[8].rows[1];
    await lines(8,ending);
    await total(ending);
    const internal=stages[8].rows[2];
    await page.setViewportSize({width:1024,height:850});
    await tap("place-0");
    await type(0);
    await type(2);
    await type(8);
    assert.equal((await stored(8)).answers[1],820);
    await lines(8,internal,2);
    await page.evaluate(({key,answer})=>{
      const logs=JSON.parse(localStorage.getItem(key));
      const legacy=logs[8];
      delete legacy.cellVersion;
      delete legacy.sumMemos;
      delete legacy.sumCarry;
      legacy.value=String(answer);
      localStorage.setItem(key,JSON.stringify(logs));
    },{key,answer:internal.a*internal.b});
    await page.reload();
    assert.equal(await board.locator("input").count(),0);
    assert.equal(await value.inputValue(),String(internal.a*internal.b));
    await value.press("Enter");
    await tap("next");
    assert.equal((await stored(8)).results.length,3);
    assert.deepEqual(errors,[]);
    console.log("Written multiply /8–9: partial addition, separate sum carry, zero row, zeros in operands, distinct retry, live drafts and old whole answer. Chrome 320/390/1024.");
  }finally{await chrome.close();}
}
verify().catch(e=>{console.error(e);process.exitCode=1;});
