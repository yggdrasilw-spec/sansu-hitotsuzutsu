
const assert = require("node:assert/strict");
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || "playwright");
const {pathToFileURL} = require("node:url");
const path = require("node:path");
const root = path.resolve(__dirname,"..");
const {exerciseSteps} = require(path.join(root,"db-links"));
const url = process.argv[2] || pathToFileURL(path.join(root,"index.html")).href;

// Pin the screen expression and the Japanese sent to speechSynthesis independently.
const equationCases = new Map([
  ["prep/1", {selector:".prep-partial", shown:"27 ＋ 5", spoken:"27 たす 5", hidden:"32"}],
  ["strategy/1", {selector:".strategy-example p", shown:"27 ＋ 13 ＋ 8", spoken:"27 たす 13 たす 8", hidden:"48"}],
  ["division-column/6", {selector:".g4next-check-notebook p", shown:"4 × 47 ＝ □", spoken:"4 かける 47 イコール しかく", hidden:"188"}],
  ["division-column/7", {selector:".g4next-guide", shown:"21×2＝42", spoken:"21 かける 2 イコール 42"}],
  ["division-column/8", {selector:".g4next-trial-card p", shown:"27×3＝81", spoken:"27 かける 3 イコール 81"}],
  ["decimal-division/4", {selector:".g5-df-board p", shown:"62 ÷ 15", spoken:"62 わる 15"}],
  ["decimal-division/7", {selector:".g5-df-board p", shown:"40 ÷ 13", spoken:"40 わる 13"}],
]);
(async()=>{
  const browser = await chromium.launch({channel:"chrome"});
  try {
    const p = await browser.newPage({viewport:{width:390,height:800}});
    await p.route("**/sonohoka/edu-feedback/**",route=>route.abort());
    await p.addInitScript(()=>{
      window.SpeechSynthesisUtterance=class { constructor(text) { this.text=text; } };
      const voice={lang:"ja-JP",localService:true};
      Object.defineProperty(speechSynthesis,"getVoices",{value:()=>[voice]});
      Object.defineProperty(speechSynthesis,"speak",{value:utterance=>{
        window.lastSpeech=utterance.text;
        utterance.onend();
      }});
    });
    const seen=new Set, gaps=new Map;
    const errors=[];
    const equationChecks = [];
    p.on("pageerror",error=>errors.push(error.message));
    await p.goto(url);
    for (const [route] of exerciseSteps) {
      const example = equationCases.get(route);
      const result=await p.evaluate(async ({route, example})=>{
        if (location.hash!=="#"+route) {
          const changed=new Promise(resolve=>addEventListener("hashchange",resolve,{once:true}));
          location.hash=route;
          await changed;
        }
        window.lastSpeech="";
        document.querySelector("#read-aloud").click();
        const math=window.lastSpeech;
        const norm=s=>SansuAudio.mathReading(s).replace(/[\s。？?!！、]/g,"");
        const required=[...document.querySelectorAll("#app *")].filter(e=>
          !e.children.length && e.getClientRects().length && !e.closest("svg,button,a,[aria-hidden=true],details:not([open])") &&
          /\d\s*[＋+−×÷＝=＜＞<>]\s*[\d□？?]|[□？?]\s*[＋+−×÷＝=＜＞<>]\s*\d/.test(e.innerText||""))
          .map(e=>[e.className||e.id||e.parentElement.className||e.tagName,e.innerText.trim(),norm(math).includes(norm(e.innerText))]);
        const screen=example ? [...document.querySelectorAll(example.selector)]
          .filter(element => element.getClientRects().length).map(element => element.innerText) : [];
        return {math,required,screen};
      },{route,example});
      if (example) {
        const compact = text => text.replace(/\s+/g,"");
        const visible = result.screen.some(text => compact(text).includes(compact(example.shown)));
        const spoken = result.math?.includes(example.spoken) ?? false;
        const hidden = !example.hidden || !new RegExp("\\b"+example.hidden+"\\b").test(result.math);
        equationChecks.push({route, visible, spoken, hidden});
      }
      assert.ok(result.math,route+" "+errors.join(", "));
      if (route==="numbers/16") assert.match(result.math,/37こ.*2こ とりました/);
      for (const [kind,equation,found] of result.required) {
        const category=kind||"(empty)";
        seen.add(category);
        if (!found && !gaps.has(category)) gaps.set(category,{route,equation,spoken:result.math});
      }
    }
    const unknowns=[];
    await p.goto(url+"#numbers/15");
    for (const [a,b] of [[34,4],[58,8],[71,1]]) {
      await p.locator("#question").filter({hasText:new RegExp(a+"\\s*−\\s*"+b)}).waitFor();
      const utterance=await p.evaluate(()=>{
        window.lastSpeech="";
        document.querySelector("#read-aloud").click();
        return window.lastSpeech;
      });
      assert.match(utterance,new RegExp(a+" ひく "+b+" イコール (しかく|はてな)"));
      assert.doesNotMatch(utterance,new RegExp("イコール (?:[?？]|"+(a-b)+")|\\b"+(a-b)+"\\b"));
      unknowns.push(utterance);
      await p.locator(".option").filter({hasText:new RegExp("^\\s*"+(a-b)+"\\s*$")}).click();
      await p.locator("#check").click();
      await p.locator("#next").click();
    }
    const ordinary=await p.evaluate(()=>{
      const player=SansuAudio.createLocalPlayer(speechSynthesis,SpeechSynthesisUtterance);
      SansuAudio.createNarrator(player,()=>{},()=>{}).play({text:"どっち？"});
      return window.lastSpeech;
    });
    assert.equal(ordinary,"どっち？");
    console.log(JSON.stringify({unknowns,routes:exerciseSteps.length,formats:[...seen],gaps:Object.fromEntries(gaps),equationChecks,errors},null,2));
    assert.equal(equationChecks.length,equationCases.size);
    if (gaps.size || errors.length || equationChecks.some(result => !result.visible || !result.spoken || !result.hidden)) process.exitCode=1;
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
