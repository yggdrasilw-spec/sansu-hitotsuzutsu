"use strict";
const assert = require("node:assert/strict");
const { stages } = require("../kuku-data.js");

module.exports = async ({ hash, wait, evalIn, dimensions, noOverflow, focus, enter, touch, text, send, shot }) => {
  const key = async selector => { await focus(selector); await enter(); };
  const issue = async expected => assert.match(await text("#kuku-status"), expected);
  const submit = async value => {
    await focus("#kuku-value");
    await evalIn('document.querySelector("#kuku-value").select()');
    await send("Input.insertText", {text:String(value)});
    await enter();
  };
  const check = () => key("#kuku-check");
  let judgments = 0;
  await dimensions(320,720,true);
  await evalIn('location.hash = "#kuku"');
  await wait('location.hash === "#kuku" && !!document.querySelector(".kuku-menu")');
  assert.equal(await evalIn('document.querySelectorAll(".kuku-menu a").length'),9);
  assert.match(await evalIn('document.querySelector(\'a[href$="?topic=s2-kuku"]\').href'),/shogakusansu-trial/);
  assert.ok(await noOverflow());
  await shot("kuku-menu-320");
  await key('a[href="#kuku/1"]');
  await wait('!!document.querySelector("#kuku-preview")');
  await touch("#kuku-preview");
  assert.match(await text(".carry-equation"),/2 × 4 ＝ 8/);
  await send("Page.reload");
  await wait('!!document.querySelector("#kuku-begin")');
  await key("#kuku-begin");
  await wait('!!document.querySelector("#kuku-tray-0")');
  await touch("#kuku-tray-0");
  await key("#kuku-tray-1");
  await check();
  await issue(/わく 一つ/);
  await touch("#kuku-hint");
  assert.match(await text("#kuku-help"), /わく 一つ/);
  await key("#kuku-more");
  assert.match(await text("#kuku-help"), /中が 一つ分/);
  await touch("#kuku-more");
  assert.match(await text("#kuku-help"), /おしてみよう/);
  await key("#kuku-more");
  assert.match(await text("#kuku-help"), /2 × 3 ＝ 6/);
  await shot("kuku-h4-320");
  await touch("#kuku-tray-1");
  await check(); judgments++;
  assert.ok(await evalIn('!document.querySelector("#kuku-help")'));
  await touch("#kuku-tray-1");
  await check(); judgments++;
  await submit("２"); await issue(/わくの 数/);
  await submit("３"); judgments++;
  await submit(3); await issue(/わく 一つ/);
  await touch("#kuku-keys");
  await touch("#kuku-key-2");
  await key("#kuku-erase");
  await key("#kuku-erase");
  await key("#kuku-key-2");
  await check(); judgments++;
  await submit(5); await issue(/二つの 数を たした/);
  await submit(6); judgments++;
  await key("#kuku-next");
  for (const [i,stage] of stages.entries()) {
    if (i !== 0) await hash("#kuku/"+(i+1),"#kuku-prompt");
    if (i === 1 || i === 10) {
      assert.ok(await evalIn('!!document.querySelector("#kuku-preview")'));
      await touch("#kuku-preview");
      assert.match(await text(".carry-equation"),i === 1 ? /6 ＋ 3 ＝ 9/ : /20 − 16 ＝ 4/);
      await key("#kuku-begin");
    }
    assert.equal(await text("#stage-title"),stage.title);
    assert.ok(await noOverflow());
    for (const [j,p] of stage.rows.entries()) {
      if (i === 0 && j === 0) continue;
      if (i === 0) {
        await touch("#kuku-tray-0");
        await check(); judgments++;
        for (let k=1;k<p.count;k++) await key("#kuku-tray-"+k);
        await check(); judgments++;
      }
      if (i >= 1 && i <= 9) {
        if (i === 9 && j === 0) {
          await check(); await issue(/まだ 空いて/);
          await touch("#kuku-move");
          await key("#kuku-move");
          assert.equal(await evalIn('document.querySelector("#kuku-move").getAttribute("aria-pressed")'),"false");
        }
        assert.equal(await evalIn('document.querySelector(".kuku-board [data-empty]").id'),"kuku-move");
        await touch("#kuku-move");
        await check(); judgments++;
        if (i === 9 && j === 0) { await submit(9); await issue(/前の 数/); }
      }
      if (i === 10) {
        if (j === 0) {
          await key("#kuku-cell-"+(p.count+1));
          await check(); await issue(/二組/);
        }
        await touch("#kuku-cell-"+p.count);
        await check(); judgments++;
        if (j === 0) { await submit(p.size*p.count); await issue(/あとの ぜんぶ/); }
        await submit(p.size); judgments++;
      } else {
        if (stage.solo) {
          assert.equal(await evalIn('!!document.querySelector(".kuku-board, .kuku-strip, #kuku-hint")'),false);
          if (j === 0) {
            await dimensions(1024,768,true);
            await submit(p.count); await issue(/もういちど/);
          }
        }
        if (p.story) {
          await submit(p.size); judgments++;
          await submit(p.count); judgments++;
        }
        await submit(p.size*p.count); judgments++;
        if (i === 11 && j === 0) await shot("kuku-recheck-1024");
      }
      assert.ok(await noOverflow());
      await key("#kuku-next");
    }
    assert.match(await text("#kuku-prompt"),/おしまい/);
  }
  assert.equal(judgments,82);
  await dimensions(390,844,true);
  await hash("#kuku/10","#kuku-restart");
  await key("#kuku-restart");
  await wait('typeof LessonRuns !== "undefined" && LessonRuns.ordinal > 0 && !!document.querySelector("#kuku-move")');
  assert.ok(await evalIn('!document.querySelector("#kuku-preview")'));
  assert.equal(await evalIn('JSON.parse(localStorage.getItem("sansu-hitotsuzutsu-kuku-v1"))[9].results.length'),3);
  await touch("#kuku-move");
  await send("Page.reload");
  await wait('document.readyState === "complete" && !!document.querySelector("#kuku-move")');
  assert.equal(await evalIn('document.querySelector("#kuku-move").getAttribute("aria-pressed")'),"true");
  assert.ok(await noOverflow());
  console.log("九九 36問・"+judgments+"判定、320/390/1024px、H0〜H4、タッチ・キー・再開");
};
