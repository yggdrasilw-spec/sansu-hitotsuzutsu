"use strict";

const assert = require("node:assert/strict");
const {stages} = require("../ruler-data.js");
const answers = [[2,4,3],[7,12,9],[[1,6],[2,8],[3,3]],[[2,4],[1,5],[3,8]],[null,null,null],[11,[2,7],null,3,10]];
module.exports = async ({hash,wait,evalIn,dimensions,noOverflow,focus,enter,touch,text,send,shot}) => {
  const key = async selector => { await focus(selector); await enter(); };
  const check = () => key("#ruler-check");
  const issue = async regex => assert.match(await text("#ruler-status"),regex);
  const pos = () => evalIn('Number(document.querySelector("#ruler-position").value)');
  const value = async (i,n) => {
    await focus("#ruler-value-"+i);
    await evalIn('document.querySelector("#ruler-value-'+i+'").select()');
    await send("Input.insertText",{text:String(n)});
  };
  async function draw(method,mark,cancel=false,startAt=0) {
    const points=await evalIn(`(() => {
      const board=document.querySelector("#ruler-board svg");
      board.scrollIntoView({block:"center"});
      const ruler=board.querySelector(".ruler-body");
      const unit=(Number(ruler.getAttribute("width"))-14)/Number(document.querySelector("#ruler-position").max);
      return [${startAt},${mark}].map(n=>{
        const p=new DOMPoint(48+n*unit,35).matrixTransform(board.getScreenCTM());
        return {x:p.x,y:p.y};
      });
    })()`);
    const [from,to]=points;
    if(method==="touch"){
      await send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[from]});
      for(const part of [.5,1]) await send("Input.dispatchTouchEvent",{type:"touchMove",touchPoints:[{x:from.x+(to.x-from.x)*part,y:to.y}]});
      await send("Input.dispatchTouchEvent",{type:cancel ? "touchCancel" : "touchEnd",touchPoints:[]});
    } else {
      const pressure=method==="pen" ? {force:.5} : {};
      await send("Input.dispatchMouseEvent",{type:"mousePressed",pointerType:method,...pressure,...from,button:"left",buttons:1,clickCount:1});
      for(const part of [.5,1]) await send("Input.dispatchMouseEvent",{type:"mouseMoved",pointerType:method,...pressure,x:from.x+(to.x-from.x)*part,y:to.y,button:"left",buttons:1});
      await send("Input.dispatchMouseEvent",{type:"mouseReleased",pointerType:method,...to,button:"left",clickCount:1});
    }
  }
  async function example(stage,steps) {
    await wait('!!document.querySelector("#ruler-demo")');
    for(let i=1;i<steps;i++) {
      if(stage===0 && i===1) {
        await touch("#ruler-demo");
        await send("Page.reload");
        await wait('document.readyState === "complete" && !!document.querySelector("#ruler-demo")');
      } else await key("#ruler-demo");
    }
    assert.match(await text("#ruler-prompt"),[/そろった/,/4mm/,/のこりの 4mm/,/線に そろった/,/2cmと 1mm/][stage]);
    await key("#ruler-demo");
    await wait('!!document.querySelector("#ruler-position")');
  }
  let judgments = 0;
  await dimensions(320,720,true);
  await evalIn('location.hash = "#ruler"');
  await wait('location.hash === "#ruler" && !!document.querySelector(".ruler-lesson details")');
  assert.equal(await evalIn('document.querySelectorAll(".ruler-lesson .group-menu li").length'),6);
  await key(".ruler-lesson summary");
  assert.match(await text(".ruler-lesson details"),/ながさくらべ/);
  await key('a[href="#ruler/1"]');
  await example(0,3);
  for (const [i,stage] of stages.entries()) {
    if ([1,2,3,4].includes(i)) {
      await hash("#ruler/"+(i+1),"#ruler-demo");
      await example(i,{1:5,2:6,3:2,4:4}[i]);
    } else if (i) await hash("#ruler/"+(i+1),"#ruler-check");
    for (const [j,q] of stage.rows.entries()) {
      const answer = answers[i][j];
      if (stage.solo) {
        await dimensions(j ? 390 : 1024,768,true);
        assert.ok(await evalIn('!document.querySelector("#ruler-hint, [data-guide], .ruler-guide-line, .ruler-cm, .ruler-mm")'));
      }
      if (q.kind !== "read") {
        const goal = q.kind === "align" ? 0 : q.kind === "angle" ? q.angle : q.length;
        if (j === 0) {
          await check();
          await issue(stage.solo ? /もういちど/ : [/ふち/,/まだ/,/まだ/,/かたむき/,/みじかい/][i]);
        }
        if (i === 0 && j === 0) {
          await touch("#ruler-hint");
          await key("#ruler-hint-more"); await key("#ruler-hint-more");
          assert.ok(await evalIn('document.querySelector("#ruler-more").hasAttribute("data-guide")'));
          await key("#ruler-hint-more");
          assert.match(await text("#ruler-help"),/左はしと、0の めもり/);
          await shot("ruler-h4-320");
          await touch("#ruler-hint");
          await focus("#ruler-position");
          for (const type of ["keyDown","keyUp"]) {
            await send("Input.dispatchKeyEvent",{type,key:"ArrowRight",code:"ArrowRight",windowsVirtualKeyCode:39});
          }
          assert.equal(await pos(),-1);
          await send("Page.reload");
          await wait('document.readyState === "complete" && !!document.querySelector("#ruler-position")');
          assert.equal(await pos(),-1);
        }
        if(q.kind==="draw" && i===4){
          if(j===0){
            await draw("touch",goal,false,12);
            assert.equal(await pos(),0);
            await draw("touch",goal,true);
            assert.equal(await pos(),0);
          }
          if(j===1) await dimensions(1024,768);
          await draw(j===1 ? "mouse" : "touch",goal);
          assert.equal(await pos(),goal);
          await send("Page.reload");
          await wait('document.readyState === "complete" && !!document.querySelector("#ruler-position")');
          assert.equal(await pos(),goal);
          if(j===1) await dimensions(320,720,true);
        } else if(q.kind==="draw" && stage.solo) {
          await dimensions(1024,768);
          await draw("pen",goal);
          assert.equal(await pos(),goal);
          assert.ok(await evalIn('!document.querySelector("#ruler-demo, #ruler-hint, .ruler-guide-line")'));
        }
        const limit = q.kind === "angle" ? 5 : 52;
        for (let n=0; await pos() !== goal; n++) {
          assert.ok(n < limit);
          await (n%2 ? key : touch)(await pos() < goal ? "#ruler-more" : "#ruler-less");
        }
        if (i === 2 && j === 0) {
          assert.equal(await evalIn('document.querySelectorAll(".ruler-cm").length'),10);
          assert.equal(await evalIn('document.querySelectorAll(".ruler-mm").length'),6);
          await shot("ruler-intervals-320");
        }
        if (i === 3 && j === 0) await shot("ruler-angle-320");
        await check(); judgments++;
      }
      if (answer !== null) {
        if (i === 1 && j === 0) {
          await value(0,8); await check(); await issue(/あいだ/);
          await value(0,"７ｍｍ");
        } else if (i === 2 && j === 0) {
          await focus("#ruler-value-0"); await touch("#ruler-keys"); await touch("#ruler-digit-1");
          await focus("#ruler-value-1"); await key("#ruler-digit-6");
        } else {
          for (const [k,n] of [answer].flat().entries()) await value(k,n);
        }
        if (i === 2 && j === 0) await check();
        else await enter();
        judgments++;
      }
      assert.ok(await noOverflow());
      assert.ok(await evalIn('!!document.querySelector("#ruler-next")'),"stage "+(i+1)+" question "+(j+1)+": "+await text("#ruler-status"));
      await key("#ruler-next");
    }
    assert.match(await text("#ruler-prompt"),/おしまい/);
  }
  assert.equal(judgments,32);
  console.log("Ruler: 20 questions, 32 checks, H0–H4, 320/390/1024px, touch, keys and resume");
};
