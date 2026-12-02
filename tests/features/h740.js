// Cash flow with schedules, quotes, VAT and CIS (made-up figures) – James (Dec 2026): "It forecasts cashflow from
// schedules, quotes, invoices and regular outgoings, with VAT and CIS included." An accepted £20,000 estimate with a
// 20/40/40 payment plan shows its stages coming in (with VAT) as 📅 to invoice; a signed variation goes with the next
// stage; a CIS subbie's approved bill (£1,000 labour at 20%) is paid less £200, and the £200 goes 🏛️ to HMRC on the
// 22nd; quotes waiting count only when turned on (at 50%).
const fs=require('fs');const {chromium}=require('playwright');
let src=fs.readFileSync('harness8src.js','utf8');
const c=fs.readFileSync('crawl.js','utf8');const seedDef=c.slice(c.indexOf('const seed='),c.indexOf("src=src.replace('const store={}"));eval(seedDef.replace('const seed=','global.seed='));
src=src.replace('const store={}, listeners=[];','const store={}, listeners=[];window.__st=store;window.__blobs={};'+seed);
eval(src.slice(src.indexOf('const fake='),src.indexOf('(async()=>{\n  const b=await chromium.launch();')).replace('const fake=','global.fake='));
const page_src=fs.readFileSync('timesheets.html','utf8').replace('const S = {\n  db: null','const S=window.__S={db:null').replace('function render() {','window.render=render;function render() {');
let bad=0;const ok=(cond,what)=>{console.log((cond?'✅ ':'❌ ')+what);if(!cond)bad++;};
const SITE='4 Rolle Road, Exmouth';
(async()=>{const b=await chromium.launch();
 try{
 const ctx=await b.newContext({viewport:{width:1100,height:1000}});ctx.setDefaultTimeout(10000);
 await ctx.addInitScript(()=>{try{localStorage.setItem('jeb.instLater','true');localStorage.setItem('jeb.splash','1')}catch(e){}});
 const html='<!doctype html><html><head><meta charset=utf8></head><body>'+fake(true)+page_src+'</body></html>';
 await ctx.route(/^https?:\/\//,r=>r.request().url().startsWith('https://sitehq.test/')?r.fulfill({status:200,contentType:'text/html; charset=utf-8',body:html}):r.abort());
 const p=await ctx.newPage();p.on('pageerror',e=>{console.log('ERR',e.message);bad++;});
 await p.goto('https://sitehq.test/');await p.waitForTimeout(2200);await p.keyboard.press('Escape');
 const today=await p.evaluate(()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')});
 await p.evaluate(([s,t])=>{const db=window.__S.db;return Promise.all([
  db.doc('todos/est-cf1').set({kind:'sale',type:'estimate',number:'E21',site:s,clientId:'c1',client:'Test Client',status:'accepted',date:'2026-11-01',lines:[{d:'Test extension',a:20000,vc:'S20',k:'lab'}],payments:[]}),
  db.doc('todos/ppl-est-cf1').set({kind:'payplan',estId:'est-cf1',stages:[{id:'s1',name:'Deposit',pct:20},{id:'s2',name:'Stage 1',pct:40},{id:'s3',name:'Completion',pct:40}]}),
  db.doc('todos/var-cf1').set({kind:'variation',site:s,clientId:'c1',client:'Test Client',title:'Test extra',amt:500,vc:'S20',status:'signed',number:'V9',sign:{name:'Test',at:Date.now()},created:1}),
  db.doc('todos/est-cf2').set({kind:'sale',type:'estimate',number:'E22',site:'12 Marine Way, Exmouth',client:'Test Quote',status:'sent',date:'2026-11-20',lines:[{d:'Test kitchen',a:10000,vc:'S20',k:'lab'}],payments:[]}),
  db.doc('todos/cis-'+(()=>{const d=new Date();if(d.getDate()>=6)d.setMonth(d.getMonth()+1,1);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')})()).set({kind:'cismonth',month:'x',pays:{},extra:[{who:'emp1',date:t,due:t,inv:'TEST-1',status:'approved',lines:[{d:'Test labour',q:1,r:1000,acct:'lab',vc:'RC20'}]}]})
 ])},[SITE,today]);
 await p.waitForTimeout(800);
 await p.evaluate(()=>{const S=window.__S;S.f.act='cf';S.otab='accounts';window.render()});await p.waitForTimeout(800);
 /* every week opened in turn, all the lines read */
 const all=async()=>{let t='';const n=await p.locator('.csf-w').count();for(let i=0;i<n;i++){await p.evaluate(i=>{window.__S.f.csfw=String(i);window.render()},i);await p.waitForTimeout(150);t+=' || '+(await p.locator('.csf-det').innerText().catch(()=>''));}return t};
 let t=await all();
 ok(/Test Client · Deposit \(20%\) on E21/.test(t)&&/Stage 1 \(40%\) on E21/.test(t)&&/Completion \(40%\) on E21/.test(t)&&/\+£4,800\.00/.test(t),'the payment plan\'s stages are coming in, with VAT (deposit £4,000 + VAT = £4,800), marked to invoice');
 ok(/variation V9 \(signed\)/.test(t)&&/\+£600\.00/.test(t),'the signed variation (£500 + VAT) is coming in too');
 ok(/Sam Test · Bill TEST-1|TEST-1/.test(t)&&/−£800\.00/.test(t),'the CIS bill is paid less its CIS: £800');
 ok(/CIS to HMRC/.test(t)&&/−£200\.00/.test(t),'and £200 CIS goes to HMRC on the 22nd');
 ok(!/Test Quote/.test(t),'quotes waiting don\'t count to start with');
 await p.selectOption('#csf-qp','50');await p.waitForTimeout(700);
 t=await all();
 ok(/Test Quote · quote E22 \(50% chance\)/.test(t)&&/\+£6,000\.00/.test(t),'turned on at 50%: the £12,000 quote counts as £6,000');
 await p.evaluate(()=>{window.__S.f.csfw='';window.render()});await p.waitForTimeout(300);
 await p.screenshot({path:'h740-cf.png'});
 }catch(err){console.log('FAIL',String(err.message).split('\n').slice(0,6).join(' | '));bad++}
 console.log(bad?'h740: '+bad+' FAILED':'h740: all passed');
 await b.close();process.exit(bad?1:0)})();
