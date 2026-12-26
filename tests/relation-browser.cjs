
"use strict";
const assert = require("node:assert/strict");
const path = require("node:path");
const {pathToFileURL} = require("node:url");
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || "playwright");
const {courses,steps,target,options,equation} = require("../relation-data.js");
const screenshots = process.env.QA_SHOTS || path.resolve(__dirname,"../..");

async function run() {
  const base = pathToFileURL(path.resolve(process.argv[2]||path.join(__dirname,"../index.html"))).href;
  const mobile = !process.argv[3];
  const browser = await chromium.launch({channel:"chrome"});
  try {
    const context = await browser.newContext({viewport:{width:mobile?320:1024,height:780},hasTouch:mobile});
    await context.route("**/sonohoka/edu-feedback/v1/feedback.mjs",route=>route.fulfill({contentType:"text/javascript",body:""}));
    await context.addInitScript(()=>{
      window.qa = {spoken:[],tones:[]};
      Object.defineProperty(window,"speechSynthesis",{value:{
        getVoices:()=>[{lang:"ja-JP",localService:true}],
        speak(u){qa.spoken.push(u.text);u.onend?.();},cancel(){},
      }});
      window.SpeechSynthesisUtterance=class { constructor(text){this.text=text;} };
      window.AudioContext=class {
        constructor(){this.state="running";this.currentTime=0;}
        createGain(){return {gain:{setValueAtTime(){},exponentialRampToValueAtTime(){}},connect(){},disconnect(){}};}
        createOscillator(){return {frequency:{},connect(node){return node;},start(){qa.tones.push(this.frequency.value);},stop(){}};}
      };
    });
    const page = await context.newPage();
    page.setDefaultTimeout(8000);
    const faults = [];
    page.on("pageerror",error=>faults.push(error.message));
    const act = locator => mobile ? locator.tap() : locator.press("Enter");
    const at = id => page.locator("#rl-"+id);
    const fits = async () => assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    const go = hash => page.goto(base+"#"+hash,{waitUntil:"domcontentloaded"});
    const choose = value => act(page.locator('[data-choice="'+value+'"]'));
    await go("grade/3");
    for (const id of Object.keys(courses)) assert.equal(await page.locator('[data-unit="'+id+'"]').count(),1);
    await go("division-remainder/1");
    await act(at("board-check"));
    assert.match(await at("status").textContent(),/もう一組/);
    await act(at("hint"));
    for(let level=1;level<4;level++) await act(at("more"));
    assert.match(await at("help").innerText(),/別の例/);
    await act(page.locator("#read-aloud"));
    await page.waitForFunction(()=>qa.spoken.at(-1)?.includes("別の例"));
    await act(at("hint"));
    await act(at("move"));
    await act(at("undo"));
    assert.match(await page.locator(".rl-board").innerText(),/まだ 入れていない 数　14こ/);
    await act(at("move"));
    await page.reload({waitUntil:"domcontentloaded"});
    assert.match(await page.locator(".rl-board").innerText(),/まだ 入れていない 数　11こ/);
    await page.locator("#audio-settings summary").click();
    await page.locator("#effects-setting").check();
    await page.locator("#audio-settings summary").click();
    await act(at("move"));
    await page.waitForFunction(()=>qa.tones.length>0);
    await act(at("undo"));
    if (mobile) await page.screenshot({path:path.join(screenshots,"remainder-320.png")});
    await go("grade/3");
    const resume = page.getByRole("link",{name:"つづきから"});
    assert.equal(await resume.getAttribute("href"),"#division-remainder/1");

    let questions = 0, checks = 0;
    for (const [id,course] of Object.entries(courses)) {
      for (const [index,stage] of course.stages.entries()) {
        await go(id+"/"+(index+1));
        assert.equal(await page.locator("#stage-title").textContent(),stage.title);
        for (const [row,p] of stage.rows.entries()) {
          assert.match(await page.locator(".written-progress").textContent(),new RegExp("^"+(row+1)+" / "));
          if(stage.solo) {
            assert.equal(await at("hint").count(),0);
            assert.equal(await page.locator(".rl-board,.rl-relation").count(),0);
          }
          for (const step of steps(stage,p)) {
            await fits();
            if(step==="group"||step==="share") {
              const count=await page.locator(".rl-slots li").count();
              const started=p.share?0:count;
              for(let n=started;n<p.q;n++) await act(at("move"));
              await act(at("board-check"));
            } else if(options(p,step)) {
              await choose(target(p,step));
            } else {
              const answer = step==="write" ? equation(p) : String(target(p,step));
              if (step==="write" && id==="unknown-equation" && index===3 && row===0) {
                await at("value").fill("1＝2");
                await act(at("check"));
                assert.match(await at("status").textContent(),/□を 一つ/);
                await act(at("keys"));
                if (mobile) await page.screenshot({path:path.join(screenshots,"unknown-320.png")});
                await at("value").fill("");
                for (const symbol of answer.replaceAll(" ","")) {
                  const keypadSymbol = symbol==="+"?"＋":symbol;
                  await act(page.locator('[data-key="'+keypadSymbol+'"]'));
                }
                await page.reload({waitUntil:"domcontentloaded"});
                assert.equal(await at("value").inputValue(),answer.replaceAll(" ","").replace("+","＋"));
              } else {
                const fullWidth=answer.replace(/\d/g,d=>String.fromCharCode(d.charCodeAt(0)+0xfee0));
                await at("value").fill(fullWidth);
              }
              if (mobile) await act(at("check"));
              else await at("value").press("Enter");
            }
            assert.equal(await at("status").textContent(),"");
            checks++;
          }
          await act(at("next"));
          questions++;
        }
        const key = "sansu-hitotsuzutsu-"+id+"-v1";
        const saved = await page.evaluate(({key,index})=>JSON.parse(localStorage.getItem(key))[index].results,{key,index});
        assert.equal(saved.length,stage.rows.length);
        if (id==="division-remainder"&&index===0) assert.deepEqual(saved[0].checks[0],{step:"group",support:4,firstTry:false});
        if (stage.solo) assert.ok(saved.every(res=>res.checks.every(check=>!check.support&&check.firstTry)));
        await fits();
      }
    }
    assert.deepEqual(faults,[]);
    console.log(questions+" questions, "+checks+" checks, "+(mobile?"320px touch":"1024px keyboard"));
  } finally { await browser.close(); }
}
run().catch(error=>{console.error(error);process.exitCode=1;});
