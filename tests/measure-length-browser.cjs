"use strict";
const assert = require("node:assert/strict");
const {stages} = require("../measure-length-data.js");

module.exports = async ({hash,wait,evalIn,dimensions,noOverflow,focus,enter,touch,text,send,shot}) => {
  const click = action => evalIn('document.getElementById("ml-'+action+'").click()');
  const field = value => evalIn('(()=>{const input=document.querySelector("#ml-value");input.value='+
    JSON.stringify(String(value))+';input.dispatchEvent(new Event("input",{bubbles:true}));})()');
  const has = selector => evalIn("Boolean(document.querySelector("+JSON.stringify(selector)+"))");
  const draw = async (start,end) => {
    await evalIn('document.querySelector("#ml-board").scrollIntoView({block:"center"})');
    const points = await evalIn('(()=>{const r=document.querySelector("#ml-board svg").getBoundingClientRect();return '+
      JSON.stringify([start,end])+'.map(i=>({x:r.left+(24+18*i)*r.width/264,y:r.top+52*r.height/96}));})()');
    await send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[points[0]]});
    await send("Input.dispatchTouchEvent",{type:"touchMove",touchPoints:[points[1]]});
    await send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});
  };
  const keyRight = async () => {
    await send("Input.dispatchKeyEvent",{type:"keyDown",key:"ArrowRight",code:"ArrowRight",windowsVirtualKeyCode:39});
    await send("Input.dispatchKeyEvent",{type:"keyUp",key:"ArrowRight",code:"ArrowRight",windowsVirtualKeyCode:39});
  };
  for (let i=0;i<stages.length;i++) {
    const stage = stages[i];
    await dimensions(i===5?1024:i===1?390:320,844,true);
    const route = "#measure-length/"+(i+1);
    await hash(route,stage.rows[0].kind==="offset" && stage.rows[0].scene?"#ml-plan-0":"#ml-check");
    assert.equal(await text("#stage-title"),stage.title);
    assert.ok(await noOverflow(),route);
    for (const [j,q] of stage.rows.entries()) {
      if (q.kind==="offset" && q.scene) {
        await focus("#ml-plan-"+q.estimate);
        await enter();
        await touch("#ml-plan-"+q.tool);
      }
      if (stage.solo || q.independent) assert.equal(await has("#ml-hint, #ml-trade, .ml-guide, .ml-example, #ml-endpoints"),false);
      if (i===0 && j===0) {
        await touch("#ml-unit-3");
        await touch("#ml-check");
        assert.match(await text("#ml-status"),/身近な/);
        await click("keyboard");
        await field("ミリメートル");
      } else if (q.kind==="align") {
        if (j===0 && !stage.solo) {
          await click("check");
          assert.match(await text("#ml-status"),/手前/);
          await draw(0,q.start);
          assert.equal(await evalIn('Number(document.querySelector("#ml-cursor").value)'),q.start);
          await click("reset");
          await focus("#ml-cursor");
          await keyRight();
          assert.equal(await evalIn('Number(document.querySelector("#ml-cursor").value)'),1);
          await hash("#measure-length","#stage-title");
          await hash(route,"#ml-cursor");
          assert.equal(await evalIn('Number(document.querySelector("#ml-cursor").value)'),1);
        }
        for (let v=await evalIn('Number(document.querySelector("#ml-cursor").value)');v<q.start;v++) await click("forward");
        await shot("measure-zero-"+i);
      } else if (q.kind==="unit") await click("unit-"+q.options.indexOf(q.correct));
      else {
        if (q.intervalBeforeAnswer) {
          if (j===0) {
            await field(q.correct);
            await click("check");
            assert.match(await text("#ml-status"),/一つ なぞろう/);
            await draw(q.start,q.end);
            await click("check");
            assert.match(await text("#ml-status"),/となり合う/);
          }
          if (j===1) {
            await focus("#ml-cursor");
            for(let n=0;n<q.start;n++) await keyRight();
            await click("anchor");
            await keyRight();
          } else await draw(q.start,q.start+1);
          assert.match(await text("#ml-endpoints"),/1区間.*4区間/);
          if (j===0) {
            await send("Page.reload");
            await wait('document.querySelector("#ml-endpoints")?.textContent.includes("1区間")');
            await field(q.correct+"mm");
            await click("check");
            assert.match(await text("#ml-status"),/たんい/);
            await field(q.step*4+"cm");
            await click("check");
            assert.match(await text("#ml-status"),/あいだ/);
            await click("hint");
            await shot("measure-single-interval");
            await click("hint");
          }
        }
        if (i===4 && j===0) {
          await field(q.correct);
          await click("check");
          assert.match(await text("#ml-status"),/先に/);
          await draw(0,q.end);
          await click("check");
          assert.match(await text("#ml-status"),/なぞり直そう/);
          await draw(q.start,q.end);
          assert.match(await text("#ml-endpoints"),/30cm.*90cm/);
          await send("Page.reload");
          await wait('document.querySelector(".ml-trace") && document.querySelector("#ml-endpoints").textContent.includes("90cm")');
          await field(q.end*q.step);
          await click("check");
          assert.match(await text("#ml-status"),/左はし/);
          await click("hint");
          assert.match(await text("#ml-help"),/右はしの 数を 読めた/);
          await click("more");
          assert.match(await text("#ml-help"),/もどって なぞろう/);
          assert.equal(await has(".ml-trace"),true);
          await click("more");
          assert.equal(await has(".ml-example"),true);
          await click("more");
          assert.match(await text("#ml-help"),/17−6/);
          await shot("measure-offset-help");
          await click("hint");
        } else if (q.traceBeforeAnswer) {
          await focus("#ml-cursor");
          for(let n=0;n<q.start;n++) await keyRight();
          await click("anchor");
          for(let n=q.start;n<q.end;n++) await keyRight();
          assert.match(await text("#ml-endpoints"),new RegExp(q.start*q.step+"cm.*"+q.end*q.step+"cm"));
        }
        if (i===5 && j===0) {
          await touch("#ml-trade");
          assert.match(await text(".ml-conversion"),/1000m/);
          await click("untrade");
          assert.match(await text(".ml-conversion"),/1km/);
          for (const digit of "1000") await click("digit-"+digit);
        } else {
          await field(q.unit==="km-m" ? q.km+"ｋｍ"+q.m+"ｍ" : String(q.correct).replace(/[0-9]/g,n=>String.fromCharCode(n.charCodeAt(0)+0xfee0))+q.unit);
        }
      }
      if (i===4 && j===0) {
        await focus("#ml-value");
        await enter();
      } else await click("check");
      await wait('Boolean(document.querySelector("#ml-next"))');
      assert.ok(await noOverflow(),route+" question "+j);
      if (i===7 && j===4) await shot("measure-independent");
      await click("next");
      if (q.exchangeCheck && await has("#ml-value") && await evalIn(
        'document.querySelector(".ml-lesson").textContent.includes("べつの 問題で じぶんで たしかめよう。")'
      )) {
        const check = q.exchangeCheck;
        assert.equal(await has("#ml-trade, #ml-hint"),false);
        await field(check.unit==="km-m" ? check.km+"km"+check.m+"m" : String(check.correct));
        await click("check");
        await wait('Boolean(document.querySelector("#ml-next"))');
        await click("next");
      }
    }
    assert.match(await text("#ml-prompt"),/おしまい/);
  }
  console.log("Measure length: 39 questions in 10 stages, touch and keyboard, H0–H4, resume, flexible input, and independent checks.");
};
