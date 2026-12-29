"use strict";

const assert = require("node:assert/strict");
const {stages, point} = require("../circle-data");

module.exports = async ({hash,wait,evalIn,dimensions,noOverflow,focus,enter,touch,text,send,shot}) => {
  const target = id => "#circle-"+id;
  const count = selector => evalIn("document.querySelectorAll("+JSON.stringify(selector)+").length");
  const click = id => evalIn("document.querySelector("+JSON.stringify(target(id))+").click()");
  const press = async id => { await focus(target(id)); await enter(); };
  const route = (i,id="check") => hash("#circle/"+i,target(id));
  const filled = value => evalIn("(()=>{const field=document.querySelector('#circle-value');field.value="+JSON.stringify(value)+
    ";field.dispatchEvent(new Event('input',{bubbles:true}));})()");
  const selected = i => evalIn("document.querySelector('#circle-choose-"+i+"').getAttribute('aria-pressed')");
  const paint = () => send("Runtime.evaluate",{
    expression:"new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))",
    awaitPromise:true,
  });
  async function motion(points, finish="touchEnd") {
    await evalIn("document.querySelector('.circle-board').scrollIntoView({block:'center'})");
    await paint();
    const screen = await evalIn("(()=>{const r=document.querySelector('.circle-board svg').getBoundingClientRect();return [r.left,r.top,r.width,r.height];})()");
    const [left,top,w,h] = screen;
    for (const [i,[x,y]] of points.entries()) {
      await send("Input.dispatchTouchEvent",{
        type:i===0 ? "touchStart" : "touchMove",touchPoints:[{x:left+w*x/320,y:top+h*y/220}],
      });
    }
    await send("Input.dispatchTouchEvent",{type:finish,touchPoints:[]});
    await paint();
  }

  await dimensions(320,844,true);
  await hash("#grade/3",'details[data-unit="circle"]');
  assert.equal(await count('details[data-unit="circle"] .contents-steps a'),9);
  await hash("#circle",".group-menu");
  assert.equal(await count(".group-menu a"),9);
  await route(4);
  await press("hint");
  await press("more");
  await press("more");
  assert.equal(await count("#circle-help .circle-board"),1);
  assert.equal(await evalIn("document.querySelector('#circle-split').getAttribute('aria-pressed')"),"false");
  await press("hint");
  assert.equal(await count("#circle-help"),0);
  assert.equal(await evalIn("document.querySelector('#circle-split').getAttribute('aria-pressed')"),"false");
  await route(1);
  await touch(target("choose-0"));
  await press("check");
  assert.match(await text(target("status")),/右と 左/);
  await press("hint");
  assert.match(await text(target("help")),/右と 左/);
  for (let i=0;i<3;i++) await press("more");
  assert.match(await text(target("help")),/べつの|たとえば/);
  await press("undo");
  await motion([[160,110]]);
  assert.equal(await selected(1),"true");
  assert.equal(await count(".circle-guide"),4);
  await shot("circle-center-320");
  await hash("#circle",".group-menu");
  await route(1);
  assert.equal(await selected(1),"true");
  assert.equal(await count(".circle-guide"),4);

  await route(2);
  const radius = stages[1].rows[0];
  const center = [160,110];
  const before = await evalIn("document.querySelector('line.circle-active').getAttribute('x2')");
  await motion([point(center,radius.radius,radius.turn+90),point(center,radius.radius,radius.turn+45),point(center,radius.radius,radius.turn)]);
  assert.notEqual(await evalIn("document.querySelector('line.circle-active').getAttribute('x2')"),before);
  await press("right");
  assert.ok(await noOverflow());

  await route(3);
  const diameter = stages[2].rows[0];
  await motion([point(center,diameter.radius,diameter.turn),center,point(center,diameter.radius,diameter.turn+180)]);
  assert.equal(await selected(1),"true");
  await shot("circle-diameter-320");

  await route(4);
  await press("split");
  assert.equal(await count(".circle-guide"),1);
  await press("digit-1");
  await press("digit-4");
  await press("check");
  assert.match(await text(target("status")),/はしから はしまで/);
  await press("undo");

  await dimensions(390,844,true);
  await route(5);
  await press("choose-0");
  await press("check");
  assert.match(await text(target("status")),/せまい/);
  await touch(target("choose-1"));
  await press("check");
  assert.match(await text(target("status")),/一周/);
  const compass = stages[4].rows[0];
  const curve = Array.from({length:98},(_,i)=>point(center,compass.radius*14,compass.start+i*4));
  await motion(curve.slice(0,20),"touchCancel");
  assert.equal(await count(".circle-drawn"),0);
  await motion(curve);
  assert.equal(await count(".circle-drawn"),24);
  assert.equal(await text(target("status")),"");
  await shot("circle-compass-390");

  await dimensions(320,844,true);
  let verified = 0;
  for (const [i,stage] of stages.slice(0,7).entries()) {
    await route(i+1);
    for (const [j,item] of stage.rows.entries()) {
      assert.ok(await noOverflow(),(i+1)+"/"+(j+1));
      if (stage.solo) {
        assert.equal(await count("#circle-hint,#circle-split,#circle-cut,#circle-slice-center,#circle-right"),0);
        if (j===0) await shot("circle-independent-320");
      }
      if (i===0 && j===0) {
        await press("keyboard");
        await filled("　 Ｂ ");
        await press("value");
      } else if (item.kind==="length") {
        await filled(String(item.correct).replace(/\d/g,d=>String.fromCharCode(65296+Number(d)))+"　㎝");
        await press("value");
      } else {
        if (await count("#circle-keyboard[aria-expanded=true]")) await press("keyboard");
        await click("choose-"+item.correct);
        if (item.kind==="compass" && !(i===4 && j===0)) {
          for (let step=0;step<24;step++) await press("advance");
          assert.equal(await count(".circle-drawn"),24);
        }
        if (item.kind==="largest" && !stage.solo) {
          await press("slice-center");
          const size = () => evalIn("Number(document.querySelector('circle.circle-slice').getAttribute('r'))");
          const main = await size();
          await motion([[92,104],[122,104],[136,104]]);
          assert.ok(await size()<main);
          await shot("circle-sphere-320");
        }
        await press("check");
      }
      await wait("!!document.querySelector('#circle-next')");
      verified++;
      await press("next");
    }
    assert.match(await text(target("prompt")),/おしまい/);
    if (stage.solo) assert.match(await text(".circle-lesson p"),/7 \/ 7/);
  }
  assert.equal(verified,25);
  await dimensions(1024,800,false);
  await route(6,"restart");
  await press("restart");
  await wait("!!document.querySelector(\"#circle-cut\")");
  assert.ok(await noOverflow());
  await press("cut");
  assert.equal(await count("ellipse.circle-slice"),1);
  console.log("Circle and sphere: 25 answers, 7 independent questions, H0–H4, touch trace, touch cancel, keyboard, resume, 320/390/1024px.");

  for (const index of [7,8]) {
    await route(index+1,"view-side");
    const guided = index===7;
    assert.equal(await count(".g3-first-example"),guided ? 1 : 0);
    const row = stages[index].rows[0];
    const actual = "#app > section > .circle-silhouettes";
    assert.equal(await count(actual+" circle"),2);
    await press("choose-"+row.correct);
    await press("check");
    assert.match(await text(target("status")),/横から/);
    await press("view-side");
    assert.equal(await count(actual+" rect"),1);
    await press("view-oblique");
    assert.equal(await count(actual+" ellipse"),1);
    await hash("#circle",".group-menu");
    await route(index+1,"view-oblique");
    assert.equal(await count(actual+'[data-view="oblique"] ellipse'),1);
    await press("check");
    await press("next");
    assert.equal(await count(actual+'[data-view="top"] circle'),2);
    assert.equal(await count("#circle-help"),0);
    assert.ok(await noOverflow());
  }

};
