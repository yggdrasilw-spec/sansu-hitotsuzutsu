"use strict";
const assert = require("node:assert/strict");
const { steps } = require("../db-links.js");

module.exports = async function run({ click, hash, send, wait, evalIn, dimensions, noOverflow, focus, enter, touch, text, shot }) {
  const pick = action => "#solid-"+action;
  const press = action => click(pick(action));
  const tap = action => touch(pick(action));
  const visible = selector => evalIn("!!document.querySelector("+JSON.stringify(selector)+")");
  const stage = async n => {
    await hash("#solid/"+n,"#solid-prompt");
    if (!await visible("#solid-model")) return;
    assert.equal(await evalIn('document.querySelectorAll(".solid-target svg").length'),1);
    await tap("model");
    assert.equal(await evalIn('document.querySelectorAll(".solid-target svg").length'),2);
    if (n === 1) {
      await send("Page.reload");
      await wait('!!document.querySelector("#solid-model-edge")');
    }
    await tap("model-edge");
    assert.equal(await visible("[data-flat-edge]"),true);
    if (n !== 2) {
      await tap("model-choice-0");
      assert.match(await text(".solid-lesson [role=status]"),/くらべよう/);
      assert.equal(await visible(pick("check")),false);
      await tap("model-choice-1");
    }
    assert.equal(await noOverflow(),true);
    await shot("00-model-"+n);
    await focus(pick("begin"));
    await enter();
    assert.equal(await visible("#solid-check"),true);
  };
  const active = () => evalIn("document.activeElement.id");

  await dimensions(320,720,true);
  for (const [route] of steps) {
    await hash("#"+route,"#stage-title");
    assert.equal(await noOverflow(),true,route);
  }
  await hash("#solid",".solid-lesson .group-menu");
  await click('.solid-lesson a[href="#solid/1"]');
  await wait('location.hash==="#solid/1" && !!document.querySelector("#solid-model")');
  await stage(1);
  assert.match(await text("#stage-title"),/みほん/);
  assert.ok(await evalIn('[...document.querySelectorAll(".solid-choices button, #solid-turn")].every(b=>Math.min(b.offsetWidth,b.offsetHeight)>=44)'));
  await tap(0);
  assert.equal(await active(),"solid-0");
  await tap("check");
  assert.match(await text("#solid-status"),/たいらな/);
  await tap("hint");
  assert.match(await text("#solid-help"),/そとの/);
  for (let i = 0; i < 3; i++) await tap("more");
  assert.match(await text("#solid-help"),/べつの みほん/);
  assert.equal(await visible("#solid-more"), false);
  await shot("01-h4-320");
  await tap("hint");
  await focus(pick(1));
  await enter();
  await focus(pick("check"));
  await enter();
  assert.equal(await active(),"solid-next");
  await enter();
  await tap(2);
  await hash("#solid","#stage-title");
  await stage(1);
  assert.equal(await evalIn('document.querySelector("#solid-2").getAttribute("aria-pressed")'),"true");
  await press("check");
  await press("next");
  await press(0);
  await press("check");
  await press("next");
  assert.match(await text(".solid-lesson"),/2 \/ 3もん/);

  await stage(2);
  await press(1);
  await press("check");
  assert.match(await text("#solid-status"),/べつの むき/);
  const before = await evalIn('document.querySelector(".solid-target svg").outerHTML');
  await focus(pick("turn"));
  await enter();
  assert.equal(await active(),"solid-turn");
  assert.notEqual(await evalIn('document.querySelector(".solid-target svg").outerHTML'), before);
  await tap(2);
  await tap("check");
  assert.match(await text("#solid-status"),/まがった/);
  assert.equal(await visible("[data-flat-edge]"),false);
  await tap("edge");
  assert.equal(await visible("ellipse[data-flat-edge]"),true);
  assert.equal(await evalIn('document.querySelector("#solid-2").getAttribute("aria-pressed")'),"true");
  await shot("02-inspect-320");
  await tap("edge");
  assert.equal(await visible("[data-flat-edge]"),false);
  await tap(1);
  await tap("check");
  await tap("next");
  for (const answer of [2,0]) {
    await press("turn");
    assert.equal(await visible(pick("edge")),false);
    if (answer === 2) {
      await press("hint");
      await press("more");
      await press("edge");
      assert.equal(await visible("[data-flat-edge]"),false);
      assert.match(await text(".solid-edge-note"),/ふちは ない/);
      await press("hint");
      assert.equal(await visible(".solid-edge-note"),false);
    }
    await press(answer);
    await press("check");
    await press("next");
  }
  assert.deepEqual(await evalIn('JSON.parse(localStorage.getItem("sansu-hitotsuzutsu-solid-v1"))[1].results'),[2,2,0]);

  await stage(3);
  await tap("turn-0");
  await tap(1);
  await tap("check");
  assert.match(await text("#solid-status"),/まだ なかま/);
  await tap(2);
  await tap("check");
  await tap("next");
  for (const pair of [[0,2],[0,1]]) {
    for (const answer of pair) await press(answer);
    await press("check");
    await press("next");
  }
  await stage(4);
  assert.equal(await visible("#solid-hint"),false);
  await tap(0);
  await tap("check");
  assert.equal(await text("#solid-status"),"もういちど たしかめよう。");
  await tap(0);
  assert.equal(await evalIn('document.querySelector("#solid-0").getAttribute("aria-pressed")'),"false");
  await shot("03-independent-320");
  for (const pair of [[1,2],[1,2],[0,1]]) {
    for (const answer of pair) await tap(answer);
    await tap("check");
    await tap("next");
  }
  assert.match(await text(".solid-lesson"),/2 \/ 3もん/);
  await wait('document.querySelector("#solid-restart")?.dataset.newRun==="solid/4"');
  await focus(pick("restart"));
  await enter();
  await wait('new URL(location.href).searchParams.get("run")?.startsWith("solid/4~") && !!document.querySelector("#solid-check")');
  assert.deepEqual(await evalIn('JSON.parse(localStorage.getItem("sansu-hitotsuzutsu-solid-v1"))[3].results'),[1,0,0]);
  await dimensions(768,1024,true);
  assert.ok(await noOverflow());
  await dimensions(1024,768);
  assert.ok(await noOverflow());
  await shot("04-desktop");
  await send("Page.reload");
  await wait('!!document.querySelector("#solid-check")');
  assert.match(await text(".carry-progress"),/1 \/ 3もん/);
  console.log(steps.length+" entrances at 320 px and 12 solid problems, touch and keyboard");
};
