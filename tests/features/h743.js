// Quick costing (made-up job) – James (Dec 2026): "you made me a costing spreadsheet. Could we do a simple one that's in
// the app when it's for smaller work that's easy to use and totals everything … ties to a job/site/new client with a
// tab to open estimate". 📐 Estimating › ＋ New quick costing for a new client: 3 days of a bricklayer at £220, 200
// blocks at £1.50, a digger day £90, an electrician £350 and a skip £240 = £1,640 cost; 20% mark-up £328; 5%
// contingency £98.40; £2,066.40 before VAT, £413.28 VAT, £2,479.68 total, every figure totalled as it's typed; saved;
// 📄 Make it an estimate fills a new estimate with the lines (quantities kept, mark-up in), linked back; a job and a
// client have 🧮 Quick costing; fits a phone.
const fs=require('fs');const {chromium}=require('playwright');
let src=fs.readFileSync('harness8src.js','utf8');
const c=fs.readFileSync('crawl.js','utf8');const seedDef=c.slice(c.indexOf('const seed='),c.indexOf("src=src.replace('const store={}"));eval(seedDef.replace('const seed=','global.seed='));
src=src.replace('const store={}, listeners=[];','const store={}, listeners=[];window.__st=store;window.__blobs={};'+seed);
eval(src.slice(src.indexOf('const fake='),src.indexOf('(async()=>{\n  const b=await chromium.launch();')).replace('const fake=','global.fake='));
const page_src=fs.readFileSync('timesheets.html','utf8').replace('const S = {\n  db: null','const S=window.__S={db:null').replace('function render() {','window.render=render;window.__T=()=>({viewClient});function render() {');
let bad=0;const ok=(cond,what)=>{console.log((cond?'✅ ':'❌ ')+what);if(!cond)bad++;};
const SITE='4 Rolle Road, Exmouth';
(async()=>{const b=await chromium.launch();
 try{
 const ctx=await b.newContext({viewport:{width:1100,height:1000}});ctx.setDefaultTimeout(8000);
 await ctx.addInitScript(()=>{try{localStorage.setItem('jeb.newlook','true');localStorage.setItem('jeb.instLater','true');localStorage.setItem('jeb.splash','1')}catch(e){}});
 const html='<!doctype html><html><head><meta charset=utf8></head><body>'+fake(true)+page_src+'</body></html>';
 await ctx.route(/^https?:\/\//,r=>r.request().url().startsWith('https://sitehq.test/')?r.fulfill({status:200,contentType:'text/html; charset=utf-8',body:html}):r.abort());
 const p=await ctx.newPage();p.on('pageerror',e=>{console.log('ERR',e.message);bad++;});
 await p.goto('https://sitehq.test/');await p.waitForTimeout(2200);await p.keyboard.press('Escape');
 await p.evaluate(()=>{const o=document.getElementById('ohq');if(o)o.hidden=true;window.__S.otab='estim';window.render()});await p.waitForTimeout(500);
 ok(await p.isVisible('#qcs-new'),'📐 Estimating has 🧮 Quick costings with ＋ New quick costing');
 await p.click('#qcs-new');await p.waitForTimeout(500);
 ok(await p.locator('#qcs .qcs-sec').count()===5&&await p.locator('#qcs .qcs-row').count()===5,'five sections, a line ready in each');
 const typ=async(sel,v)=>{const e=p.locator(sel);await e.fill(String(v));await e.dispatchEvent('input');await p.waitForTimeout(120);};
 await typ('#qcs [data-qf=name]','Test patio wall');
 await typ('#qcs [data-qf=client]','Test New Client');await typ('#qcs [data-qf=cPhone]','07700 900555');await typ('#qcs [data-qf=cEmail]','new@example.com');await p.evaluate(([s,v])=>{const h=document.querySelector(s);h.value=v;h.dispatchEvent(new Event('input',{bubbles:true}));h.dispatchEvent(new Event('change',{bubbles:true}))},['#qcs [data-qf=cAddr]','1 Test Street, Exmouth']);
 const fill=async(s,d,q,r)=>{const row=`#qcs .qcs-sec[data-s=${s}] .qcs-row:last-of-type`;await typ(row+' .qcs-d',d);await typ(row+' .qcs-q',q);await typ(row+' .qcs-r',r);};
 await fill('lab','Test bricklayer',3,220);
 await p.click('#qcs .qcs-add[data-s=lab]');await p.waitForTimeout(300);
 ok(await p.locator('#qcs .qcs-sec[data-s=lab] .qcs-row').count()===2&&await p.locator('#qcs .qcs-sec[data-s=lab] .qcs-row .qcs-d').first().inputValue()==='Test bricklayer','＋ Add a line adds another without losing what was typed');
 await p.click('#qcs .qcs-sec[data-s=lab] .qcs-row:last-of-type .qcs-x');await p.waitForTimeout(300);
 await fill('mat','Test dense blocks',200,1.5);
 await p.locator('#qcs .qcs-sec[data-s=mat] .qcs-u').selectOption('each');
 await fill('plant','Test mini digger',1,90);
 await fill('sub','Test electrician',1,350);
 await fill('oth','Test 8-yard skip',1,240);
 await typ('#qcs [data-qf=mk]','20');await typ('#qcs [data-qf=cont]','5');
 const sum=await p.innerText('#qcs-sum');
 ok(/Cost of the job\s*£1,640\.00/.test(sum),'the cost totals as it\'s typed: £1,640');
 ok(/Mark-up \(20%\)\s*£328\.00/.test(sum)&&/Contingency \(5%\)\s*£98\.40/.test(sum),'mark-up £328 and contingency £98.40');
 ok(/Price before VAT\s*£2,066\.40/.test(sum)&&/VAT \(20%\)\s*£413\.28/.test(sum)&&/Total for the client\s*£2,479\.68/.test(sum),'£2,066.40 before VAT, £413.28 VAT, £2,479.68 total');
 ok(/£660\.00/.test(await p.innerText('#qcs .qcs-st[data-s=lab]'))&&/£300\.00/.test(await p.innerText('#qcs .qcs-sec[data-s=mat] .qcs-lt')),'each section and line totals too (labour £660, blocks £300)');
 ok((await p.innerText('#qcs-big'))==='£2,479.68','the big total at the bottom');
 await p.screenshot({path:'h743-sheet.png',fullPage:false});
 await p.waitForTimeout(1000);
 const rec=await p.evaluate(()=>Object.entries(window.__st).filter(([k,v])=>v&&v.kind==='qcost').map(([k,v])=>Object.assign({id:k.replace('todos/','')},v)));
 ok(rec.length===1&&rec[0].client==='Test New Client'&&rec[0].lines.filter(l=>l.d).length===5,'saved as it goes (todos/qc-…, kind qcost)');
 /* the estimate */
 await p.click('#qcs-est');await p.waitForTimeout(800);
 ok(await p.isVisible('#sd-save'),'📄 Make it an estimate opens a new estimate');
 ok(await p.inputValue('#sd-client')==='Test New Client'&&/new@example\.com/.test(await p.inputValue('#sd-email')),'…for the new client');
 await p.click('#sd-save');await p.waitForTimeout(1200);
 const est=await p.evaluate(()=>Object.values(window.__st).find(x=>x&&x.kind==='sale'&&x.type==='estimate'&&x.fromQc));
 const bl=est&&est.lines.find(l=>/Test dense blocks/.test(l.d));
 ok(!!est&&est.lines.length===5&&bl&&+bl.q===200&&+bl.r===1.89,'the estimate has the 5 lines, quantities kept and the mark-up in (blocks: 200 at £1.89)');
 const net=est?est.lines.reduce((a,l)=>a+(+l.a||0),0):0;
 ok(Math.abs(net-2066.40)<0.5,'its lines come to the price before VAT (£'+net.toFixed(2)+')');
 await p.click('#f-cancel').catch(()=>{});await p.evaluate(()=>{const c=document.getElementById('viewer-close');if(c)c.click()});await p.waitForTimeout(300);
 await p.evaluate(()=>{window.__S.otab='estim';window.render()});await p.waitForTimeout(500);
 ok(/estimate/.test(await p.innerText('.qcs-open')),'the costing shows the estimate made from it');
 /* a job and a client */
 await p.evaluate(s=>{const S=window.__S;S.otab='projects';S.f.proj=s;S.f.projList=false;S.f.pjtab='overview';window.render()},SITE);await p.waitForTimeout(600);
 ok(await p.isVisible('#jb-qcs'),'a job has 🧮 Quick costing');
 await p.click('#jb-qcs');await p.waitForTimeout(600);
 ok(await p.inputValue('#qcs-site')===SITE&&/Sue Jones/.test(await p.inputValue('#qcs [data-qf=client]')),'…it starts a costing for the job with its client');
 await p.evaluate(()=>{const c=document.getElementById('viewer-close');if(c)c.click()});await p.waitForTimeout(300);
 await p.evaluate(()=>window.__T().viewClient(window.__S.clients.find(c=>c.id==='c1')));await p.waitForTimeout(600);
 ok(await p.locator('#cv-qcs').count()===1,'a client has 🧮 Quick costing');
 await p.evaluate(()=>{const c=document.getElementById('viewer-close');if(c)c.click()});await p.waitForTimeout(300);
 /* a phone */
 await p.setViewportSize({width:390,height:844});await p.evaluate(()=>{window.__S.otab='estim';window.render()});await p.waitForTimeout(400);
 await p.click('.qcs-open');await p.waitForTimeout(600);
 const over=await p.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth);
 ok(over<=1,'fits a phone ('+over+'px)');
 await p.screenshot({path:'h743-phone.png'});
 }catch(err){console.log('FAIL',String(err.message).split('\n').slice(0,6).join(' | '));bad++}
 console.log(bad?'h743: '+bad+' FAILED':'h743: all passed');
 await b.close();process.exit(bad?1:0)})();
