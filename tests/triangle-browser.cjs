"use strict";

const assert = require("node:assert/strict");
const {stages,answer} = require("../triangle-data");

module.exports = async ({hash,wait,evalIn,dimensions,noOverflow,focus,enter,touch,text,send,shot}) => {
  const selector = id => "#tri-"+id;
  const click = id => evalIn("document.querySelector("+JSON.stringify(selector(id))+").click()");
  const count = selector => evalIn("document.querySelectorAll("+JSON.stringify(selector)+").length");
  const press = async id => { await focus(selector(id)); await enter(); };
  const filled = value => evalIn("(()=>{const field=document.querySelector('#tri-text');field.value="+JSON.stringify(value)+
    ";field.dispatchEvent(new Event('input',{bubbles:true}));})()");
  async function drag(start,end) {
    // The board may still move after focus, scrolling or a new construction.
    // Read both targets from the same settled frame before sending touch input.
    await send("Runtime.evaluate",{awaitPromise:true,expression:`(async()=>{
      const svg=document.querySelector('.tri-board svg');
      svg.scrollIntoView({block:'center',behavior:'instant'});
      let last='',same=0;
      for(let i=0;i<30&&same<3;i++){
        await new Promise(requestAnimationFrame);
        const {x,y,width,height}=svg.getBoundingClientRect();
        const pos=[x,y,width,height].join(',');
        same=last===pos?same+1:0;
        last=pos;
      }
    })()`});
    const screen = point => evalIn("(()=>{const r=document.querySelector('.tri-board svg').getBoundingClientRect();return {x:r.left+r.width*"+
      (point[0]/320)+",y:r.top+r.height*"+(point[1]/226)+"};})()");
    const [a,b] = await Promise.all([screen(start),screen(end)]);
    const touchPoint = (type,point) => send("Input.dispatchTouchEvent",{type,touchPoints:point ? [point] : []});
    await touchPoint("touchStart",a);
    await touchPoint("touchMove",{x:(a.x+b.x)/2,y:(a.y+b.y)/2});
    await touchPoint("touchMove",b);
    await touchPoint("touchEnd");
  }

  await dimensions(320,844,true);
  await hash("#triangle",".group-menu");
  assert.equal(await count(".group-menu a"),7);
  await hash("#triangle/1","#tri-mark-1");
  const first = stages[0].rows[0];
  await drag(first.vertices[1],first.vertices[2]);
  assert.equal(await evalIn("document.querySelector('#tri-mark-1').getAttribute('aria-pressed')"),"true");
  assert.equal(await count(".tri-bars i"),2);
  await shot("triangle-side-trace-320");
  await hash("#triangle",".group-menu");
  await hash("#triangle/1","#tri-mark-1");
  assert.equal(await count(".tri-bars i"),2);
  await press("undo");
  assert.equal(await count(".tri-bars i"),1);
  await touch("#tri-mark-0");
  await press("check");
  assert.match(await text("#tri-status"),/ものさし/);
  await press("hint");
  assert.match(await text("#tri-help"),/ものさし/);
  await press("more");
  assert.match(await text("#tri-help"),/右はし/);
  await press("more");
  assert.equal(await count(".tri-bars b"),1);
  await press("more");
  assert.match(await text("#tri-help"),/べつの れい/);
  await press("undo");

  await hash("#triangle/2","#tri-mark-0");
  await touch("#tri-mark-0");
  await press("hint");
  await press("more");
  await press("more");
  assert.equal(await count("#tri-help .tri-bars i"),3);
  await press("hint");
  assert.equal(await count(".tri-bars i"),1);
  assert.equal(await evalIn("document.querySelector('#tri-mark-0').getAttribute('aria-pressed')"),"true");
  assert.equal(await evalIn("document.querySelector('#tri-mark-1').getAttribute('aria-pressed')"),"false");
  await press("undo");

  await hash("#triangle/3","#tri-overlap");
  await press("hint");
  await press("more");
  await press("more");
  assert.equal(await count("#tri-help .tri-overlay"),1);
  await press("hint");
  assert.equal(await count(".tri-overlay"),0);
  await touch("#tri-overlap");
  assert.equal(await count(".tri-overlay"),1);
  assert.equal(await evalIn("document.querySelector('#tri-turn').value"),"38");
  await focus("#tri-turn");
  await send("Input.dispatchKeyEvent",{type:"keyDown",key:"ArrowLeft",code:"ArrowLeft",windowsVirtualKeyCode:37});
  await send("Input.dispatchKeyEvent",{type:"keyUp",key:"ArrowLeft",code:"ArrowLeft",windowsVirtualKeyCode:37});
  assert.equal(await evalIn("document.querySelector('#tri-turn').value"),"37");
  await press("align");
  assert.equal(await evalIn("document.querySelector('#tri-turn').value"),"0");
  await shot("triangle-angle-overlay-320");

  await hash("#triangle/5","#tri-arc-0");
  await touch("#tri-arc-0");
  await press("arc-1");
  assert.equal(await count(".tri-arc"),2);
  const build = stages[4].rows[0];
  await drag(build.ends[0],build.points[answer(build)]);
  assert.equal(await evalIn("document.querySelector('#tri-mark-2').getAttribute('aria-pressed')"),"true");
  await shot("triangle-construction-320");

  let verified = 0;
  for (const [i,stage] of stages.entries()) {
    await hash("#triangle/"+(i+1),"#tri-check");
    for (const [j,item] of stage.rows.entries()) {
      assert.ok(await noOverflow(),"stage "+(i+1)+" item "+(j+1));
      if (stage.solo) {
        assert.equal(await count("#tri-hint,.tri-bars,.tri-overlay,.tri-arc"),0);
        if (j===0) await shot("triangle-independent-320");
      }
      const correct = answer(item);
      if (i===0 && j===0) {
        await press("text-mode");
        await filled("  Ｂ  ");
        await press("text");
      } else {
        if (await count("#tri-text")) await click("text-mode");
        const multi = Array.isArray(correct);
        const id = multi || item.kind==="draw" ? "mark-" : "choice-";
        if (await count(".tri-marker[aria-pressed=true]")) await click("undo");
        for (const value of multi ? correct : [correct]) await click(id+value);
        await press("check");
      }
      await wait("!!document.querySelector('#tri-next')");
      verified++;
      await press("next");
    }
    assert.match(await text("#tri-prompt"),/おしまい/);
    if (stage.solo) assert.match(await text(".tri-lesson p"),/6 \/ 6/);
  }
  assert.equal(verified,25);
  await hash("#triangle/5","#tri-restart");
  await press("restart");
  await wait("!!document.querySelector(\"#tri-mark-2\")");
  for (const width of [390,1024]) {
    await dimensions(width,800,false);
    assert.ok(await noOverflow());
    await press("mark-2");
    assert.equal(await evalIn("document.querySelector('#tri-mark-2').getAttribute('aria-pressed')"),"true");
    await press("undo");
  }
  console.log("Triangle: 25 answers, six independent checks, H0–H4, trace, tap, keyboard, resume, 320/390/1024px.");
};
