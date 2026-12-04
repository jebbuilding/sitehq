// Wages from the timesheets (James, Dec 2026 – the accounts joined up: "all"; made-up people and figures). Last
// week was closed: Sam (CIS 20%) £1,000 gross, £800 to pay; Pat (self-employed, not CIS) £500; Lee (employee) £600
// before tax. The bank statement: "SAM TEST" −£800, "PAT TEST" −£500 and "LEE TEST WAGES" −£492.10 (after tax and NI)
// in the days after that Friday, and "OTHER" −£800 a month earlier. Bringing it in links all three to the week
// ("3 wage payments matched"), Sam's and Pat's as Subcontractors and Lee's as Wages; the month-old one is left. The
// week's pay table says ✓ paid for each. Lee's cost an hour in job costs comes from his wage calculation.
const fs=require('fs');const {chromium}=require('playwright');
let src=fs.readFileSync('harness8src.js','utf8');
const c=fs.readFileSync('crawl.js','utf8');const seedDef=c.slice(c.indexOf('const seed='),c.indexOf("src=src.replace('const store={}"));eval(seedDef.replace('const seed=','global.seed='));
const pad=n=>String(n).padStart(2,'0');const isoD=x=>x.getFullYear()+'-'+pad(x.getMonth()+1)+'-'+pad(x.getDate());const uk=x=>pad(x.getDate())+'/'+pad(x.getMonth()+1)+'/'+x.getFullYear();
const mon=new Date();mon.setHours(12,0,0,0);mon.setDate(mon.getDate()-((mon.getDay()+6)%7)-7);/* last week's Monday */
const day=n=>{const x=new Date(mon);x.setDate(x.getDate()+n);return x;};
const W=isoD(mon);
const ent=(w,id,h)=>`store["sheets/${w}/entries/${id}"]={type:"hours",date:"${isoD(day(1))}",job:"12 Marine Way, Exmouth",start:"08:00",finish:"16:30",breakMin:30,hours:${h},approved:true,created:1};`;
const extra=`store["todos/payrates"]={kind:"payrates",per:{emp1:25,sub787:20,emp787:15}};`+ent("emp1","h787a",8)+ent("sub787","h787b",8)+ent("emp787","h787c",8)+`store["todos/cissubs"]={kind:"cissubs",subs:{emp1:{cis:true,rate:"20"}}};`+
 `store["sheets/sub787"]={name:"Pat Test",details:{empType:"selfemp",fullName:"Pat Test"}};`+
 `store["sheets/emp787"]={name:"Lee Test",details:{empType:"employed",fullName:"Lee Test"}};`+
 `store["todos/wc-lee"]={kind:"wagecalc",name:"Lee Test",rate:15,salary:0,van:0,vanMode:"none",eePen:5,erPen:3,other:0,hol:28,days:260,hrs:8,charge:0};`+
 `store["todos/wkclose-${W}"]={kind:"weekclose",week:"${W}",closedAt:1,rows:[{id:"emp1",name:"Sam Test",hours:40,rate:25,gross:1000,cis:20,ded:200,net:800},{id:"sub787",name:"Pat Test",hours:25,rate:20,gross:500,cis:null,ded:0,net:500},{id:"emp787",name:"Lee Test",hours:40,rate:15,gross:600,cis:null,ded:0,net:600}]};`;
src=src.replace('const store={}, listeners=[];','const store={}, listeners=[];window.__st=store;window.__blobs={};'+seed+extra);
eval(src.slice(src.indexOf('const fake='),src.indexOf('(async()=>{\n  const b=await chromium.launch();')).replace('const fake=','global.fake='));
const page_src=fs.readFileSync('timesheets.html','utf8').replace('const S = {\n  db: null','const S=window.__S={db:null').replace('function render() {','window.render=render;function render() {')
 .replace('function wkcOpen() {','window.__wkc=()=>wkcOpen();function wkcOpen() {').replace('const jcCostRate = (who) => {','window.__jcr=(w)=>jcCostRate(w);const jcCostRate = (who) => {');
let bad=0;const ok=(cond,what)=>{console.log((cond?'✅ ':'❌ ')+what);if(!cond)bad++;};
ok(page_src.includes('window.__wkc=')&&page_src.includes('window.__jcr='),'test hooks found');
const csv=['Date,Type,Description,Paid out,Paid in,Balance',
 `${uk(day(-30))},FPO,OTHER,800.00,,9200.00`,
 `${uk(day(4))},FPO,SAM TEST,800.00,,8400.00`,
 `${uk(day(4))},FPO,PAT TEST,500.00,,7900.00`,
 `${uk(day(5))},FPO,LEE TEST WAGES,492.10,,7407.90`].join('\r\n');
fs.writeFileSync('h787-bank.csv',csv);
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:1100,height:1000}});ctx.setDefaultTimeout(8000);const p=await ctx.newPage();p.on('pageerror',e=>{console.log('ERR',e.message);bad++;});await ctx.route(/^https?:\/\//,r=>r.abort());
 const lastToast=()=>p.evaluate(()=>{const t=[...document.querySelectorAll('.toast')];return t.map(x=>x.textContent).join(' | ')});
 try{await p.setContent('<!doctype html><html><head><meta charset=utf8></head><body>'+fake(true)+page_src+'</body></html>');await p.waitForTimeout(2000);await p.keyboard.press('Escape');
 await p.click('#tabs .tab[data-t=accounts]');await p.waitForTimeout(300);
 await p.click('#ac-tabs button[data-v=bank]');await p.waitForTimeout(200);
 await p.click('#ac-newacc');await p.waitForTimeout(200);await p.fill('#aa-n','Business account');await p.fill('#aa-b','Test Bank');await p.fill('#aa-l','1234');await p.click('#f-save');await p.waitForTimeout(400);
 await p.setInputFiles('#main .ac-file','h787-bank.csv');await p.waitForTimeout(1200);
 ok(/3 wage payments matched to the timesheets/.test(await lastToast()),'3 wage payments matched: '+await lastToast());
 const tx=Object.values(await p.evaluate(()=>window.__st)).filter(v=>v&&v.kind==='acctx').flatMap(v=>v.tx);
 const by=d=>tx.find(t=>t.desc.startsWith(d));
 ok(by('SAM TEST').link&&by('SAM TEST').link.t==='wage'&&by('SAM TEST').link.id==='emp1'&&by('SAM TEST').cat==='subs','Sam −£800 → his pay for the week, Subcontractors');
 ok(by('PAT TEST').link&&by('PAT TEST').link.id==='sub787'&&by('PAT TEST').cat==='subs','Pat −£500 → his pay, Subcontractors');
 ok(by('LEE TEST WAGES').link&&by('LEE TEST WAGES').link.id==='emp787'&&by('LEE TEST WAGES').cat==='wages','Lee −£492.10 (after tax) → his pay by name, Wages');
 ok(!by('OTHER').link,'the payment a month earlier is left');
 await p.evaluate(w=>{const S=window.__S;S.week=new Date(w+'T12:00:00');window.__wkc()},W);await p.waitForTimeout(500);
 const tb=await p.innerText('.wkc-tbl');
 ok((tb.match(/✓ paid/g)||[]).length===3,'the week\'s pay table: ✓ paid for all three');
 await p.locator('.wkc-tbl').scrollIntoViewIfNeeded();
 if(await p.isVisible('#nl-tog'))await p.evaluate(()=>document.getElementById('nl-tog').click());await p.waitForTimeout(300);
 await p.locator('.wkc-tbl').screenshot({path:'h787-paid.png'});
 const r=await p.evaluate(()=>window.__jcr('emp787'));
 ok(r>15&&r<40,'Lee\'s cost an hour for job costs comes from his wage calculation: £'+r);
 }catch(e){console.log('FAIL',e.message);bad++;}
 console.log(bad?`h787: ${bad} failed`:'h787: all passed');await b.close();process.exit(bad?1:0);
})();
