"use strict";

const assert = require("node:assert/strict");
const {stages} = require("../long-length-data.js");
const answers = [
  [[1],[2],[3]],[[1,30],[2,0],[3,40]],[[160],[2,40],[200]],
  [[3,60],[2,50],[2,0]],[[4,20],[2,50],[4,0]],[[3],[2,70],[3,80],[4,70],[2,70]],
];

module.exports = async ({hash,wait,evalIn,dimensions,noOverflow,focus,enter,touch,text,send,shot}) => {
  const key = async id => { await focus(id); await enter(); };
  const check = () => key("#long-check");
  const issue = async pattern => assert.match(await text("#long-status"),pattern);
  const position = () => evalIn('Number(document.querySelector("#long-position").value)');
  const value = async (i,n) => {
    await focus("#long-value-"+i);
    await evalIn('document.querySelector("#long-value-'+i+'").select()');
    await send("Input.insertText",{text:String(n)});
  };
  let questions = 0, checks = 0;
  await dimensions(320,720,true);
  await evalIn('location.hash = "#long-length"');
  await wait('location.hash === "#long-length" && !!document.querySelector(".long-lesson details")');
  await key(".long-lesson summary");
  assert.match(await text(".long-lesson details"),/cmと mmの ものさし/);
  await key('a[href="#long-length/1"]');
  await wait('!!document.querySelector("#long-demo")');
  for (let available=1;available<=3;available++){
    await touch("#long-demo");
    assert.equal(await evalIn('document.querySelectorAll(".long-cell.meter").length'),available);
    if(available===1){
      await send("Page.reload");
      await wait('document.readyState === "complete" && !!document.querySelector("#long-demo")');
      assert.equal(await evalIn('document.querySelectorAll(".long-cell.meter").length'),1);
    }
  }
  assert.match(await text("#long-prompt"),/3mの すこし 手前/);
  await key("#long-demo");
  await wait('!!document.querySelector("#long-check")');
  assert.match(await text(".long-readout"),/下の 帯は 1m/);
  assert.equal(await evalIn('document.querySelectorAll(".long-cell.meter").length'),1);
  for (const [i,stage] of stages.entries()) {
    if (i===1){
      await hash("#long-length/2","#long-demo");
      await key("#long-demo");
      assert.equal(await evalIn('document.querySelectorAll(".long-cell.meter").length'),10);
      for(let count=1;count<=4;count++){
        await key("#long-demo");
        assert.equal(await evalIn('document.querySelectorAll(".long-cell.centimeter").length'),count);
      }
      assert.match(await text("#long-prompt"),/1m 40cm/);
      await key("#long-demo");
      await wait('!!document.querySelector("#long-check")');
      assert.equal(await position(),0);
    } else if (i>=2 && i<=4) {
      await hash("#long-length/"+(i+1),"#long-demo");
      for(let step=0;step<(i===4?3:1);step++) await (step%2?key:touch)("#long-demo");
      assert.match(await text(".long-model-demo section:last-child p"),[/0m.*120cm/,/2m.*40cm/,/2m.*10cm/][i-2]);
      if(i===4) assert.match(await text(".long-model-demo section:first-child p"),/1m.*110cm/);
      await key("#long-demo");
      await wait('!!document.querySelector("#long-check")');
    } else if (i) await hash("#long-length/"+(i+1),"#long-check");
    for (const [j,q] of stage.rows.entries()) {
      const answer = answers[i][j];
      if (stage.solo) {
        await dimensions(j%2 ? 390 : 1024,768,true);
        assert.ok(await evalIn('!document.querySelector("#long-hint,.long-guide,.long-cell,.long-pieces,[data-guide]")'));
        if (q.kind === "read") {
          const label = await evalIn('document.querySelector("#long-picture [role=img]").getAttribute("aria-label")');
          assert.match(label,/小さい あいだを 27こ/);
          assert.doesNotMatch(label,/2m 70cm/);
        }
      }
      if (q.kind === "estimate") {
        if (!stage.solo && j === 0) {
          await check(); await issue(/一つ/);
          await touch("#long-choice-4"); await check(); await issue(/くらべよう/);
          await touch("#long-compare"); await check(); await issue(/近いかな/);
          await shot("long-estimate-320");
        }
        await touch("#long-choice-"+answer[0]);
        if (!stage.solo && j !== 0) await key("#long-compare");
        await check(); checks++;
      } else {
        if (q.kind === "read" && !stage.solo) {
          if (!j) {
            await check(); await issue(/まだ あいだ/);
            await touch("#long-hint"); await key("#long-hint-more"); await key("#long-hint-more");
            assert.ok(await evalIn('document.querySelector("#long-more").hasAttribute("data-guide")'));
            await key("#long-hint-more");
            assert.match(await text("#long-help"),/1m 70cm/);
            await shot("long-hint-320");
            await key("#long-hint");
            await focus("#long-position");
            for (const type of ["keyDown","keyUp"]) {
              await send("Input.dispatchKeyEvent",{type,key:"ArrowRight",code:"ArrowRight",windowsVirtualKeyCode:39});
            }
            assert.equal(await position(),10);
            await send("Page.reload");
            await wait('document.readyState === "complete" && !!document.querySelector("#long-position")');
            assert.equal(await position(),10);
          }
          while (await position() < q.length) await touch("#long-more");
          if (!j) {
            await key("#long-more"); await check(); await issue(/すぎた/);
            await key("#long-less");
            assert.equal(await evalIn('document.querySelectorAll(".long-cell").length'),13);
            await shot("long-ruler-320");
          }
          await check(); checks++;
        }
        if (q.kind === "convert" && !stage.solo) {
          await check(); await issue(/入れかえ/);
          const count = [1,2,2][j];
          for (let n=0;n<count;n++) await (n%2 ? key : touch)("#long-exchange");
          if (!j) {
            await shot("long-convert-320");
            await key("#long-undo");
            await check(); await issue(/入れかえ/);
            await key("#long-exchange");
          }
          await check(); checks++;
        }
        if (q.kind === "calc" && !stage.solo) {
          await check(); await issue(/のこって/);
          if (q.sign === "+" && q.exchange) {
            await key("#long-exchange"); await issue(/100cm いる/);
          }
          for (let n=0;n<q.right[0];n++) await key("#long-meter");
          for (let n=0;n<q.right[1]/10;n++) {
            await touch("#long-centimeter");
            if (q.sign === "−" && q.exchange && n === q.left[1]/10) {
              await issue(/たりない/);
              await key("#long-exchange");
              await touch("#long-centimeter");
            }
          }
          if (q.sign === "+" && q.exchange) {
            await check(); await issue(/入れかえ/);
            await touch("#long-exchange");
          }
          await check(); checks++;
        }
        if (i === 1 && !j) {
          await value(0,1); await value(1,3); await check(); await issue(/のこりの cm/);
          await value(0,"１ｍ　３０ｃｍ"); await value(1,""); await enter();
        } else if (i === 2 && !j) {
          await focus("#long-value-0"); await touch("#long-keys");
          for (const n of [1,6,0]) await touch("#long-digit-"+n);
          await check();
        } else {
          if (stage.solo && j === 1) {
            await value(0,1); await value(1,70); await check(); await issue(/もういちど/);
            await touch("#long-practice");
            while(await position()<110) await key("#long-more");
            await check(); await value(0,1); await value(1,10); await check();
            await key("#long-retry");
            assert.ok(await evalIn('!document.querySelector("#long-hint,#long-demo,.long-cell")'));
            await value(0,3); await value(1,30); await check();
            await send("Page.reload");
            await wait('document.readyState === "complete" && !!document.querySelector("#long-return")');
            await key("#long-return");
            assert.equal(await evalIn('document.querySelector("#long-value-0").value'),"1");
          }
          for (const [k,n] of answer.entries()) await value(k,n);
          await enter();
        }
        checks++;
      }
      questions++;
      assert.ok(await noOverflow());
      assert.ok(await evalIn('!!document.querySelector("#long-next")'),
        "stage "+(i+1)+" question "+(j+1)+": "+await text("#long-status"));
      await key("#long-next");
    }
    assert.match(await text("#long-prompt"),/おしまい/);
  }
  assert.match(await text(".long-lesson"),/べつの 問題で はじめの こたえで できたのは 1問/);
  assert.equal(questions,20);
  assert.equal(checks,32);
  console.log("Long length: 20 questions, 32 checks, H0–H4, touch, keyboard and resume at 320/390/1024px");
};
