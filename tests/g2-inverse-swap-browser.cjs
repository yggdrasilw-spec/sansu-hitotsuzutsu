"use strict";
const assert=require("node:assert/strict");
const path=require("node:path");
const fs=require("node:fs");
const {pathToFileURL}=require("node:url");
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||"playwright");

async function check(browser,touch){
  const width=touch?320:768;
  const page=await browser.newPage({viewport:{width,height:800},hasTouch:touch,isMobile:touch,
    reducedMotion:touch?"no-preference":"reduce",locale:"ja-JP"});
  const errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  await page.route(/^https?:/,r=>r.abort());
  const out=process.env.CHECKUP_SCREEN_DIR;
  const shot=async id=>{
    if(!out)return;
    fs.mkdirSync(out,{recursive:true});
    await page.screenshot({path:path.join(out,"inverse-"+width+"-"+id+".png"),fullPage:true});
  };
  const action=id=>page.locator('[data-action="'+id+'"]');
  const field=id=>page.locator('[data-answer="'+id+'"]');
  const press=async id=>{
    if(touch)await action(id).tap();
    else await action(id).press("Enter");
  };
  const put=async(id,n)=>{
    const input=field(id);
    await input.fill(String(n));
    assert.equal(await input.inputValue(),String(n));
  };
  const saved=()=>page.evaluate(()=>JSON.parse(localStorage.getItem("sansu-hitotsuzutsu-foundation-operations-v1"))["g2-inverse-parts"]);
  const reload=async()=>{
    const before=await saved();
    await page.reload();
    await page.locator(".g2-inverse-bar").waitFor();
    assert.deepEqual(await saved(),before);
    assert.equal(await page.locator(".g2-inverse-part").evaluateAll(parts=>parts.flatMap(el=>el.getAnimations()).length),0);
  };
  const bar=async(a,b,removed=null)=>{
    const state=await page.locator(".g2-inverse-bar").evaluate(el=>{
      const parts=[...el.children];
      const [l,r]=parts.map(n=>n.getBoundingClientRect());
      return {labels:parts.map(n=>Number(n.textContent)),left:l.width,right:r.width,separate:l.right<=r.left+.1,
        aria:el.getAttribute("aria-label"),fit:document.documentElement.scrollWidth<=innerWidth};
    });
    assert.deepEqual(state.labels,[a,b]);
    assert.ok(state.separate&&state.fit);
    assert.ok(Math.abs(state.left*b-state.right*a)<1,"each segment maintains its scale");
    assert.equal(state.aria,[a,b].map(v=>v+(v===removed?"（とった）":"")).join(" と "));
  };
  // Capture the actual Web Animations immediately after the tap, even on slow machines.
  async function swap(id,reverse=false){
    await page.evaluate(()=>{
      document.addEventListener("click",()=>queueMicrotask(()=>{
        window.moves=[...document.querySelectorAll(".g2-inverse-part")].flatMap(el=>el.getAnimations());
        for(const a of window.moves){a.pause();a.currentTime=a.effect.getTiming().duration/2;}
      }),{once:true});
    });
    await press(id);
    const motion=await page.evaluate(()=>{
      const bar=document.querySelector(".g2-inverse-bar");
      const [a,b]=[...bar.children].map(el=>el.getBoundingClientRect());
      const top=bar.previousElementSibling.getBoundingClientRect().bottom;
      const bottom=bar.nextElementSibling.getBoundingClientRect().top;
      return {count:window.moves.length,apart:a.bottom<=b.top||b.bottom<=a.top,
        safe:Math.min(a.top,b.top)>=top&&Math.max(a.bottom,b.bottom)<=bottom};
    });
    assert.equal(motion.count,touch?2:0);
    if(touch){
      assert.ok(motion.apart&&motion.safe,JSON.stringify(motion));
      if(!reverse&&await field("forward").inputValue()==="13")await shot("moving");
      await page.evaluate(()=>window.moves.forEach(a=>a.finish()));
    }
    assert.equal(await page.evaluate(()=>document.activeElement.dataset.answer),reverse?"forward":"swapped");
  }
  try{
    await page.goto(pathToFileURL(path.resolve(__dirname,"../index.html")).href+"#g2-inverse-parts/1");
    await press("intro");await press("intro");
    for(const [i,[a,b,take]] of [[8,5,0],[6,9,1],[7,11,0]].entries()){
      const taken=take===0?a:b,remain=a+b-taken;
      await bar(a,b);
      if(i){
        assert.equal(await action("hint").count(),0);
        assert.equal(await field("forward").count(),0);
        await press("inverse-1");await bar(a,b);
        assert.equal(await field("forward").inputValue(),"");
      }
      await put("forward",a+b);
      await reload();await bar(a,b);
      if(i===0)await shot("before");
      await swap("inverse-2");await bar(b,a);
      await put("swapped",a+b);
      if(i===0)await shot("after");
      await reload();await bar(b,a);
      await press("inverse-3-"+(1-take));await bar(b,a,remain);
      await press("inverse-2-back");await bar(b,a);
      await swap("inverse-1-back",true);await bar(a,b);
      assert.equal(await field("forward").inputValue(),String(a+b));
      await reload();await bar(a,b);
      await swap("inverse-2");await bar(b,a);
      assert.equal(await field("swapped").inputValue(),String(a+b));
      await press("inverse-3-"+take);await bar(b,a,taken);
      await put("remain",remain);await put("part",taken);
      await reload();await bar(b,a,taken);
      await page.getByText(taken+"の 部分を とれたかな？",{exact:true}).waitFor();
      if(i===0)await shot("taken");
      await press("check");
      assert.deepEqual((await saved()).results.at(-1),{item:i,observation:i?"first-independent":"practice"});
      await press("next");
    }
    await page.locator("[data-stage-complete]").waitFor();
    assert.match(await page.locator("[data-stage-complete]").innerText(),/2 \/ 2/);
    assert.equal((await saved()).results.length,3);
    assert.deepEqual(errors,[]);
    console.log("PASS",touch?"touch, motion":"keyboard, reduced motion","guided and both independent items, undo and reload");
  }finally{await page.close();}
}
(async()=>{
  const b=await chromium.launch({channel:"chrome"});
  try{await check(b,true);await check(b,false);}finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
