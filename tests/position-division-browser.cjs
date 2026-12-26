"use strict";

const assert=require("node:assert/strict");
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||"playwright");
const {pathToFileURL}=require("node:url");
const path=require("node:path");
const {units,problem}=require("../position-data");
const division=require("../division-data");
const base=process.argv[2]||pathToFileURL(path.join(__dirname,"../index.html")).href;
const posKey="sansu-hitotsuzutsu-position-v1";
const dvKey="sansu-hitotsuzutsu-division-v1";

async function fits(page) {
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
}
async function positioning(page,unit,touch) {
  const back=unit==="column"?unit+"/5":unit;
  await page.goto(base+"#"+back);
  await page.getByRole("link",{name:"書く 位置を 自分で きめる",exact:true}).click();
  await page.locator(".pos-paper").waitFor();
  const act=selector=>touch?page.locator(selector).tap():page.locator(selector).press("Enter");
  for(const [i,row] of units[unit].rows.entries()) {
    const paper=page.locator(".pos-paper");
    const tier=Math.floor(i/2);
    assert.equal(await paper.getAttribute("data-level"),String(tier));
    assert.equal(await page.locator(".pos-places").count(),tier===0?1:0);
    assert.equal(await page.locator("[data-guide]").count(),0);
    await fits(page);
    for(const [j,step] of problem(row).steps.entries()) {
      const cell="#pos-"+step.row+"-"+step.col;
      if(i===0&&j===0) {
        const wrong="#pos-"+step.row+"-"+(step.col===0?1:0);
        await act(wrong);
        await page.locator("#pos-value").fill(String(step.value));
        await act("#pos-check");
        assert.match(await page.locator("#pos-status").innerText(),/だんと 位/);
        await act("#pos-undo");
        await act("#pos-hint");
        assert.equal(await page.locator(cell).getAttribute("data-guide"),"");
        await act(cell);
        assert.equal(await page.locator("#pos-value").inputValue(),String(step.value));
        await page.reload();
        assert.equal(await page.locator("#pos-value").inputValue(),String(step.value));
        await page.locator("#pos-value").fill("99");
        await act("#pos-check");
        assert.match(await page.locator("#pos-status").innerText(),/位置は あっている/);
        await page.locator("#pos-value").fill("");
        await act("#pos-key-"+step.value);
      } else {
        await act(cell);
        if(step.value!==null) {
          const field=page.locator("#pos-value");
          if(!touch&&i>=4) await field.pressSequentially(String(step.value));
          else await field.fill(String(step.value));
        }
      }
      await act(step.value===null?"#pos-cross":"#pos-check");
    }
    await act("#pos-next");
  }
  assert.match(await page.locator(".position-lesson").innerText(),/2 \/ 2 問/);
  const record=await page.evaluate(([key,unit])=>JSON.parse(localStorage.getItem(key))[unit],[posKey,unit]);
  assert.deepEqual(record.results.map(x=>[x.support,x.retries]),[[true,2],[false,0],[false,0],[false,0],[false,0],[false,0]]);
  await page.locator(".position-lesson a").nth(1).click();
  assert.ok(page.url().endsWith("#"+back));
}

async function decodeDiagram(page,p) {
  const svg=page.locator("svg.dv-quantity-diagram");
  const result=await svg.evaluate(node=>[...node.querySelectorAll("g[data-group]")].map(g=>g.querySelectorAll("circle").length));
  const counts=division.diagramCounts(p);
  assert.deepEqual(result,Array(counts.groups).fill(counts.dots));
  await fits(page);
}

async function divisionPractice(page,touch) {
  const act=selector=>touch?page.locator(selector).tap():page.locator(selector).press("Enter");
  for(const index of [2,3]) {
    await page.goto(base+"#division/"+(index+1));
    for(const [i,p] of division.stages[index].rows.entries()) {
      if(p.mode==="share") {
        await act("#dv-person-0");
        await act("#dv-board-check");
        assert.match(await page.locator("#dv-status").innerText(),/まだ 配っていない/);
        await act("#dv-undo");
        for(let j=0;j<p.q;j++) for(let k=0;k<p.d;k++) await act("#dv-person-"+k);
      } else {
        await act("#dv-piece-0");
        await act("#dv-circle");
        assert.match(await page.locator("#dv-status").innerText(),/くらべよう/);
        await act("#dv-undo");
        for(let j=0;j<p.q;j++) {
          if(touch&&i===0&&j===0) {
            await page.locator("#dv-piece-0").scrollIntoViewIfNeeded();
            const client=await page.context().newCDPSession(page);
            for(let k=0;k<p.d;k++) {
              const box=await page.locator("#dv-piece-"+k).boundingBox();
              await client.send("Input.dispatchTouchEvent",{type:k?"touchMove":"touchStart",
                touchPoints:[{x:box.x+box.width/2,y:box.y+box.height/2}]});
            }
            await client.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});
            await client.detach();
            assert.equal(await page.locator("[data-piece][aria-pressed=true]").count(),p.d,"swept pieces");
          } else for(let k=0;k<p.d;k++) await act("#dv-piece-"+(j*p.d+k));
          await act("#dv-circle");
          assert.equal(await page.locator(".dv-boxes .dv-box").count(),j+1,"circle on first tap");
        }
      }
      await act("#dv-board-check");
      await decodeDiagram(page,p);
      for(const [slot,q] of division.quantities(p).entries()) {
        if(i<2) {
          if(slot===0&&i===0) {
            await act("#dv-match-divisor");
            assert.match(await page.locator("#dv-status").innerText(),/数の いみ/);
          }
          await act("#dv-match-"+q.key);
          assert.match(await page.locator("label[for=dv-value]").innerText(),new RegExp(q.label));
        }
        if(slot===1&&i===0) {
          await page.locator("#dv-value").fill("99");
          await act("#dv-check");
          assert.match(await page.locator("#dv-status").innerText(),/÷の 右/);
          await page.reload();
          assert.equal(await page.locator("#dv-value").inputValue(),"99");
        }
        await page.locator("#dv-value").fill(q.value+q.unit);
        await act("#dv-check");
      }
      assert.equal(await page.locator("#dv-form").getAttribute("data-expression"),"");
      await page.locator("#dv-value").fill((p.d*p.q)+"/"+p.d+"="+p.q);
      await act("#dv-check");
      await act("#dv-next");
    }
  }

  await page.goto(base+"#division/5");
  for(const p of division.stages[4].rows.slice(0,2)) {
    await decodeDiagram(page,p);
    assert.match(await page.locator(".written-equation").innerText(),/15 ÷ 5 ＝ 3/);
    await act("#dv-role-"+(p.mode==="share"?"group":"share"));
    assert.match(await page.locator("#dv-status").innerText(),/さいご/);
    await act("#dv-role-"+p.mode);
    assert.match(await page.locator(".dv-answer").innerText(),new RegExp("3"+p.unit));
    assert.equal(await page.locator(".dv-quantity-diagram g.dv-one").count(),p.mode==="share"?1:0);
    assert.equal(await page.locator(".dv-quantity-diagram g.dv-set").count(),p.mode==="group"?3:0);
    await act("#dv-next");
  }

  await page.goto(base+"#division/8");
  for(const p of division.stages[7].rows) {
    await act("#dv-role-"+p.mode);
    assert.equal(await page.locator(".dv-quantity-diagram").count(),0);
    if(p!==division.stages[7].rows[2]) {
      for(const q of division.quantities(p)) {
        assert.equal(await page.locator("label[for=dv-value]").innerText(),"□に 入る 数");
        await page.locator("#dv-value").fill(String(q.value));
        await act("#dv-check");
      }
    }
    await page.locator("#dv-value").fill((p.d*p.q)+"/"+p.d+"="+p.q);
    await act("#dv-check");
    await act("#dv-next");
  }

  await page.goto(base+"#division/9");
  for(const p of division.stages[8].rows.slice(0,2)) {
    await act("#dv-role-"+p.mode);
    assert.equal(await page.locator(".dv-quantity-diagram,#dv-hint").count(),0);
    await page.locator("#dv-value").fill((p.d*p.q)+"/"+p.d+"="+p.q+p.unit);
    await act("#dv-check");
    await act("#dv-next");
  }
  const state=await page.evaluate(key=>JSON.parse(localStorage.getItem(key))[8],dvKey);
  assert.equal(state.results.length,2);
  assert.ok(state.results.every(result=>!result.support&&!result.retried));
}

(async()=>{
  const browser=await chromium.launch({channel:"chrome"});
  try {
    for(const touch of [true,false]) {
      const page=await browser.newPage({viewport:{width:touch?320:1024,height:840},hasTouch:touch});
      const errors=[];
      page.on("pageerror",error=>errors.push(error.message));
      await page.route("**/sonohoka/edu-feedback/**",route=>route.abort());
      for(const unit of Object.keys(units)) await positioning(page,unit,touch);
      await divisionPractice(page,touch);
      assert.deepEqual(errors,[]);
      await page.close();
      console.log((touch?"320px touch":"1024px keyboard")+": all 18 placement questions, division bridge and new independent questions");
    }
  } finally { await browser.close(); }
})().catch(error=>{ console.error(error); process.exitCode=1; });
