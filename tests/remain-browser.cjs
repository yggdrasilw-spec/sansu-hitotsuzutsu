"use strict";

const assert = require("node:assert/strict");
const { stages } = require("../remain-data.js");

module.exports = async ({ click, hash, send, wait, evalIn, dimensions, noOverflow, focus, enter, point, touch, text, shot }) => {
  const id = name => "#remain-"+name;
  const has = selector => evalIn("!!document.querySelector("+JSON.stringify(selector)+")");
  const count = selector => evalIn("document.querySelectorAll("+JSON.stringify(selector)+").length");
  const tap = name => touch(id(name));
  const press = async name => { await focus(id(name)); await enter(); };
  const type = async value => {
    await focus(id("value"));
    await evalIn('document.querySelector("#remain-value").select()');
    await send("Input.insertText", { text:String(value) });
  };
  const records = () => evalIn('JSON.parse(localStorage.getItem("sansu-hitotsuzutsu-remain-v1"))');
  const replay = async stage => {
    await press("restart");
    await wait(`new URL(location.href).searchParams.get("run")?.startsWith("remain/${stage}~") &&
      !!document.querySelector(".remain-story")`);
  };
  const leaveReplay = async stage => {
    const url = await evalIn(`(() => {
      const u = new URL(location.href);
      u.searchParams.delete("run");
      u.hash = "remain/${stage}";
      return u.href;
    })()`);
    await send("Page.navigate",{url});
    await wait(`!new URL(location.href).searchParams.has("run") && location.hash==="#remain/${stage}" &&
      !!document.querySelector("#remain-restart")`);
  };
  const layout = async () => {
    assert.ok(await noOverflow());
    assert.ok(await evalIn('[...document.querySelectorAll(".remain-lesson button:enabled")].every(e => e.offsetWidth >= 44 && e.offsetHeight >= 44)'));
  };

  await dimensions(320,690,true);
  await hash("#remain",".remain-lesson .group-menu");
  assert.equal(await count(".remain-lesson .group-menu a"),4);
  let checked = 0;
  for (const [i, stage] of stages.entries()) {
    await hash("#remain/"+(i+1),id("prompt"));
    assert.equal(await text("#stage-title"),stage.title);
    assert.ok(await has(".lesson-db a"));
    for (const [j,[start,taken]] of stage.rows.entries()) {
      const rest = start-taken;
      const first = i === 0 && j === 0;
      const gone = Array.from({ length:taken }, (_, k) => first ? start-1-k : k);
      const left = Array.from({ length:start }, (_, k) => k).filter(k => !gone.includes(k));
      for (const kind of stage.phases) {
        await layout();
        if (kind === "take") {
          assert.equal(await count("[data-piece]"),start);
          if (first) {
            assert.equal(await count(".remain-model-pieces svg"),3);
            await press("model");
            assert.equal(await count(".remain-model-cross"),1);
            assert.equal(await count(".remain-model-pieces svg"),2);
            assert.equal(await count(".remain-model-pieces .remain-ring"),0);
            await press("model");
            assert.equal(await count(".remain-model-pieces .remain-ring"),2);
            await press("finish-model");
            assert.equal(await count(".remain-starter"),0);
            assert.equal(await count('[data-piece][aria-pressed="true"]'),0);
            await tap("check");
            assert.match(await text(id("status")), /まだ/);
            await tap("hint");
            assert.match(await text(id("help")), /まだ/);
            await tap("more");
            await tap("more");
            assert.equal(await count("[data-guide]"),1);
            await tap("more");
            assert.match(await text(id("help")), /3 − 1 ＝ 2/);
            await tap("hint");
            await shot("01-select-320");
            await evalIn('document.querySelector("#remain-piece-0").scrollIntoView({block:"center"})');
            await send("Input.dispatchTouchEvent", { type:"touchStart", touchPoints:[await point(id("piece-0"))] });
            await send("Input.dispatchTouchEvent", { type:"touchCancel", touchPoints:[] });
            assert.equal(await count('[data-piece][aria-pressed="true"]'),0);
            await press("piece-0");
            await press("piece-0");
            assert.equal(await count('[data-piece][aria-pressed="true"]'),0);
          }
          for (const k of gone) await tap("piece-"+k);
          assert.equal(await text(id("selected-count")),String(taken)+stage.rows[j][4]);
          if (first) {
            await tap("piece-0");
            await tap("check");
            assert.match(await text(id("status")), /おおい/);
            await tap("piece-0");
            await send("Page.reload");
            await wait('document.readyState==="complete" && document.querySelectorAll(\'[data-piece][aria-pressed="true"]\').length === 2');
          }
          await tap("check");
        } else if (kind === "mark") {
          assert.equal(await count(".remain-board [data-gone]"),taken);
          assert.equal(await count('[data-piece][aria-pressed="true"]'),0);
          assert.match(await text(".remain-board-note"),/そのまま たしかめ/);
          if (first) {
            await press("piece-"+gone[0]);
            await press("check");
            assert.match(await text(id("status")), /とった あと/);
            await press("piece-"+gone[0]);
            await press("check");
            assert.match(await text(id("status")), /まだ ある/);
          }
          for (const k of left) await press("piece-"+k);
          if (first) await shot("02-remaining-320");
          await press("check");
        } else {
          assert.ok(await has(id("value")));
          const value = kind === "count" ? rest : start+"-"+taken+"="+rest;
          if (first) {
            await type(taken);
            await press("check");
            assert.match(await text(id("status")), /とった かず/);
            await type("");
            await tap("keypad");
            await tap("key-"+(rest-1));
            await tap("erase");
            await tap("key-"+(rest-1));
            assert.equal(await evalIn('document.querySelector("#remain-value").value'),String(rest));
          } else if (i === 1 && j === 0) {
            assert.equal(await count(".remain-term-map"),1);
            assert.match(await text(".remain-term-map"),/はじめ.*とった ぶん.*のこり/);
            await type(value);
          } else if (i === 1 && j === 1) {
            assert.equal(await count(".remain-term-map"),0);
            await type("４＋４＝０");
            await press("check");
            assert.match(await text(id("status")), /へる/);
            await type("４－４＝０");
            await shot("03-zero-320");
          } else if (i === 2 && j === 0) {
            assert.equal(await count(".remain-board"),0);
            await press("model");
            await press("model");
            await press("model");
            assert.match(await text(".remain-starter .remain-term-map"),/3.*1.*2/);
            await shot("04-story-model-320");
            assert.equal(await evalIn('document.querySelector("#remain-value").value'),"");
            await press("finish-model");
            assert.equal(await count(".remain-term-map"),0);
            await tap("hint");
            await tap("more");
            await tap("more");
            assert.equal(await count(".remain-board .carry-cell"),start);
            assert.equal(await count(".remain-board [data-gone]"),taken);
            await type("9-4=5");
            await press("check");
            assert.match(await text(id("status")), /ひくのは/);
            await type(value);
          } else if (i === 3 && j === 0) {
            assert.equal(await count(".remain-board, #remain-hint, .carry-equation, .remain-term-map, .remain-starter"),0);
            await type(start+"-"+taken+"="+taken);
            await press("check");
            assert.equal(await text(id("status")),"もういちど かんがえよう。");
            await shot("04-solo-320");
            await type(value);
          } else if (i === 3 && j === 1) {
            await tap("keypad");
            for (const k of [8,10,8,12,9]) await tap("key-"+k);
            assert.equal(await evalIn('document.querySelector("#remain-value").value'),"9−9＝0");
          } else {
            await type(value);
          }
          await focus(id("value"));
          await enter();
        }
        checked++;
      }
      await wait('!!document.querySelector("#remain-next")');
      await press("next");
    }
    assert.match(await text(id("prompt")), /おしまい/);
    assert.deepEqual((await records())[i].results.map(row => row.length), Array(3).fill(stage.phases.length));
  }
  assert.equal(checked,24);
  assert.deepEqual((await records())[0].results[0],[4,1,1]);
  assert.deepEqual((await records())[1].results[0],[1,0,1]);
  assert.deepEqual((await records())[3].results,[[1],[0],[0]]);
  await replay(4);
  const replayStory = await text(".remain-story");
  assert.ok(stages[3].rows.some(row => row[2] === replayStory));
  assert.equal((await records())[3].results.length,3);
  assert.equal(await evalIn('document.querySelector("#remain-value").value'),"");

  await dimensions(1024,768,false);
  await leaveReplay(2);
  await replay(2);
  await layout();
  await shot("05-desktop");
  await click(id("piece-0"));
  assert.equal(await count('[data-piece][aria-pressed="true"]'),1);

  await dimensions(320,690,true);
  const links = require("../db-links.js");
  for (const [route,title] of links.steps) {
    await hash("#"+route, ".lesson-db a");
    assert.equal(await text("#stage-title"),title,route);
    assert.ok(await noOverflow(),route);
  }
  console.log("remain:", checked, "judgments;", links.steps.length, "lesson entries at 320px");
};
