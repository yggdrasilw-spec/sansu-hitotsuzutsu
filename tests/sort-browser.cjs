"use strict";

const assert = require("node:assert/strict");
const { stages, size } = require("../sort-data.js");

module.exports = async ({ click, hash, send, wait, evalIn, dimensions, noOverflow, focus, enter, point, touch, text, shot }) => {
  const id = name => "#sort-"+name;
  const press = name => click(id(name));
  const keyboard = async name => { await focus(id(name)); await enter(); };
  const saved = i => evalIn('JSON.parse(localStorage.getItem("sansu-hitotsuzutsu-sort-v1"))['+i+']');
  const reload = async () => {
    await send("Page.reload");
    await wait('document.readyState==="complete"&&!!document.querySelector("#sort-prompt")');
  };
  const mouse = async name => {
    await evalIn('document.querySelector("'+id(name)+'").scrollIntoView({block:"center"})');
    const p = await point(id(name));
    await send("Input.dispatchMouseEvent", { type: "mousePressed", ...p, button: "left", clickCount: 1 });
    await send("Input.dispatchMouseEvent", { type: "mouseReleased", ...p, button: "left", clickCount: 1 });
  };
  const drag = async (source,target,{finger=false,cancel=false}={}) => {
    await evalIn('document.querySelector("'+id(source)+'").scrollIntoView({block:"center",behavior:"instant"})');
    const from = await point(id(source)), to = target ? await point(id(target)) : {x:10,y:10};
    if (finger) {
      await send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[from]});
      await send("Input.dispatchTouchEvent",{type:"touchMove",touchPoints:[to]});
      await send("Input.dispatchTouchEvent",{type:cancel?"touchCancel":"touchEnd",touchPoints:[]});
    } else {
      await send("Input.dispatchMouseEvent",{type:"mousePressed",...from,button:"left",buttons:1,clickCount:1});
      await send("Input.dispatchMouseEvent",{type:"mouseMoved",...to,buttons:1});
      await send("Input.dispatchMouseEvent",{type:"mouseReleased",...to,button:"left",buttons:0,clickCount:1});
    }
  };
  const input = async (i, n) => {
    await focus(id("count-"+i));
    await evalIn('document.querySelector("'+id("count-"+i)+'").select()');
    await send("Input.insertText", { text: String.fromCharCode(0xff10+n) });
  };
  const fits = async () => {
    assert.ok(await noOverflow());
    assert.ok(await evalIn('[...document.querySelectorAll(".sort-tile:is(button), .sort-fill, .sort-counts input")].every(el => el.offsetHeight >= 44 && el.offsetWidth >= 44)'));
  };

  await dimensions(320, 850, true);
  await hash("#sort", ".sort-lesson ul");
  assert.equal(await evalIn('document.querySelectorAll(".sort-lesson ul a").length'),4);
  let questions = 0;
  let checks = 0;
  for (const [i, stage] of stages.entries()) {
    await hash("#sort/"+(i+1), id("prompt"));
    assert.equal(await text("#stage-title"), stage.title);
    assert.equal(await evalIn('new URL(document.querySelector(".lesson-db a").href).searchParams.get("topic")'), stage.topics[0]);
    for (const [j, q] of stage.rows.entries()) {
      const totals = q.kinds.map(() => 0);
      const slots = q.cards.map(kind => kind*size+totals[kind]++);
      await fits();
      if (i === 0 && j === 0) {
        await mouse("card-0");
        await keyboard("lane-0");
        await keyboard("check");
        assert.match(await text(id("feedback")), /まだ/);
        await keyboard("more");
        assert.match(await text(id("help")), /1まい/);
        await keyboard("more");
        assert.match(await text(id("help")), /てんせん/);
        await keyboard("more");
        await keyboard("demo");
        await reload();
        assert.equal((await saved(i)).demo, 1);
        assert.equal((await saved(i)).level, 4);
        assert.equal((await saved(i)).spots[0], 0);
        assert.match(await text(id("help")), /べつの れい/);
        await keyboard("hint");
        await touch(id("spot-0"));
        assert.equal((await saved(i)).picked, 0);
        await reload();
        assert.equal((await saved(i)).picked, 0);
        await keyboard("lane-1");
      }
      if (i === 0 && j === 1) {
        const kind = q.cards[0];
        await dimensions(320,850,false);
        await drag("card-0",null);
        assert.equal((await saved(i)).spots[0],null);
        await drag("card-0","lane-"+kind);
        await wait('!!document.querySelector(".sort-source .sort-recorded")');
        assert.equal((await saved(i)).spots[0],kind*size);
        assert.equal((await saved(i)).level,0);
        await dimensions(320,850,true);
      }
      if (q.starts) {
        if (i === 1 && j === 0) {
          await keyboard("check");
          assert.match(await text(id("feedback")), /あき/);
          await shot("sort-align-320");
          await drag("spot-1","spot-0",{finger:true,cancel:true});
          assert.equal((await saved(i)).spots[1],1);
          await drag("spot-1","spot-0",{finger:true});
          await wait('!!document.querySelector("#sort-spot-0[data-sort-card]")');
          assert.equal((await saved(i)).spots[1],0);
        }
        for (const kind of q.kinds.keys()) {
          for (const card of q.cards.keys()) {
            if (q.cards[card] !== kind) continue;
            const current = (await saved(i))?.spots[card] ?? kind*size+q.starts[card];
            const used = (await saved(i))?.spots ?? q.cards.map((value, index) => value*size+q.starts[index]);
            const firstEmpty = Array.from({ length: totals[kind] }, (_, p) => kind*size+p).find(p => !used.includes(p));
            if (firstEmpty === undefined || current % size < totals[kind]) continue;
            await press("spot-"+current);
            await keyboard("spot-"+firstEmpty);
          }
        }
      } else {
        for (let card = i === 0 && j < 2 ? 1 : 0; card < q.cards.length; card++) {
          await press("card-"+card);
          await press(stage.compact ? "lane-"+q.cards[card] : "spot-"+slots[card]);
        }
        assert.equal(await evalIn('document.querySelectorAll(".sort-source .sort-recorded").length'), q.cards.length);
      }
      await keyboard("check");
      checks++;
      assert.match(await text(id("prompt")), /かぞえ/);
      assert.equal(await evalIn('!!document.querySelector(".sort-source")'),false);
      assert.equal(await evalIn('document.querySelectorAll(".sort-lane .sort-counts input").length'),q.kinds.length);
      if (i === 2 && j === 0) {
        await keyboard("hint");
        for (let l=0;l<3;l++) await keyboard("more");
        await keyboard("demo");
        await keyboard("demo");
        assert.match(await text(id("help")),/0こ/);
        await keyboard("hint");
      }
      for (const [kind, n] of totals.entries()) await input(kind, n);
      if (i === 2 && j === 2) {
        await input(2, 1);
        await keyboard("count-2");
        assert.match(await text(id("feedback")), /ひとつも/);
        await input(2, 0);
        await reload();
        assert.deepEqual((await saved(i)).answers, ["3", "3", "0"]);
      }
      await keyboard("count-"+(totals.length-1));
      checks++;
      if (stage.phases.includes("match")) {
        const excess = slots.filter(slot => slot%size >= Math.min(...totals));
        if (j === 0) {
          await press("spot-"+slots[0]);
          await keyboard("check");
          assert.match(await text(id("feedback")), /あいては/);
          await press("spot-"+slots[0]);
          await keyboard("check");
          assert.match(await text(id("feedback")), /さいご/);
        }
        for (const slot of excess) await touch(id("spot-"+slot));
        assert.equal(await evalIn('document.querySelectorAll(".sort-track [data-sort-column]").length'),excess.length*2);
        await keyboard("check");
        checks++;
        const choice = Math.sign(totals[0]-totals[1])+1;
        if (j === 2) {
          await press("choice-1");
          await keyboard("check");
          assert.match(await text(id("feedback")), /しるし/);
        }
        await press("choice-"+choice);
        await keyboard("check");
        checks++;
        if (j === 0) await shot("sort-compared-320");
      }
      assert.match(await text(id("prompt")), /たしかめた/);
      await keyboard("next");
      questions++;
    }
    assert.match(await text(id("prompt")), /おわった/);
    const outcomes = (await saved(i)).outcomes;
    assert.ok(outcomes.every(attempt => attempt.length === stage.phases.length));
    assert.equal(outcomes.length, 3);
    if (i === 0) assert.deepEqual(outcomes, [[4,0],[0,0],[0,0]]);
    if (i === 1) assert.deepEqual(outcomes[0], [1,0]);
    if (i === 2) assert.deepEqual(outcomes[2], [0,1]);
    if (i === 3) assert.deepEqual(outcomes, [[0,0,1,0],[0,0,0,0],[0,0,0,1]]);
  }
  assert.equal(questions,12);
  assert.equal(checks,30);
  console.log("Sort browser questions and phases:",questions,checks);
};
