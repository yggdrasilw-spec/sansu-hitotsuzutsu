"use strict";

const assert = require("node:assert/strict");
const { stages, problem } = require("../place-data.js");

module.exports = async ({ click, hash, send, wait, evalIn, dimensions, noOverflow, focus, enter, point, touch, text, shot }) => {
  const check = "#place-check";
  const amount = (i, value) => evalIn('(()=>{const e=document.querySelector("#place-amount-'+i+'");e.value='+JSON.stringify(String(value))+';e.dispatchEvent(new Event("input",{bubbles:true}));})()');
  async function exchange(q, tap = click) {
    for (let i=0;i<q.take;i++) await tap("#place-tile-"+q.from+"-"+i);
    await tap("#place-to-"+q.to);
  }
  async function drag(digit, place, pointerType) {
    const source = "#place-card-"+digit, target = "#place-to-"+place;
    await wait('document.querySelector('+JSON.stringify(source)+')?.dataset.lessonTarget === "move"');
    await evalIn('document.querySelector('+JSON.stringify(source)+').scrollIntoView({block:"center",behavior:"instant"})');
    const from = await point(source), to = await point(target);
    for(const [pt,selector] of [[from,source],[to,target]]) {
      assert.ok(await evalIn('Boolean(document.elementFromPoint('+pt.x+','+pt.y+')?.closest('+JSON.stringify(selector)+'))'));
    }
    const pen=pointerType==="pen" ? {force:0.5} : {};
    await send("Input.dispatchMouseEvent",{type:"mousePressed",pointerType,...pen,...from,button:"left",buttons:1,clickCount:1});
    await send("Input.dispatchMouseEvent",{type:"mouseMoved",pointerType,...pen,x:(from.x+to.x)/2,y:(from.y+to.y)/2,button:"left",buttons:1});
    await send("Input.dispatchMouseEvent",{type:"mouseMoved",pointerType,...pen,...to,button:"left",buttons:1});
    assert.ok(await evalIn('!!document.querySelector(".column-work-moving")'));
    await send("Input.dispatchMouseEvent",{type:"mouseReleased",pointerType,...to,button:"left",clickCount:1});
  }
  let checked = 0;
  for (const [s, stage] of stages.entries()) {
    await hash("#place/"+(s+1),"#place-first-example");
    {
      await dimensions(320,680,true);
      if(s<3){
        await touch("#place-first-example");
        assert.equal(await evalIn('document.querySelectorAll(".place-demo-circle .place-tile").length'),s===2?1:10);
        if(s===0){
          await send("Page.reload");
          await wait('document.readyState === "complete" && !!document.querySelector(".place-demo-circle")');
        }
        await focus("#place-first-example");await enter();
        assert.ok(await evalIn('!!document.querySelector(".place-demo-arrival")'));
      } else if(s<5) {
        await touch("#place-first-example");
        const digits=await text(".place-demo-digits");
        assert.equal(digits,s===3?"321":"306");
      } else {
        for(let i=1;i<(s===8?4:2);i++)await touch("#place-first-example");
        const expected={5:/数字の ぶんだけ/,6:/508/,7:/280/,8:/400/,9:/35こ/}[s];
        assert.match(await text("#place-prompt"),expected);
      }
      assert.ok(await noOverflow());
      await focus("#place-first-example");await enter();
      await wait('!!document.querySelector("#place-form")');
      assert.equal(await evalIn('!!document.querySelector(".place-demo")'),false);
    }
    await wait('document.querySelector("#stage-title")?.textContent==='+JSON.stringify(stage.title));
    for (const [i] of stage.items.entries()) {
      const q = problem(stage,i);
      assert.equal((await text("#place-progress")).trim(), (i+1)+" / 5");
      if (i === 0) {
        await dimensions(320,680,true);
        assert.ok(await noOverflow(),stage.title);
        await shot("place-"+(s+1));
        await dimensions(640,800);
        await evalIn('document.body.style.zoom="200%"');
        assert.ok(await noOverflow(),stage.title+" at 200%");
        await evalIn('document.body.style.zoom=""');
        await dimensions(1366,900);
      }
      if (q.kind === "exchange") {
        if (s === 0 && i === 0) {
          await dimensions(390,720,true);
          await click("#place-tile-0-0");
          await click("#place-to-1");
          assert.match(await text("#place-result"),/まとまりだけ/);
          assert.equal(await evalIn('document.querySelector("#place-tile-0-0").getAttribute("aria-pressed")'),"true");
          assert.equal(await evalIn('document.querySelector("#place-progress").textContent.trim()'),"1 / 5");
          await send("Page.reload");
          await wait('document.readyState==="complete"&&!!document.querySelector("#place-tile-0-0[aria-pressed=true]")');
          await touch("#place-clear");
          await exchange(q,touch);
          await dimensions(1366,900);
        } else await exchange(q);
      } else if (q.kind === "digits") {
        for (let col=0;col<3;col++) {
          if (s === 3 && i < 2 && col === 0) await drag(q.answer[col],col,i === 0 ? "mouse" : "pen");
          else if (s === 4 && i === 0 && col === 1) {
            await click(check);
            assert.match(await text("#place-result"),/十のくらい.*ない/);
            await click("#place-hint");
            assert.match(await text("#place-hint-text"),/かぞえよう/);
            await click("#place-hint");
            assert.equal(await text(".place-ghost"),"見本 0");
            await focus("#place-card-0"); await enter();
            await focus("#place-to-1"); await enter();
          } else {
            await click("#place-card-"+q.answer[col]);
            await click("#place-to-"+col);
          }
        }
        await click(check);
      } else if (q.kind === "build") {
        for (const [col,n] of q.answer.entries()) for (let count=0;count<n;count++) await click("#place-more-"+col);
        await click(check);
      } else if (q.kind === "sum") {
        for (const [col,value] of q.answer.entries()) await amount(col,value);
        await focus("#place-amount-2"); await enter();
      } else if (q.kind === "line") {
        if (i === 0) {
          await click(check);
          assert.match(await text("#place-result"),/あいだ/);
          await click("#place-hint");
          for (let tick=0;tick<q.tick;tick++) await click("#place-right");
        } else await click("#place-tick-"+q.tick);
        await amount(0,q.step);
        await click(check);
      } else {
        if (q.kind === "boundary") await click("#place-add");
        for (const move of q.moves) await exchange(move);
        if (q.kind === "relative") {
          if (i === 0) {
            await amount(0,24); await amount(1,4);
            await click(check);
            assert.match(await text("#place-result"),/まんなか/);
            await click("#place-hint");
            await click("#place-group-0"); await click("#place-group-1"); await click("#place-group-2");
            assert.match(await text(".place-tens-groups + p"),/24本/);
          }
          await amount(0,q.answer[0]); await amount(1,q.answer[1]);
          await click(check);
        }
      }
      assert.equal(await text("#place-result"),"できたね。",JSON.stringify({s,i}));
      await click("#place-next");
      checked++;
    }
    assert.match(await text("#place-prompt"),/5もん/);
    if ([0,4,7,9].includes(s)) assert.match(await text(".complete p"),/じぶんで 4もん.*てだすけあり 1もん/);
    if (s === 4) assert.match(await text(".complete p:nth-of-type(2)"),/じぶんで 13かい.*てだすけあり 2かい/);
  }
  console.log("Three-digit browser problems checked:",checked);
};


module.exports.fourDigits = async ({ click, hash, send, wait, evalIn, dimensions, noOverflow, focus, enter, touch, text, shot }) => {
  const { courses } = require("../place-data.js");
  const tapKey = async selector => { await focus(selector); await enter(); };
  async function input(values) {
    for (const [i, value] of values.entries()) await evalIn('(()=>{const e=document.querySelector("#place-amount-'+i+
      '");e.value='+JSON.stringify(String(value))+';e.dispatchEvent(new Event("input",{bubbles:true}));})()');
  }
  let checked = 0;
  for (const [s, stage] of courses.place4.stages.entries()) {
    await hash("#place4/"+(s+1),"#place-first-example");
    {
      await dimensions(s%2?1024:320,760,s%2===0);
      for(let i=1;i<[3,5,2,2,2,2,2,2,2,2,3,2,2,2,2][s];i++){
        await (s%2?tapKey:touch)("#place-first-example");
        assert.ok(await noOverflow());
      }
      if(s<2)assert.match(await text("#place-prompt"),s===0?/1002の まま/:/2000/);
      else if(s<4) assert.equal(await text(".place-demo-digits"),s===2?"3016":"5038");
      else assert.match(await text("#place-prompt"),[
        /数字の ぶんだけ/,/4026/,/1400/,/24こ/,/264こ/,/2900/,/10002/,/6000/,/十のくらい/,/先頭は 0/,/1700/,
      ][s-4]);
      await tapKey("#place-first-example");
      await wait('!!document.querySelector("#place-form")');
    }
    await wait('document.querySelector("#stage-title")?.textContent==='+JSON.stringify(stage.title));
    for (const [i] of stage.items.entries()) {
      const q = problem(stage, i);
      assert.equal((await text("#place-progress")).trim(), (i+1)+" / "+stage.items.length);
      if (i === 0) {
        await dimensions(320,760,true);
        assert.ok(await noOverflow(), stage.title);
        await shot("four-"+(s+1));
        await dimensions(640,760);
        await evalIn('document.body.style.zoom="200%"');
        assert.ok(await noOverflow(), stage.title+" at 200%");
        await evalIn('document.body.style.zoom=""');
        await dimensions(320,760,true);
      }
      if (q.kind === "exchange" || q.kind === "boundary") {
        if (q.kind === "boundary") await (i === 0 ? tapKey : click)("#place-add");
        if (s === 0 && i === 0) {
          await touch("#place-to-0");
          assert.match(await text("#place-result"),/10こ/);
          await touch("#place-example");
          await touch("#place-demo-next");
          assert.equal(await evalIn('document.querySelectorAll(".place-demo-circle .place-tile").length'),10);
          assert.ok(await noOverflow(), "outlined group");
          await touch("#place-demo-next");
          await wait('!!document.querySelector(".place-demo-arrival")');
          await shot("four-demo");
          await tapKey("#place-demo-back");
          assert.ok(await evalIn('!!document.querySelector(".place-demo-circle")'));
          await send("Emulation.setEmulatedMedia",{features:[{name:"prefers-reduced-motion",value:"reduce"}]});
          await tapKey("#place-demo-next");
          assert.equal(await evalIn('document.querySelector(".place-demo-arrival").getAnimations().length'),0);
          await send("Emulation.setEmulatedMedia",{features:[]});
          await touch("#place-hint");
        }
        for (const move of q.moves ?? [q]) {
          const action = s === 0 && i === 0 ? touch : s === 1 && i === 0 ? tapKey : click;
          for (let j=0; j<move.take; j++) await action("#place-tile-"+move.from+"-"+j);
          await action("#place-to-"+move.to);
        }
      } else if (["digits","reading","compose"].includes(q.kind)) {
        if (q.kind === "reading" && i === 1) assert.equal(await text(".place-number"),"千十八");
        if (q.kind === "compose" && i === 0) {
          await touch("#place-card-0"); await touch("#place-to-0");
          assert.match(await text("#place-result"),/0を おけない/);
          await touch("#place-card-2"); await touch("#place-to-1");
          await touch("#place-to-1");
          assert.ok(await evalIn('!document.querySelector("#place-card-2").disabled'));
        }
        for (const [col,n] of q.answer.entries()) {
          const action = i === 0 ? tapKey : click;
          await action("#place-card-"+n); await action("#place-to-"+col);
        }
        if (q.kind === "digits" && i === 0) {
          await send("Page.reload");
          await wait('document.querySelector("#place-to-3")?.textContent==='+JSON.stringify(String(q.answer[3])));
        }
      } else if (q.kind === "build") {
        for (const [col,n] of q.answer.entries()) for (let j=0; j<n; j++) await click("#place-more-"+col);
      } else if (["line","neighbors"].includes(q.kind)) {
        if (q.kind === "line") await input([q.step]);
        await (i === 0 ? touch : click)("#place-tick-"+q.tick);
      } else if (q.kind === "compare") {
        await (i === 0 ? touch : tapKey)(q.different === -1 ? "#place-compare-same" : "#place-compare-"+q.different);
        await tapKey("#place-symbol-"+["<","=",">"].indexOf(q.symbol));
      } else {
        if (q.kind === "unitCount" && i === 0) {
          await click("#place-hint"); await click("#place-hint");
          await touch("#place-group-0");
          assert.match(await text(".place-tens-groups + p"),/^\d+こ/);
        }
        await input(q.answer);
      }
      if (!["exchange","boundary"].includes(q.kind)) {
        if (q.kind === "sum" && i === 0) await tapKey("#place-amount-3");
        else await click("#place-check");
      }
      assert.equal(await text("#place-result"),"できたね。", JSON.stringify({s,i}));
      if (q.kind === "neighbors") assert.match(await text(".place-line + p"),new RegExp(q.number+"。$"));
      await click("#place-next");
      checked++;
      if (i === 0) await dimensions(1366,900);
    }
    assert.match(await text("#place-prompt"),new RegExp(stage.items.length+"もん"));
    if (s === 0 || s === 13) assert.match(await text(".complete p"),/じぶんで 4もん.*てだすけあり 1もん/);
    if (s === 12) assert.match(await text(".complete p:nth-of-type(2)"),/じぶんで 10かい/);
  }
  console.log("Four-digit browser problems checked:",checked);
};
