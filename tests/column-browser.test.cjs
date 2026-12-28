'use strict';
const assert = require('node:assert/strict');
const fs=require('node:fs'), os=require('node:os'), path=require('node:path');
const {execFile,spawn}=require('node:child_process');
const runBrowser=require('node:util').promisify(execFile);
const root=path.resolve(__dirname,'..');
const appUrl=process.env.QA_APP_URL||require("node:url").pathToFileURL(process.env.QA_APP_PATH||path.join(root,"index.html")).href;
const browser=process.env.CHROME_BIN||'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const bank=require('../column-data.js');
const delay=ms=>new Promise(r=>setTimeout(r,ms));
let proc,ws,managedBrowser,managedPage;
async function openDevTools(onError){
  if(process.env.PLAYWRIGHT_MODULE){
    const {chromium}=require(process.env.PLAYWRIGHT_MODULE);
    const config=process.env.CHROME_BIN ? {executablePath:browser} : {channel:"chrome"};
    managedBrowser=await chromium.launch(config);
    const context=await managedBrowser.newContext({hasTouch:true});
    if (process.env.QA_OFFLINE === "1") {
      await context.route(/^https?:/, route => {
        const url = new URL(route.request().url());
        const appOrigin = new URL(appUrl).origin;
        const allowed = url.origin === appOrigin || ["localhost","127.0.0.1"].includes(url.hostname) ||
          process.env.QA_DB_ROUNDTRIP && url.hostname === "yggdrasilw-spec.github.io";
        return allowed ? route.continue() : route.abort();
      });
    }
    const page=managedPage=await context.newPage();
    const session=await context.newCDPSession(page);
    session.on("Runtime.exceptionThrown",onError);
    return session.send.bind(session);
  }
  const profile=fs.mkdtempSync(path.join(os.tmpdir(),'column-qa-'));
  proc=spawn(browser,['--headless=new','--disable-gpu','--no-first-run','--disable-background-networking','--remote-debugging-port=0','--user-data-dir='+profile,'about:blank'],{stdio:['ignore','ignore','pipe'],windowsHide:true});
  let startup = "", targets;
  proc.stderr.on("data", chunk => { startup = (startup + chunk).slice(-3000); });
  proc.on('error',e=>console.error(e));
  const portFile = path.join(profile, "DevToolsActivePort");
  for (let i=0; i<100 && !targets && proc.exitCode === null; i++) {
    try {
      const port = fs.readFileSync(portFile,"utf8").split("\n")[0].trim();
      targets = await (await fetch("http://127.0.0.1:"+port+"/json/list")).json();
    } catch { await delay(200); }
  }
  assert.ok(targets,'Chromium DevTools did not start: '+startup);
  ws=new WebSocket(targets.find(x=>x.type==='page').webSocketDebuggerUrl);
  await new Promise((resolve,reject)=>{ws.addEventListener('open',resolve,{once:true});ws.addEventListener('error',reject,{once:true});});
  let id=0; const pending=new Map();
  ws.addEventListener('message', ev=>{
    const m=JSON.parse(ev.data);
    if(m.id){const task=pending.get(m.id); if(!task)return;pending.delete(m.id);if(m.error)task.reject(new Error(m.error.message));else task.resolve(m.result);}
    else if(m.method==='Runtime.exceptionThrown')onError(m.params);
  });
  return (method,params={})=>new Promise((resolve,reject)=>{
    const msg={id:++id,method,params};pending.set(id,{resolve,reject});
    ws.send(JSON.stringify(msg));
    setTimeout(()=>{if(pending.delete(msg.id))reject(new Error('Timeout '+method));},15000).unref();
  });
}
async function run(){
  const errors=[];
  const send=await openDevTools(({exceptionDetails})=>errors.push(exceptionDetails.exception?.description||exceptionDetails.text));
  await send('Runtime.enable');await send('Page.enable');
  const evalIn=async expression=>{
    const r=await send('Runtime.evaluate',{expression,returnByValue:true});
    if(r.exceptionDetails)throw new Error(r.exceptionDetails.exception.description);
    return r.result.value;
  };
  const wait=async (expression,attempts=80)=>{for(let i=0;i<attempts;i++){if(await evalIn(expression))return;await delay(50);}throw new Error('Wait: '+expression);};
  const reloadDocument=async ()=>{
    await evalIn('window.__sansuQaPreviousDocument=true');
    await send('Page.reload');
    await wait('!window.__sansuQaPreviousDocument && document.readyState==="complete" && !!document.querySelector("#app .lesson-panel")');
  };
  const navigate=async hash=>{await send('Page.navigate',{url:appUrl+hash});await wait('document.readyState==="complete"&&!!document.querySelector("#app")');};
  const click=async selector=>{
    await wait('!!document.querySelector('+JSON.stringify(selector)+')');
    await evalIn('document.querySelector('+JSON.stringify(selector)+').click()');
  };
  const hash=async (id,selector)=>{
    const changed = await evalIn('(()=>{const hash='+JSON.stringify(id)+'; if(location.hash===hash)return false;'+
      'document.querySelector("#app").firstElementChild?.setAttribute("data-previous-route","");location.hash=hash;return true;})()');
    await wait('location.hash==='+JSON.stringify(id)+'&&!!document.querySelector('+JSON.stringify(selector)+')'+
      (changed?'&&!document.querySelector("#app").firstElementChild?.hasAttribute("data-previous-route")':''));
  };
  const selectIndex=async i=>click('#column-choice-'+i);
  const input=value=>evalIn('(()=>{const e=document.getElementById("column-value");e.value='+JSON.stringify(String(value))+';e.dispatchEvent(new Event("input",{bubbles:true}));})()');
  const text=selector=>evalIn('document.querySelector('+JSON.stringify(selector)+')?.textContent');
  const dimensions=async (width,height,touch=false)=>{
    await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});
    await send('Emulation.setTouchEmulationEnabled',{enabled:touch,maxTouchPoints:1});
  };
  const noOverflow=()=>evalIn('document.documentElement.scrollWidth<=innerWidth');
  const shot=async name=>{if(!process.env.QA_SHOTS)return;const r=await send('Page.captureScreenshot',{format:'png'});fs.writeFileSync(path.join(process.env.QA_SHOTS,name+'.png'),Buffer.from(r.data,'base64'));};
  const point=selector=>evalIn('(()=>{const e=document.querySelector('+JSON.stringify(selector)+');const r=e.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};})()');
  const focus=selector=>evalIn('document.querySelector('+JSON.stringify(selector)+').focus()');
  const enter=async ()=>{
    await send('Input.dispatchKeyEvent',{type:'keyDown',key:'Enter',code:'Enter',text:"\r",windowsVirtualKeyCode:13});
    await send('Input.dispatchKeyEvent',{type:'keyUp',key:'Enter',code:'Enter',windowsVirtualKeyCode:13});
  };
  const touch=async selector=>{
    if (managedPage && process.env.QA_RAW_TOUCH !== "1") return managedPage.locator(selector).tap();
    await evalIn('document.querySelector('+JSON.stringify(selector)+').scrollIntoView({block:"center"})');
    const pt=await point(selector);
    await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[pt]});
    await send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  };
  const dragTo = async (source,target) => {
    if (managedPage) return managedPage.locator(source).dragTo(managedPage.locator(target));
    await evalIn('document.querySelector('+JSON.stringify(source)+').scrollIntoView({block:"center"})');
    const from=await point(source), to=await point(target);
    await send("Input.dispatchMouseEvent",{type:"mousePressed",...from,button:"left",buttons:1,clickCount:1});
    await send("Input.dispatchMouseEvent",{type:"mouseMoved",buttons:1,x:(from.x+to.x)/2,y:(from.y+to.y)/2});
    await send("Input.dispatchMouseEvent",{type:"mouseMoved",...to,buttons:1});
    await send("Input.dispatchMouseEvent",{type:"mouseMoved",...to,buttons:1});
    await send("Input.dispatchMouseEvent",{type:"mouseReleased",...to,button:"left",clickCount:1});
  };
  const mouseClick = async selector => {
    if (managedPage) return managedPage.locator(selector).click();
    await evalIn('document.querySelector('+JSON.stringify(selector)+').scrollIntoView({block:"center"})');
    const location=await point(selector);
    await send("Input.dispatchMouseEvent",{type:"mousePressed",...location,button:"left",clickCount:1});
    await send("Input.dispatchMouseEvent",{type:"mouseReleased",...location,button:"left",clickCount:1});
  };
  const pressKey = async (selector,key) => {
    if (managedPage) return managedPage.locator(selector).press(key);
    assert.equal(key,"Enter");
    await focus(selector);
    await enter();
  };
  await dimensions(1366,768);
  await navigate('#home');await wait('document.querySelectorAll(".contents-grades a").length===6');
  assert.equal(await evalIn('document.querySelectorAll("[data-edu-feedback]").length'),process.env.QA_APP_PATH?0:1);
  if (process.env.QA_TIME_CALC_ONLY) {
    await require("./time-calc-browser.cjs")({hash,wait,evalIn,dimensions,noOverflow,focus,enter,touch,text,send,shot});
    assert.deepEqual(errors,[]);
    return;
  }
  if (process.env.QA_MEASURE_LENGTH_ONLY) {
    await require("./measure-length-browser.cjs")({hash,wait,evalIn,dimensions,noOverflow,focus,enter,touch,text,send,shot});
    assert.deepEqual(errors,[]);
    return;
  }
  if (process.env.QA_WEIGHT_ONLY) {
    await require("./weight-browser.cjs")({hash, wait, evalIn, dimensions, noOverflow, focus, enter, touch, text, send, shot});
    assert.deepEqual(errors,[]);
    return;
  }
  if (process.env.QA_CIRCLE_ONLY) {
    await require("./circle-browser.cjs")({hash, wait, evalIn, dimensions, noOverflow, focus, enter, touch, text, send, shot});
    assert.deepEqual(errors,[]);
    return;
  }
  if (process.env.QA_TRIANGLE_ONLY) {
    await require("./triangle-browser.cjs")({hash, wait, evalIn, dimensions, noOverflow, focus, enter, touch, text, send, shot});
    assert.deepEqual(errors,[]);
    return;
  }
  if (process.env.QA_STRATEGY_FOLLOWUPS_ONLY) {
    await require("./strategy-followups-browser.cjs")({hash,wait,send,evalIn,dimensions,noOverflow,focus,enter,touch,text});
    assert.deepEqual(errors,[]);
    return;
  }
  if (process.env.QA_STRATEGY_ONLY) {
    await require("./strategy-browser.cjs")({hash, wait, evalIn, dimensions, noOverflow, focus, enter, touch, text, send, shot});
    assert.deepEqual(errors,[]);
    return;
  }
  if (process.env.QA_TIME_ONLY) {
    await require("./time-browser.cjs")({hash, wait, evalIn, dimensions, noOverflow, focus, enter, touch, text, send, shot});
    assert.deepEqual(errors,[]);
    return;
  }
  if (process.env.QA_LONG_LENGTH_ONLY) {
    await require("./long-length-browser.cjs")({hash, wait, evalIn, dimensions, noOverflow, focus, enter, touch, text, send, shot});
    return;
  }
  if (process.env.QA_RULER_ONLY) {
    await require("./ruler-browser.cjs")({hash, wait, evalIn, dimensions, noOverflow, focus, enter, touch, text, send, shot});
    assert.deepEqual(errors,[]);
    return;
  }
  if (process.env.QA_WATER_ONLY) {
    await require("./water-browser.cjs")({hash, wait, evalIn, dimensions, noOverflow, focus, enter, touch, text, send, shot});
    assert.deepEqual(errors,[]);
    return;
  }
  if (process.env.QA_BOX_ONLY) {
    await require("./box-browser.cjs")({hash, wait, evalIn, dimensions, noOverflow, focus, enter, touch, text, send, shot});
    assert.deepEqual(errors,[]);
    return;
  }
  if (process.env.QA_RECTANGLE_ONLY) {
    await require("./rectangle-browser.cjs")({hash, wait, evalIn, dimensions, noOverflow, focus, enter, touch, text, send, shot, point});
    assert.deepEqual(errors,[]);
    return;
  }
  if (process.env.QA_KUKU_ONLY) {
    await require("./kuku-browser.cjs")({hash, wait, evalIn, dimensions, noOverflow, focus, enter, touch, text, send, shot});
    assert.deepEqual(errors,[]);
    return;
  }
  if (process.env.QA_REVIEW_ONE_ONLY) {
    await require("./review-one-browser.cjs")({ click, hash, send, wait, evalIn, dimensions, noOverflow, focus, enter, touch, text, shot });
    assert.deepEqual(errors, []);
    return;
  }
  if (process.env.QA_SUGOROKU_ONLY) {
    await require("./sugoroku-browser.cjs")({ click, hash, send, wait, evalIn, dimensions, noOverflow, focus, enter, point, touch, text, shot });
    assert.deepEqual(errors, []);
    return;
  }
  if (process.env.QA_SOLID_ONLY) {
    await require("./solid-browser.cjs")({ click, hash, send, wait, evalIn, dimensions, noOverflow, focus, enter, touch, text, shot });
    assert.deepEqual(errors, []);
    return;
  }
  if (process.env.QA_LENGTH_ONLY) {
    await require("./length-browser.cjs")({ click, hash, send, wait, evalIn, dimensions, noOverflow, focus, enter, touch, text, shot });
    assert.deepEqual(errors, []);
    return;
  }
  if (process.env.QA_REMAIN_ONLY) {
    await require("./remain-browser.cjs")({ click, hash, send, wait, evalIn, dimensions, noOverflow, focus, enter, point, touch, text, shot });
    assert.deepEqual(errors, []);
    return;
  }
  if (process.env.QA_TEN_BRIDGE_ONLY) {
    await require("./ten-bridge-browser.cjs")({ click, hash, send, wait, evalIn, dimensions, noOverflow, focus, enter, touch, text, shot });
    assert.deepEqual(errors, []);
    return;
  }
  if (process.env.QA_BORROW_ONLY) {
    await require("./borrow-browser.cjs")({ click, hash, send, wait, evalIn, dimensions, noOverflow, focus, enter, touch, text, shot, pressKey, mouseClick });
    assert.deepEqual(errors, []);
    return;
  }
  if (process.env.QA_CARRY_ONLY) {
    await require("./carry-browser.cjs")({ click, hash, send, wait, evalIn, dimensions, noOverflow, focus, enter, touch, text, shot, pressKey, mouseClick });
    assert.deepEqual(errors, []);
    return;
  }
  if (process.env.QA_CAPACITY_ONLY) {
    await require("./capacity-browser.cjs")({ click, hash, send, wait, evalIn, dimensions, noOverflow, focus, enter, point, touch, text, shot });
    assert.deepEqual(errors, []);
    return;
  }
  if (process.env.QA_THREE_ONLY) {
    await require("./three-browser.cjs")({ click, hash, send, wait, evalIn, dimensions, noOverflow, focus, enter, point, touch, text, shot });
    assert.deepEqual(errors,[]);
    return;
  }
  if (process.env.QA_TAKE_TEN_ONLY) {
    await require("./take-ten-browser.cjs")({ hash, send, wait, evalIn, dimensions, noOverflow, focus, enter, touch, text, shot });
    assert.deepEqual(errors, []);
    return;
  }
  if (process.env.QA_MAKE_TEN_ONLY) {
    await require("./make-ten-browser.cjs")({ hash, send, wait, evalIn, dimensions, noOverflow, focus, enter, touch, text, shot });
    assert.deepEqual(errors, []);
    return;
  }
  if (process.env.QA_EARLY_TENS_ONLY) {
    await require("./early-tens-browser.cjs")({ click, hash, send, wait, evalIn, dimensions, noOverflow, focus, enter, point, touch, text, shot });
    assert.deepEqual(errors,[]);
    return;
  }
  if (process.env.QA_SORT_ONLY) {
    await require("./sort-browser.cjs")({ click, hash, send, wait, evalIn, dimensions, noOverflow, focus, enter, point, touch, text, shot });
    return;
  }
  if (process.env.QA_COMBINE_ONLY) {
    await require("./combine-browser.cjs")({ click, hash, send, wait, evalIn, dimensions, noOverflow, focus, enter, point, touch, text, shot });
    assert.deepEqual(errors,[]);
    return;
  }
  if (process.env.QA_ORDINAL_ONLY) {
    await require("./ordinal-browser.cjs")({ click, hash, send, wait, evalIn, dimensions, noOverflow, focus, enter, point, touch, text, shot, pressKey, mouseClick });
    assert.deepEqual(errors,[]);
    return;
  }
  if (process.env.QA_GROUP_ONLY) {
    await require("./group-browser.cjs")({ click, hash, send, wait, evalIn, dimensions, noOverflow, focus, enter, point, touch, text, shot });
    assert.deepEqual(errors,[]);
    return;
  }
  if (process.env.QA_SHAPE_ONLY) {
    await require("./shape-browser.cjs")({ click, hash, send, wait, evalIn, dimensions, noOverflow, focus, enter, point, touch, text, shot });
    assert.deepEqual(errors,[]);
    return;
  }
  if (process.env.QA_QUEUE_ONLY) {
    await require("./queue-browser.cjs")({ click, hash, send, wait, evalIn, dimensions, noOverflow, focus, enter, point, touch, text, shot });
    assert.deepEqual(errors,[]);
    return;
  }
  if (process.env.QA_FRACTION_ONLY) {
    await require("./fraction-browser.cjs")({ click, hash, send, wait, evalIn, dimensions, noOverflow, focus, enter, point, touch, text, shot, mouseClick, pressKey });
    assert.deepEqual(errors,[]);
    return;
  }
  if (process.env.QA_REVIEW_ONLY) {
    await require("./review-browser.cjs")({ click, hash, send, wait, evalIn, dimensions, noOverflow, focus, enter, touch, text, shot, mouseClick });
    assert.deepEqual(errors,[]);
    return;
  }
  if (process.env.QA_PREP_ONLY) {
    await require("./prep-browser.cjs")({ click, hash, send, wait, evalIn, dimensions, noOverflow, focus, enter, point, touch, text, shot, mouseClick });
    assert.deepEqual(errors,[]);
    return;
  }
  if (process.env.QA_GRAPH_ONLY) {
    await require("./graph-browser.cjs")({ click, hash, send, wait, evalIn, dimensions, noOverflow, focus, enter, point, touch, text, shot, dragTo });
    assert.deepEqual(errors,[]);
    return;
  }
  if (process.env.QA_DIAGRAM_ONLY) {
    await require("./diagram-browser.cjs")({ click, hash, send, wait, evalIn, dimensions, noOverflow, focus, enter, point, touch, text, shot, dragTo });
    assert.deepEqual(errors,[]);
    return;
  }
  await hash("#grade/2","[data-unit=column] > summary");
  await click("[data-unit=column] > summary");
  const exchangeDemo = async grouping => {
    await wait('!!document.querySelector("#column-example-next")');
    assert.equal(await evalIn('document.querySelectorAll(".column-exchange-pieces .unit-glyph").length'),grouping ? 10 : 1);
    assert.equal(await evalIn('document.querySelectorAll(".column-work-tile").length'),0);
    if(grouping) await touch('#column-example-next');
    else { await focus('#column-example-next'); await enter(); }
    assert.equal(await evalIn('document.querySelectorAll(".column-exchange-pieces .unit-glyph").length'),grouping ? 1 : 10);
    await focus('#column-example-next'); await enter();
    await wait('!!document.querySelector("[data-column-action=work-tile]")');
  };
  await click('[data-unit=column] a[href="#column/1"]');
  await exchangeDemo(true);
  assert.equal(await text('#stage-title'),bank.stages[0].title);
  await shot('01-desktop-initial');
  await dimensions(390,680,true);
  assert.ok(await noOverflow(),JSON.stringify(await evalIn('[innerWidth,document.documentElement.scrollWidth,...[...document.querySelectorAll("*")].filter(e=>e.getBoundingClientRect().right>innerWidth+1).slice(0,12).map(e=>[e.tagName,e.className,e.getBoundingClientRect().right])]')));
  await touch('[data-column-action=work-tile][data-place="1"][data-tile="0"]');
  await touch('#column-work-to-0');
  assert.match(await text('#column-result'),/10こ/);
  await touch('#column-hint');
  await reloadDocument(); await wait('document.readyState==="complete"&&document.querySelector("[data-column-action=work-tile][aria-pressed=true]")');
  assert.match(await text('#column-hint-text'),/十のくらい/);
  await shot('02-small-exchange');
  await touch('[data-column-action=work-clear]');
  assert.equal(await evalIn('document.querySelectorAll(".column-work-tile[aria-pressed=true]").length'),0);
  await dimensions(320,600);
  assert.ok(await noOverflow(),JSON.stringify(await evalIn('[innerWidth,document.documentElement.scrollWidth,...[...document.querySelectorAll("*")].filter(e=>e.getBoundingClientRect().right>innerWidth+1).slice(0,12).map(e=>[e.tagName,e.className,e.getBoundingClientRect().right])]')));
  await dimensions(640,800);
  await evalIn('document.body.style.zoom="200%"');
  assert.ok(await noOverflow(),JSON.stringify(await evalIn('[innerWidth,document.documentElement.scrollWidth,...[...document.querySelectorAll("*")].filter(e=>e.getBoundingClientRect().right>innerWidth+1).slice(0,12).map(e=>[e.tagName,e.className,e.getBoundingClientRect().right])]')));
  await evalIn('document.body.style.zoom=""');
  await dimensions(1366,768);
  const placeBrowser = require("./place-browser.cjs");
  const placeControls = { click, hash, send, wait, evalIn, dimensions, noOverflow, focus, enter, point, touch, text, shot };
  if (!process.env.QA_FOUR_ONLY) await placeBrowser(placeControls);
  await placeBrowser.fourDigits(placeControls);
  if (process.env.QA_FOUR_ONLY) return;
  assert.deepEqual(errors,[]);
  if (process.env.QA_PLACE_ONLY) return;
  await require("./diagram-browser.cjs")({...placeControls,dragTo});
  await require("./graph-browser.cjs")({...placeControls,dragTo});
  await require("./prep-browser.cjs")({...placeControls,mouseClick});
  await require("./review-browser.cjs")({...placeControls,mouseClick});
  await require("./fraction-browser.cjs")({...placeControls,mouseClick,pressKey});
  let checked=0;
  const placePointer = async pointerType => {
    const source="#column-work-first", target="#column-work-to-2";
    // The shared guide is inserted on the next frame and shifts both controls.
    await wait('document.querySelector("#column-work-first")?.dataset.lessonTarget === "move"');
    await evalIn('document.querySelector("'+source+'").scrollIntoView({block:"center"})');
    const from=await point(source), to=await point(target);
    for(const [pt,selector] of [[from,source],[to,target]]) {
      assert.ok(await evalIn('Boolean(document.elementFromPoint('+pt.x+','+pt.y+')?.closest("'+selector+'"))'));
    }
    const pen=pointerType==="pen" ? {force:0.5} : {};
    await send("Input.dispatchMouseEvent",{type:"mousePressed",pointerType,...pen,...from,button:"left",buttons:1,clickCount:1});
    for(const progress of [0.5,1]) {
      const x=from.x+(to.x-from.x)*progress, y=from.y+(to.y-from.y)*progress;
      await send("Input.dispatchMouseEvent",{type:"mouseMoved",pointerType,...pen,x,y,button:"left",buttons:1});
    }
    assert.ok(await evalIn('!!document.querySelector(".column-work-moving")'));
    await send("Input.dispatchMouseEvent",{type:"mouseReleased",pointerType,...to,button:"left",clickCount:1});
  };
  for(let s=0;s<bank.stages.length;s++){
    await hash('#column/'+(s+1),'#column-progress');
    await wait('document.querySelector("#stage-title")?.textContent==='+JSON.stringify(bank.stages[s].title));
    if(s===3){
      await dimensions(320,800,true);
      const ones=()=>evalIn('Array.from(document.querySelectorAll(".column-placement .column-work-row:not(.column-work-axis) > .p2"),node=>node.textContent.trim())');
      await wait('!!document.querySelector("#column-example-next")');
      assert.deepEqual(await ones(),["3","□"]);
      assert.equal(await evalIn('document.querySelectorAll("[data-column-action=work-drop]").length'),0);
      await touch("#column-example-next");
      assert.deepEqual(await ones(),["3","4"]);
      assert.ok(await noOverflow());
      await focus("#column-example-next"); await enter();
      await wait('document.querySelectorAll("[data-column-action=work-drop]").length===3');
      await dimensions(1366,768);
    }
    if(s===5) await exchangeDemo(false);
    if(s===6 || s===7){
      const [a,b,totals]=s===6 ? [412,171,[[4,1,2],[3,11,2]]] : [514,268,[[5,1,4],[5,0,14],[4,10,14]]];
      const values=()=>evalIn('Array.from(document.querySelectorAll(".column-exchange-lanes [data-count]"),e=>Number(e.dataset.count))');
      const stage=bank.stages[s];
      for(let item=0;item<stage.count;item++){
        const problem=bank.problem(stage.id,item);
        assert.notDeepEqual([problem.a,problem.b],[a,b]);
      }
      await dimensions(320,800,true);
      for(const [i,places] of totals.entries()){
        await wait('!!document.querySelector("#column-example-next")');
        assert.deepEqual(await values(),places);
        assert.equal(places[0]*100+places[1]*10+places[2],a);
        assert.equal(await evalIn('document.querySelectorAll(".column-exchange-lanes del").length'),i?2:0);
        assert.ok(await noOverflow());
        if(s===7 && i===1){
          await reloadDocument();
          await wait('document.readyState === "complete" && !!document.querySelector("#column-example-next")');
          assert.deepEqual(await values(),places);
        }
        if(i===0) await touch("#column-example-next");
        else { await focus("#column-example-next"); await enter(); }
      }
      assert.equal(await evalIn('!!document.querySelector(".column-exchange-lanes")'),false);
      await wait('!!document.querySelector("#column-form")');
      await dimensions(1366,768);
    }
    if(s===1 || s===2) {
      const totals=s===1 ? [[3,13,0],[4,3,0]] : [[3,11,15],[3,12,5],[4,2,5]];
      const values=()=>evalIn('Array.from(document.querySelectorAll(".column-exchange-lanes [data-count]"), e=>Number(e.dataset.count))');
      const example=s===1 ? [260,170] : [268,157];
      const present=bank.problem(bank.stages[s].id,0);
      assert.notEqual(example.slice().sort().join("+"),[present.a,present.b].sort().join("+"));
      await dimensions(320,800,true);
      for(const [i,places] of totals.entries()){
        await wait('!!document.querySelector("#column-example-next")');
        assert.deepEqual(await values(),places);
        assert.equal(places[0]*100+places[1]*10+places[2],example[0]+example[1]);
        assert.ok(await noOverflow());
        if(s===2 && i===1){
          await reloadDocument();
          await wait('document.readyState === "complete" && !!document.querySelector("#column-example-next")');
          assert.deepEqual(await values(),places);
        }
        if(i===0) await touch("#column-example-next");
        else { await focus("#column-example-next"); await enter(); }
      }
      assert.equal(await evalIn('!!document.querySelector(".column-exchange-lanes")'),false);
      assert.equal(await evalIn('!!document.querySelector("#column-form")'),true);
      await dimensions(1366,768);
    }
    if(s===8 || s===9) {
      const totals=s===8 ? [[4,0,6],[3,10,6],[3,9,16]] : [[6,0,3],[5,10,3],[5,9,13]];
      const values=()=>evalIn('Array.from(document.querySelectorAll(".column-exchange-lanes [data-count]"), e=>Number(e.dataset.count))');
      for(const [i,places] of totals.entries()){
        await wait('!!document.querySelector("#column-example-next")');
        assert.deepEqual(await values(),places);
        assert.equal(places[0]*100+places[1]*10+places[2],s===8?406:603);
        assert.equal(await evalIn('document.querySelectorAll(".column-exchange-lanes del").length'),s===9&&i?2:0);
        assert.ok(await noOverflow());
        if(s===8 && i===1){
          await reloadDocument();
          await wait('document.readyState === "complete" && !!document.querySelector("#column-example-next")');
          assert.deepEqual(await values(),places);
        }
        if(s===8 && i===0) await touch("#column-example-next");
        else { await focus("#column-example-next"); await enter(); }
      }
      assert.equal(await evalIn('!!document.querySelector(".column-exchange-lanes")'),false);
    }
    if([4,10,11].includes(s)){
      const expected=s===4?"24 ＋ 18 ＝ □":s===10?"48 − 18 ＝ □":"7";
      await dimensions(320,800,true);
      const figure=s===11?".column-placement":".diagram-band";
      await wait('!!document.querySelector("#column-example-next")');
      assert.equal(await evalIn('!!document.querySelector("#column-form")'),false);
      assert.equal(await evalIn('!!document.querySelector("'+figure+'")'),true);
      const opening=await text("#column-prompt");
      await touch("#column-example-next");
      await wait('document.querySelector("#column-prompt")?.textContent!=='+JSON.stringify(opening));
      const middle=await text("#column-prompt");
      await reloadDocument();
      await wait('document.readyState === "complete" && !!document.querySelector("#column-example-next")');
      assert.equal(await text("#column-prompt"),middle);
      await focus("#column-example-next"); await enter();
      if(s===11) assert.equal((await text(".column-placement .column-work-row:last-child")).replace(/\s/g,""),"直す75");
      else {
        assert.equal(await text(".column-horizontal"),expected);
        assert.equal(await evalIn('document.querySelector(".diagram-target strong").textContent'),"□");
      }
      assert.ok(await noOverflow());
      await focus("#column-example-next"); await enter();
      await wait('!!document.querySelector("#column-form")');
      assert.equal(await evalIn('!!document.querySelector("#column-example-next")'),false);
      await dimensions(1366,768);
    }
    if(s>=12){
      const samples=[[236,127],[415,172],[423,154],[254,163],[674,231],[326,154]];
      const [a,b]=samples[s-12], op=s===12||s===14||s===15?"+":"−";
      const exampleStage=bank.stages[s];
      assert.ok(Array.from({length:exampleStage.count},(_,i)=>bank.problem(exampleStage.id,i)).every(q=>
        !(q.a===a&&q.b===b)&&!(op==="+"&&q.a===b&&q.b===a)));
      await dimensions(320,800,true);
      await wait('!!document.querySelector("#column-example-next")');
      assert.equal(await evalIn('!!document.querySelector("#column-form")'),false);
      await touch("#column-example-next");
      const state=bank.analyze(a,b,op);
      if(state.transitions.length){
        const read=()=>evalIn('Array.from(document.querySelectorAll(".column-exchange-lanes [data-count]"),e=>Number(e.dataset.count))');
        const expected=state.transitions[0].after;
        if(s===17){
          await reloadDocument();
          await wait('document.readyState === "complete" && !!document.querySelector("#column-example-next")');
        }
        assert.deepEqual(await read(),expected);
      } else {
        assert.equal((await text(".column-placement .column-work-row:last-child")).trim(),String(state.calculated[2]));
      }
      assert.ok(await noOverflow());
      await focus("#column-example-next"); await enter();
      await wait('!!document.querySelector("#column-form")');
      await dimensions(1366,768);
    }
    const stage=bank.stages[s];
    for(let i=0;i<stage.count;i++){
      const p=bank.problem(stage.id,i);
      for(let j=0;j<p.phases.length;j++){
        const q=p.phases[j];
        if (s===8&&i===0&&j===1) {await dimensions(768,1024,true);assert.ok(await noOverflow());await shot("04-zero-donor");await dimensions(1366,768);}
        if (s===11&&i===0&&j===0) {await dimensions(390,680,true);assert.ok(await noOverflow());await shot("05-repair");await dimensions(1366,768);}
        if (s===4&&i===0&&j===0) {await dimensions(390,680,true);assert.ok(await noOverflow());await shot("06-story");await dimensions(1366,768);}
        if(q.showEquation===false)assert.ok(!(await evalIn('!!document.querySelector(".column-board")')));
        if(q.work?.kind==='place') {
          assert.equal(await evalIn('!!document.querySelector(".column-work-ghost")'),i===0);
          if(i===0) {
            await shot("07-place-model");
            await placePointer("mouse");
          } else if(i===1) {
            await dimensions(320,640,true);assert.ok(await noOverflow());
            await touch('#column-work-first');
            await touch('#column-work-to-1');
            assert.match(await text('#column-result'),/十のくらい/);
            assert.equal(await evalIn('!!document.querySelector(".column-work-ghost")'),false);
            assert.equal(await evalIn('document.querySelector(".column-work-guide").dataset.place'),'2');
            await touch('#column-work-to-2');
            await dimensions(1366,768);
          } else if(i===2) {
            await focus('#column-work-first'); await enter();
            await focus('#column-work-to-2'); await enter();
          } else if(i===3) {
            await placePointer("pen");
          } else {
            await dimensions(390,670,true);
            await wait('document.querySelector("#column-work-first")?.dataset.lessonTarget === "move"');
            await evalIn('document.querySelector("#column-work-first").scrollIntoView({block:"center"})');
            const from=await point('#column-work-first'), to=await point('#column-work-to-2');
            assert.ok(await evalIn('Boolean(document.elementFromPoint('+from.x+','+from.y+')?.closest("#column-work-first"))'));
            await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[from]});
            for(const progress of [.5,1]){
              const x=from.x+(to.x-from.x)*progress, y=from.y+(to.y-from.y)*progress;
              await send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y}]});
            }
            assert.ok(await evalIn('!!document.querySelector(".column-work-moving")'));
            await send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
            await dimensions(1366,768);
          }
          try {await wait('!!document.querySelector("#column-next")');} catch(e) {
            throw new Error(JSON.stringify({i,prompt:await text("#column-prompt"),result:await text("#column-result"),picked:await evalIn('document.querySelector("#column-work-first")?.getAttribute("aria-pressed")')}),{cause:e});
          }
          checked++;
          await click('#column-next');
          continue;
        }
        if(q.work?.kind==='exchange') {
          const {from,to,model}=q.work;
          for(let tile=0;tile<model.before[from]-model.after[from];tile++) {
            const selector='[data-column-action=work-tile][data-place="'+from+'"][data-tile="'+tile+'"]';
            if(s===0&&i===0) await touch(selector); else await click(selector);
          }
          if(s===0&&i===0) await touch('#column-work-to-'+to); else await click('#column-work-to-'+to);
          if(q.writing==='borrow') {
            await wait('!!document.querySelector("#column-cancel")');
            if(s===6&&i===0) {await focus('#column-cancel');await enter();} else await click('#column-cancel');
          }
          await wait('!!document.querySelector("#column-value")');
          if(q.writing) assert.ok(await evalIn('!!document.querySelector(".column-writing-cell #column-value")'));
        }
        if(q.type==='choice')await selectIndex(q.options.indexOf(q.answer));
        else await input(String(q.answer).replace(/[0-9]/g,c=>String.fromCharCode(c.charCodeAt(0)+0xfee0)));
        // Submit from the public page via the form/button, including one real Enter keyboard event.
        if(s===0&&i===0&&j===0){
          await evalIn('document.querySelector("#column-value").focus()');
          await send('Input.dispatchKeyEvent',{type:'keyDown',key:'Enter',code:'Enter',text:"\r",windowsVirtualKeyCode:13});
          await send('Input.dispatchKeyEvent',{type:'keyUp',key:'Enter',code:'Enter',windowsVirtualKeyCode:13});
        } else await click('#column-check');
        try {await wait('!!document.querySelector("#column-next")');} catch(e) { throw new Error(JSON.stringify({s,i,j,answer:q.answer,prompt:await text("#column-prompt"),result:await text("#column-result"),value:await evalIn('document.getElementById("column-value")?.value')}),{cause:e}); } checked++;
        await click('#column-next');
      }
    }
    assert.match(await text('#column-prompt'),/5もん/);
    if(s===3) {
      assert.match(await text('.complete p'),/じぶんで：3もん　てだすけあり：2もん/);
      assert.match(await text('.complete p:nth-of-type(2)'),/じぶんで：3かい　てだすけあり：2かい/);
    }
    if(s===0){assert.match(await text('.complete p'),/じぶんで：3もん　てだすけあり：2もん/);await shot('03-summary');}
  }
  // Each interactive replacement now has its own end-to-end browser checks.
  const {lessons: interactiveNumbers}=require("../numbers-practice-data.js");
  for (const script of ["half-browser.cjs","minute-browser.cjs","numbers-practice-browser.cjs"]) {
    try {
      const {stdout}=await runBrowser(process.execPath,[path.join(__dirname,script),appUrl],{windowsHide:true});
      console.log(stdout.trim());
    } catch (error) {
      throw new Error(script+" failed: "+(error.stderr||error.message),{cause:error});
    }
  }
  for(let stage=1;stage<=17;stage++) {
    if (Object.hasOwn(interactiveNumbers,stage-1)) continue;
    await hash('#numbers/'+stage,'#question');
    await wait('document.querySelector(".step-button[aria-current=step]")?.dataset.stage==='+JSON.stringify(String(stage-1)));
    assert.ok(await evalIn('document.querySelector("#progress").textContent.includes("1 / 3")'));
    for(let i=0;i<3;i++){
      const okay=await evalIn('(()=>{const q=question(); return sortedOptions(q).findIndex(o=>o.value===q.correct);})()');
      assert.ok(okay>=0);
      await evalIn('document.querySelector("[data-choice=\\\"'+okay+'\\\"]").click();document.querySelector("#check").click();document.querySelector("#next").click();');
      checked++;
    }
    assert.match(await text('#prompt'),/3もん/);
  }
  assert.deepEqual(errors,[]);
  if (process.env.QA_DB_ROUNDTRIP) for (const [step, topic] of [
    ['column/4','s2-add-column'],
    ['place/5','s2-place'],
    ['place/9','tb-n2-unit-ten-hundred-thousand'],
    ['place/10','tb-n2-unit-ten-hundred-thousand'],
    ['place/10','s2-place'],
    ['place4/1','tb-n2-unit-ten-hundred-thousand'],
    ['place4/3','s2-four-digit'],
    ['place4/11','s2-four-digit'],
    ['place4/13','s2-four-digit'],
  ]) {
    const links=require('../db-links.js');
    const dbUrl=links.dbUrl(step,topic), lessonUrl=links.appUrl(step,topic);
    await send('Page.navigate',{url:new URL('./',dbUrl).href});
    try { await wait('!!document.querySelector("#trial-search")&&!!document.querySelector(".trial-topic")',600); }
    catch (error) {
      const state=await evalIn('({url:location.href,title:document.title,body:document.body?.innerText.slice(0,350),search:!!document.querySelector("#trial-search")})');
      throw new Error(JSON.stringify({state,errors}),{cause:error});
    }
    await evalIn('(()=>{const search=document.querySelector("#trial-search");search.value='+JSON.stringify(topic)+
      ';search.dispatchEvent(new Event("input",{bubbles:true}));})()');
    const link='a[href="'+lessonUrl+'"]';
    await wait('!!document.querySelector('+JSON.stringify(link)+')');
    await evalIn('document.querySelector('+JSON.stringify(link)+').closest("details").open=true');
    await click(link);
    await wait('location.href==='+JSON.stringify(lessonUrl)+'&&!!document.querySelector(".lesson-db a")');
    assert.equal(await evalIn('document.querySelector(".lesson-db a").href'),dbUrl);
    await click('.lesson-db a');
    await wait('location.href==='+JSON.stringify(dbUrl)+'&&document.readyState==="complete"');
    await wait('document.querySelector("#topic")?.value==='+JSON.stringify(topic),600);
    console.log('Published DB round trip:',step,topic);
  }
  console.log('Browser phases and legacy answers checked:',checked);
}
run().catch(error=>{console.error(error);process.exitCode=1;}).finally(async()=>{if(ws)ws.close();if(proc)proc.kill();if(managedBrowser)await managedBrowser.close();});
