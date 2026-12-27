"use strict";
const assert = require("node:assert/strict");
const {stages, corners, matching, total} = require("../rectangle-data.js");

module.exports = async ({hash, wait, evalIn, dimensions, noOverflow, focus, enter, touch, text, send, shot, point}) => {
  const key = async selector => { await focus(selector); await enter(); };
  const check = () => key("#rect-check");
  const submit = async value => {
    await focus("#rect-value");
    await evalIn('document.querySelector("#rect-value").select()');
    await send("Input.insertText",{text:String(value)});
    await enter();
  };
  const issue = async expected => assert.match(await text("#rect-status"),expected);
  let judged = 0;
  await dimensions(320,720,true);
  await evalIn('location.hash = "#rectangle"');
  await wait('location.hash === "#rectangle" && !!document.querySelector(".rect-lesson details")');
  assert.equal(await evalIn('document.querySelectorAll(".rect-lesson .group-menu li").length'),6);
  await key('.rect-lesson summary');
  assert.match(await text(".rect-lesson details"),/方眼に かく/);
  assert.ok(await noOverflow());
  await key('a[href="#rectangle/1"]');
  await wait('!!document.querySelector("#rect-preview")');
  for (const [i,stage] of stages.entries()) {
    if (i) await hash("#rectangle/"+(i+1),"#rect-prompt");
    if (!stage.solo) {
      await touch("#rect-preview");
      assert.match(await text("#rect-prompt"),[/ここは 直角/,/カードが 合った/,/長さは おなじ/,/14cm/][i]);
      if (i === 0) {
        await send("Page.reload");
        await wait('!!document.querySelector("#rect-begin")');
      }
      await key("#rect-begin");
    } else assert.ok(await evalIn('!document.querySelector("#rect-preview")'));
    for (const [j,p] of stage.rows.entries()) {
      assert.ok(await noOverflow());
      if (p.kind === "gauge") {
        if (!j) { await check(); await issue(/カードを おく/); }
        await touch("#rect-place");
        if (!j) {
          await check(); await issue(/実線どうし/);
          await touch("#rect-hint");
          await key("#rect-more");
          await touch("#rect-more");
          await key("#rect-more");
          assert.match(await text("#rect-help"),/べつの れい/);
          await shot("rectangle-H4-320");
          await key("#rect-hint");
        }
        for (let n=p.turn;n%4;n++) await key("#rect-turn");
        if (!j) {
          await touch("#rect-choice-no");
          await check(); await issue(/もう 1本も/);
          await shot("rectangle-gauge-320");
        }
        await touch("#rect-choice-"+(corners(p.vertices).includes(0) ? "yes" : "no"));
      }
      if (p.kind === "corners" || p.kind === "edges") {
        const wanted = p.kind === "corners" ? corners(p.vertices) : matching(p);
        const prefix = p.kind === "corners" ? "#rect-point-" : "#rect-edge-";
        if (!j) {
          await check(); await issue(/まだ しるし/);
          await touch(prefix+1);
          if (p.kind === "edges") { await check(); await issue(/短い/); }
          await key(prefix+1);
        }
        for (const n of wanted) await touch(prefix+n);
        assert.ok(await evalIn('[...document.querySelectorAll(".rect-marker")].every(e => e.offsetWidth >= 44 && e.offsetHeight >= 44)'));
      }
      if (p.kind === "trace") {
        if (!j) {
          await touch("#rect-edge-1"); await issue(/つながる/);
          await touch("#rect-edge-0"); await key("#rect-undo");
          await touch("#rect-edge-3");
          await send("Page.reload");
          await wait('document.readyState === "complete" && document.querySelector("#rect-edge-3")?.getAttribute("aria-pressed") === "true"');
          for (let n=2;n>=0;n--) await touch("#rect-edge-"+n);
        } else {
          for (let n=0;n<p.vertices.length;n++) await key("#rect-edge-"+n);
        }
        await check(); judged++;
        if (!j) {
          await submit(7); await issue(/1本の 長さ/);
          await touch("#rect-keys");
          await key("#rect-erase");
          await touch("#rect-digit-2");
          await key("#rect-digit-2");
          await key("#rect-erase");
          await key("#rect-digit-2");
        } else { await submit(total(p)); judged++; }
      }
      if (stage.solo) {
        await dimensions(j === 0 ? 1024 : 390,768,true);
        assert.equal(await evalIn('!!document.querySelector("#rect-hint, .rect-marker, .rect-tool")'),false);
        if (p.kind === "name") {
          if (!j) {
            await key("#rect-choice-square");
            await check(); await issue(/もういちど/);
          }
          await key("#rect-choice-"+p.answer);
        } else {
          await submit("２４"); judged++;
          await shot("rectangle-solo-390");
        }
      }
      if (await text("#rect-next") === undefined) { await check(); judged++; }
      assert.ok(await noOverflow());
      assert.notEqual(await text("#rect-next"),undefined);
      await key("#rect-next");
    }
    assert.match(await text("#rect-prompt"),/おしまい/);
  }
  assert.equal(judged,20);
  console.log("Rectangle: 17 questions, 20 checks, 320/390/1024 px, H0–H4, keyboard, touch and resume");

  await dimensions(320,780,true);
  await hash("#rectangle/6","#rect-grid-point-1-2");
  await touch("#rect-grid-point-1-2");
  await key("#rect-grid-place");
  await evalIn('document.querySelector(".rect-grid-board").scrollIntoView({block:"center"})');
  const from = await point("#rect-grid-point-1-2");
  const to = await point("#rect-grid-point-3-2");
  await send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[from]});
  for (const fraction of [.25,.5,.75,1]) {
    const x = from.x+(to.x-from.x)*fraction;
    await send("Input.dispatchTouchEvent",{type:"touchMove",touchPoints:[{x,y:from.y}]});
  }
  assert.equal(await evalIn('document.querySelectorAll(".grid-trace-preview").length'),1);
  await send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});
  assert.equal(await evalIn('document.querySelectorAll(".grid-trace-preview").length'),0);
  assert.equal(await evalIn('document.querySelector(".grid-edge").getAttribute("x2")'),"3.5");
  await key("#rect-grid-check");
  assert.match(await text("#rect-grid-status"),/できた/);
  assert.ok(await noOverflow());
  console.log("Rectangle grid: first edge traced by touch at 320 px");
};
