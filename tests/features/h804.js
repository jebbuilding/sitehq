// 💷 Cost per hour (James, Dec 2026: "its own screen for what each person cost per hour and i can open the wage
// calculator and get it to work out the details and save what it created"; made-up). People › 💷 Cost per hour shows
// Sam (employed, £15 an hour paid) with a cost worked out from his rate; 💷 Work it out opens the wage calculator with
// his name and £15 in it; Save keeps it against him (uid) and the screen then says "their wage calculation" and
// 💷 Their calculation. Writes h804-cost.png.
const fs=require('fs');const {chromium}=require('playwright');
let src=fs.readFileSync('harness8src.js','utf8');
const c=fs.readFileSync('crawl.js','utf8');const seedDef=c.slice(c.indexOf('const seed='),c.indexOf("src=src.replace('const store={}"));eval(seedDef.replace('const seed=','global.seed='));
const extra=`store["todos/payrates"]={kind:"payrates",per:{emp1:15}};`;
src=src.replace('store["sheets/"+E]={name:"Sam Test",updated:Date.now()};','store["sheets/"+E]={name:"Sam Test",updated:Date.now(),details:{empType:"employed"}};');
src=src.replace('const store={}, listeners=[];','const store={}, listeners=[];window.__st=store;window.__blobs={};'+seed+extra);
eval(src.slice(src.indexOf('const fake='),src.indexOf('(async()=>{\n  const b=await chromium.launch();')).replace('const fake=','global.fake='));
const page_src=fs.readFileSync('timesheets.html','utf8').replace('const S = {\n  db: null','const S=window.__S={db:null').replace('function render() {','window.render=render;function render() {');
let bad=0;const ok=(cond,what)=>{console.log((cond?'✅ ':'❌ ')+what);if(!cond)bad++;};
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:1100,height:1100}});ctx.setDefaultTimeout(8000);
 await ctx.route(/^https?:\/\//,r=>r.abort());
 const p=await ctx.newPage();p.on('pageerror',e=>{console.log('ERR',e.message);bad++;});
 try{await p.setContent('<!doctype html><html><head><meta charset=utf8></head><body>'+fake(true)+page_src+'</body></html>');await p.waitForTimeout(2000);await p.keyboard.press('Escape');
 if(await p.isVisible('#nl-tog'))await p.evaluate(()=>document.getElementById('nl-tog').click());await p.waitForTimeout(300);
 await p.evaluate(()=>{const S=window.__S;S.otab='people';window.render()});await p.waitForTimeout(400);
 await p.evaluate(()=>{const S=window.__S;S.otab='pcost';window.render()});await p.waitForTimeout(500);
 ok(/Cost per hour/.test(await p.innerText('#h1')),'its own screen: 💷 Cost per hour');
 const row=await p.innerText('.rts-tbl tbody tr');
 ok(/Sam Test/.test(row)&&/worked out from their rate/.test(row)&&/Work it out/.test(row),'Sam: cost worked out from his £15 rate, with 💷 Work it out');
 await p.click('.rts-calc[data-w=emp1]');await p.waitForTimeout(500);
 ok(await p.inputValue('#wc-name')==='Sam Test'&&await p.isVisible('#viewer'),'the wage calculator opens with his name');
 ok((await p.$$eval('#viewer input',i=>i.map(x=>x.value))).includes('15'),'and his £15 rate');
 ok(await p.locator('#wc-del').count()===0,'no Delete on a new one');
 await p.click('#wc-save');await p.waitForTimeout(900);
 const saved=await p.evaluate(()=>Object.values(window.__st).find(v=>v&&v.kind==='wagecalc'));
 ok(saved&&saved.uid==='emp1'&&saved.name==='Sam Test','saved against him');
 const row2=await p.innerText('.rts-tbl tbody tr');
 ok(/their wage calculation/.test(row2)&&/Their calculation/.test(row2),'the screen now uses his saved calculation');
 await p.screenshot({path:'h804-cost.png',fullPage:true});
 }catch(e){console.log('FAIL',e.message);bad++;}
 console.log(bad?`h804: ${bad} failed`:'h804: all passed');await b.close();process.exit(bad?1:0);
})();
