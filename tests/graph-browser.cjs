"use strict";

const assert = require("node:assert/strict");
const { stages, problem } = require("../graph-data.js");

module.exports = async ({ click, hash, send, wait, evalIn, dimensions, noOverflow, focus, enter, point, touch, text, shot, dragTo }) => {
  const exists = selector => evalIn("!!document.querySelector("+JSON.stringify(selector)+")");
  const fill = (selector,value) => evalIn("(()=>{const e=document.querySelector("+JSON.stringify(selector)+");e.value="+
    JSON.stringify(String(value))+";e.dispatchEvent(new Event('input',{bubbles:true}));})()");
  const read = (stage) => evalIn("JSON.parse(localStorage.getItem('sansu-hitotsuzutsu-graph-v1')).stages["+stage+"]");
  const check = () => click("#graph-check");
  let questions = 0, checks = 0;
  for (const [s,stage] of stages.entries()) {
    await dimensions(s === 0 ? 900 : 320,870,s > 0);
    await hash("#graph/"+(s+1),"#graph-progress");
    assert.equal(await text("#stage-title"),stage.title);
    if(s<=6){
      assert.equal(await exists("#graph-form"),false);
      await touch("#graph-intro-next");
      const cells=()=>evalIn('document.querySelectorAll(".graph-intro-board .graph-grid .filled").length');
      if(s===0) assert.equal(await evalIn('document.querySelectorAll(".graph-intro-sort .graph-sorted .graph-icon").length'),1);
      if(s===1) {
        assert.equal(await text(".graph-intro-tally tbody tr:first-child td:nth-child(2)"),"│");
        assert.equal(await text(".graph-intro-tally tbody tr:first-child td:last-child"),"");
        await touch("#graph-intro-next");
        assert.equal(await text(".graph-intro-tally tbody tr:first-child td:last-child"),"2");
      }
      if(s===2) {
        assert.equal(await text(".graph-intro-board tbody tr:nth-of-type(2) td"),"0");
        assert.equal(await cells(),3);
      }
      if(s===4) {
        await send("Page.reload");
        await wait('document.readyState==="complete" && !!document.querySelector("#graph-intro-next")');
        const heading=await text(".graph-intro-board .graph-grid thead");
        assert.match(heading,/かばん.*はた/s);
        assert.equal(await cells(),5);
      }
      if(s===5){
        await touch("#graph-intro-next");
        assert.equal(await cells(),4);
      }
      if(s===6){
        const highlighted=()=>evalIn('document.querySelectorAll(".graph-intro-board .graph-cell.graph-guide").length');
        assert.equal(await highlighted(),2);
        await focus("#graph-intro-next"); await enter();
        assert.equal(await highlighted(),6);
      }
      assert.ok(await noOverflow());
      await focus("#graph-intro-next"); await enter();
      await wait('!!document.querySelector("#graph-form")');
      assert.deepEqual((await read(s)).aids,[0,1,5].includes(s)?[{phase:stage.phases[0],level:0}]:[]);
      assert.deepEqual((await read(s)).outcomes,[]);
    }
    for (let i=0;i<stage.rows.length;i++) {
      const q = problem(stage,i);
      assert.equal(await text("#graph-progress"),(i+1)+" / 4");
      for (const [p,phase] of stage.phases.entries()) {
        assert.equal(await noOverflow(),true,"320 px "+s+"/"+i+"/"+phase);
        assert.equal(await exists("#graph-support:not([hidden])"),false);
        if (phase === "sort") {
          for (const [j,k] of q.pictures.entries()) {
            const card = "#graph-picture-"+j, bin = "#graph-bin-"+k;
            if (s === 0 && i === 0 && j === 0) {
              await dragTo(card,bin);
              assert.equal(await exists("#graph-undo-0"),true);
              await click("#graph-undo-0");
              await focus(card); await enter();
              await focus(bin); await enter();
              assert.equal((await read(0)).sorted[0],k);
            } else if (s === 7 && i === 0 && j === 0) {
              await touch(card); await touch(bin);
            } else {
              await click(card); await click(bin);
            }
          }
        } else if (phase === "tally") {
          for (const [j,k] of q.pictures.entries()) {
            await click("#graph-picture-"+j);
            await click("#graph-plus-"+k);
          }
          if (i === 0) {
            const kind=q.pictures[0];
            await touch("#graph-plus-"+kind);
            assert.match(await text("#graph-result"),/先に/);
            assert.equal((await read(s)).tallies[kind],q.counts[kind]);
            await touch("#graph-minus-"+kind);
            const state=await read(s);
            const last=q.pictures.findIndex((k,j)=>k===kind&&!state.marks[j]);
            await touch("#graph-picture-"+last);
            await touch("#graph-plus-"+kind);
            await shot("graph-tally-320");
          }
        } else if (phase === "table" || phase === "readTable") {
          for (let k=0;k<3;k++) {
            if (s === 2 && i === 0 && k === 0) {
              await check(); assert.match(await text("#graph-result"),/0こ/);
              await fill("#graph-number-"+k,"０");
              await send("Page.reload",{});
              await wait("document.readyState==='complete'&&document.querySelector('#graph-number-0')?.value==='0'");
            } else await fill("#graph-number-"+k,q.counts[k]);
          }
        } else if (phase === "graph") {
          if (s === 3 && i === 0) {
            await touch("#graph-cell-0-1"); await check();
            assert.match(await text("#graph-result"),/あいだ/);
            await touch("#graph-more"); await touch("#graph-more"); await touch("#graph-more");
            await touch("#graph-demo-next");
            assert.equal(await exists("#graph-model-mark-0"),true);
            assert.ok(await evalIn("document.querySelector('#graph-model-mark-0').getAnimations().length") > 0);
            await touch("#graph-demo-next"); await touch("#graph-demo-next"); await touch("#graph-demo-next");
            assert.equal(await text("#graph-model-number-0"),"2");
            await send("Emulation.setEmulatedMedia",{features:[{name:"prefers-reduced-motion",value:"reduce"}]});
            await touch("#graph-demo-next");
            assert.equal(await exists("#graph-model-cell-0-2.filled"),true);
            assert.equal(await evalIn("document.querySelector('#graph-model-cell-0-2').getAnimations().length"),0);
            await shot("graph-example-320");
            assert.equal(await noOverflow(),true);
            await touch("#graph-hint"); await touch("#graph-cell-0-1");
          }
          for (let k=0;k<3;k++) for (let row=0;row<q.counts[k];row++) await click("#graph-cell-"+k+"-"+row);
          if ((s === 4 || s === 7) && i === 0) await shot("graph-placed-"+s+"-320");
        } else if (phase === "compare") {
          if (s === 5 && i === 1) {
            await click("#graph-choice-0"); await check();
            assert.match(await text("#graph-result"),/同じ/);
          }
          await click("#graph-choice-"+["more","equal","less"].indexOf(q.relation));
        } else if (phase === "expression") {
          if (s === 6 && i <= 1) {
            await click("#graph-choice-"+(q.total ? 1 : 0)); await check();
            assert.match(await text("#graph-result"),q.total ? /どちらも/ : /はみ出した/);
          }
          await click("#graph-choice-"+(q.total ? 0 : 1));
        } else {
          await fill("#graph-answer",q.amount);
        }
        if (phase === "amount") { await focus("#graph-answer"); await enter(); } else await check();
        assert.equal((await read(s)).checks[p].phase,phase);
        assert.equal(await exists("#graph-support:not([hidden])"),false);
        if ((s===0 && i===0) || (s === 1 && i === 0 && phase === "tally") || (s === 2 && i === 0) || (s === 3 && i === 0) ||
            (s === 5 && ((i === 0 && phase === "readTable") || (i === 1 && phase === "compare"))) || (s === 6 && i <= 1 && phase === "expression")) {
          assert.equal((await read(s)).checks[p].result,"support",s+"/"+i+"/"+phase);
        } else {
          assert.equal((await read(s)).checks[p].result,"solo",s+"/"+i+"/"+phase);
        }
        checks++;
      }
      assert.match(await text("#graph-result"),/できた/);
      await click("#graph-next");
      questions++;
    }
    assert.match(await text("#graph-progress"),/4もん/);
    assert.equal(await noOverflow(),true);
  }
  await hash("#graph/999","#graph-progress");
  assert.equal(await text("#stage-title"),stages.at(-1).title);
  assert.equal(questions,32);
  assert.equal(checks,64);
  console.log("Graph, table, comparison and combined checks:",questions,checks);
};
