
const assert = require("node:assert/strict");
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || "playwright");
const {pathToFileURL} = require("node:url");
const path = require("node:path");
const root = path.resolve(__dirname,"..");
const {exerciseSteps} = require(path.join(root,"db-links"));
const url = process.argv[2] || pathToFileURL(path.join(root,"index.html")).href;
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
    p.on("pageerror",error=>errors.push(error.message));
    await p.goto(url);
    for (const [route] of exerciseSteps) {
      const result=await p.evaluate(async route=>{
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
        return {math,required};
      },route);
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
    console.log(JSON.stringify({unknowns,routes:exerciseSteps.length,formats:[...seen],gaps:Object.fromEntries(gaps),errors},null,2));
    if (gaps.size || errors.length) process.exitCode=1;
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
