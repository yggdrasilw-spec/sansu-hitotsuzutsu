"use strict";
const assert = require("node:assert/strict");
const {stages,choices} = require("../weight-data.js");

module.exports = async ({hash,wait,evalIn,dimensions,noOverflow,focus,enter,touch,text,send,shot}) => {
  const click = id => evalIn('document.getElementById("weight-'+id+'").click()');
  const visible = id => evalIn('!!document.getElementById("weight-'+id+'")');
  const input = value => evalIn('(() => {const input=document.getElementById("weight-value"); input.value='+
    JSON.stringify(value)+'; input.dispatchEvent(new Event("input",{bubbles:true}));})()');
  const saved = index => evalIn('JSON.parse(localStorage.getItem("sansu-hitotsuzutsu-weight-v1"))['+index+']');
  const digit = value => String(value).replace(/[0-9]/g,n=>String.fromCharCode(65296+Number(n)));
  const dialDrag = async (count,a,b,device) => {
    await evalIn('document.querySelector("[data-dial]").scrollIntoView({block:"center"})');
    await evalIn("new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))");
    const centers = await evalIn('(()=>{const svg=document.querySelector("[data-dial] svg");const matrix=svg.getScreenCTM();return '+JSON.stringify([a,(a+b)/2,b])+'.map(mark=>{const angle=(150+240*mark/'+count+')*Math.PI/180;const p=new DOMPoint(160+91*Math.cos(angle),124+91*Math.sin(angle)).matrixTransform(matrix);return {x:p.x,y:p.y};});})()');
    for (const [i,{x,y}] of centers.entries()) {
      if (device==="mouse") {
        await send("Input.dispatchMouseEvent",{type:i ? "mouseMoved" : "mousePressed",x,y,button:i ? "none":"left",buttons:1,clickCount:i ? 0:1});
        if (i===2) await send("Input.dispatchMouseEvent",{type:"mouseReleased",x,y,button:"left",clickCount:1});
      } else {
        await send("Input.dispatchTouchEvent",{type:i ? "touchMove" : "touchStart",touchPoints:[{x,y}]});
        if (i===2) await send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});
      }
    }
  };
  const choose = async (p,i,useTouch) => {
    if (useTouch) await touch("#weight-choose-"+i);
    else await click("choose-"+i);
  };
  let checks = 0;
  for (const [s,stage] of stages.entries()) {
    await dimensions(s===4 ? 390 : s===6 ? 1024 : 320,844,s!==4);
    await hash("#weight/"+(s+1),stage.rows[0].plan?"#weight-plan-0":"#weight-check");
    assert.equal(await text("#stage-title"),stage.title);
    for (const [q,p] of stage.rows.entries()) {
      if (p.plan) {
        await focus("#weight-plan-"+p.plan.estimate);
        await enter();
        await touch("#weight-plan-"+p.plan.tool);
        await touch("#weight-weigh");
      }
      if (stage.solo) {
        assert.equal(await visible("hint"),false);
        assert.equal(await visible("trade"),false);
        assert.equal(await visible("trace"),Boolean(p.plan));
      }
      if (p.kind==="balance" && !stage.solo) {
        if (q===0) {
          await click("check");
          assert.match(await text("#weight-status"),/皿に のせよう/);
          await touch("#weight-load-0");
          await touch("#weight-load-1");
          await shot("weight-balance-320");
        } else {
          await click("load-0");
          await click("load-1");
        }
      }
      if (p.kind==="interval" && q===0 && !stage.solo) {
        await click("check");
        assert.match(await text("#weight-status"),/先に たどろう/);
        await dialDrag(p.count,0,4,"touch");
        assert.deepEqual((await saved(s)).trace,[0,4]);
        assert.equal(await evalIn('document.querySelectorAll(".weight-interval-gaps .traced").length'),4);
        await input(digit(4*p.step));
        await click("check");
        assert.match(await text("#weight-status"),/あいだ 全体/);
        await click("hint");
        assert.match(await text("#weight-help"),/あいだ 全体/);
        for (let i=0;i<3;i++) await click("more");
        assert.match(await text("#weight-help"),/別の 例/);
        assert.equal((await saved(s)).level,4);
        await shot("weight-interval-320");
        await click("hint");
      }
      if (stage.intervalPractice && q===1) {
        for (let n=0;n<4;n++) {
          await focus("#weight-trace");
          await enter();
        }
        assert.deepEqual((await saved(s)).trace,[4,8]);
        await input("400g");
        await click("check");
        assert.match(await text("#weight-status"),/太い 線の 重さ/);
        await input("5g");
        await click("check");
        assert.match(await text("#weight-status"),/線の 本数/);
        await send("Page.reload");
        await wait('document.querySelector("#weight-value")?.value==="5g"');
        assert.deepEqual((await saved(s)).trace,[4,8]);
      }
      if (stage.intervalPractice && q===2) {
        assert.ok(await evalIn('!document.querySelector(".weight-interval-strip,[data-dial],#weight-trace,#weight-help")'));
        await shot("weight-interval-independent-320");
      }
      if (p.kind==="read" && q===0 && !p.plan) {
        await click("trace");
        await input("50g");
        await click("check");
        assert.match(await text("#weight-status"),/その 線の 重さに 足そう/);
        await send("Page.reload");
        await wait('document.querySelector("#weight-value")?.value==="50g"');
        assert.deepEqual((await saved(s)).trace,[4,5]);
      }
      if (p.kind==="convert" && q===0) {
        await click("trade");
        assert.match(await text(".weight-exchange"),/0kg.*1000g/);
        await click("undo-trade");
        assert.match(await text(".weight-exchange"),/1kg.*0g/);
      }
      if (p.kind==="mixed" && !stage.solo) {
        await click("trade");
        assert.match(await text(".weight-exchange"),/1kg.*2270g/);
      }
      if (p.kind==="add" && !stage.solo) {
        await click("join");
        if (q>0) {
          await input(digit(p.kg)+"ｋｇ "+digit(p.grams)+"ｇ");
          await click("check");
          assert.match(await text("#weight-status"),/1000gを 1kgに/);
          await click("trade");
          assert.match(await text(".weight-exchange"),new RegExp((p.kg+1)+"kg.*"+(p.grams-1000)+"g"));
        }
        if (q===2) await shot("weight-exchange-1024");
      }
      if (choices(p).length) {
        if (p.kind==="estimate" && q===0) {
          await click("keyboard");
          await input(["あ","い","う"][p.correct]);
          await focus("#weight-value");
          await enter();
        } else {
          await choose(p,p.correct,q===0);
          await click("check");
        }
      } else if (p.kind==="set") {
        if (q===0) {
          await click("check");
          assert.match(await text("#weight-status"),/針を 動かして/);
          await dialDrag(p.count,0,p.mark-1,"mouse");
          await click("check");
          assert.match(await text("#weight-status"),/右回り/);
          await focus("#weight-forward");
          await enter();
          await shot("weight-needle-390");
        } else for (let i=0;i<p.mark;i++) await click("forward");
        await click("check");
      } else {
        if (p.kind==="convert" && q===0) {
          for (const n of String(p.correct)) await click("digit-"+n);
        } else {
          const answer = ["mixed","add"].includes(p.kind) ?
            digit(Math.floor(p.correct/1000))+"ｋｇ "+digit(p.correct%1000)+"グラム" : digit(p.correct)+"ｇ";
          await input(answer);
        }
        await focus("#weight-value");
        await enter();
      }
      await wait('!!document.querySelector("#weight-next")');
      assert.ok(await noOverflow(),"weight "+s+"/"+q);
      if (stage.solo && q===3) await shot("weight-independent-320");
      checks++;
      await click("next");
    }
    assert.match(await text("#weight-prompt"),/おしまい/);
    assert.equal((await saved(s)).results.length,stage.rows.length);
    if (stage.solo) assert.ok((await saved(s)).results.every(({level,retried})=>level===0 && !retried));
    if (stage.intervalPractice) {
      const first = await saved(s);
      assert.deepEqual(first.results.map(r=>r.retried),[true,true,false]);
      assert.equal(first.results[2].level,0);
      await wait(`!!document.querySelector('[data-new-run="weight/3"]')`);
      await focus('[data-new-run="weight/3"]');
      await enter();
      await wait('new URLSearchParams(location.search).has("run") && !!document.querySelector("#weight-trace")');
      assert.equal(await evalIn('JSON.parse(localStorage.getItem("sansu-runs-v1:weight/3")).repeats.length'),1);
      assert.deepEqual(await saved(s),first);
    }
  }
  assert.equal(checks,41);
  console.log("41 weight questions: touch trace, mouse needle, keys, 320/390/1024 widths, replay, H0–H4, exchange and independent results.");
};
