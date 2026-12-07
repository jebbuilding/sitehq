// Signing in when not on a site (made-up trade Sam, made-up sites): the trades' 📍 Sign in card lists "Not on a site" –
// 🏢 Office, 🏗 Yard, 🚚 Merchant run – and ✏️ Somewhere else… (type the place). Picking Office signs him in for the
// day on his timesheet (job "Office", offSite) with no site induction; Sign out ends it; Somewhere else signs him in
// at the place he typed.
const fs=require('fs');const {chromium}=require('playwright');
let src0=fs.readFileSync('harness8src.js','utf8');
const c=fs.readFileSync('crawl.js','utf8');const seedDef=c.slice(c.indexOf('const seed='),c.indexOf("src=src.replace('const store={}"));eval(seedDef.replace('const seed=','global.seed='));
const DD='function detailsDone(d) {\n  return !!(d && d.confirmedAt);\n}';
const extra='store["inductions/indt1"]={site:"4 Rolle Road, Exmouth",items:["I know the site rules."],details:{manager:"Test Manager"},version:1,created:1};';
let src=src0.replace('const store={}, listeners=[];','const store={}, listeners=[];window.__st=store;'+seed+extra);
eval(src.slice(src.indexOf('const fake='),src.indexOf('(async()=>{\n  const b=await chromium.launch();')).replace('const fake=','global.fake='));
const page_src=fs.readFileSync('timesheets.html','utf8').replace('const S = {\n  db: null','const S=window.__S={db:null').replace('function render() {','window.render=render;function render() {');
let bad=0;const ok=(cond,what)=>{console.log((cond?'✅ ':'❌ ')+what);if(!cond)bad++;};
const html='<!doctype html><html><head><meta charset=utf8><meta name=viewport content="width=device-width,initial-scale=1"></head><body>'+fake(false)+page_src.replace(DD,'function detailsDone(d){return true}')+'</body></html>';
(async()=>{const b=await chromium.launch();
 try{
 const ctx=await b.newContext({viewport:{width:390,height:844},geolocation:{latitude:51.5,longitude:-0.12},permissions:['geolocation']});ctx.setDefaultTimeout(8000);
 await ctx.addInitScript(()=>{try{localStorage.setItem('jeb.tradelook','true');localStorage.setItem('jeb.instLater','true')}catch(e){}});
 await ctx.route(/^https?:\/\//,r=>r.request().url().startsWith('https://sitehq.test/')?r.fulfill({status:200,contentType:'text/html; charset=utf-8',body:html}):r.abort());
 const p=await ctx.newPage();p.on('pageerror',e=>{console.log('ERR',e.message);bad++;});await p.goto('https://sitehq.test/');await p.waitForTimeout(2500);await p.keyboard.press('Escape');await p.waitForTimeout(1500);
 const opts=await p.$$eval('#tsi-site optgroup[label="Not on a site"] option',o=>o.map(x=>x.textContent));
 ok(opts.some(t=>/Office/.test(t))&&opts.some(t=>/Yard/.test(t))&&opts.some(t=>/Merchant run/.test(t))&&opts.some(t=>/Somewhere else/.test(t)),'Sign in offers Office, Yard, Merchant run and Somewhere else');
 ok(/Office, Yard or somewhere else/.test(await p.innerText('#tsi-card')),'away from the sites it says so');
 await p.screenshot({path:'h825-choose.png'});
 await p.selectOption('#tsi-site','Office');await p.waitForTimeout(1000);
 ok(await p.locator('#in-items').count()===0,'no site induction for the office');
 const e=await p.evaluate(()=>Object.entries(window.__st).filter(([k,v])=>/^sheets\/emp1\/entries\//.test(k)&&v.open).map(([k,v])=>v)[0]);
 ok(e&&e.job==='Office'&&e.offSite===true&&e.checkIn,'signed in for the day on his timesheet at the Office');
 ok(/Signed in at Office/.test(await p.innerText('#tsi-card')),'the card shows Signed in at Office');
 await p.screenshot({path:'h825-office.png'});
  const shut=async()=>{if(await p.evaluate(()=>!document.getElementById('sheet').hidden)){await p.click('#f-cancel').catch(()=>p.keyboard.press('Escape'));await p.waitForTimeout(300);}};
 await p.click('#tsi-out');await p.waitForTimeout(1000);await shut();
 ok(await p.evaluate(()=>!Object.entries(window.__st).some(([k,v])=>/^sheets\/emp1\/entries\//.test(k)&&v.open)),'Sign out ends it');
 await p.selectOption('#tsi-site','tsi-other');await p.waitForTimeout(300);
 ok(await p.isVisible('#tsi-othn'),'Somewhere else asks where');
 await p.click('#tsi-othb');await p.waitForTimeout(300);
 ok(await p.evaluate(()=>!Object.entries(window.__st).some(([k,v])=>/^sheets\/emp1\/entries\//.test(k)&&v.open)),'nothing typed – not signed in');
 await p.fill('#tsi-othn','Training course');await p.click('#tsi-othb');await p.waitForTimeout(1000);
 const e2=await p.evaluate(()=>Object.entries(window.__st).filter(([k,v])=>/^sheets\/emp1\/entries\//.test(k)&&v.open).map(([k,v])=>v)[0]);
 ok(e2&&e2.job==='Training course'&&e2.offSite===true,'signed in at the place he typed');
 ok(/Signed in at Training course/.test(await p.innerText('#tsi-card')),'the card shows it');
 /* the 📍 Sign in tab has them too (James, Dec 2026: "its not giving me other options for sign in") */
 await p.waitForSelector('#tsi-out',{timeout:4000}).then(()=>p.click('#tsi-out')).catch(()=>{});await p.waitForTimeout(800);await shut();
 await p.evaluate(()=>{window.__S.tab='signin';window.render()});await p.waitForTimeout(500);
 for(let i=0;i<3&&await p.locator('#si-tout,#si-out').count();i++){await p.click('#si-tout,#si-out');await p.waitForTimeout(800);await shut();await p.evaluate(()=>window.render());await p.waitForTimeout(300);}
 ok(await p.locator('#si-in').count()===1,'signed out, the tab offers Sign in now');
 const o2=await p.$$eval('#ci-site optgroup[label="Not on a site"] option',o=>o.map(x=>x.value));
 ok(['Office','Yard','Merchant run'].every(v=>o2.includes(v))&&await p.locator('#ci-site option[value=__other]').count()===1,'the 📍 Sign in tab lists Office, Yard, Merchant run and Other (type it in)');
 await p.selectOption('#ci-site','Yard');await p.screenshot({path:'h825-tab.png'});
 await p.click('#si-in');await p.waitForTimeout(1000);
 const e3=await p.evaluate(()=>Object.entries(window.__st).filter(([k,v])=>/^sheets\/emp1\/entries\//.test(k)&&v.open).map(([k,v])=>v)[0]);
 ok(e3&&e3.job==='Yard'&&e3.offSite===true,'signing in from the tab at the Yard counts on his timesheet');
 }catch(e){console.log('FAIL',e.message);bad++;}
 console.log(bad?`h825: ${bad} failed`:'h825: all passed');await b.close();process.exit(bad?1:0);
})();
