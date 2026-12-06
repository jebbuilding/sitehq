// 🙈 Hide money (James, Dec 2026: "allow on the screen for me and managers a hide button for all money so we can show
// clients stuff from our side but no money is seen"; made-up data). Accounts with a £20,000 payment in: 🙈 Hide money
// at the top → no £ figure anywhere on the screen (taken out, not £ ••••), and it stays hidden on the next page (a site page: no
// Money on this job box, no money in How this job is going); 👁 Show money brings every figure back. Someone given
// "Accounts" office access doesn't get the button; a Manager does. Dec 2026 ("just have hide and remove everything,
// writing boxes disappear"): the button just says 🙈 Hide / 👁 Show, and on Accounts › 👥 Rates the rate boxes go
// while it's on and come back after. Writes h798-hidden.png.
// Dec 2026 ("remove more than just the money any wording or charts"): with it on, Today, Accounts, Jobs, People,
// Estimating, the Planner and Jobs & clients show no wording about money at all.
const fs=require('fs');const {chromium}=require('playwright');
let src=fs.readFileSync('harness8src.js','utf8');
const c=fs.readFileSync('crawl.js','utf8');const seedDef=c.slice(c.indexOf('const seed='),c.indexOf("src=src.replace('const store={}"));eval(seedDef.replace('const seed=','global.seed='));
const pad=n=>String(n).padStart(2,'0');const D=(n)=>{const x=new Date();x.setDate(x.getDate()-n);return pad(x.getDate())+'/'+pad(x.getMonth()+1)+'/'+x.getFullYear();};
src=src.replace('const store={}, listeners=[];','const store={}, listeners=[];window.__st=store;window.__blobs={};'+seed);
eval(src.slice(src.indexOf('const fake='),src.indexOf('(async()=>{\n  const b=await chromium.launch();')).replace('const fake=','global.fake='));
const page_src=fs.readFileSync('timesheets.html','utf8').replace('const S = {\n  db: null','const S=window.__S={db:null').replace('function render() {','window.render=render;window.__T=()=>({projectSites});function render() {');
let bad=0;const ok=(cond,what)=>{console.log((cond?'✅ ':'❌ ')+what);if(!cond)bad++;};
fs.writeFileSync('h798-bank.csv',['Date,Type,Description,Paid out,Paid in,Balance',`${D(3)},FPI,BIG JOB LTD,,20000.00,20000.00`].join('\r\n'));
const money=t=>(t.match(/£\s?\d[\d,]*(\.\d+)?/g)||[]);
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:1100,height:1300}});ctx.setDefaultTimeout(8000);const p=await ctx.newPage();p.on('pageerror',e=>{console.log('ERR',e.message);bad++;});await ctx.route(/^https?:\/\//,r=>r.abort());
 try{await p.setContent('<!doctype html><html><head><meta charset=utf8></head><body>'+fake(true)+page_src+'</body></html>');await p.waitForTimeout(2000);await p.keyboard.press('Escape');
 if(await p.isVisible('#nl-tog'))await p.evaluate(()=>document.getElementById('nl-tog').click());await p.waitForTimeout(300);
 await p.evaluate(()=>{window.__S.otab='accounts';window.render()});await p.waitForTimeout(400);
 await p.evaluate(()=>{window.__S.otab='accounts';window.__S.f.act='bank';window.render()});await p.waitForTimeout(200);
 await p.click('#ac-newacc');await p.waitForTimeout(200);await p.fill('#aa-n','Business account');await p.fill('#aa-b','Test Bank');await p.fill('#aa-l','1234');await p.click('#f-save');await p.waitForTimeout(400);
 await p.setInputFiles('#main .ac-file','h798-bank.csv');await p.waitForTimeout(1200);
 const before=money(await p.innerText('body'));
 ok(before.some(x=>/20,000/.test(x)),'accounts show £20,000.00 ('+before.length+' figures on the screen)');
 ok(await p.isVisible('#hm-btn')&&/^🙈 Hide$/.test((await p.innerText('#hm-btn')).trim()),'🙈 Hide at the top');
 await p.click('#hm-btn');await p.waitForTimeout(500);
 let t=await p.innerText('body');
 ok(money(t).length===0&&!/••••/.test(t),'hidden: no £ figure anywhere on the screen, and no £ •••• either');
 ok(/^👁 Show$/.test((await p.innerText('#hm-btn')).trim())&&await p.getAttribute('#hm-btn','aria-pressed')==='true','the button now says 👁 Show');
 await p.evaluate(()=>{window.__S.otab='accounts';window.__S.f.act='rates';window.render()});await p.waitForTimeout(400);
 ok((await p.locator('#main input').count())>0&&(await p.locator('#main input:visible').count())===0&&money(await p.innerText('body')).length===0,'👥 Rates: every rate box gone ('+(await p.locator('#main input').count())+' hidden)');
 await p.evaluate(()=>{window.__S.otab='accounts';window.__S.f.act='bank';window.render()});await p.waitForTimeout(400);
 await p.screenshot({path:'h798-hidden.png'});
 const W=/£|\b(money|cash|profits?|invoic\w*|paid|unpaid|pay|payments?|payroll|wages?|costs?|prices?|vat|tax|bank\w*|balances?|budgets?|spent|income|charged?|quotes?|estimat\w*|accounts|sales|margins?)\b/i;
 for(const [tab] of [['today',''],['accounts',''],['jobs',''],['people',''],['estimating',''],['planner',''],['projects','']]){
  await p.evaluate(t=>{window.__S.otab=t;window.render()},tab);await p.waitForTimeout(700);
  const lines=(await p.innerText('body')).split(String.fromCharCode(10)).filter(l=>W.test(l));
  ok(lines.length===0,'hidden on '+tab+': no wording about money'+(lines.length?' – '+JSON.stringify(lines.slice(0,4)):''));
 }
 await p.evaluate(()=>{window.__S.otab='accounts';window.render()});await p.waitForTimeout(400);
 await p.evaluate(()=>{const S=window.__S;S.otab='projects';S.f.proj=window.__T().projectSites()[0];S.f.projList=false;S.f.pjtab='overview';window.render()});await p.waitForTimeout(800);
 t=await p.innerText('body');
 ok(money(t).length===0&&(await p.locator('.jb-msec').count())===0&&!/💷 Money/.test(await p.innerText('.jh-card')),'still hidden on a site page: no Money on this job, no money in how the job is going');
 await p.click('#hm-btn');await p.waitForTimeout(500);
 ok((await p.locator('.jb-msec .jb-money').count())===1&&money(await p.innerText('body')).length>0&&!/£ ••••/.test(await p.innerText('body')),'👁 Show: the money is back');
 await p.evaluate(()=>{window.__S.otab='accounts';window.render()});await p.waitForTimeout(400);
 await p.evaluate(()=>{window.__S.otab='accounts';window.__S.f.act='rates';window.render()});await p.waitForTimeout(400);
 ok((await p.locator('#main input.rts-pay:visible').count())>0,'and the rate boxes are back');
 await p.evaluate(()=>{window.__S.otab='accounts';window.render()});await p.waitForTimeout(400);
 await p.evaluate(()=>{window.__S.otab='accounts';window.__S.f.act='bank';window.render()});await p.waitForTimeout(400);
 ok(money(await p.innerText('body')).some(x=>/20,000/.test(x)),'and the accounts figures too');
 await p.evaluate(async()=>{const S=window.__S;await S.db.doc('settings/app').update({access:{office:{people:{[S.me]:'accounts'}}}});});await p.waitForTimeout(400);
 await p.evaluate(()=>window.render());await p.waitForTimeout(300);
 ok(!(await p.isVisible('#hm-btn')),'someone with Accounts access only: no button');
 await p.evaluate(async()=>{const S=window.__S;await S.db.doc('settings/app').update({access:{office:{people:{[S.me]:'manager'}}}});});await p.waitForTimeout(400);
 await p.evaluate(()=>window.render());await p.waitForTimeout(300);
 ok(await p.isVisible('#hm-btn'),'a Manager has it');
 }catch(e){console.log('FAIL',e.message);bad++;}
 console.log(bad?`h798: ${bad} failed`:'h798: all passed');await b.close();process.exit(bad?1:0);
})();
