// Accounts, 22 Dec 2026 (James, made-up figures). 📒 Chart of accounts works from his own year end: put in 30 June, it
// shows that year with the year before beside it, any earlier year, or his own dates; the overview follows. Receipts: a
// trade's receipt opens up with its picture and details, and the picture of a filed one goes full screen. 💳 Paid / not
// paid: NOT PAID and PAID are two separate areas. And the trades' sign-in poster is on a site with the visitors' QR.
const fs=require('fs');const {chromium}=require('playwright');
let src=fs.readFileSync('harness8src.js','utf8');
const c=fs.readFileSync('crawl.js','utf8');const seedDef=c.slice(c.indexOf('const seed='),c.indexOf("src=src.replace('const store={}"));eval(seedDef.replace('const seed=','global.seed='));
const pad=n=>String(n).padStart(2,'0');const D=x=>x.getFullYear()+'-'+pad(x.getMonth()+1)+'-'+pad(x.getDate());
const T=new Date();const ey=(T.getMonth()>5?T.getFullYear()+1:T.getFullYear());/* this year ends 30 June ey */
const day=n=>{const d=new Date();d.setDate(d.getDate()+n);return D(d)};
const extra='store["todos/acct"]={kind:"acct",accounts:[{id:"a1",name:"Test bank"}],rules:[]};'+
 'store["todos/atx-a1-x"]={kind:"acctx",acc:"a1",month:"x",tx:[{id:"t1",date:"'+(ey-1)+'-07-02",desc:"TIMBER",amt:-100,cat:"mat"},{id:"t2",date:"'+(ey-1)+'-06-29",desc:"TIMBER",amt:-40,cat:"mat"},{id:"t3",date:"'+(ey-2)+'-06-30",desc:"TIMBER",amt:-7,cat:"mat"}]};'+
 'store["sheets/emp1/invoices/rc-1"]={kind:"receipt",type:"fuel",supplier:"Test Fuel Stop",amount:45.5,date:"'+day(-2)+'",site:"4 Rolle Road, Exmouth",paidBy:"company",notes:"Van to site",fileId:"f1",fileName:"r.jpg",contentType:"image/jpeg",sentAt:Date.now()};'+
 'store["todos/rc-z1"]={kind:"acrcpt",status:"done",type:"receipt",paid:"card",date:"'+day(-3)+'",total:12,vat:2,cat:"mat",supplier:"Test Shop",assetId:"f2",ctype:"image/jpeg"};'+
 'store["sheets/emp1/invoices/iv-p"]={number:"P9",amount:250,status:"paid",paidOn:"'+day(-4)+'",paidAt:Date.now(),sentAt:Date.now(),fileName:"a.pdf",contentType:"application/pdf",assetId:"x"};'+
 'store["sheets/emp1/invoices/iv-u"]={number:"U9",amount:90,status:"approved",sentAt:Date.now(),invDate:"'+day(-50)+'",fileName:"a.pdf",contentType:"application/pdf",assetId:"x"};';
src=src.replace('const store={}, listeners=[];','const store={}, listeners=[];window.__st=store;window.__blobs={};'+seed+extra);
eval(src.slice(src.indexOf('const fake='),src.indexOf('(async()=>{\n  const b=await chromium.launch();')).replace('const fake=','global.fake='));
const page_src=fs.readFileSync('timesheets.html','utf8').replace('const S = {\n  db: null','const S=window.__S={db:null').replace('function render() {','window.render=render;function render() {');
let bad=0;const ok=(cond,what)=>{console.log((cond?'✅ ':'❌ ')+what);if(!cond)bad++;};
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:820,height:1100}});ctx.setDefaultTimeout(8000);
 await ctx.route(/^https?:\/\//,r=>r.request().url()==='https://sitehq.test/'?r.fulfill({contentType:'text/html',body:'<!doctype html><html><head><meta charset=utf8></head><body>'+fake(true)+page_src+'</body></html>'}):r.abort());
 await ctx.addInitScript(()=>{try{localStorage.setItem('jeb.newlook','1')}catch(e){}});
 const p=await ctx.newPage();p.on('pageerror',e=>{console.log('ERR',e.message);bad++;});
 const ac=async t=>{await p.evaluate(t=>{const S=window.__S;S.otab='accounts';S.f.act=t;window.render()},t);await p.waitForTimeout(500);};
 try{await p.goto('https://sitehq.test/');await p.waitForTimeout(2500);await p.keyboard.press('Escape');
 await ac('coa');
 ok(/Not sure\?/.test(await p.innerText('#main')),'it asks for the year end, and says where to find it');
 await p.fill('#coa-ye',(ey-1)+'-06-30');await p.waitForTimeout(500);
 ok((await p.evaluate(()=>window.__st['todos/acct'])).yearEnd==='06-30'&&(await p.evaluate(()=>window.__st['todos/acct'])).accounts.length===1,'the year end is saved, and the bank account is still there');
 const row=async()=>(await p.locator('.coa-tbl tr',{has:p.locator('td',{hasText:/^5000$/})}).innerText()).replace(/\s+/g,' ');
 let r=await row();ok(/£-100\.00 £-40\.00/.test(r),'1 July to 30 June: £100 of materials, £40 the year before – '+r);
 ok(new RegExp('1 Jul '+(ey-1)+' – 30 Jun '+ey).test(await p.innerText('#main')),'the dates are shown');
 await p.screenshot({path:'h853-coa.png',fullPage:true});
 await p.selectOption('#coa-per','ay1');await p.waitForTimeout(400);r=await row();ok(/£-40\.00 £-7\.00/.test(r),'last year: £40, and £7 the year before');
 ok(!(await p.isVisible('#coa-from')),'From and To stay hidden until he picks his own dates');await p.selectOption('#coa-per','own');await p.waitForTimeout(400);await p.fill('#coa-from',(ey-2)+'-06-01');await p.waitForTimeout(400);await p.fill('#coa-to',(ey-1)+'-12-31');await p.waitForTimeout(400);
 r=await row();ok(/£-147\.00/.test(r),'his own dates: £147');
 await p.evaluate(()=>{window.__S.f.acp='';});await ac('over');
 ok(/Your accounting year, 1 Jul/.test(await p.innerText('#main'))&&await p.locator('#ac-per [data-v=ay0][aria-pressed=true]').count()===1,'the overview opens on his year too');
 /* receipts */
 await ac('rcpt');await p.locator('.ac-trc .acv-tro').first().click();await p.waitForTimeout(400);
 const t=await p.innerText('#sheet');ok(/Test Fuel Stop · £45\.50/.test(t)&&/Van to site/.test(t)&&/Rolle Road/.test(t)&&await p.locator('#atr-img img').count()===1,'a trade\'s receipt opens up: picture, site, notes, amount');
 await p.waitForTimeout(3500);await p.screenshot({path:'h853-receipt.png'});
 await p.click('#atr-img');await p.waitForTimeout(400);ok(await p.evaluate(()=>!document.getElementById('fileview').hidden),'and the picture goes full screen');
 await p.evaluate(()=>{document.getElementById('fileview').hidden=true;});await p.click('#sheet #f-cancel');await p.waitForTimeout(400);
 await p.locator('.acv-item',{hasText:'Test Shop'}).click();await p.waitForTimeout(400);await p.click('.acv-tools .acv-full');await p.waitForTimeout(400);
 ok(await p.evaluate(()=>!document.getElementById('fileview').hidden),'a filed one has Full screen');await p.evaluate(()=>{document.getElementById('fileview').hidden=true;});
 /* paid / not paid */
 await ac('due');const no=await p.innerText('#ad-no'),yes=await p.innerText('#ad-yes');
 ok(/U9/.test(no)&&!/P9/.test(no)&&/P9/.test(yes)&&!/U9/.test(yes),'not paid and paid are two areas, each with its own');
 await p.screenshot({path:'h853-due.png',fullPage:true});
 /* the poster */
 await p.evaluate(async()=>{const S=window.__S;S.qrSites=[{id:'q1',site:'4 Rolle Road, Exmouth',at:Date.now(),version:9}];S.otab='projects';S.f.projList=false;S.f.proj='4 Rolle Road, Exmouth';S.f.pjtab='overview';window.render()});await p.waitForTimeout(500);
 ok(await p.locator('.qrcard .qr-app').count()===1&&/Visitors' poster/.test(await p.locator('.qrcard .qr-go').innerText()),'with the visitors\' QR set up, the trades\' sign-in poster is still there');
 }catch(e){console.log('❌ '+e.message.split('\n').slice(0,3).join(' '));bad++;}
 await b.close();console.log(bad?'FAILED '+bad:'ALL OK');process.exit(bad?1:0);})();
