// 👷 Book trades on a site's page (made-up site and trade Sam): the tab is along the top of the site; ＋ Book trades
// picks who and the days, warns that Sam is already on another job then, and books him in as a planner entry for the
// site (which tells him); the next two weeks show him on those days and the booking is listed.
const fs=require('fs');const {chromium}=require('playwright');
let src0=fs.readFileSync('harness8src.js','utf8');
const c=fs.readFileSync('crawl.js','utf8');const seedDef=c.slice(c.indexOf('const seed='),c.indexOf("src=src.replace('const store={}"));eval(seedDef.replace('const seed=','global.seed='));
const SITE='4 Rolle Road, Exmouth';
const nx=(()=>{let d=new Date();d.setDate(d.getDate()+1);while(!d.getDay()||d.getDay()===6)d.setDate(d.getDate()+1);return d.toISOString().slice(0,10)})();
const extra=`store["plan/px1"]={title:"Roof repair",type:"work",from:"${nx}",to:"${nx}",site:"12 Marine Way, Exmouth",people:["emp1"],vis:"all",created:1};`;
let src=src0.replace('const store={}, listeners=[];','const store={}, listeners=[];window.__st=store;'+seed+extra);
eval(src.slice(src.indexOf('const fake='),src.indexOf('(async()=>{\n  const b=await chromium.launch();')).replace('const fake=','global.fake='));
const page_src=fs.readFileSync('timesheets.html','utf8').replace('const S = {\n  db: null','const S=window.__S={db:null').replace('function render() {','window.render=render;function render() {');
let bad=0;const ok=(cond,what)=>{console.log((cond?'✅ ':'❌ ')+what);if(!cond)bad++;};
(async()=>{const b=await chromium.launch();
 try{
 const ctx=await b.newContext({viewport:{width:1000,height:1000}});ctx.setDefaultTimeout(8000);
 await ctx.addInitScript(()=>{try{localStorage.setItem('jeb.newlook','true');localStorage.setItem('jeb.instLater','true');localStorage.setItem('jeb.splash','1')}catch(e){}});
 const html='<!doctype html><html><head><meta charset=utf8><meta name=viewport content="width=device-width,initial-scale=1"></head><body>'+fake(true)+page_src+'</body></html>';
 await ctx.route(/^https?:\/\//,r=>r.request().url().startsWith('https://sitehq.test/')?r.fulfill({status:200,contentType:'text/html; charset=utf-8',body:html}):r.abort());
 const p=await ctx.newPage();p.on('pageerror',e=>{console.log('ERR',e.message);bad++;});
 await p.goto('https://sitehq.test/');await p.waitForTimeout(2200);await p.keyboard.press('Escape');
 await p.evaluate(s=>{const S=window.__S;S.otab='projects';S.f.proj=s;S.f.projList=false;S.f.pjtab='overview';window.render()},SITE);await p.waitForTimeout(600);
 ok(await p.locator('.pjtst-b[data-t=book]').count()===1,'the site page has 👷 Book trades along the top');
 await p.click('.pjtst-b[data-t=book]');await p.waitForTimeout(400);
 ok(/No one booked on this site yet/.test(await p.innerText('#main')),'nothing booked yet');
 await p.click('#bkt-add');await p.waitForTimeout(400);
 await p.click('#bkt-who button[data-v=emp1]');await p.waitForTimeout(200);
 ok(await p.isVisible('#bkt-clash')&&/Sam Test: Roof repair at 12 Marine Way/.test(await p.innerText('#bkt-clash')),'it warns Sam is on another job that day');
 await p.fill('#bkt-what','First fix');await p.fill('#bkt-time','08:00');
 await p.screenshot({path:'h832-form.png'});
 await p.click('#f-save');await p.waitForTimeout(1000);
 const e=await p.evaluate(()=>Object.entries(window.__st).filter(([k,v])=>/^plan\//.test(k)&&v&&v.booked==='site').map(([k,v])=>v));
 ok(e.length===1&&e[0].site==='4 Rolle Road, Exmouth'&&e[0].people.join()==='emp1'&&e[0].title==='First fix'&&e[0].type==='work'&&e[0].vis==='all','booked: a planner entry for the site with Sam on it');
 ok(await p.evaluate(()=>Object.entries(window.__st).some(([k,v])=>/^sheets\/emp1\/signoffs\/pr-pl/.test(k)&&v.form==='plan')),'Sam is told');
 const t=await p.innerText('#main');
 ok(/First fix/.test(t)&&/Sam Test/.test(t),'the booking is listed on the tab');
 ok(await p.locator('.bkt-day .bkt-who').count()>=1,'the next two weeks show Sam on the day');
 await p.screenshot({path:'h832-tab.png',fullPage:true});
 await p.click('.bkt-row');await p.waitForTimeout(400);
 ok((await p.inputValue('#pe-title'))==='First fix','tapping the booking opens it to change');
 await p.click('#f-cancel');
 }catch(err){console.log('FAIL',String(err.message).split('\n').slice(0,6).join(' | '));bad++}
 console.log(bad?`h832: ${bad} failed`:'h832: all passed');await b.close();process.exit(bad?1:0);
})();
