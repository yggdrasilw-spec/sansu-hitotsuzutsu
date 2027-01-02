"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright");
const root = process.env.LESSON_URL || pathToFileURL(path.resolve(__dirname, "../index.html")).href;
const representatives = [
  "half/1", "minutes/2", "numbers/2", "queue/2", "shape/1", "group/1",
  "ordinal/1", "combine/1", "sort/1", "early-tens/2", "three/1", "capacity/1",
  "carry/2", "borrow/2", "remain/1", "length/1", "solid/1", "sugoroku/3",
  "early-tens/5", "make-ten/1", "take-ten/1", "ten-bridge/1", "review-one/1",
];

async function go(page, route) {
  await page.evaluate(route => {
    document.querySelector("#app").firstElementChild?.setAttribute("data-old-audit", "");
    location.hash = route;
  }, route);
  await page.waitForFunction(route => location.hash === "#" + route &&
    document.querySelector("#app").firstElementChild &&
    !document.querySelector("#app").firstElementChild.hasAttribute("data-old-audit"), route);
}

async function capture(page, route, width) {
  if (!process.env.QA_SHOTS_DIR) return;
  const filename = route.replace("/", "-") + "-" + width + ".png";
  const main = await page.locator("#app").boundingBox();
  await page.screenshot({ path: path.join(process.env.QA_SHOTS_DIR, filename),
    clip: {x: 0, y: Math.max(0, Math.min(180, Math.floor(main.y))), width, height: 590} });
}

async function verifyChanges(page, activate) {
  const act = selector => activate(page.locator(selector));
  await go(page, "capacity/1");
  assert.match(await page.locator("#capacity-prompt").innerText(), /もとの いれもの/);
  await act("#capacity-source-0");
  assert.match(await page.locator("#capacity-prompt").innerText(), /うつす さき/);
  await act("#capacity-target-1");
  assert.match(await page.locator("#capacity-feedback").innerText(), /おなじ なまえ/);
  await page.reload();
  await page.locator("#capacity-source-0").waitFor();
  assert.equal(await page.locator("#capacity-source-0").getAttribute("aria-pressed"), "true");
  await act("#capacity-target-0");
  await act("#capacity-source-1");
  await act("#capacity-target-1");
  assert.match(await page.locator("#capacity-prompt").innerText(), /たしかめる/);
  await act("#capacity-undo");
  assert.match(await page.locator("#capacity-prompt").innerText(), /もとの いれもの/);
  await act("#capacity-source-1");
  await act("#capacity-target-1");
  await act("#capacity-check");
  assert.match(await page.locator("#capacity-prompt").innerText(), /どうして/);
  await act('[data-value="water"]');
  await act("#capacity-check");
  await act('[data-value="1"]');
  await act("#capacity-check");
  assert.ok(await page.locator("#capacity-next").isVisible());
  assert.equal(await page.evaluate(() => JSON.parse(LessonRuns.storage.getItem("sansu-hitotsuzutsu-capacity-v1"))[0].levels[0]), 1);

  await go(page, "sugoroku/3");
  assert.match(await page.locator("#sugoroku-prompt").innerText(), /0マス.*そのまま/);
  assert.equal(await page.locator("#sugoroku-forward").isVisible(), false);
  assert.equal(await page.locator(".sugoroku-board:not([data-model]) button").count(), 0);
  assert.ok(await page.locator(".sugoroku-example").isVisible());
  await act("#sugoroku-check");
  assert.equal(await page.evaluate(() => JSON.parse(LessonRuns.storage.getItem("sansu-hitotsuzutsu-sugoroku-v1"))[2].levels[0]), 1);
  await page.locator("#sugoroku-value").fill("6+0=0");
  await act("#sugoroku-check");
  assert.match(await page.locator("#sugoroku-status").innerText(), /かず|ばんごう/);
  await page.locator("#sugoroku-value").fill("6+0=6");
  await act("#sugoroku-check");
  await act("#sugoroku-next");
  assert.match(await page.locator("#sugoroku-prompt").innerText(), /1かい/);
  await act("#sugoroku-forward");
  assert.equal(await page.locator(".sugoroku-board [data-here]").getAttribute("data-cell"), "7");
  await act("#sugoroku-back");
  assert.equal(await page.locator(".sugoroku-board [data-here]").getAttribute("data-cell"), "6");

  await go(page, "measure-tiles/1");
  const piece = n => '[data-action="piece-' + n + '"]';
  const graph = page.locator(".fo-strip-board:not(.fo-strip-sample) .fo-measure-strip");
  assert.equal(await graph.locator("text").count(), 10);
  assert.match(await page.locator("[data-action-cue]").innerText(), /ばんごうの ボタン/);
  assert.equal(await page.locator(piece(4)).getAttribute("aria-describedby"), "fo-strip-start-instruction");
  const moving = await page.locator(piece(4)).boundingBox();
  assert.ok(moving.width >= 44 && moving.height >= 44, JSON.stringify(moving));
  await act('[data-action="hint"]');
  assert.equal(await page.locator(".fo-measure-strip").count(), 2);
  assert.match(await page.locator(".fo-strip-sample figcaption").innerText(), /みほん/);
  await page.locator('[data-answer="tiles"]').fill("3");
  await act('[data-action="check"]');
  assert.match(await page.locator("#fo-status").innerText(), /すきま.*かさなり/);
  for (const position of [0,4,1,5]) await act(piece(position));
  assert.equal(await graph.locator("[data-piece-start]").count(), 3);
  await act('[data-action="check"]');
  await act('[data-action="next"]');
  assert.equal(await page.locator('[data-action="hint"]').count(), 0);
  for (const position of [2,5]) await act(piece(position));
  await page.reload();
  await page.locator(piece(2)).waitFor();
  assert.equal(await page.locator(piece(2)).getAttribute("aria-pressed"), "true");
  assert.equal(await graph.locator("[data-piece-start]").count(), 2);
  await page.locator('[data-answer="tiles"]').fill("2");
  await act('[data-action="check"]');
  await act('[data-action="next"]');
  for (const position of [0,2,4,6]) await act(piece(position));
  await page.locator('[data-answer="tiles"]').fill("4");
  await act('[data-action="check"]');
  await act('[data-action="next"]');
  assert.match(await page.locator("[data-stage-complete]").innerText(), /2 \/ 2/);

  await go(page, "group/1");
  assert.match(await page.locator(".group-mark-example figcaption").innerText(), /みかん 1こに.*もう 1こ/);
  await act("#group-right-2");
  assert.match(await page.locator("#group-feedback").innerText(), /えと くみに/);
  let firstLayout;
  const layout = () => page.locator(".group-fruit-field button").evaluateAll(nodes=>nodes.map(n=>n.getAttribute("style")));
  for (const [question,size] of [4,7,5].entries()) {
    if (question === 1) {
      await act("#group-show-mark");
      assert.equal(await page.locator(".group-mark-example .group-dot.group-filled").count(),1);
      await act("#group-show-mark");
      assert.equal(await page.locator(".group-mark-example .group-dot.group-filled").count(),2);
      await act("#group-begin-mark");
    }
    const fruits = page.locator(question ? ".group-fruit-field button" : ".group-fruit-row button");
    assert.equal(await fruits.count(),size);
    assert.deepEqual(new Set(await fruits.evaluateAll(nodes=>nodes.map(node=>node.getAttribute("aria-label")
      .replace(/^.*ばんめの /,"").split("、")[0]))), new Set(question===2 ? ["りんご","バナナ","いちご"] : ["りんご"]));
    const sizes = new Set(await fruits.locator("svg").evaluateAll(nodes=>nodes.map(node=>node.getAttribute("width"))));
    assert.equal(sizes.size===1,question===0);
    if (question) {
      const field = page.locator(".group-fruit-field");
      if (question === 1) firstLayout = await layout();
      const box = await field.boundingBox();
      const rectangles = await fruits.evaluateAll(nodes=>nodes.map(node=>{
        const {left,right,top,bottom,width,height} = node.getBoundingClientRect();
        return {left,right,top,bottom,width,height};
      }));
      for (const [i,a] of rectangles.entries()) {
        assert.ok(a.width>=44 && a.height>=44 && a.left>=box.x && a.right<=box.x+box.width &&
          a.top>=box.y && a.bottom<=box.y+box.height);
        assert.ok(rectangles.slice(i+1).every(b=>a.right<=b.left || b.right<=a.left || a.bottom<=b.top || b.bottom<=a.top));
      }
    }
    for (let object = 0; object < size; object++) {
      await act("#group-left-"+object);
      if (question === 0) {
        assert.match(await page.locator("[data-action-cue]").innerText(), /したの ○/);
        if (object === 0) await page.reload();
        await act("#group-right-"+(object+1));
      } else {
        const marks = page.locator(".group-slot .group-dot.group-filled");
        assert.equal(await marks.count(),object+1);
        assert.equal(await fruits.nth(object).getAttribute("aria-pressed"),"true");
        if (object === 0) {
          await act("#group-left-0");
          assert.equal(await marks.count(),1);
          const positions = await layout();
          await page.reload();
          await fruits.first().waitFor();
          assert.deepEqual(await layout(),positions);
          assert.equal(await marks.count(),1);
          await act("#group-undo");
          assert.equal(await marks.count(),0);
          await act("#group-left-0");
        }
      }
    }
    if (!question) assert.match(await page.locator("[data-action-cue]").innerText(), /たしかめる/);
    await act("#group-check");
    await act("#group-next");
    assert.equal(await page.locator(".group-mark-example").count(), question === 0 ? 1 : 0);
  }
  assert.match(await page.locator(".group-lesson").innerText(), /じぶんで 2もん.*てだすけあり 1もん/);
  await act('[data-new-run="group/1"]');
  await page.waitForURL(/run=group%2F1%7E1/i);
  await page.locator("#group-left-0").waitFor();
  for (let i=0;i<4;i++) {
    await act("#group-left-"+i);
    await act("#group-right-"+i);
  }
  await act("#group-check");
  await act("#group-next");
  await act("#group-show-mark");
  await act("#group-show-mark");
  await act("#group-begin-mark");
  assert.notDeepEqual(await layout(),firstLayout);
  await go(page,"group");
  await page.locator('.group-menu a[href="#group/1"]').waitFor();
  const initial = await page.evaluate(()=>JSON.parse(localStorage.getItem("sansu-hitotsuzutsu-group-v1"))[0]);
  assert.deepEqual(initial.outcomes,[[1],[0],[0]]);
}

async function drawAround(page, targetIndex, {touch,closed = true,cancel = false,pen = false,pad = "#group-enclosure-pad",last = targetIndex}) {
  const surface = page.locator(pad);
  await surface.scrollIntoViewIfNeeded();
  const objects = surface.locator("xpath=..");
  if (pad.startsWith("#queue-")) {
    await objects.locator('[data-enclose-object="'+last+'"]').scrollIntoViewIfNeeded();
  }
  const first = await objects.locator('[data-enclose-object="'+targetIndex+'"]').boundingBox();
  const end = await objects.locator('[data-enclose-object="'+last+'"]').boundingBox();
  let left = first.x+3, right = end.x+end.width-3, top = first.y+3;
  const bottom = end.y+end.height-3;
  if (pad === "#early-tens-enclosure" && last === 9) {
    // Start outside the paper and return to that margin, with room for a finger.
    const paper = await objects.boundingBox(), field = await surface.boundingBox();
    assert.ok(first.x - field.x >= 30 && first.y - field.y >= 28);
    assert.ok(field.x + field.width - end.x - end.width >= 30);
    left = paper.x - 5;
    right = paper.x + paper.width + 5;
    top = paper.y - 5;
  }
  const points = [[left,top],[right,top],[right,bottom],[left,bottom]];
  if (closed) points.push([left,top]);
  if (touch || pen) {
    const session = await page.context().newCDPSession(page);
    try {
      if (touch) {
        for (const [i,[x,y]] of points.entries()) await session.send("Input.dispatchTouchEvent", {
          type:i ? "touchMove" : "touchStart",touchPoints:[{x,y}],
        });
        await session.send("Input.dispatchTouchEvent",{type:cancel ? "touchCancel" : "touchEnd",touchPoints:[]});
      } else {
        for (const [i,[x,y]] of points.entries()) await session.send("Input.dispatchMouseEvent",{
          type:i ? "mouseMoved" : "mousePressed",x,y,button:"left",buttons:1,pointerType:"pen",clickCount:1,
        });
        await session.send("Input.dispatchMouseEvent",{type:"mouseReleased",x:left,y:top,button:"left",pointerType:"pen",clickCount:1});
      }
    } finally { await session.detach(); }
  } else {
    await page.mouse.move(...points[0]);
    await page.mouse.down();
    for (const [x,y] of points.slice(1)) await page.mouse.move(x,y,{steps:2});
    await page.mouse.up();
  }
}

async function verifyClassification(page, activate, touch) {
  const act = selector => activate(page.locator(selector));
  const groupStages = await page.evaluate(() => GroupData.stages);
  for (const [index,{kind,rows}] of groupStages.entries()) {
    if (!index) continue;
    const route = "group/"+(index+1);
    await go(page, route);
    assert.ok(await page.locator(kind === "parts" ? ".group-mark-example" : ".group-starter").isVisible(), route);
    if (kind !== "parts") {
      await act("#group-demo");
      await act("#group-demo");
    }
    if (kind === "count") {
      assert.match(await page.locator(".group-starter").innerText(), /はなは 2こ/);
      await page.reload();
      assert.match(await page.locator(".group-starter").innerText(), /はなは 2こ/);
    }
    for (const [question,row] of rows.entries()) {
      if (question) assert.equal(await page.locator(".group-starter").count(),0,route);
      if (kind === "sort") {
        for (const [i,bin] of [...row].entries()) {
          await act("#group-pick-"+i);
          await act("#group-bin-"+bin);
        }
      }
      if (kind === "count") for (let i=0;i<row;i++) await act("#group-pick-"+i);
      if (kind === "parts") {
        if (!question) {
          await drawAround(page,0,{touch,closed:false});
          assert.match(await page.locator("#group-feedback").innerText(),/わが とじて いない.*はじめの ところに もどろう/);
          if (touch) {
            await drawAround(page,0,{touch,cancel:true});
            assert.equal(await page.locator(".group-enclosure-pad .group-selected").count(),0);
          }
          await drawAround(page,0,{touch,pen:!touch});
          assert.equal(await page.locator(".group-enclosure-pad .group-selected").count(),1);
          await page.reload();
          assert.equal(await page.locator(".group-enclosure-pad .group-selected").count(),1);
          await act("#group-undo");
          assert.equal(await page.locator(".group-enclosure-pad .group-selected").count(),0);
          await page.locator("#group-enclosure-mode").press("Enter");
          await act("#group-pick-0");
          await act("#group-undo");
          await page.locator("#group-enclosure-mode").press("Enter");
        }
        assert.equal(await page.locator(".group-mark-example").count(),question ? 0 : 1);
        for (let i=0;i<row[1];i++) await drawAround(page,i,{touch});
        assert.equal(await page.locator(".group-enclosure-pad .group-selected").count(),row[1]);
      }
      if (kind === "compare") {
        for (let i=0;i<Math.min(...row.slice(0,2));i++) {
          await act("#group-left-"+i);
          await act("#group-right-"+i);
        }
      }
      if (kind !== "order") await act("#group-check");
      if (kind !== "order") {
        await page.waitForFunction(index=>JSON.parse(LessonRuns.storage.getItem("sansu-hitotsuzutsu-group-v1"))[index].phase===1,index);
        const state = await page.evaluate(index=>JSON.parse(LessonRuns.storage.getItem("sansu-hitotsuzutsu-group-v1"))[index],index);
        assert.equal(state.phase,1,route+" question "+(question+1)+": "+JSON.stringify(state));
      }
      const answers = await page.evaluate(({kind,row}) => Array.from({length:GroupData.phases(kind)-(kind==="order"?0:1)},
        (_,i)=>GroupData.answer(kind,row,kind==="order"?0:i+1)),{kind,row});
      for (const answer of answers) {
        if (kind === "compare") await act("#group-relation-"+(1-answer));
        else await page.locator("#group-number-input").fill(String(answer));
        await act("#group-check");
      }
      await act("#group-next");
    }
    assert.match(await page.locator(".group-lesson").innerText(),new RegExp("じぶんで "+(rows.length-1)+"もん.*てだすけあり 1もん"));
  }
  for (const index of [0,1,2,3]) {
    await go(page,"sort/"+(index+1));
    const rows = await page.evaluate(index=>SortData.stages[index].rows,index);
    const showModel = async () => {
      assert.ok(await page.locator(".sort-starter").isVisible());
      await act("#sort-demo");
    };
    if (index !== 3) await showModel();
    if (index === 1) {
      assert.match(await page.locator(".sort-starter").innerText(), /1まい うつした/);
      await page.reload();
      assert.match(await page.locator(".sort-starter").innerText(), /1まい うつした/);
    }
    for (const [question,row] of rows.entries()) {
      if (question) assert.equal(await page.locator(".sort-starter").count(),0);
      if (index !== 1) {
        const starts = [0,5,10];
        for (const [card,kind] of row.cards.entries()) {
          await act("#sort-card-"+card);
          if (index === 0) {
            assert.match(await page.locator("[data-action-cue]").innerText(),/れつの ボタン/);
            await act("#sort-lane-"+kind);
          } else await act("#sort-spot-"+starts[kind]++);
        }
      } else {
        const spots = await page.evaluate(row=>SortData.initial(row),row);
        for (const kind of row.kinds.keys()) {
          const left = kind*5;
          const end = left+row.cards.filter(card=>card===kind).length;
          for (let to=left;to<end;to++) {
            if (spots.includes(to)) continue;
            const card = spots.findIndex((spot,i)=>row.cards[i]===kind && spot>=end);
            assert.ok(card>=0);
            await act("#sort-spot-"+spots[card]);
            await act("#sort-spot-"+to);
            spots[card]=to;
          }
        }
      }
      await act("#sort-check");
      for (const kind of row.kinds.keys()) {
        await page.locator("#sort-count-"+kind).fill(String(row.cards.filter(card=>card===kind).length));
      }
      await act("#sort-check");
      if (index === 3) {
        if (!question) {
          await showModel();
          assert.equal(await page.locator(".sort-example-extra").count(),1);
        } else assert.equal(await page.locator(".sort-starter").count(),0);
        const sizes = row.kinds.map((_,kind)=>row.cards.filter(card=>card===kind).length);
        for (const kind of row.kinds.keys()) {
          for(let i=sizes[1-kind];i<sizes[kind];i++) await act("#sort-spot-"+(kind*5+i));
        }
        await act("#sort-check");
        await act("#sort-choice-"+(1+Math.sign(sizes[0]-sizes[1])));
        await act("#sort-check");
      }
      await act("#sort-next");
    }
    assert.match(await page.locator(".sort-lesson").innerText(),/じぶんで 2もん.*てだすけあり 1もん/);
  }
}

async function verifyTenLoop(page, activate, touch) {
  await go(page,"early-tens/1");
  assert.match(await page.locator(".early-tens-draw-model").innerText(),/5こと 5こ/);
  const pad = "#early-tens-enclosure";
  const marked = page.locator('[data-enclose-object][aria-pressed="true"]');
  await drawAround(page,0,{touch,pad,last:9,closed:false});
  assert.equal(await marked.count(),0);
  await drawAround(page,0,{touch,pad,last:4});
  assert.equal(await marked.count(),5);
  await activate(page.locator("#early-tens-check"));
  assert.match(await page.locator("#early-tens-feedback").innerText(),/たりない|10こ/);
  await drawAround(page,0,{touch,pad,last:9});
  assert.equal(await marked.count(),10);
  await page.reload();
  assert.equal(await marked.count(),10);
  await activate(page.locator("#early-tens-undoLoop"));
  assert.equal(await marked.count(),5);
  await drawAround(page,0,{touch,pad,last:9});
  await activate(page.locator("#early-tens-check"));
  assert.equal(await page.locator(".early-tens-ring .early-tens-token").count(),10);
  await activate(page.locator("#early-tens-check"));
  await page.locator("#early-tens-value-0").fill("12");
  await activate(page.locator("#early-tens-check"));
  await activate(page.locator("#early-tens-next"));
  assert.equal(await page.locator(".early-tens-draw-model").count(),0);
  await activate(page.locator("#early-tens-mode"));
  assert.ok(await page.locator("#early-tens-mark-0").isVisible());
}

async function verifyQueueLoops(page,activate,touch) {
  const act = selector => activate(page.locator(selector));
  await go(page,"queue/3");
  if (await page.locator("#queue-try").isVisible()) {
    await act("#queue-try");
    await act("#queue-begin");
  }
  const steps = await page.evaluate(()=>QueueData.problem(QueueData.stages[2],0).phases);
  for (const id of steps[0].targets) await act("#queue-tile-"+id);
  await act("#queue-check");
  assert.match(await page.locator(".queue-draw-model").innerText(),/べつべつ/);
  const upper = "#queue-enclosure-0", lower = "#queue-enclosure-1";
  const selected = page.locator(".queue-enclosed");
  await drawAround(page,0,{touch,pad:upper,last:2,closed:false});
  assert.equal(await selected.count(),0);
  await drawAround(page,0,{touch,pad:upper,last:2});
  assert.equal(await selected.count(),3);
  await act("#queue-check");
  assert.match(await page.locator("#queue-feedback").innerText(),/まだ ある/);
  await drawAround(page,20,{touch,pad:lower,last:23});
  assert.equal(await selected.count(),7);
  await page.reload();
  assert.equal(await selected.count(),7);
  await act("#queue-undo");
  assert.equal(await selected.count(),3);
  await drawAround(page,20,{touch,pad:lower,last:23});
  await drawAround(page,24,{touch,pad:lower,last:27});
  assert.equal(await selected.count(),11);
  await act("#queue-check");
  await page.locator("#queue-option-0").waitFor();
  assert.match(await page.locator(".queue-count").innerText(),/ぜんぶ 11/);
  await go(page,"queue/2");
  if (await page.locator("#queue-try").isVisible()) {
    await act("#queue-try");
    await act("#queue-begin");
  }
  const line = await page.evaluate(()=>QueueData.problem(QueueData.stages[1],0).phases);
  for (const step of line.slice(0,2)) {
    await act("#queue-tile-"+step.targets[0]);
    await act("#queue-check");
  }
  await page.locator("#queue-enclose-mode").press("Enter");
  assert.ok(await page.locator("#queue-tile-"+line[2].targets[0]).isVisible());
}

async function verifyClockModels(page,activate) {
  const act = selector => activate(page.locator(selector));
  for (const [step,exampleHour] of [[1,4],[2,1]]) {
    await go(page,"half/"+step);
    const model = page.locator(".hc-hand-model");
    assert.equal(await model.locator("svg").count(),2);
    assert.match(await model.innerText(),new RegExp(exampleHour+"じはん"));
    const rows = await page.evaluate(step=>HalfClockData.stages[step-1].rows,step);
    for (const [question,[hour,minutes]] of rows.entries()) {
      if (question) assert.equal(await model.count(),0);
      if (step===1 && minutes) await act("#hc-align-between");
      await act("#hc-position-"+(step===1 ? hour : minutes ? 6 : 12));
      await act("#hc-check");
      assert.equal(await model.count(),0);
      await act("#hc-next");
    }
    assert.match(await page.locator(".complete").innerText(),/てがかりで できた 3もん/);
  }
  await go(page,"half/5");
  assert.equal(await page.locator(".hc-hand-model").count(),0);
}

async function verifyOrdinalRange(page,activate,touch) {
  await go(page,"ordinal/5");
  const act = selector=>activate(page.locator(selector));
  const q = await page.evaluate(()=>OrdinalData.stages[4].rows[0]);
  const first = await page.evaluate(q=>OrdinalData.fromStart(q,0),q);
  const end = await page.evaluate(q=>OrdinalData.fromStart(q,q.rank-1),q);
  const pad = "#ordinal-enclosure";
  assert.equal(await page.locator(pad).count(),0);
  assert.match(await page.locator(".ordinal-count-model").innerText(),/2ばんめ[\s\S]*2人/);
  await act("#ordinal-begin");
  await act("#ordinal-start-"+first);
  await act("#ordinal-check");
  assert.equal(await page.locator(".ordinal-count-model").count(),0);
  await act("#ordinal-point");
  await act("#ordinal-check");
  await act("#ordinal-piece-"+end);
  await act("#ordinal-check");
  await act("#ordinal-range");
  await act("#ordinal-check");
  await drawAround(page,0,{pad,touch,closed:false,last:2});
  assert.match(await page.locator("#ordinal-feedback").innerText(),/わを とじよう/);
  await drawAround(page,1,{pad,touch,last:2});
  await act("#ordinal-check");
  assert.match(await page.locator("#ordinal-feedback").innerText(),/はしに いる/);
  await drawAround(page,0,{pad,touch});
  assert.equal(await page.locator(".ordinal-enclosed").count(),3);
  await act("#ordinal-undo");
  assert.equal(await page.locator('[data-enclose-object="0"].ordinal-enclosed').count(),0);
  await drawAround(page,0,{pad,touch});
  await page.reload();
  assert.equal(await page.locator(".ordinal-enclosed").count(),3);
  await act("#ordinal-undo");
  assert.equal(await page.locator('[data-enclose-object="0"].ordinal-enclosed').count(),0);
  await drawAround(page,0,{pad,touch});
  await act("#ordinal-check");
  assert.equal(await page.locator(".ordinal-compare .ordinal-outline").count(),1);
  await act("#ordinal-next");
  assert.equal(await page.locator(".ordinal-count-model").count(),0);
}

async function verifyActionPrompts(page,activate) {
  const act = selector=>activate(page.locator(selector));
  await go(page,"combine/1");
  assert.ok(await page.locator(".combine-starter").isVisible());
  await act("#combine-demo");
  await act("#combine-demo");
  assert.match(await page.locator(".combine-starter").innerText(),/2 ＋ 2 ＝ 4/);
  await act("#combine-group-0");
  await act("#combine-group-1");
  await act("#combine-check");
  assert.equal(await page.locator(".combine-starter").count(),0);
  for (const id of [0,1]) {
    await act("#combine-group-"+id);
    await act("#combine-tray");
  }
  await act("#combine-check");
  assert.equal(await page.locator("#combine-tray").innerText(),"ぜんぶを えらぶ");
  await act("#combine-tray");
  await act("#combine-check");
  await page.locator("#combine-total").fill("7");
  await act("#combine-check");
  await act("#combine-next");
  assert.equal(await page.locator(".combine-starter").count(),0);

  await go(page,"carry/1");
  await act("#carry-try");
  await act("#carry-begin");
  await act("#carry-choice-2");
  await act("#carry-check");
  await act("#carry-piece-0");
  await act("#carry-piece-1");
  await act("#carry-check");
  assert.match(await page.locator(".carry-ring-example").innerText(),/9こに 1こ/);
  assert.match(await page.locator("#carry-check").innerText(),/10を ひとまとまりに/);
  await act("#carry-check");
  assert.equal(await page.locator(".carry-board .carry-frame[data-ring] .unit-glyph").count(),10);
  await act("#carry-piece-2");
  await act("#carry-check");
  await page.locator("#carry-value").fill("11");
  await act("#carry-check");
  await act("#carry-next");
  assert.equal(await page.locator(".carry-ring-example").count(),0);

  await go(page,"capacity/2");
  for (const i of [0,1]) {
    await act("#capacity-source-"+i);
    await act("#capacity-target-"+i);
  }
  await act("#capacity-check");
  await act("#capacity-cup-0-0");
  await act("#capacity-cup-1-0");
  await act("#capacity-check");
  assert.match(await page.locator(".capacity-mark-example").innerText(),/1ぱいに しるし/);
  await act("#capacity-cup-1-1");
  await act("#capacity-check");
  assert.match(await page.locator("#capacity-feedback").innerText(),/ばんごうが ない/);
  await act("#capacity-cup-1-2");
  await act("#capacity-check");
  await act("#capacity-choice-1");
  await act("#capacity-check");
  await act("#capacity-choice-minus");
  await act("#capacity-check");
  await page.locator("#capacity-value").fill("2");
  await act("#capacity-check");
  await act("#capacity-next");
  assert.equal(await page.locator(".capacity-mark-example").count(),0);
}

async function verifyRemainModels(page,activate) {
  const act = selector=>activate(page.locator(selector));
  const stages = await page.evaluate(()=>RemainData.stages);
  for (const [index,stage] of stages.entries()) {
    await go(page,"remain/"+(index+1));
    for (const [question,[start,taken]] of stage.rows.entries()) {
      assert.equal(await page.locator(".remain-starter").count(),!stage.solo && question===0 ? 1 : 0);
      if (stage.phases.includes("take")) {
        assert.equal(await page.locator(".remain-board [data-piece] .remain-object").count(),start);
        for (let i=0;i<taken;i++) await act("#remain-piece-"+i);
        await act("#remain-check");
        assert.equal(await page.locator(".remain-board [data-gone]").count(),taken);
        if (!index && !question) {
          await act("#remain-piece-0");
          await act("#remain-check");
          assert.match(await page.locator("#remain-status").innerText(),/×は とった/);
          await act("#remain-piece-0");
          await page.reload();
          assert.equal(await page.locator(".remain-board [data-gone]").count(),taken);
        }
        for (let i=taken;i<start;i++) await act("#remain-piece-"+i);
        await act("#remain-check");
      }
      const answer = index===0 ? String(start-taken) : start+"-"+taken+"="+(start-taken);
      await page.locator("#remain-value").fill(answer);
      await act("#remain-check");
      await act("#remain-next");
    }
    const results = await page.evaluate(i=>JSON.parse(LessonRuns.storage.getItem("sansu-hitotsuzutsu-remain-v1"))[i].results,index);
    assert.ok(results.slice(1).every(row=>row.every(level=>level===0)));
    assert.equal(results[0].some(level=>level>0),!stage.solo);
  }
}

async function verifyThreeModels(page,activate) {
  const act = selector=>activate(page.locator(selector));
  const stages = await page.evaluate(()=>ThreeData.stages);
  for (const [index,stage] of stages.entries()) {
    await go(page,"three/"+(index+1));
    for (const [question,q] of stage.rows.entries()) {
      assert.equal(await page.locator(".three-starter").count(),stage.guided && question===0 ? 1 : 0);
      const move = async delta => {
        const source = page.getByRole("group",{name:delta<0 ? "じぶんの はこ" : "となりの はこ",exact:true});
        assert.match(await page.locator("#three-prompt").innerText(),delta<0 ? /じぶんの はこ/ : /となりの はこ/);
        for(let i=0;i<Math.abs(delta);i++) await activate(source.locator(".three-card").first());
        await act("#three-check");
      };
      const write = async value => {
        await page.locator("#three-value").fill(String(value));
        await act("#three-check");
      };
      if (stage.guided) {
        for (const id of [0,1,2]) await act("#three-trace-"+id);
        await act("#three-check");
        await move(q.first);
      }
      await write(q.start+q.first);
      await act(q.second < 0 ? "#three-minus" : "#three-plus");
      await act("#three-check");
      if (stage.guided) await move(q.second);
      await write(q.start+q.first+q.second);
      await act("#three-next");
    }
    const outcomes = await page.evaluate(index=>JSON.parse(LessonRuns.storage.getItem("sansu-hitotsuzutsu-three-v1"))[index].outcomes,index);
    assert.equal(outcomes[0].some(level=>level>0),stage.guided);
    assert.ok(outcomes.slice(1).every(phases=>phases.every(level=>level===0)));
  }
}

async function verifyWrittenChoice(page,activate) {
  const act = selector=>activate(page.locator(selector));
  await go(page,"written-multiply/6");
  assert.match(await page.locator("#wm-prompt").innerText(),/位を えらぼう/);
  await act("#wm-place-0");
  assert.ok(await page.locator("#wm-value").isVisible());
  await go(page,"written-multiply/3");
  await page.locator("#wm-value").fill("18");
  await page.locator("#wm-value").press("Enter");
  assert.match(await page.locator("#wm-prompt").innerText(),/まとめる 位を えらぼう/);
  await act("#wm-bundle-0");
  assert.match(await page.locator("#wm-prompt").innerText(),/どの 位へ うつしますか/);
  await act("#wm-bundle-1");
  assert.ok(await page.locator("#wm-value").isVisible());
}

async function verifyShapeModels(page,activate) {
  const act = selector=>activate(page.locator(selector));
  const stages = await page.evaluate(()=>ShapeData.stages);
  for (const [index,stage] of stages.entries()) {
    await go(page,"shape/"+(index+1));
    assert.ok(await page.locator(".shape-starter").isVisible());
    await act("#shape-model");
    const stepText = await page.locator(".shape-starter [role=status]").innerText();
    await page.reload();
    assert.equal(await page.locator(".shape-starter [role=status]").innerText(),stepText);
    await act("#shape-model");
    for (const [question,row] of stage.rows.entries()) {
      if (question) assert.equal(await page.locator(".shape-starter").count(),0);
      if (stage.kind === "take") {
        for (const tile of row.keys()) await act("#shape-take-"+tile);
      } else if (stage.kind === "turn" || stage.kind === "build") {
        let orientation = 0;
        for (const [cell,turn] of row) {
          while (orientation!==turn) {
            await act("#shape-rotate");
            orientation = (orientation+1)%4;
          }
          await act("#shape-put-"+cell);
        }
      } else {
        for (const [a,b] of row) {
          await act("#shape-dot-"+a);
          await act("#shape-dot-"+b);
        }
      }
      await act("#shape-check");
      if (stage.kind === "take" || stage.kind === "sticks") {
        await act("#shape-count-"+row.length);
        await act("#shape-check");
      }
      await act("#shape-next");
    }
    assert.match(await page.locator(".shape").innerText(),/じぶんで 2もん.*てだすけあり 1もん/);
  }
}

async function verifyNewIntroductions(page, activate) {
  const act = selector => activate(page.locator(selector));
  const read = selector => page.locator(selector).innerText();
  const count = selector => page.locator(selector).count();
  await go(page,"numbers/1");
  await act("#np-model");
  await page.reload();
  assert.equal(await count("#np-content .ten"),1);
  assert.equal(await count("#np-content .loose .dot"),2);
  await act("#np-begin");
  assert.equal(await count("#np-content .early-tens-token"),17);
  await go(page,"numbers/3");
  await act("#np-model");
  assert.deepEqual(await page.locator(".np-places strong").allTextContents(),["1","2"]);
  await act("#np-begin");
  assert.equal(await page.locator("#np-digit-0").inputValue(),"");

  await go(page,"borrow/1");
  await act("#borrow-try-open");
  for (let step=1; step<=3; step++) {
    await act("#borrow-try-remove");
    assert.equal(await count("[data-cut]"),step);
  }
  assert.match(await read(".borrow-lesson"),/もとの ばら 2こ[\s\S]*7 ＋ 2 ＝ 9/);
  await act("#borrow-begin");
  assert.equal(await count("#borrow-bundle"),1);

  for (const step of [1,2,3]) {
    await go(page,"solid/"+step);
    await act("#solid-model");
    assert.equal(await count(".solid-target svg"),2);
    await act("#solid-begin");
    assert.equal(await count(".solid-target svg"),1);
  }
  const tenModels = [["early-tens/5",/13 ＋ 1 ＝ 14/],["early-tens/6",/13 − 1 ＝ 12/],
    ["make-ten/1",/9 ＋ 1 ＝ 10/],["take-ten/1",/10 − 1 ＝ 9/]];
  for (const [route,equation] of tenModels) {
    await go(page,route);
    await act("#early-tens-try");
    assert.match(await read(".early-tens-equation"),equation);
    await act("#early-tens-begin");
    assert.equal(await count("#early-tens-begin"),0);
  }
  await go(page,"ten-bridge/1");
  await act("#borrow-try-take");
  await act("#borrow-try-carry");
  assert.match(await read(".borrow-lesson"),/のこった 2こ/);
  await act("#borrow-begin");

  await go(page,"review-one/1");
  await act('summary:text-is("れんしゅうの みほん")');
  assert.ok(await page.locator(".review-mix-measure").isVisible());
  await act(".review-mix-start");
  await page.locator("#review-mix-prompt").waitFor();
  assert.equal(await count(".review-one-area"),0);
  for (const [route,selector] of [["numbers/11","#np-model"],["solid/4","#solid-model"],
    ["early-tens/7",".early-tens-pieces"],["borrow/4",".borrow-model"],["make-ten/2",".make-ten-frame"],
    ["take-ten/2",".take-ten-frame"],["ten-bridge/2",".carry-frame"]]) {
    await go(page,route);
    assert.equal(await count(selector),0,route);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,route);
  }
}

async function audit() {
  const browser = await chromium.launch({channel:"chrome"});
  try {
    const results = [];
    for (const width of [320, 1024]) {
      const touch = width === 320;
      const context = await browser.newContext({viewport:{width,height:800},hasTouch:touch,isMobile:touch});
      try {
        const page = await context.newPage();
        const errors = [];
        page.on("pageerror", error => errors.push(error.message));
        const activate = control => touch ? control.tap() : control.press("Enter");
        await page.goto(root + "#grade/1");
        await page.locator("#contents-grade").waitFor();
        const routes = await page.evaluate(() => SansuDbLinks.exerciseSteps
          .filter(([route]) => SansuContents.gradeOf(route.split("/")[0]) === 1).map(([id,title]) => ({id,title})));
        assert.equal(routes.length, 117);
        if (process.argv.includes("--ten-only")) {
          await verifyTenLoop(page, activate, touch);
          assert.deepEqual(errors, []);
          console.log(width+"px: early-tens drawing margin, correction, resume and transfer");
          continue;
        }
        for (const {id, title} of routes) {
          await go(page, id);
          assert.ok(await page.locator("#stage-title").innerText(), id);
          if (representatives.includes(id)) await capture(page, id, width);
          const row = await page.locator("#app").evaluate((app,{id,title,width}) => {
            const visible = element => element.getClientRects().length > 0;
            const controls = [...app.querySelectorAll('button,input,select,textarea,[role="button"]')].filter(visible);
            return {id,title,width,titleShown:app.querySelector("#stage-title")?.textContent?.trim(),
              prompt:app.innerText.trim().split("\n").map(text=>text.trim()).filter(Boolean).slice(0,22).join(" / "),
              diagrams:[...app.querySelectorAll("svg,canvas,[role=img]")].filter(visible).length,
              operations:controls.map(element=>(element.getAttribute("aria-label")||element.textContent||element.id||element.tagName).trim()).slice(0,22),
              overflow:document.documentElement.scrollWidth>width};
          },{id,title,width});
          assert.equal(row.overflow, false, id);
          const hint = page.getByRole("button",{name:/^(ヒント|ひんと|ヒントを みる)$/}).first();
          if (await hint.isVisible() && await hint.isEnabled()) {
            await activate(hint);
            row.hintText = await page.locator("#app").innerText();
            assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, id + " hint");
          }
          results.push(row);
        }
        await page.goto(root + "#review-one/1");
        await page.getByRole("heading",{name:"1年生の まとめ"}).first().waitFor();
        await capture(page, "review-one/1", width);
        const ids = await page.evaluate(() => GradeOneReview.skills.map(([id]) => id));
        assert.equal(ids.length, 22);
        for (const id of ids) {
          await page.goto(root + "#review-one/" + id);
          await page.locator('#app a[href*="?review="]').first().waitFor();
        }
        await page.goto(root + "#review-one/mix");
        await page.locator("#app button").first().waitFor();
        assert.deepEqual(errors, []);
        console.log(width+"px: "+routes.length+" stage routes, "+
          results.filter(row=>row.width===width&&row.hintText).length+" hint buttons, 22 review entries, mixed review");
      } finally {
        await context.close();
      }
      const interactionContext = await browser.newContext({viewport:{width,height:800},hasTouch:touch,isMobile:touch});
      try {
        const page = await interactionContext.newPage();
        await page.goto(root + "#grade/1");
        await page.locator("#contents-grade").waitFor();
        await verifyChanges(page, control => touch ? control.tap() : control.press("Enter"));
        await verifyClassification(page, control => touch ? control.tap() : control.press("Enter"),touch);
        await verifyTenLoop(page,control=>touch ? control.tap() : control.press("Enter"),touch);
        await verifyQueueLoops(page,control=>touch ? control.tap() : control.press("Enter"),touch);
        await verifyClockModels(page,control=>touch ? control.tap() : control.press("Enter"));
        await verifyOrdinalRange(page,control=>touch ? control.tap() : control.press("Enter"),touch);
        await verifyActionPrompts(page,control=>touch ? control.tap() : control.press("Enter"));
        await verifyRemainModels(page,control=>touch ? control.tap() : control.press("Enter"));
        await verifyThreeModels(page,control=>touch ? control.tap() : control.press("Enter"));
        await verifyWrittenChoice(page,control=>touch ? control.tap() : control.press("Enter"));
        await verifyShapeModels(page,control=>touch ? control.tap() : control.press("Enter"));
        await verifyNewIntroductions(page,control=>touch ? control.tap() : control.press("Enter"));
        console.log(width+"px: 37 interaction regressions, 12 changed G1 stages, 7 self-check routes");
      } finally {
        await interactionContext.close();
      }
    }
    if (process.env.QA_AUDIT_FILE) fs.writeFileSync(process.env.QA_AUDIT_FILE, JSON.stringify(results,null,2));
  } finally {
    await browser.close();
  }
}

audit().catch(error=>{console.error(error);process.exitCode=1;});
