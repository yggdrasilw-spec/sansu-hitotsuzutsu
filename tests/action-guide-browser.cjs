"use strict";

const assert = require("node:assert/strict");
const path = require("node:path");
const {pathToFileURL} = require("node:url");
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || "playwright");
const {stages,problem} = require("../place-data");
const base = process.env.LESSON_URL || pathToFileURL(path.join(__dirname,"../index.html")).href;
const cue = "[data-action-cue]";
const shot = (page,name) => process.env.QA_SHOTS && page.screenshot({path:path.join(process.env.QA_SHOTS,name+".png"),fullPage:true});

async function open(page, route, expected) {
  await page.goto(base+"#"+route,{waitUntil:"domcontentloaded"});
  const note = page.locator(cue);
  await note.waitFor();
  assert.equal(await note.getAttribute("data-action-cue"),expected,route);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),route);
  return note;
}

async function motion(page, coordinates, finish = "touchEnd") {
  const client = await page.context().newCDPSession(page);
  try {
    for (const [i,point] of coordinates.entries()) await client.send("Input.dispatchTouchEvent",{
      type:i === 0 ? "touchStart" : "touchMove",touchPoints:[point]
    });
    await client.send("Input.dispatchTouchEvent",{type:finish,touchPoints:[]});
  } finally { await client.detach(); }
}

const center = async locator => {
  const rect = await locator.boundingBox();
  assert.ok(rect);
  return {x:rect.x+rect.width/2,y:rect.y+rect.height/2};
};

async function placeFlow(page, touch) {
  await page.bringToFront();
  const route = "place/2";
  const press = id => touch ? page.locator(id).tap() : page.locator(id).press("Enter");
  const select = i => press("#place-tile-1-"+i);
  const target = page.locator("#place-to-0");
  async function advance() {
    await page.locator("#place-next").waitFor();
    await page.locator("#lesson-action-note").waitFor({state:"detached"});
    await page.locator(".place-transfer-arrival").evaluate(tile=>
      Promise.allSettled(tile.getAnimations().map(animation=>animation.finished)));
    await press("#place-next");
  }
  async function completeExample() {
    for (const instruction of ["交かんする ぶんを かこむ","となりの くらいへ うつす","れんしゅうへ"]) {
      await page.locator("#place-first-example").filter({hasText:instruction}).waitFor();
      await press("#place-first-example");
    }
    await page.locator(cue+'[data-action-cue="tap"]').waitFor();
  }
  await open(page,route,"action");
  await completeExample();
  assert.equal(await page.locator(".place-transfer-source button").count(),10);
  await shot(page,touch ? "exchange-390-initial" : "exchange-1024-initial");
  for (const i of [0,1,2]) await select(i);
  assert.equal(await page.locator(".place-transfer-source button:has(.place-tile)").count(),7);
  assert.equal(await page.locator(".place-transfer-pack .place-tile").count(),3);
  await press("#place-to-0");
  assert.match(await page.locator("#place-result").innerText(),/いま 3こ。10こ/);
  assert.equal(await page.locator(".place-transfer-arrival").count(),0);
  await press("#place-hint");
  await page.locator("#place-hint-text").waitFor();
  await select(0);
  await page.reload({waitUntil:"domcontentloaded"});
  assert.equal(await page.locator(".place-transfer-pack .place-tile").count(),2);
  for (const i of [0,3,4,5,6,7,8,9]) await select(i);
  await page.locator(cue+'[data-action-cue="move"]').waitFor();
  assert.match(await page.locator(".place-transfer-tray").innerText(),/10 \/ 10/);
  await shot(page,touch ? "exchange-390-ten-selected" : "exchange-1024-ten-selected");
  if (touch) {
    await target.scrollIntoViewIfNeeded();
    const from = await center(page.locator(".place-transfer-pack"));
    const to = await center(target);
    const mid = {x:(from.x+to.x)/2,y:(from.y+to.y)/2};
    await motion(page,[from,mid],"touchCancel");
    assert.equal(await page.locator(".place-transfer-pack .place-tile").count(),10);
    await motion(page,[from,mid,to]);
  } else await target.press("Enter");
  await page.locator("#place-next").waitFor();
  assert.equal(await page.locator(".place-transfer .p2").count(),1);
  assert.equal(await page.locator(".place-transfer .p1").count(),0);
  assert.match(await page.locator(".place-transfer + p").innerText(),/100の まま/);
  await shot(page,touch ? "exchange-390-result" : "exchange-1024-result");
  await advance();
  for (const [index] of stages[1].items.slice(1).entries()) {
    const q = problem(stages[1],index+1);
    const source = page.locator(".place-transfer-source button");
    await source.first().waitFor();
    assert.equal(await source.count(),q.before[q.from],"exchange problem "+(index+2));
    for (let i=0;i<10;i++) await select(i);
    if (index === 0 && !touch) {
      const from = await center(page.locator(".place-transfer-pack"));
      const to = await center(target);
      await page.mouse.move(from.x,from.y);
      await page.mouse.down();
      await page.mouse.move(to.x,to.y,{steps:8});
      await page.mouse.up();
    } else await press("#place-to-0");
    const after = await page.locator(".place-transfer").evaluate(board=>
      [...board.querySelectorAll(".place-cell")].map(cell=>cell.querySelectorAll(".place-tile").length));
    assert.deepEqual(after,q.after);
    assert.equal(after.reduce((sum,n,i)=>sum+n*[100,10,1][i],0),q.number);
    await advance();
  }
  await page.locator(".attempt-finish strong").waitFor();
  const again = page.locator(".attempt-finish [data-new-run]").first();
  await again.locator("svg").waitFor();
  const box = await again.locator("svg").boundingBox();
  assert.equal(Math.round(box.width),18);
  assert.ok(await again.locator("path").evaluate(path=>path.getAttribute("d").includes("M4 5v6h6")));
  const original = await page.evaluate(()=>localStorage.getItem("sansu-place-v1"));
  assert.equal(JSON.parse(original).stages[1].outcomes.length,5);
  await shot(page,touch ? "exchange-390-repeat" : "exchange-1024-repeat");
  if (touch) await again.tap(); else await again.press("Enter");
  await page.waitForURL(url=>url.searchParams.get("run")==="place/2~1");
  await completeExample();
  assert.equal(await page.locator(".place-transfer-tray strong").innerText(),"えらんだ 0 / 10");
  assert.equal(await page.evaluate(()=>localStorage.getItem("sansu-place-v1")),original);
}

(async () => {
  const browser = await chromium.launch({channel:"chrome"});
  try {
    const phone = await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
    const desk = await browser.newPage({viewport:{width:1024,height:768},reducedMotion:"reduce"});
    const errors = [];
    for (const page of [phone,desk]) {
      page.on("pageerror",error=>errors.push(error.message));
      await page.route("**/sonohoka/edu-feedback/**",request=>request.abort());
    }
    await open(phone,"half/1","choose");
    assert.equal(await phone.locator(".clock-widget [data-lesson-target]").count(),0);
    assert.equal(await phone.locator(".hc-positions [data-lesson-target=choose]").count(),12);
    await phone.locator("#hc-position-1").tap();
    await phone.locator("#hc-check").tap();
    await phone.locator("#hc-hint").tap();
    await shot(phone,"choice-clock-390-hint");
    await phone.locator("#hc-position-2").tap();
    await phone.locator("#hc-check").tap();
    await phone.locator("#hc-next").waitFor();
    await phone.locator("#hc-next").tap();

    const rectangleNote = await open(desk,"rectangle/2","action");
    assert.match(await rectangleNote.innerText(),/直角に しるし/);
    assert.equal(await desk.locator(".rect-board button").count(),0);
    await desk.locator("#rect-preview").press("Enter");
    await rectangleNote.filter({hasText:"れんしゅうへ"}).waitFor();
    assert.equal(await rectangleNote.getAttribute("data-action-cue"),"action");
    assert.equal(await desk.locator(".rect-board button").count(),0);
    await desk.locator("#rect-begin").press("Enter");
    await desk.locator("#lesson-action-note[data-action-cue=tap]").waitFor();
    const corners = desk.locator(".rect-board button[data-lesson-target=tap]");
    assert.equal(await corners.count(),4);
    await corners.first().press("Enter");
    await desk.locator("#rect-check").press("Enter");
    await desk.locator("#rect-hint").press("Enter");
    await shot(desk,"direct-corners-1024-hint");
    for (const n of [1,2,3]) await corners.nth(n).press("Enter");
    await desk.locator("#rect-check").press("Enter");
    await desk.locator("#rect-next").waitFor();
    await desk.locator("#rect-next").press("Enter");

    await phone.goto(base+"#three/1",{waitUntil:"domcontentloaded"});
    await phone.locator("#three-modelstep").tap();
    await phone.locator("#three-modelstep").tap();
    await phone.locator("#three-modelclose").tap();
    await phone.locator(cue+'[data-action-cue="trace"]').waitFor();
    assert.ok(await phone.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),"three/1");
    const points = phone.locator(".three-trace");
    await phone.locator("#three-check").tap();
    await phone.locator("#three-hint").tap();
    await phone.locator(".three-equation").scrollIntoViewIfNeeded();
    await motion(phone,await Promise.all([0,1,2].map(i=>center(points.nth(i)))));
    assert.equal(await phone.locator('.three-trace[aria-pressed="true"]').count(),3);
    await shot(phone,"trace-390");
    await phone.locator("#three-check").tap();
    await phone.locator(".three-tray").first().waitFor();

    await open(desk,"group/6","type");
    const input = desk.locator("#group-number-input");
    await input.fill("8");
    await desk.locator("#group-check").press("Enter");
    await desk.locator("#group-hint").press("Enter");
    await shot(desk,"numeric-1024-hint");
    await input.fill("3");
    await desk.locator("#group-check").press("Enter");
    await desk.locator("#group-next").waitFor();
    await desk.locator("#group-next").press("Enter");

    await placeFlow(phone,true);
    await placeFlow(desk,false);
    assert.deepEqual(errors,[]);
    console.log("Choice, direct tap, trace, numeric input and regrouping. Wrong answer, hints, redo, next and repeat. Touch, mouse and keyboard at 390/1024.");
  } finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1;});