"use strict";

const assert = require("node:assert/strict");
const {stages,visible,totals,isMark} = require("../box-data.js");

module.exports = async ({hash,wait,evalIn,dimensions,noOverflow,focus,enter,touch,text,send,shot}) => {
  const key = async selector => { await focus(selector); await enter(); };
  const check = () => key("#box-check");
  const issue = async expected => assert.match(await text("#box-status"),expected);
  async function enterValue(value) {
    await focus("#box-value");
    await evalIn('document.querySelector("#box-value").select()');
    await send("Input.insertText",{text:String(value)});
    await enter();
  }
  let judged = 0;
  await dimensions(320,720,true);
  await evalIn('location.hash = "#box"');
  await wait('location.hash === "#box" && !!document.querySelector(".box-lesson details")');
  assert.equal(await evalIn('document.querySelectorAll(".box-lesson .group-menu li").length'),stages.length);
  await key('.box-lesson summary');
  assert.match(await text(".box-lesson details"),/さんすうステップ/);
  await key('a[href="#box/1"]');
  await wait('!!document.querySelector("#box-preview")');
  for (const [i,stage] of stages.slice(0,6).entries()) {
    if (i) await hash("#box/"+(i+1),"#box-prompt");
    if (!stage.solo) {
      await touch("#box-preview");
      assert.match(await text("#box-prompt"),[/うらに まわった/,/2かい 数えない/,/ちょう点も 見える/,/ふちを ひとつも/,/上、✓は 下/][i]);
      if (i === 0) {
        await send("Page.reload");
        await wait('!!document.querySelector("#box-begin")');
      }
      await key("#box-begin");
    } else assert.ok(await evalIn('!document.querySelector("#box-preview")'));
    for (const [j,q] of stage.rows.entries()) {
      if (stage.solo) {
        await dimensions(j ? 390 : 1024,768,true);
        assert.ok(await evalIn('!document.querySelector("#box-hint, #box-turn, #box-fold, [data-guide]")'));
      }
      if (isMark(q.kind)) {
        const shown = visible(q.kind,!!q.back);
        const hidden = visible(q.kind,!q.back).filter(id => !shown.includes(id));
        assert.ok(await evalIn('[...document.querySelectorAll(".box-marker")].every(e => e.offsetWidth >= 44 && e.offsetHeight >= 44)'));
        if (!j) {
          await check(); await issue(/まだ/);
          await touch("#box-hint");
          await key("#box-more");
          await key("#box-more");
          assert.ok(await evalIn('!!document.querySelector("[data-guide]")'));
          await key("#box-more");
          assert.match(await text("#box-help"),/べつの/);
          await shot("box-"+q.kind+"-H4-320");
          await touch("#box-hint");
          await touch("#box-piece-"+shown[0]);
          await key("#box-undo");
        }
        for (const id of shown) await touch("#box-piece-"+id);
        await check(); await issue(/うらがわ/);
        await touch("#box-turn");
        const shared = visible(q.kind,!q.back).find(id => shown.includes(id));
        if (shared) assert.equal(await evalIn('document.querySelector("#box-piece-'+shared+'").getAttribute("aria-pressed")'),"true");
        if (!j) {
          await send("Page.reload");
          await wait('document.readyState === "complete" && !!document.querySelector("#box-piece-'+hidden[0]+'")');
          assert.match(await text(".box-count"),new RegExp(String(shown.length)));
        }
        for (const id of hidden) await key("#box-piece-"+id);
        await check(); judged++;
        if (q.kind !== "face") {
          assert.ok(await evalIn('!document.querySelector("#box-help")'));
          if (!j) {
            await enterValue(q.kind === "edge" ? "９" : "７"); await issue(/うらにも/);
            await touch("#box-keys");
            await key("#box-erase");
            for (const digit of String(totals[q.kind])) await touch("#box-digit-"+digit);
            await check();
          } else await enterValue(q.kind === "edge" ? "１２" : "８");
          judged++;
        }
      } else {
        if (q.kind === "number") {
          await enterValue(totals[q.part]); judged++;
        } else {
          if (!j && q.kind === "across") {
            await touch("#box-piece-"+q.face);
            await check(); await issue(/はじめの 面/);
            const adjacent = visible("face",q.back).find(id => id !== String(q.face));
            await key("#box-piece-"+adjacent);
            await check(); await issue(/ふちで/);
          }
          if (q.kind === "across") await key("#box-turn");
          await touch(q.kind === "name" ? "#box-choice-"+q.part : "#box-piece-"+(q.face ^ 1));
          await check(); judged++;
          if (q.kind === "net" && !stage.solo) {
            await touch("#box-fold");
            assert.equal(await evalIn('document.querySelector(".box-board svg text")!==null'),true);
            await key("#box-turn");
            assert.match(await text(".box-board"),/ア|イ|ウ|エ|オ|カ/);
            await key("#box-fold");
            assert.match(await text(".box-net"),/✓/);
          }
        }
      }
      assert.ok(await noOverflow());
      assert.notEqual(await text("#box-next"),undefined);
      if (!j && stage.solo) await shot("box-solo-1024");
      await key("#box-next");
    }
    assert.match(await text("#box-prompt"),/おしまい/);
  }
  assert.equal(judged,22);
  console.log("Box: 18 questions, 22 checks, 320/390/1024 px, H0–H4, keyboard, touch and resume");
};
