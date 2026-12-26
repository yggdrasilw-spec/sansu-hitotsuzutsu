"use strict";
const assert = require("node:assert/strict");
const {stages,practiceRows,target,preferredPair,work} = require("../strategy-data.js");
module.exports = async ({hash,wait,send,evalIn,dimensions,noOverflow,focus,enter,touch,text}) => {
  const id = name => "#strategy-"+name;
  const press = async name => {await focus(id(name));await enter();};
  const fill = async values => {
    for(const [i,value] of values.entries()) {
      await focus(".strategy-fields label:nth-child("+(i+1)+") input");
      await evalIn('document.activeElement.select()');
      await send("Input.insertText",{text:String(value)});
    }
  };
  const values = ()=>evalIn('[...document.querySelectorAll(".strategy-fields input")].map(e=>e.value)');
  const has = selector=>evalIn("!!document.querySelector("+JSON.stringify(selector)+")");
  await dimensions(320,720,true);
  await hash("#strategy/7",id("prompt"));
  for(const [index,q] of stages[6].rows.entries()){
    const pick = q.kind==="pair"?preferredPair(q):target(q);
    const {middle,rest,end}=work(q,pick);
    const choice=q.kind==="pair"?pick.map(i=>q.numbers[i]).join("+"):pick;
    await fill([choice,middle,rest,end+1]);
    await press("check");
    assert.match(await text(id("status")), /もういちど/);
    assert.ok(!(await has(id("help"))));
    const draft = await values();
    await touch(id("practice"));
    assert.equal(await text("#stage-title"),"おなじ やりかたを れんしゅう");
    for(const [i,p] of practiceRows(q).entries()) {
      assert.ok(await noOverflow());
      const next=p.kind==="pair"?preferredPair(p):target(p);
      if(p.kind==="pair"){
        await touch(id("tile-"+next[0]));
        await press("tile-"+next[1]);
      }else{
        await evalIn('(()=>{const e=document.querySelector("#strategy-range");e.value='+String(next-1)+
          ';e.dispatchEvent(new Event("input",{bubbles:true}));})()');
        await touch(id("more"));
      }
      if(index===0 && i===0){
        await send("Page.reload");
        await wait('document.querySelectorAll("[data-tile][aria-pressed=true]").length===2');
      }
      await press("check");
      const w=work(p,next);
      await fill([w.middle,w.rest,w.end]);
      await press("check");
      await press("next");
    }
    assert.match(await text(id("prompt")),/おしまい/);
    await touch(id("practice-close"));
    assert.deepEqual(await values(),draft);
    await fill([choice,middle,rest,end]);
    await press("check");
    await press("next");
  }
  assert.match(await text(".strategy-lesson"),/0 \/ 6/);
  console.log("Strategy followups: all 12 practice items and six held-out problems, touch, keyboard, saved return and scoring");
};
