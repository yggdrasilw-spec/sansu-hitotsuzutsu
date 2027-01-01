"use strict";
// node tests/ratio-review-browser.cjs [--live]
// Exercise the shared review widget but never load its real transport.
// All non-GET requests, service workers and third-party hosts are blocked.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path');
(async()=>{
  const b=await chromium.launch({channel:'chrome'}),published=process.argv.includes('--live');
  const root="https://yggdrasilw-spec.github.io/sansu-hitotsuzutsu/";
  const urls=['?topic=s1-tens&via=map#early-tens/1','?topic=s4-div-column&via=map#division-column/5','?topic=s5-base&via=map#percentage-ratio/6'];

  async function open(i,width=390){
    const ctx=await b.newContext({hasTouch:true,locale:'ja-JP',serviceWorkers:'block',reducedMotion:'reduce',viewport:{width,height:width>700?768:844}});
    await ctx.route('**/*',r=>{
      const req=r.request(),u=new URL(req.url());
      if(u.hostname!=='yggdrasilw-spec.github.io'||req.method()!=='GET')return r.abort();
      if(u.pathname.endsWith('/transport.mjs'))return r.fulfill({
        contentType:'text/javascript',
        body:`export async function submit(x){window.__qa.push(JSON.parse(JSON.stringify(x)));
          await new Promise(r=>setTimeout(r,110));
          if(window.__qa.length===1)throw Error("QA-offline")} export async function history(){return {rows:[]}}`
      });
      if(!published && u.pathname.startsWith('/sansu-hitotsuzutsu/')){
        const f=decodeURIComponent(u.pathname.slice('/sansu-hitotsuzutsu/'.length))||'index.html';
        if(f.includes('..')||!/^[-\w.\/]+$/.test(f))return r.abort();
        return r.fulfill({path:path.resolve(__dirname,'..',f)})
      }
      return r.continue()
    })
    await ctx.addInitScript(()=>{window.__qa=[]});
    const p=await ctx.newPage();p.setDefaultTimeout(8000);p.on('pageerror',e=>{console.log('ERROR',e.message);process.exitCode=1});
    await p.goto(root+(typeof i==='number'?urls[i]:i),{timeout:35000});
    await p.locator(".lesson-panel").waitFor();
    return p}
  try{
    const locationUnit=p=>new URL(p.url()).hash.slice(1);

    async function fb(p,expect){
      const prior=await p.evaluate(()=>window.__qa.length);
      await p.locator('[data-edu-feedback] .trigger:visible').first().press('Enter');
      const c=p.locator('textarea#comment:visible');
      await c.fill('場面の確認');
      const send=p.locator('button.send:visible');
      await send.tap();
      await p.waitForTimeout(340);
      if(!prior){
        await send.tap();
        await p.waitForTimeout(350)}
      await p.keyboard.press('Escape');
      const result=await p.evaluate(async()=>{
        const {readTeacherReview}=await import('https://yggdrasilw-spec.github.io/sonohoka/edu-feedback/v1/teacher-context.mjs');
        return [readTeacherReview(window.__qa.at(-1)),window.__qa.at(-1),window.__qa.length]});
      const [{comment,context,url},record,count]=result;
      assert.equal(count,prior?prior+1:2);
      assert.equal(record.appId,"sansu-hitotsuzutsu");
      assert.deepEqual(Object.keys(record).sort(),['appId','comment','id','screenId','version']);
      assert.equal(comment,'場面の確認');
      assert.equal(url,root+'#'+locationUnit(p));
      const target=new URL(p.url());
      assert.deepEqual(context,{surface:"practice",unit:locationUnit(p),concept:target.searchParams.get('topic'),step:locationUnit(p).split('/')[1],problem:expect[1],state:expect[0]});
      if(!prior)assert.ok(await p.evaluate(()=>JSON.stringify(window.__qa[0])===JSON.stringify(window.__qa[1])));
      console.log('mock',context.unit,context.problem,context.state);}

    async function g4demo(p){
      for(let i=0;i<18;i++){
        if(await p.locator('#g4next-next').count()){
          await p.locator('#g4next-next').tap();return}
        if(await p.locator('#g4next-drop-target').count()){
          await p.locator('#g4next-drop-source-'+(i===3?1:2)).tap();
          await p.locator('#g4next-drop-target').tap()
        }else await p.locator('#g4next-trace').press('Enter');
      }}

    async function g1ten(p,n){
      await p.locator('#early-tens-mode').tap();for(let i=0;i<n;i++)await p.getByRole('button',{name:/ばんめの つぶ/}).nth(i).press('Enter');
      await p.locator('#early-tens-check').tap()}

    async function low(){
      const p=await open(0);
      await g1ten(p,9);
      await fb(p,['hint','item-1-part-1']);
      await p.getByRole('button',{name:/ばんめの つぶ/}).nth(9).press('Enter');
      for(let i=0;i<2;i++)await p.locator('#early-tens-check').tap();
      await p.locator('#early-tens-value-0').fill('12');
      await p.locator('#early-tens-check').tap();
      await fb(p,['correct','item-1-part-4']);
      await p.locator('#early-tens-next').tap();
      await fb(p,['question','item-2-part-1'])
    }

    async function middle(){
      const p=await open(1,1366);
      await fb(p,['example','intro-part-1']);
      await g4demo(p);
      await p.locator('#g4next-hint').press('Enter');
      await fb(p,['hint','item-1-part-1']);
      await p.locator('#g4next-hint').tap();
      for(const x of [1,4,1,2,12,3,12,0,1,1,0,0,1]){
        await p.locator('#g4next-value').fill(String(x));
        await p.locator('#g4next-check').press('Enter')}
      await fb(p,['correct','item-1-part-12']);
      await p.locator('#g4next-next').tap();
      await fb(p,['question','item-1-retry-part-1']);
    }

    async function dims(p,pct,split){
      const bars=p.locator('.g5-original:visible .g5-ratio-tape');
      const [a,b]=await bars.evaluateAll(nodes=>nodes.map(e=>[e.getBoundingClientRect().left,e.getBoundingClientRect().width,e.childElementCount]));
      assert.equal(a[0],b[0]);
      assert.ok(Math.abs(b[1]-a[1]*pct/100)<.2);
      if(split){assert.equal(a[2]*pct,b[2]*100);
        assert.ok(Math.abs(a[1]/a[2]-b[1]/b[2])<.2)}
      else assert.equal(a[2]+b[2],2);
      assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
    }

    async function answer(p,n){
      await p.locator('button[data-choice],button[id^="g5-check-choice"]').filter({hasText:'÷'}).first().tap();
      await p.locator('#g5-value').fill(n);
      await p.locator('#g5-value').press('Enter');
      await p.locator('#g5-next').waitFor()
    }

    async function high(width){
      const p=await open(2,width),split=p.locator('#g5-ratio-model-compare');
      await dims(p,125,false);
      if(width===1366){
        await answer(p,'８８');
        await fb(p,['correct','item-1-part-2']);
        await p.locator('#g5-next').tap();
        await fb(p,['question','item-2-part-1']);
        await dims(p,150,false);
        await p.reload();
        await dims(p,150,false);
        await p.locator('a[href="#percentage-ratio"]').first().tap();
        await p.goBack();
        await p.waitForTimeout(250);
        await dims(p,150,false);return;
      }
      await split.press("Enter");
      await dims(p,125,true);
      await split.tap();
      await dims(p,125,false);
      await p.locator('#g5-check-choice-0').tap();
      await p.locator('#g5-hint').tap();
      await p.locator('#g5-more-hint').tap();
      await dims(p,125,true);
      assert.match(await p.locator('#g5-help').innerText(),/110 ÷ 5 ＝ 22 cm/);
      await fb(p,['hint','item-1-part-1']);
      await p.reload();
      await dims(p,125,true);
      await p.locator('#g5-more-hint').press('Enter');
      assert.match(await p.locator('#g5-help').innerText(),/110 ÷ 1.25/);
      await answer(p,'88');
      await fb(p,['correct','item-1-part-2']);
      await p.locator('#g5-next').tap();
      await p.locator('#g5-practice').tap();
      await dims(p,25,false);
      await split.tap();
      await dims(p,25,true);
      await answer(p,'160');
      await p.locator('#g5-next').tap();
      assert.equal(await p.locator('.g5-original,#g5-hint,#g5-ratio-model-compare').count(),0);
      assert.match(await p.locator('#g5-story').innerText(),/390 cm/);
      await answer(p,'260');
      await p.locator('#g5-next').tap();
      await dims(p,150,false);
    }

    async function example(){
      const p=await open(2,320);
      await p.locator('details.g5-worked-example summary').press('Enter');
      await p.waitForTimeout(220);
      const sample=p.locator('details.g5-worked-example .g5-original');
      assert.equal(await sample.locator('.g5-ratio-base span').count(),10);
      assert.equal(await sample.locator('.g5-ratio-part span').count(),7);
      assert.equal(await p.evaluate(()=>window.eduTeacherContext().state),'example');
      await p.locator('details.g5-worked-example summary').tap();
      await dims(p,125,false);
      await p.locator('#g5-hint').tap();
      await p.locator('#g5-more-hint').tap();
      await dims(p,125,true);
      await p.locator('#g5-hint').tap();
      assert.equal(await p.locator('#g5-help').count(),0);
      await p.locator('#g5-ratio-model-compare').tap();
      await dims(p,125,false);
      await p.locator('#g5-hint').tap();
      await dims(p,125,true);
    }

    async function desktop(){
      const p=await open(2,1366);
      await p.locator('#g5-hint').press('Enter');
      await p.locator('#g5-more-hint').press('Enter');
      await dims(p,125,true);
      await p.goto(root+'?lecture=divpen&practice=standard#division-column/3');
      await p.waitForTimeout(250);
      const context=await p.evaluate(()=>window.eduTeacherContext());
      assert.equal(context.unit,'division-column/3');
      assert.equal(context.detail,undefined);
      await p.goto(root+'?lecture=divpen#division-column/3');
      await p.waitForTimeout(250);
      assert.equal(await p.evaluate(()=>window.eduTeacherContext().detail),'lecture-divpen');
    }
    const res=await Promise.allSettled([example(),desktop(),low(),middle(),high(390),high(1366)]);
    res.forEach((r,i)=>{
      if(r.status==='rejected'){console.log(i,r.reason.message);process.exitCode=1}else console.log(i,'PASS')});
  } finally {
    await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
