"use strict";

const assert = require("node:assert/strict");
const { stages, phases, answer } = require("../group-data.js");

module.exports = async ({ click, hash, send, wait, evalIn, dimensions, noOverflow, focus, enter, point, touch, text, shot }) => {
  const id = name => "#group-"+name;
  const select = name => "document.querySelector("+JSON.stringify(id(name))+")";
  const hit = name => click(id(name));
  const tap = name => touch(id(name));
  const keyboard = async name => { await focus(id(name)); await enter(); };
  const reload = async () => {
    await send("Page.reload");
    await wait('document.readyState==="complete"&&!!'+select("prompt"));
  };
  const save = stage => evalIn('JSON.parse(localStorage.getItem("sansu-hitotsuzutsu-group-v1"))['+stage+']');
  const mouse = async name => {
    await evalIn(select(name)+'.scrollIntoView({block:"center"})');
    const pt = await point(id(name));
    await send("Input.dispatchMouseEvent",{type:"mousePressed",...pt,button:"left",clickCount:1});
    await send("Input.dispatchMouseEvent",{type:"mouseReleased",...pt,button:"left",clickCount:1});
  };
  const type = async n => {
    await focus(id("number-input"));
    await send("Input.insertText",{text:String(n)});
    await enter();
  };

  const drawAround = async (index, closed = true) => {
    const selector = '[data-enclose-object="'+index+'"]';
    await evalIn('document.querySelector("#group-enclosure-pad").scrollIntoView({block:"center"})');
    const {x,y} = await point(selector);
    const points = Array.from({length:closed?21:11},(_,n)=>{
      const angle = n*Math.PI/10;
      return {x:x+15*Math.cos(angle),y:y+15*Math.sin(angle)};
    });
    await send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[points[0]]});
    for (const next of points.slice(1)) await send("Input.dispatchTouchEvent",{type:"touchMove",touchPoints:[next]});
    await send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});
  };

  await dimensions(320,760,true);
  await hash("#group",".group-menu");
  assert.equal(await evalIn('document.querySelectorAll(".group-menu a").length'),6);
  let questions = 0, checks = 0;
  for (const [i,{ kind, rows, title, topics }] of stages.entries()) {
    await hash("#group/"+(i+1),id("prompt"));
    assert.equal(await text("#stage-title"),title);
    assert.equal(await evalIn('new URL(document.querySelector(".lesson-db a").href).searchParams.get("topic")'),topics[0]);
    for (const [j,row] of rows.entries()) {
      assert.ok(await noOverflow(),kind);
      if (kind === "mark") {
        if (j === 0) {
          await tap("left-0");
          await reload();
          assert.equal((await save(i)).pending,0);
          await keyboard("right-2");
          assert.deepEqual((await save(i)).pairs,[[0,2]]);
          await hit("undo");
          await hit("check");
          assert.match(await text(id("feedback")),/まだ くみ/);
          await hit("more"); await hit("more");
          assert.match(await text(id("help")),/てんせん/);
          await hit("more");
          await send("Emulation.setEmulatedMedia",{features:[{name:"prefers-reduced-motion",value:"reduce"}]});
          await tap("demo"); await tap("demo");
          await reload();
          assert.match(await text(id("help")),/くだもの 2こ/);
          assert.equal(await evalIn('getComputedStyle(document.querySelector(".group-example")).animationName'),"none");
          await hit("hint");
        }
        if (j === 1) {
          await tap("show-mark");
          await keyboard("show-mark");
          await tap("begin-mark");
        }
        for (let k=0;k<row;k++) {
          await tap("left-"+k);
          if (j === 0) await tap("right-"+(k+1));
          else assert.equal(await evalIn('document.querySelectorAll(".group-fruit-field [aria-pressed=true]").length'),k+1);
        }
        if (j === 0) await shot("group-mark-320");
      } else if (kind === "sort") {
        if (j === 0) {
          await dimensions(320,760,false);
          await mouse("pick-0");
          await mouse("bin-"+(1-Number(row[0])));
          await hit("check");
          assert.match(await text(id("feedback")),/わくの なかの えを おす/);
          await reload();
          assert.deepEqual((await save(i)).bins,[[0,1-Number(row[0])]]);
          await keyboard("return-0");
          assert.deepEqual((await save(i)).bins,[]);
          await dimensions(320,760,true);
        }
        for (const [k,shape] of [...row].entries()) { await tap("pick-"+k); await tap("bin-"+shape); }
        if (j === 0) await shot("group-sort-320");
      } else if (kind === "count") {
        for (let k=0;k<row;k++) await tap("pick-"+k);
        if (row === 0) {
          assert.equal(await evalIn('document.querySelectorAll(".group-tray [data-group]").length'),0);
          await shot("group-empty-320");
        }
      } else if (kind === "parts") {
        if (j === 0) {
          await drawAround(0);
          await drawAround(1);
          await tap("check");
          assert.match(await text(id("feedback")),/しるしの ない えを.*せんで かこ/);
          await drawAround(2,false);
          assert.equal(await evalIn('document.querySelector("#group-enclosure-pad polyline").getAttribute("points")'),"");
          await tap("check");
          assert.match(await text(id("feedback")),/わが とじて いない/);
          assert.deepEqual((await save(i)).selected,[0,1]);
          await drawAround(2);
          assert.deepEqual((await save(i)).selected,[0,1,2]);
          await tap("undo");
          assert.deepEqual((await save(i)).selected,[0,1]);
          await keyboard("undo");
          await tap("undo");
          assert.deepEqual((await save(i)).selected,[]);
        }
        if (j === 2) {
          for (let k=0;k<row[1];k++) await drawAround(k);
          assert.equal((await save(i)).enclosureAssist,undefined);
        } else {
          await tap("enclosure-mode");
          if (j === 0) {
            await tap("pick-0"); await tap("check");
            assert.match(await text(id("feedback")),/たりない/);
            await tap("pick-0");
          }
          for (let k=0;k<row[1];k++) await tap("pick-"+k);
          assert.equal(await evalIn('document.querySelectorAll(".group-enclosure .group-tile").length'),row[1]);
        }
        if (j === 0) await shot("group-parts-320");
      } else if (kind === "compare") {
        if (j === 0) {
          await keyboard("right-0");
          await hit("check");
          assert.match(await text(id("feedback")),/えらんだ/);
          await tap("undo");
        }
        for (let k=0;k<Math.min(row[0],row[1]);k++) { await tap("right-"+k); await keyboard("left-"+k); }
        assert.equal(await evalIn('document.querySelectorAll(".group-pair").length'),Math.min(row[0],row[1]));
        if (j === 0) await shot("group-compare-320");
      }

      if (kind !== "order") { await tap("check"); checks++; }
      for (let phase = kind === "order" ? 0 : 1; phase < phases(kind); phase++) {
        assert.ok(await noOverflow(),kind);
        const value = answer(kind,row,phase);
        if (kind === "compare") {
          if (j === 1) assert.match(await text(id("prompt")),/すくない/);
          await keyboard("relation-"+[1,0,-1].indexOf(value));
          await tap("check");
        } else if ((kind === "count" && row === 0) || (kind === "parts" && j === 0)) {
          if (kind === "count") {
            await tap("check");
            assert.match(await text(id("feedback")),/こたえを/);
            assert.equal((await save(i)).level,0);
            await tap("digit-1"); await tap("check");
            assert.match(await text(id("feedback")),/おさらに/);
          } else {
            await tap("digit-"+row[1]); await tap("check");
            assert.match(await text(id("feedback")),/わくの なか/);
          }
          await tap("erase"); await tap("digit-"+value);
          await reload();
          assert.equal(await evalIn(select("number-input")+".value"),String(value));
          await keyboard("check");
        } else if (value === 10) {
          await tap("digit-1"); await tap("digit-0"); await keyboard("check");
        } else {
          await type(kind === "order" && j === 0 ? String.fromCharCode(0xff10+value) : value);
        }
        checks++;
      }
      assert.equal(await text(id("prompt")),"できたよ。",kind);
      assert.equal((await save(i)).levels.length,phases(kind));
      if (j === 0 && kind === "mark") {
        assert.deepEqual((await save(i)).levels,[4]);
        assert.equal(await evalIn('document.querySelector(".group-slot [role=img]").ariaLabel'),"1ばんめの りんご、くみ 1");
      }
      if (j === 1 && kind === "mark") assert.deepEqual((await save(i)).levels,[0]);
      if (j === 0 && kind === "parts") assert.deepEqual((await save(i)).levels,[1,1]);
      if (j === 1 && kind === "parts") assert.deepEqual((await save(i)).levels,[1,0]);
      if (j === 2 && kind === "parts") assert.deepEqual((await save(i)).levels,[0,0]);
      assert.ok(await noOverflow());
      await hit("next");
      questions++;
    }
    assert.match(await text(id("prompt")),/おわったよ/);
    assert.equal((await save(i)).outcomes.length,rows.length);
  }
  assert.deepEqual([questions,checks],[19,35]);
  console.log("Group browser:",questions,"problems,",checks,"phases at 320px");
};
