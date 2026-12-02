// Materials lists straight to the merchant (made-up job and merchant) – James (Dec 2026): "The estimator or scaffold
// designer list goes out as a proper order to your local merchant. When the delivery photo is taken, it's checked
// against what was ordered, which catches short deliveries." The scaffold designer's 📦 Order from a merchant opens a
// new order with the picking list for the job; an estimate's 📦 Order the materials takes its materials lines only
// (priced from the merchant's list where they match); a delivery that comes short shows what's still to come and a
// ready email to the merchant.
const fs=require('fs');const {chromium}=require('playwright');
let src=fs.readFileSync('harness8src.js','utf8');
const c=fs.readFileSync('crawl.js','utf8');const seedDef=c.slice(c.indexOf('const seed='),c.indexOf("src=src.replace('const store={}"));eval(seedDef.replace('const seed=','global.seed='));
const extra='store["todos/sup-t1"]={kind:"supplier",name:"Test Merchants",email:"orders@example.com"};'+
 'store["todos/pl-sup-t1"]={kind:"pricelist",sup:"sup-t1",items:[{n:"Plasterboard 12.5mm",u:"sheet",p:9.5}]};';
src=src.replace('const store={}, listeners=[];','const store={}, listeners=[];window.__st=store;window.__blobs={};'+seed+extra);
eval(src.slice(src.indexOf('const fake='),src.indexOf('(async()=>{\n  const b=await chromium.launch();')).replace('const fake=','global.fake='));
const page_src=fs.readFileSync('timesheets.html','utf8').replace('const S = {\n  db: null','const S=window.__S={db:null').replace('function render() {','window.render=render;window.__T=()=>({sdEdit});function render() {');
let bad=0;const ok=(cond,what)=>{console.log((cond?'✅ ':'❌ ')+what);if(!cond)bad++;};
const SITE='4 Rolle Road, Exmouth';
(async()=>{const b=await chromium.launch();
 try{
 const ctx=await b.newContext({viewport:{width:1180,height:1000}});ctx.setDefaultTimeout(10000);
 await ctx.addInitScript(()=>{try{localStorage.setItem('jeb.instLater','true');localStorage.setItem('jeb.splash','1')}catch(e){}});
 const html='<!doctype html><html><head><meta charset=utf8></head><body>'+fake(true)+page_src+'</body></html>';
 await ctx.route(/^https?:\/\//,r=>{const u=r.request().url();if(u.startsWith('https://sitehq.test/'))return r.fulfill({status:200,contentType:'text/html; charset=utf-8',body:html});if(u.includes('three.min'))return r.fulfill({status:200,contentType:'application/javascript',body:fs.readFileSync('threepkg/package/build/three.min.js','utf8')});return r.abort()});
 const p=await ctx.newPage();p.on('pageerror',e=>{console.log('ERR',e.message);bad++;});
 await p.goto('https://sitehq.test/');await p.waitForTimeout(2200);await p.keyboard.press('Escape');
 const orders=()=>p.evaluate(()=>Object.entries(window.__st).filter(([k,v])=>v&&v.kind==='purchaseorder').map(([k,v])=>Object.assign({id:k.replace('todos/','')},v)));
 /* the scaffold picking list */
 await p.evaluate(s=>{const S=window.__S;S.otab='projects';S.f.proj=s;S.f.projList=false;S.f.pjtab='overview';window.render()},SITE);await p.waitForTimeout(600);
 await p.click('#jb-scaf');const D=p.locator('#scf-host');await D.locator('#job').waitFor();await p.waitForTimeout(1500);
 ok(await D.locator('#scOrder').count()===1,'the scaffold designer has 📦 Order from a merchant');
 await D.locator('#q_go').click();await p.waitForTimeout(1500);
 await D.locator('#scOrder').click();await p.waitForTimeout(800);
 const n=await p.locator('#pord-lines .pord-line').count();
 ok(n>=5&&await p.inputValue('#pord-site')===SITE&&/scaffold picking list/.test(await p.innerText('#sheet')),'it opens a new order with the picking list ('+n+' items) for the job');
 await p.screenshot({path:'h739-scaf.png'});
 await p.selectOption('#pord-sup','sup-t1');await p.dispatchEvent('#pord-sup','change');await p.waitForTimeout(300);
 await p.click('#f-save');await p.waitForTimeout(1200);
 let os=await orders();
 ok(os.length===1&&os[0].lines.length===n&&os[0].site===SITE&&os[0].sup==='sup-t1','the order is made for Test Merchants with every line');
 await p.click('#f-cancel').catch(()=>{});await p.evaluate(()=>{const c=document.getElementById('viewer-close');if(c)c.click()});await p.waitForTimeout(500);
 /* an estimate's materials */
 await p.evaluate(s=>window.__S.db.doc('todos/est-m1').set({kind:'sale',type:'estimate',number:'E7',site:s,clientId:'c1',client:'Sue Jones',status:'draft',date:'2026-11-01',lines:[{d:'Labour – board and skim',q:1,r:900,k:'lab'},{d:'Plasterboard 12.5mm',q:24,u:'sheet',r:12,k:'mat'},{d:'Multi-finish plaster',q:10,u:'bag',r:14,k:'mat'}],payments:[]}),SITE);
 await p.waitForTimeout(700);
 await p.evaluate(()=>window.__T().sdEdit(window.__S.sales.find(x=>x.id==='est-m1')));await p.waitForTimeout(800);
 ok(await p.isVisible('#sd-ord'),'an estimate has 📦 Order the materials');
 await p.click('#sd-ord');await p.waitForTimeout(1200);
 const ls=await p.evaluate(()=>[...document.querySelectorAll('#pord-lines .pord-d')].map(i=>i.value));
 ok(ls.length===2&&ls.includes('Plasterboard 12.5mm')&&!ls.some(x=>/Labour/.test(x)),'it takes the materials lines only ('+ls.join(', ')+')');
 await p.selectOption('#pord-sup','sup-t1');await p.dispatchEvent('#pord-sup','change');await p.waitForTimeout(300);
 const pr=await p.evaluate(()=>[...document.querySelectorAll('#pord-lines .pord-p')].map(i=>i.value));
 ok(pr[0]==='9.5','the plasterboard is priced from the merchant\'s price list (£9.50 a sheet)');
 await p.click('#f-save');await p.waitForTimeout(1200);
 await p.click('#f-cancel').catch(()=>{});await p.waitForTimeout(300);
 os=await orders();const est=os.find(o=>o.lines.some(l=>/Plasterboard/.test(l.d)));
 ok(!!est&&est.lines.length===2&&est.lines.find(l=>/Plasterboard/.test(l.d)).p===9.5,'the order is made: plasterboard and plaster');
 /* a short delivery */
 await p.evaluate(()=>{window.__S.otab='suppliers';window.__S.f.merTab='orders';window.render()});await p.waitForTimeout(600);
 await p.evaluate(id=>{const r=[...document.querySelectorAll('.pord-row')].find(x=>x.querySelector('.pord-del')&&/E7|Plasterboard|PO2/.test(x.textContent));(r||document.querySelectorAll('.pord-row')[0]).querySelector('.pord-del').click()},est.id);await p.waitForTimeout(500);
 const gs=await p.$$('.pord-g');
 const labels=await p.evaluate(()=>[...document.querySelectorAll('.pord-dl')].map(x=>x.textContent));
 for(let i=0;i<gs.length;i++){await gs[i].fill(/Plasterboard/.test(labels[i])?'0':'1');}
 await p.fill('#pord-note','Test: 4 sheets short');
 await p.click('#f-save');await p.waitForTimeout(1500);
 const sh=await p.locator('#sheettitle').count()?await p.innerText('#sheet'):'';
 ok(/Short delivery/.test(sh)&&/Plasterboard 12\.5mm/.test(sh)&&/1 sheet/.test(sh),'a short delivery: it shows what\'s still to come (the plasterboard)');
 const mail=await p.inputValue('#pord-sm').catch(()=>'');
 ok(/came short/.test(mail)&&/- 1 sheet Plasterboard 12\.5mm/.test(mail)&&/Test: 4 sheets short/.test(mail),'…with an email ready for the merchant');
 await p.screenshot({path:'h739-short.png'});
 }catch(err){console.log('FAIL',String(err.message).split('\n').slice(0,6).join(' | '));bad++}
 console.log(bad?'h739: '+bad+' FAILED':'h739: all passed');
 await b.close();process.exit(bad?1:0)})();
