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
    const from = await point("#place-card-"+digit), to = await point("#place-to-"+place);
    await send("Input.dispatchMouseEvent",{type:"mousePressed",pointerType,...from,button:"left",buttons:1,clickCount:1});
    await send("Input.dispatchMouseEvent",{type:"mouseMoved",pointerType,...to,button:"left",buttons:1});
    await send("Input.dispatchMouseEvent",{type:"mouseReleased",pointerType,...to,button:"left",clickCount:1});
  }
  let checked = 0;
  for (const [s, stage] of stages.entries()) {
    await hash("#place/"+(s+1),"#place-form");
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
          await touch("#place-tile-0-0");
          await touch("#place-to-1");
          assert.match(await text("#place-result"),/まとまりだけ/);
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
