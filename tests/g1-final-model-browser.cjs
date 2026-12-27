const {chromium}=require(process.env.PLAYWRIGHT_MODULE);
const {pathToFileURL}=require("node:url");
const {resolve}=require("node:path");
const assert=require("node:assert/strict");
const root=process.env.LESSON_URL||pathToFileURL(resolve(__dirname,"../index.html")).href;
(async()=>{
 const browser=await chromium.launch({channel:"chrome"});
 try{
 for(const width of [320,1024]){
  const context=await browser.newContext({viewport:{width,height:820},hasTouch:width===320,isMobile:width===320});
  await context.route(/^https?:/,r=>root.startsWith("https:")&&r.request().url().startsWith(new URL(".",root).href)?r.continue():r.abort());
  const page=await context.newPage();
  const pick=(selector)=>width===320?page.locator(selector).tap():page.locator(selector).press("Enter");
  const cases=[
    ["half/3","#hc-preview","#hc-begin","#hc-hand-short",/7と 8の あいだ/],
    ["half/4","#hc-preview","#hc-begin","#hc-value-short",/7じ 30ぷん/],
    ["queue/2","#queue-try","#queue-begin","#queue-check",/6 − 2 ＝ 4/],
    ["queue/3","#queue-try","#queue-begin","#queue-check",/3 ＋ 2 ＝ 5/],
    ["queue/4","#queue-try","#queue-begin","#queue-check",/3 − 2 ＝ 1/],
    ["queue/7","#queue-try","#queue-begin","#queue-check",/2 ＋ 1 ＋ 3 ＝ 6/],
    ["early-tens/2","#early-tens-try","#early-tens-begin","#early-tens-bundles-add",/十 1.*一 2/],
    ["early-tens/4","#early-tens-try","#early-tens-begin","#early-tens-point-8",/2 ＜ 5/],
    ["carry/3","#carry-try","#carry-begin","#carry-value",/10 ＋ 4 ＝ 14/],
    ["borrow/2","#borrow-try-join","#borrow-begin","#borrow-bundle",/3 ＋ 2 ＝ 5/],
    ["borrow/3","#borrow-try-join","#borrow-begin","#borrow-value",/5 ＋ 3 ＝ 8/],
  ];
  for(const [route,tryButton,begin,work,answer] of cases){
   await page.goto(root+"#"+route,{waitUntil:"domcontentloaded"});
   await pick(tryButton);
   const panel=page.locator("#app .lesson-panel").first();
   assert.match(await panel.innerText(),answer,route);
   if(process.env.QA_FINAL_SHOTS && width===320)await panel.screenshot({path:
       resolve("../sansu-g1-private-audit","final-"+route.replace("/","-")+".png")});
   await page.reload({waitUntil:"domcontentloaded"});
   await pick(begin);
   await page.locator(work).waitFor();
   assert.equal(await page.locator(begin).count(),0,route);
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width,route);
  }
  console.log(width+"px: "+cases.length+" distinct from-example learning entrances and save/reload");
  await context.close();
 }
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1});

