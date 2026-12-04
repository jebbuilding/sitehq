// Day work on a cost-plus job (made-up data), James Dec 2026: "day work … goes straight into the cost plus sheet if that is
// how the job is set up". Sam has 8 h + 6 h on timesheets at 9 Test Close and day work there: 2 h on a timesheet day (counted
// once, in the timesheet), 3 h on a day with no timesheet, 2 h already billed on a day work sheet. Fixed price counts only the
// timesheets; cost plus counts 19 h and charges 17 h, and the day work invoiced that way shows as billed on the Day work page.
const fs=require('fs');const {chromium}=require('playwright');
let src=fs.readFileSync('harness8src.js','utf8');
const c=fs.readFileSync('crawl.js','utf8');const seedDef=c.slice(c.indexOf('const seed='),c.indexOf("src=src.replace('const store={}"));eval(seedDef.replace('const seed=','global.seed='));
const pad=n=>String(n).padStart(2,'0');const isoD=x=>x.getFullYear()+'-'+pad(x.getMonth()+1)+'-'+pad(x.getDate());
const D=(n)=>{const x=new Date();x.setDate(x.getDate()-n);return x;};
const J='9 Test Close, Exmouth';
const extra=`store["todos/c9"]={kind:"client",name:"Mr Cost Test",email:"cost@example.com",site:"${J}",work:"Kitchen extension",stage:"won",created:1};
store["sites/sx"]={name:"${J}"};
store["sheets/emp1/entries/jx1"]={type:"hours",date:"${isoD(D(3))}",job:"${J}",start:"08:00",finish:"16:30",breakMin:30,hours:8,created:1};
store["sheets/emp1/entries/jx2"]={type:"hours",date:"${isoD(D(2))}",job:"${J}",start:"08:00",finish:"14:30",breakMin:30,hours:6,created:2};
store["sheets/emp1/entries/dw1"]={type:"job",kind:"extra",date:"${isoD(D(3))}",job:"${J}",hours:2,task:"Test extra socket",created:3};
store["sheets/emp1/entries/dw2"]={type:"job",kind:"extra",date:"${isoD(D(1))}",job:"${J}",hours:3,task:"Test moved radiator",created:4};
store["sheets/emp1/entries/dw3"]={type:"job",kind:"extra",date:"${isoD(D(4))}",job:"${J}",hours:2,task:"Test boxed pipes",billed:"INV-TEST-1",created:5};
store["sheets/emp1/invoices/ix"]={number:"77",invDate:"${isoD(D(1))}",amount:500,site:"${J}",status:"approved",sentAt:1};
store["todos/rc-j1"]={kind:"acrcpt",supplier:"Jewson",date:"${isoD(D(2))}",total:120,vat:20,cat:"mat",paid:"card",status:"done",site:"${J}",created:1};
store["todos/rc-j2"]={kind:"acrcpt",supplier:"Screwfix",date:"${isoD(D(1))}",total:60,vat:10,cat:"mat",paid:"card",status:"done",site:"${J}",created:2};`;
src=src.replace('store["sheets/"+E]={name:"Sam Test",updated:Date.now()};','store["sheets/"+E]={name:"Sam Test",updated:Date.now(),details:{empType:"employed"}};');
src=src.replace('const store={}, listeners=[];','const store={}, listeners=[];window.__st=store;window.__blobs={};'+seed+extra);
eval(src.slice(src.indexOf('const fake='),src.indexOf('(async()=>{\n  const b=await chromium.launch();')).replace('const fake=','global.fake='));
let page_src=fs.readFileSync('timesheets.html','utf8');
let bad=0;const ok=(cond,what)=>{console.log((cond?'✅ ':'❌ ')+what);if(!cond)bad++;};
ok(page_src.includes('const S = {\n  db: null')&&page_src.includes('function render() {'),'test hooks found');
page_src=page_src.replace('const S = {\n  db: null','const S=window.__S={db:null').replace('function render() {','window.render=render;function render() {');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:1200,height:1000}});ctx.setDefaultTimeout(8000);const p=await ctx.newPage();p.on('pageerror',e=>{console.log('ERR',e.message);bad++;});
 await ctx.route(/^https?:\/\//,r=>r.abort());
 const st=()=>p.evaluate(()=>window.__st);
 try{await p.setContent('<!doctype html><html><head><meta charset=utf8></head><body>'+fake(true)+page_src+'</body></html>');await p.waitForTimeout(2000);await p.keyboard.press('Escape');
 await p.click('#tabs .tab[data-t=accounts]');await p.waitForTimeout(300);
 await p.click('#ac-tabs button[data-v=jobs]');await p.waitForTimeout(300);
 await p.click('#jc-rates');await p.waitForTimeout(200);await p.fill('#jr-emp1','30');await p.click('#f-save');await p.waitForTimeout(400);
 await p.click(`.jc-row[data-s="${J}"]`);await p.waitForTimeout(300);
 let m=await p.innerText('#main');
 ok(/14 h labour/.test(m),'fixed price: only the timesheet hours (14 h) – day work is billed on its own sheets');
 await p.click('#jc-mode button[data-v=costplus]');await p.waitForTimeout(400);
 m=await p.innerText('#main');
 ok(/19 h labour/.test(m),'cost plus: + 3 h day work on a day with no timesheet + 2 h already billed = 19 h; the 2 h on a timesheet day isn\'t counted again');
 ok(/Not invoiced yet\s+£1,427\.50/.test(m),'not invoiced: labour 17 h × £40 = £680 + £172.50 + £575 = £1,427.50 (the day work already billed isn\'t charged again)');
 ok(/day work/.test(await p.innerText('.jc-tbl')),'the labour table says which hours are day work');
 await p.screenshot({path:'h773-costplus.png',fullPage:true});
 await p.click('#jc-inv');await p.waitForTimeout(1200);
 const all=Object.values(await st());
 const inv=all.find(v=>v&&v.kind==='sale'&&v.type==='invoice'&&v.site===J);
 ok(inv&&/Labour – Sam Test: 17 h @ £40\.00\/h/.test(inv.lines[0].d),'the draft invoice charges 17 h: '+(inv&&inv.lines[0].d));
 /* Day work page: the day work invoiced through cost plus shows as billed, so it can't go on a day work sheet too */
 const go=async(f)=>{await p.evaluate((f)=>{const S=window.__S;S.f.dwf=f;S.otab='daywork';window.render()},f);await p.waitForTimeout(400);return p.innerText('#main');};
 const open=await go('open');const billed=await go('billed');
 ok(!/Mr Cost Test/.test(open)&&/Mr Cost Test · 7 h · £280.00/.test(billed),'Day work: all 7 h are under Billed once the cost plus invoice is made – nothing left to put on a day work sheet as well');
 }catch(e){console.log('FAIL',e.message);bad++;}
 console.log(bad?`h773: ${bad} failed`:'h773: all passed');await b.close();process.exit(bad?1:0);
})();
