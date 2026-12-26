"use strict";

const assert = require("node:assert/strict");
const {stages, target, preferredPair, work} = require("../strategy-data.js");

module.exports = async ({hash,wait,evalIn,dimensions,noOverflow,focus,enter,touch,text,send,shot}) => {
  const sel = name => "#strategy-"+name;
  const run = source => evalIn("(()=>{"+source+"})()");
  const click = name => run("document.querySelector("+JSON.stringify(sel(name))+").click()");
  const fill = (i,value) => run("const input=document.querySelector('#strategy-value-"+i+"'); input.value="+
    JSON.stringify(value)+"; input.dispatchEvent(new Event('input',{bubbles:true}))");
  const exists = name => evalIn("!!document.querySelector("+JSON.stringify(sel(name))+")");
  const press = async name => { await focus(sel(name)); await enter(); };
  const points = async () => run("return [0,1,2].map(i=>{const r=document.querySelector('#strategy-tile-'+i).getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})");
  await dimensions(320,844,true);
  await hash("#strategy",".group-menu");
  assert.equal(await evalIn("document.querySelectorAll('.group-menu a').length"),7);
  await hash("#strategy/2",sel("tile-0"));
  await evalIn("document.querySelector('#strategy-tiles').scrollIntoView({block:'center'})");
  const [a,b,c] = await points();
  await send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[a]});
  await send("Input.dispatchTouchEvent",{type:"touchMove",touchPoints:[b]});
  await send("Input.dispatchTouchEvent",{type:"touchMove",touchPoints:[c]});
  await send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});
  assert.match(await text(sel("move")),/34 ＋ 16 ＝ 50/);
  await shot("strategy-pair-touch-320");
  await touch(sel("undo"));
  assert.match(await text(sel("move")),/ここに/);
  await press("tile-0");
  await press("tile-1");
  await press("check");
  assert.match(await text(sel("help")),/一のくらい/);
  await press("hint-more");
  await press("hint-more");
  assert.equal(await evalIn("document.querySelectorAll('[data-tile][data-guide]').length"),2);
  await press("hint-more");
  assert.match(await text(sel("help")),/たとえば/);
  await hash("#strategy/5",sel("range"));
  await press("more");
  await focus(sel("range"));
  await send("Input.dispatchKeyEvent",{type:"keyDown",key:"ArrowRight",code:"ArrowRight",windowsVirtualKeyCode:39});
  await send("Input.dispatchKeyEvent",{type:"keyUp",key:"ArrowRight",code:"ArrowRight",windowsVirtualKeyCode:39});
  assert.match(await text(sel("move")),/先に 使う 2/);
  await hash("#strategy",".group-menu");
  await hash("#strategy/5",sel("range"));
  assert.match(await text(sel("move")),/先に 使う 2/);
  await shot("strategy-split-320");
  await run("localStorage.removeItem('sansu-hitotsuzutsu-strategy-v1')");
  await hash("#strategy",".group-menu");

  let questions = 0;
  let phases = 0;
  for (const [i,stage] of stages.entries()) {
    await hash("#strategy/"+(i+1),stage.solo ? sel("value-0") : sel("move"));
    for (const q of stage.rows) {
      assert.ok(await noOverflow());
      const choice = q.kind === "pair" ? preferredPair(q) : target(q);
      if (stage.solo) {
        assert.equal(await exists("hint"),false);
        assert.equal(await exists("move"),false);
      } else {
        if (q.kind === "pair") for (const tile of choice) await click("tile-"+tile);
        else await run("const range=document.querySelector('#strategy-range');range.value="+choice+
          ";range.dispatchEvent(new Event('input',{bubbles:true}))");
        await press("check");
        phases++;
      }
      const {first,middle,rest,end} = work(q,choice);
      const fields = [middle,rest,end].map(String);
      if (stage.solo) fields.unshift(first ? first.join("＋") : String(choice));
      if (stage.solo && questions === 18) {
        await fill(0,"１、２、３、４");
        await press("check");
        assert.equal(await text(sel("status")),"もういちど たしかめよう。");
        assert.equal(await exists("help"),false);
        await shot("strategy-independent-320");
      }
      if (questions === 0) {
        await click("keys");
        await focus(sel("value-0"));
        for (const digit of String(middle)) await touch(sel("digit-"+digit));
        assert.equal(await evalIn("document.querySelector('#strategy-value-0').value"),String(middle));
      }
      await fill(0,fields.join("、").replace(/[0-9]/g,digit=>String.fromCharCode(digit.charCodeAt(0)+0xfee0)));
      await press("check");
      assert.match(await text(".ruler-result"),new RegExp("答えは "+end));
      phases++;
      questions++;
      await press("next");
    }
    await wait("document.querySelector('#strategy-prompt').textContent==='れんしゅう おしまい'");
  }
  await dimensions(390,844);
  await hash("#strategy/1",sel("restart"));
  await press("restart");
  assert.ok(await noOverflow());
  assert.equal(questions,24);
  assert.equal(phases,42);
  console.log(questions+" strategy problems / "+phases+" phases; pointer trace, keyboard, hints, input, reload path, 320/390px");
};
