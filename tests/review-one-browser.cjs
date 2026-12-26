"use strict";

const assert = require("node:assert/strict");
const { skills, mixedSets } = require("../review-one.js");
const { bridge, parts } = require("../borrow-data.js");

module.exports = async ({ click, hash, send, wait, evalIn, dimensions, noOverflow, focus, enter, touch, text, shot }) => {
  const card = "#review-one/bridge";
  const returnLink = "#review-one-return a";
  const submit = async value => {
    await focus("#borrow-value");
    await evalIn('document.querySelector("#borrow-value").select()');
    await send("Input.insertText", { text: String(value) });
    await enter();
  };
  const keyboardLink = async selector => {
    await focus(selector);
    await enter();
  };
  await dimensions(320, 720, true);
  await hash("#grade/1", '[data-unit="review-one"]');
  await touch('[data-unit="review-one"]');
  await wait('location.hash === "#review-one" && !!document.querySelector(".review-one-area")');
  assert.equal(await text("#stage-title"), "1年生の まとめ");
  assert.equal(await evalIn('document.querySelectorAll(".review-one-area").length'), 4);
  assert.ok(await noOverflow());
  await shot("review-one-menu-320");

  await touch(".review-mix-start");
  await wait('location.hash === "#review-one/mix" && !!document.querySelector("#review-mix-choice-0")');
  assert.ok(await evalIn('document.querySelector("#review-mix-check").disabled'));
  assert.ok(await noOverflow());
  assert.equal(await evalIn('document.querySelectorAll(".review-mix-options button").length'),3);
  assert.ok(await evalIn('[...document.querySelectorAll(".review-mix-options button")].every(e=>e.offsetWidth>=44&&e.offsetHeight>=44)'));
  await touch("#review-mix-choice-0");
  await touch("#review-mix-check");
  assert.match(await text("#review-mix-status"), /もういちど/);
  await touch("#review-mix-hint");
  assert.ok(await evalIn('!!document.querySelector(".review-mix-count.is-guided")'));
  assert.equal(await evalIn("document.activeElement.id"),"review-mix-help");
  await touch('.review-one a[href*="review=mix"]');
  await wait('location.hash === "#group/1" && !document.querySelector("#review-one-return").hidden');
  await keyboardLink(returnLink);
  await wait('location.hash === "#review-one/mix" && !!document.querySelector("#review-mix-help")');
  assert.equal(await evalIn('document.querySelector("#review-mix-choice-0").ariaPressed'),"true");
  await send("Page.reload");
  await wait('!!document.querySelector("#review-mix-help")');
  await touch("#review-mix-hint");
  assert.ok(await evalIn('!document.querySelector(".review-mix-count.is-guided")'));
  for (const [set,items] of mixedSets.entries()) {
    for (const item of items) {
      assert.ok(await noOverflow());
      await keyboardLink("#review-mix-choice-"+item.options.indexOf(item.answer));
      await keyboardLink("#review-mix-check");
      assert.match(await text("#review-mix-status"),/できた/);
      await keyboardLink("#review-mix-next");
    }
    assert.match(await text(".review-one"), new RegExp("ひとりで できた："+(set ? 3 : 2)+" / 3"));
    if (set === 0) {
      await send("Page.reload");
      await wait('!!document.querySelector("#review-mix-another")');
      assert.match(await text(".review-one"), /ひとりで できた：2 \/ 3/);
    }
    if(set+1 < mixedSets.length){
      await touch("#review-mix-another");
      assert.ok(await evalIn('!document.querySelector("#review-mix-help")'));
      if(set===0) assert.match(await text(".review-mix-formula"),/ ＋ /);
    }
  }
  assert.ok(await evalIn('!document.querySelector("#review-mix-another")&&!!document.querySelector("#review-mix-restart")'));

  for (const [id, area, name, check, ...practice] of skills) {
    await hash("#review-one/"+id, ".review-one-link");
    assert.equal(await text("#stage-title"), name, area);
    const links = await evalIn('[...document.querySelectorAll(".review-one-link, .review-one-practice a")].map(a => [a.hash.slice(1), new URL(a.href).searchParams.get("review"), a.offsetHeight])');
    assert.deepEqual(links.map(row => row.slice(0, 2)), [check, ...practice].map(route => [route, id]));
    assert.ok(links.every(([, , height]) => height >= 44));
    assert.ok(await noOverflow());
  }

  await hash("#review-one", ".review-one-area");
  await touch('.review-one-area:has(a[href="'+card+'"]) summary');
  await touch('a[href="'+card+'"]');
  await wait('!!document.querySelector(".review-one-link") && location.hash === "'+card+'"');
  await touch(".review-one-link");
  await wait('location.hash === "#ten-bridge/2" && !!document.querySelector("#borrow-value")');
  assert.ok(await evalIn('!document.querySelector("#review-one-return").hidden'));
  assert.ok(await evalIn('!document.querySelector("#borrow-help, .carry-board")'));
  const q = parts(bridge.stages[1].rows[0]);
  await submit(10);
  assert.match(await text("#borrow-status"), /もういちど/);
  await keyboardLink(returnLink);
  await wait('location.hash === "'+card+'" && !!document.querySelector(".review-one-practice a")');
  assert.ok(await evalIn('!new URLSearchParams(location.search).has("review")'));
  await shot("review-one-card-320");

  await dimensions(390, 844, true);
  await touch(".review-one-practice a");
  await wait('location.hash === "#ten-bridge/1" && !!document.querySelector("#borrow-try-take")');
  await touch("#borrow-try-take");
  await touch("#borrow-try-carry");
  await touch("#borrow-begin");
  await touch("#borrow-hint");
  for (let i = 0; i < 3; i++) await keyboardLink("#borrow-more");
  assert.match(await text("#borrow-help"), /14 − 9/);
  assert.ok(await noOverflow());

  await dimensions(1024, 768, true);
  await keyboardLink(returnLink);
  await wait('location.hash === "'+card+'" && !!document.querySelector(".review-one-link")');
  await keyboardLink(".review-one-link");
  await wait('location.hash === "#ten-bridge/2" && !!document.querySelector("#borrow-value")');
  assert.ok(await evalIn('!document.querySelector("#borrow-help, .carry-board")'));
  await submit(String.fromCharCode(0xff10 + q.rest));
  assert.match(await text(".borrow-equation-line"), new RegExp("＝ "+q.rest+"$"));
  assert.ok(await noOverflow());
  await shot("review-one-recheck-1024");
  console.log("Grade 1 review: 22 skill cards, 9 new mixed items, touch/keyboard, support return and independent recheck");
};
