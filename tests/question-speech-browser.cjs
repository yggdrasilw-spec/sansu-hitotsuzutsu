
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
      if (route==="numbers/16") assert.match(result.math,/ひく.+イコール.+しかく/);
      for (const [kind,equation,found] of result.required) {
        const category=kind||"(empty)";
        seen.add(category);
        if (!found && !gaps.has(category)) gaps.set(category,{route,equation,spoken:result.math});
      }
    }
    console.log(JSON.stringify({routes:exerciseSteps.length,formats:[...seen],gaps:Object.fromEntries(gaps),errors},null,2));
    if (gaps.size || errors.length) process.exitCode=1;
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
