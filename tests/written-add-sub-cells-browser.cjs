"use strict";
const assert=require("node:assert/strict");
const {pathToFileURL}=require("node:url");
const {resolve}=require("node:path");
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||"playwright");

const url=pathToFileURL(resolve(__dirname,"../index.html")).href;
const writtenKey="sansu-hitotsuzutsu-written-v1";
const columnKey="sansu-hitotsuzutsu-column-v1";
const json=(page,key)=>page.evaluate(key=>JSON.parse(LessonRuns.storage.getItem(key)),key);
const open=(page,hash)=>page.goto(url+"#"+hash);
async function inspectBox(page,selector) {
  const box=await page.locator(selector).boundingBox();
  assert.ok(box && box.height>=44 && box.width>=36 && box.x>=0 &&
    box.x+box.width<=page.viewportSize().width,JSON.stringify(box));
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),page.viewportSize().width);
}
async function write(page,value,touch) {
  const field=page.locator("#written-value");
  await inspectBox(page,"#written-value");
  if(touch){
    if(!await page.locator("#written-key-0").count()) await page.locator("#written-keys").tap();
    for(const digit of String(value)) await page.locator("#written-key-"+digit).tap();
    await page.locator("#written-check").tap();
  } else {
    await field.fill(String(value));
    await field.press("Enter");
  }
}
async function written(page,stage,touch,shotDir){
  const index=stage-1;
  const read=async()=>(await json(page,writtenKey))[index];
  await open(page,"written/"+stage);
  const example=page.locator(".g3-first-example");
  await example.locator("summary").click();
  await example.getByText(({2:"478 ＋ 315",3:"685 ＋ 423",5:"4382 − 602",6:"2314 − 786",7:"5002 − 374"})[stage],{exact:true}).waitFor();
  await page.locator("#g3-example-next").click();
  await example.getByText(/ふえたよ/).waitFor();
  await example.locator("summary").click();
  const plans=await page.evaluate(i=>{
    const {stages,phases,independent}=WrittenData;
    return [stages[i].rows[0],independent(i,0),stages[i].rows[1]].map(p=>phases(stages[i].kind,p));
  },index);
  for(const [pass,phases] of plans.entries()){
    if(pass===1) assert.equal(await page.locator("#written-hint").count(),0);
    for(const [part,q] of phases.entries()){
      if(q.type==="exchange"){
        if(pass===0 && part===0){
          await page.locator("#written-move-"+q.to).click();
          assert.equal((await read()).part,part);
        }
        await page.locator("#written-move-"+q.from).click();
        if(pass===0 && part===0){
          await page.locator("#written-undo").click();
          assert.equal((await read()).source,null);
          await page.locator("#written-move-"+q.from).click();
          await page.reload();
          assert.equal((await read()).source,q.from);
        }
        await page.locator("#written-move-"+q.to).click();
      } else {
        const field=page.locator("#written-value");
        const expectedRow=q.type==="memo"?"written-memo":"written-result";
        assert.equal(await field.evaluate((input,row)=>input.parentElement.parentElement.classList.contains(row),expectedRow),true);
        assert.equal(await field.evaluate(input=>input.form.id),"written-form");
        if(pass===0 && part===1){
          await write(page,9,false);
          assert.equal((await read()).part,part);
          await page.locator("#written-hint").click();
          await page.locator("#written-more").click();
          assert.equal(await page.locator("#written-help").count(),1);
          await page.locator("#written-hint").click();
          assert.equal(await page.locator("#written-help").count(),0);
          await field.fill(String(q.answer));
          // Old saved states have the same phase/answers/draft and no retry fields.
          await page.evaluate(({key,index})=>{
            const entries=JSON.parse(LessonRuns.storage.getItem(key));
            delete entries[index].retry;
            delete entries[index].prior;
            LessonRuns.storage.setItem(key,JSON.stringify(entries));
          },{key:writtenKey,index});
          await page.reload();
          assert.equal(await field.inputValue(),String(q.answer));
          if(shotDir) await page.screenshot({path:resolve(shotDir,"addition-subtraction-"+stage+"-"+page.viewportSize().width+".png"),fullPage:true});
          await field.press("Enter");
        } else {
          if(stage===7&&pass===0&&q.type==="memo"&&q.role==="from"&&q.place===2) {
            assert.equal(await page.locator(".written-old-memo").innerText(),"10");
          }
          await write(page,q.answer,touch);
        }
      }
      assert.equal(await page.locator("#written-help").count(),0);
    }
    await page.locator("#written-next").click();
    if(pass===0) {
      assert.equal((await read()).retry,true);
      await page.reload();
      assert.equal((await read()).retry,true);
    }
    if(pass===1) {
      const result=(await read()).results[0];
      assert.equal(result.retry,"independent");
      assert.ok(result.support>0&&result.retries.includes(1));
      assert.deepEqual(result.retryEvidence,{support:0,retries:[],trace:[]});
    }
    if(pass===2) assert.deepEqual((await read()).results[1],{support:0,retries:[],trace:[]});
  }
}
async function column(page,stage=3){
  const id=stage===3?"carry-chain":"carry-hundreds";
  await open(page,"column/"+stage);
  const read=async()=>(await json(page,columnKey))[id];
  const demoNext=page.locator("#column-example-next");
  await demoNext.waitFor();
  for(let step=0;step<stage;step++) await demoNext.click();
  const set=await page.evaluate(id=>[0,1,2].map(i=>ColumnArithmetic.problem(id,i).phases),id);
  for(const [item,phases] of set.entries()){
    for(const [phase,q] of phases.entries()){
      if(q.work){
        const tiles=page.locator('[data-column-action="work-tile"][data-place="'+q.work.from+'"]');
        for(let i=0;i<10;i++) await tiles.nth(i).click();
        await page.locator("#column-work-to-"+q.work.to).click();
      }
      if(phase>0) {
        const memo=page.locator(".column-carry-mark");
        assert.equal(await memo.count(),phase);
        assert.equal(await memo.filter({hasText:"1"}).count(),phase);
        assert.equal(await page.locator(".column-carry-mark[aria-label^="+(stage===3?"十":"百")+"の位]").count(),1);
      }
      const field=page.locator("#column-value");
      await inspectBox(page,"#column-value");
      if(item===0&&phase===1&&stage===3){
        await field.fill("1");
        await page.reload();
        assert.equal(await field.inputValue(),"1");
        assert.equal(await page.locator(".column-carry-mark").count(),1);
      }
      await field.fill(String(q.answer));
      await field.press("Enter");
      await page.locator("#column-next").click();
    }
  }
  assert.equal((await read()).item,3);
  assert.equal((await read()).outcomes[2],"solo");
  assert.equal(await page.locator(".column-carry-mark").count(),0);
}

async function borrow(page,shots){
  await open(page,"column/7");
  const read=async()=>(await json(page,columnKey))["borrow-hundreds"];
  const demo=page.locator("#column-example-next");
  await demo.waitFor();
  await demo.click();
  await demo.click();
  const cases=await page.evaluate(()=>[0,1,2].map(i=>ColumnArithmetic.problem("borrow-hundreds",i)));
  for(const [item,{phases}] of cases.entries()){
    const [exchange,total]=phases;
    const sender=exchange.work.from, recipient=exchange.work.to;
    await page.locator('[data-column-action="work-tile"][data-place="'+sender+'"]').first().click();
    if(item===0){
      await page.locator("#column-work-to-2").click();
      assert.equal((await read()).work.done,undefined);
      await page.locator("#column-hint").click();
      assert.equal(await page.locator("#column-hint-text").count(),1);
    }
    await page.locator("#column-work-to-"+recipient).click();
    const canceller=page.locator(".column-grid #column-cancel");
    assert.equal(await canceller.count(),1);
    await inspectBox(page,"#column-cancel");
    const speak=()=>page.evaluate(()=>ColumnLesson.spoken());
    assert.match(await speak(),/百の位の もとの 数/);
    assert.equal(await page.locator("#column-value").count(),0);
    await canceller.press("Enter");
    assert.equal(await page.locator(".column-grid s").count(),1);
    assert.match(await speak(),/十の位に、かえた あと/);
    const field=page.locator("#column-value");
    assert.equal(await field.evaluate(input=>input.closest(".column-writing-row")!==null),true);
    if(item===0){
      await field.fill(String(exchange.answer));
      await page.reload();
      assert.equal(await field.inputValue(),String(exchange.answer));
      assert.equal(await page.locator(".column-grid s").count(),1);
      if(shots) await page.screenshot({path:resolve(shots,"addition-subtraction-borrow-"+page.viewportSize().width+".png"),fullPage:true});
    }
    await field.fill(String(exchange.answer));
    await field.press("Enter");
    await page.locator("#column-next").click();
    assert.equal(await page.locator(".column-grid s").count(),1);
    assert.equal(await page.locator(".column-writing-row .column-carry-mark").innerText(),String(exchange.answer));
    if(item===0){
      await page.reload();
      assert.equal(await page.locator(".column-writing-row .column-carry-mark").innerText(),String(exchange.answer));
    }
    await field.fill(String(total.answer));
    await field.press("Enter");
    await page.locator("#column-next").click();
    assert.equal(await page.locator(".column-grid s").count(),0);
  }
  assert.equal((await read()).outcomes[0],"support");
  assert.equal((await read()).outcomes[2],"solo");
}


async function zeroMemo(page,shots){
  await open(page,"column/10");
  const demo=page.locator("#column-example-next");
  await demo.waitFor();
  for(let i=0;i<3;i++) await demo.click();
  const cases=await page.evaluate(()=>[0,1,2].map(i=>ColumnArithmetic.problem("zero-calculate",i)));
  const field=page.locator("#column-value"), cancel=page.locator("#column-cancel");
  const read=async()=>(await json(page,columnKey))["zero-calculate"];
  for(const [item,{phases}] of cases.entries()){
    for(const [index,q] of phases.entries()){
      if(q.work) {
        await page.locator('[data-column-action="work-tile"][data-place="'+q.work.from+'"]').first().click();
        await page.locator("#column-work-to-"+q.work.to).click();
        assert.equal(await field.count(),0);
        if(index===0) {
          assert.equal(await page.locator(".column-grid #column-cancel").count(),1);
        } else {
          assert.equal(await page.locator(".column-writing-row #column-cancel").count(),1);
          assert.equal(await cancel.innerText(),"10");
          assert.match(await page.evaluate(()=>ColumnLesson.spoken()),/十の位の メモの 数/);
          if(item===0) {
            await page.reload();
            assert.equal(await cancel.innerText(),"10");
          }
        }
        await inspectBox(page,"#column-cancel");
        await cancel.press("Enter");
        if(index===1) {
          const canceled=page.locator(".column-writing-row s");
          assert.equal(await canceled.innerText(),"10");
          assert.equal(await field.evaluate(input=>input.parentElement.querySelector("s").textContent),"10");
          if(item===0){
            await field.fill("10");
            await field.press("Enter");
            assert.equal((await read()).verified,false);
            await page.locator("#column-hint").click();
            assert.equal(await page.locator("#column-hint-text").count(),1);
            await page.locator("#column-hint").click();
            await field.fill("9");
            await page.reload();
            assert.equal(await canceled.innerText(),"10");
            assert.equal(await field.inputValue(),"9");
            if(shots) await page.screenshot({path:resolve(shots,"column-zero-memo-"+page.viewportSize().width+".png"),fullPage:true});
          }
        }
      } else {
        assert.equal(await page.locator(".column-writing-row .column-carry-mark").innerText(),"9");
        assert.deepEqual(await page.locator(".column-grid s").allInnerTexts(),[String(Math.floor(cases[item].a/100)),"0"]);
      }
      await field.fill(String(q.answer));
      await field.press("Enter");
      await page.locator("#column-next").click();
    }
    assert.equal(await page.locator(".column-writing-row").count(),0);
  }
  assert.equal((await read()).outcomes[0],"support");
  assert.equal((await read()).outcomes[2],"solo");
}

(async()=>{
  const browser=await chromium.launch({channel:"chrome"});
  try{
    for(const [width,touch] of [[320,true],[1024,false]]){
      const context=await browser.newContext({viewport:{width,height:900},hasTouch:touch});
      const page=await context.newPage();
      const errors=[];
      page.on("pageerror",e=>errors.push(e.message));
      await page.route(/^https?:/,r=>r.abort());
      await written(page,2,touch,process.env.QA_SHOTS);
      await written(page,7,touch,process.env.QA_SHOTS);
      await written(page,3,touch,process.env.QA_SHOTS);
      await written(page,6,touch,process.env.QA_SHOTS);
      await column(page);
      await column(page,2);
      await written(page,5,touch,process.env.QA_SHOTS);
      await zeroMemo(page,process.env.QA_SHOTS);
      await borrow(page,process.env.QA_SHOTS);
      assert.deepEqual(errors,[]);
      console.log(width+"px: written/2, written/3, written/5, written/6, written/7, column/2, column/3, column/7, column/10 passed");
      await context.close();
    }
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
