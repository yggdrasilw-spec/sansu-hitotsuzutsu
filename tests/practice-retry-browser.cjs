const assert = require("node:assert/strict");
const {pathToFileURL} = require("node:url");
const path = require("node:path");
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || "playwright");
const url = process.argv[2] || pathToFileURL(path.resolve(__dirname,"../index.html")).href;

async function checkNoOverflow(page) {
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth > innerWidth),false);
}

async function legacy(page) {
  await page.goto(url+"#numbers/15");
  await page.getByRole("button",{name:"31",exact:true}).tap();
  await page.locator("#check").tap();
  assert.match(await page.locator("#feedback").textContent(),/ばら/);
  await page.locator("#check").tap();
  await page.locator("#check").tap();
  assert.equal(await page.locator(".recommended").count(),0);
  assert.equal(await page.locator("#legacy-example-help").count(),0);
  await page.getByRole("button",{name:"べつの れい"}).tap();
  assert.match(await page.locator("#legacy-example-help").textContent(),/45 − 5 ＝ 40/);
  await checkNoOverflow(page);
  await page.locator("#close-hint").press("Enter");
  assert.equal(await page.locator("#legacy-example-help").count(),0);
  assert.equal(await page.locator("#feedback").textContent(),"");
  await page.reload();
  assert.equal(await page.locator("#hint").getAttribute("aria-expanded"),"false");
  await page.locator("#hint").tap();
  assert.equal(await page.locator("#legacy-example-help").count(),1);
  await page.getByRole("button",{name:"30",exact:true}).tap();
  await page.locator("#check").tap();
  assert.equal(await page.locator("#legacy-example-help,#close-hint").count(),0);
  await page.getByRole("button",{name:"べつの もんだいで たしかめる"}).tap();
  assert.equal(await page.locator("#legacy-example-help").count(),0);
  await page.getByRole("button",{name:"50",exact:true}).tap();
  await page.locator("#check").tap();
  await page.locator("#next").tap();
  const result=await page.evaluate(()=>JSON.parse(localStorage.getItem("sansu-hitotsuzutsu-v1")).practiceResults["numbers/15"][0]);
  assert.deepEqual(result,{firstIndependent:false,supported:true,retryIndependent:true});
}

async function time(page,route,stage,expectedIssue) {
  const key="sansu-hitotsuzutsu-"+route+"-v1";
  await page.goto(url+"#"+route+"/"+stage);
  const read=()=>page.evaluate(([key,index])=>JSON.parse(localStorage.getItem(key))[index],[key,stage-1]);
  await page.locator("#time-span").tap();
  await page.locator("#time-check").tap();
  await page.locator("#time-next").tap();
  const original=await page.locator("#time-prompt").textContent();
  await page.locator("#time-value-0").fill(route==="time-calc"?"17":"1");
  await page.locator("#time-value-0").press("Enter");
  assert.equal((await read()).recovery.firstIssue,expectedIssue);
  assert.equal(await page.locator("#time-position").count(),0);
  assert.equal(await page.evaluate(()=>document.activeElement.id),"time-practice");
  await page.reload();
  await page.locator("#time-practice").tap();
  const practice=await page.locator("#time-prompt").textContent();
  assert.notEqual(practice,original);
  assert.match(await page.locator("#time-help").textContent(),/あいだ|時を またぐ/);
  const span=await page.locator("#time-prompt").textContent();
  const times=[...span.matchAll(/(\d+)時(\d+)分/g)].map(([,h,m])=>Number(h)*60+Number(m));
  const length=times[1]-times[0];
  await page.locator("#time-position").focus();
  while (Number(await page.locator("#time-position").inputValue())<length) {
    await page.locator("#time-position").press("ArrowRight");
  }
  await page.locator("#time-check").tap();
  await page.locator("#time-value-0").fill(String(length));
  await page.locator("#time-value-0").press("Enter");
  await page.locator("#time-retry").tap();
  const retry=await page.locator("#time-prompt").textContent();
  assert.notEqual(retry,original);
  assert.notEqual(retry,practice);
  assert.equal(await page.locator("#time-help,#time-position").count(),0);
  const timesRetry=[...retry.matchAll(/(\d+)時(\d+)分/g)].map(([,h,m])=>Number(h)*60+Number(m));
  await page.locator("#time-value-0").fill(String(timesRetry[1]-timesRetry[0]));
  await page.locator("#time-value-0").press("Enter");
  await page.locator("#time-next").tap();
  const result=(await read()).results[1];
  assert.equal(result.wrong,true);
  assert.equal(result.firstIssue,expectedIssue);
  assert.equal(result.practice,1);
  assert.equal(result.retryIndependent,true);
  await checkNoOverflow(page);
}

async function division(page) {
  const key="sansu-hitotsuzutsu-division-v1";
  const read=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key))[8],key);
  await page.goto(url+"#division/9");
  await page.locator("#dv-role-share").tap();
  const original=await page.locator(".dv-story").textContent();
  await page.locator("#dv-value").fill("24÷4=6");
  await page.locator("#dv-value").press("Enter");
  assert.equal((await read()).recovery.firstIssue,"divisor");
  assert.equal(await page.evaluate(()=>document.activeElement.id),"dv-practice");
  await page.locator("#dv-practice").tap();
  const practice=await page.locator(".dv-story").textContent();
  assert.notEqual(practice,original);
  assert.match(await page.locator("#dv-help").textContent(),/÷の 右/);
  let [,total,divisor]=practice.match(/(\d+)こ.*?(\d+)人/).map(Number);
  for (let dot=0;dot<total;dot++) await page.locator("#dv-person-"+dot%divisor).tap();
  await page.locator("#dv-board-check").tap();
  await page.locator("#dv-value").fill(total+"÷"+divisor+"="+total/divisor);
  await page.locator("#dv-value").press("Enter");
  await page.locator("#dv-retry").tap();
  const retry=await page.locator(".dv-story").textContent();
  assert.notEqual(retry,original);
  assert.notEqual(retry,practice);
  assert.equal(await page.locator("#dv-help,.dv-board").count(),0);
  await page.locator("#dv-role-share").tap();
  [,total,divisor]=retry.match(/(\d+)こ.*?(\d+)人/).map(Number);
  await page.locator("#dv-value").fill(total+"÷"+divisor+"="+total/divisor);
  await page.locator("#dv-value").press("Enter");
  await page.locator("#dv-next").tap();
  assert.deepEqual((await read()).results[0],{support:0,retried:true,firstIssue:"divisor",practice:1,retryIndependent:true});
  await checkNoOverflow(page);
}

(async()=>{
  const browser=await chromium.launch({channel:"chrome"});
  try {
    const page=await browser.newPage({viewport:{width:320,height:800},hasTouch:true,isMobile:true});
    page.setDefaultTimeout(4000);
    const errors=[];
    page.on("pageerror",error=>errors.push(error.message));
    await page.route("**/sonohoka/edu-feedback/**",route=>route.abort());
    await legacy(page);
    await time(page,"time-calc",9,"interval");
    await time(page,"time",7,"interval");
    await division(page);
    assert.deepEqual(errors,[]);
    console.log("4 recovery paths passed (320px, touch, keyboard, reload, first-attempt and retry records).");
  } finally {await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
