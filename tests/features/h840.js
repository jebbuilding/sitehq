// Normal hours a week per person (made-up people and sites). James, Dec 2026: "i need to adjust the normal amount of hours
// per week a employee works as some do different". ⏰ Working day: the days they work and their normal hours a week (worked
// out, or typed); the People card shows it; ✅ Close the week shows normal and over; not chased on a day they don't work.
// Writes h840*.png.
const fs=require('fs');const {chromium}=require('playwright');
let src=fs.readFileSync('harness8src.js','utf8');
const c=fs.readFileSync('crawl.js','utf8');const seedDef=c.slice(c.indexOf('const seed='),c.indexOf("src=src.replace('const store={}"));eval(seedDef.replace('const seed=','global.seed='));
src=src.replace('const store={}, listeners=[];','const store={}, listeners=[];window.__st=store;window.__blobs={};'+seed);
eval(src.slice(src.indexOf('const fake='),src.indexOf('(async()=>{\n  const b=await chromium.launch();')).replace('const fake=','global.fake='));
let bad=0;const ok=(cond,what)=>{console.log((cond?'✅ ':'❌ ')+what);if(!cond)bad++;};
const DD='function detailsDone(d) {\n  return !!(d && d.confirmedAt);\n}';
const OLD='const smvIsOld = () => /(^|\\.)claude(usercontent)?\\.(ai|com)$/i.test(location.hostname || "");';
let page_src=fs.readFileSync('timesheets.html','utf8');
ok(page_src.includes('const S = {\n  db: null')&&page_src.includes(DD)&&page_src.split(OLD).length===2,'test hooks found');
page_src=page_src.replace(OLD,'const smvIsOld = () => window.__old === true;').replace('const S = {\n  db: null','const S=window.__S={db:null').replace('function render() {','window.render=render;function render() {');
const pad=n=>String(n).padStart(2,'0');const fmt=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const lastDay=(()=>{const d=new Date();d.setDate(d.getDate()-1);while(d.getDay()===0||d.getDay()===6)d.setDate(d.getDate()-1);return fmt(d)})();
const before=(()=>{const d=new Date(lastDay+'T12:00');d.setDate(d.getDate()-1);while(d.getDay()===0||d.getDay()===6)d.setDate(d.getDate()-1);return fmt(d)})();
const page=async(ctx,owner,old)=>{const p=await ctx.newPage();p.on('pageerror',e=>{console.log('ERR',e.message);bad++;});
 await p.setContent('<!doctype html><html><head><meta charset=utf8></head><body>'+(old?'<script>window.__old=true</script>':'')+fake(owner)+(owner?page_src:page_src.replace(DD,'function detailsDone(d){return true}'))+'</body></html>');await p.waitForTimeout(2300);await p.keyboard.press('Escape');return p;};
(async()=>{const b=await chromium.launch();
 try{
 const ctx=await b.newContext({viewport:{width:1150,height:1000}});ctx.setDefaultTimeout(8000);
 await ctx.route(/^https?:\/\//,r=>r.abort());
 const p=await page(ctx,true,false);
 await p.click('#nl-tog');await p.waitForTimeout(300);
 const site=await p.evaluate(()=>window.__S.sites[0].name);
 await p.evaluate(async([site,before])=>{const S=window.__S;
   for(const [k] of Object.entries(window.__st)) if(/^sheets\/[^/]+\/entries\//.test(k)) await S.db.doc(k).delete();
   for(const [k] of Object.entries(window.__st)) if(/^(plan|planprivate)\//.test(k)) await S.db.doc(k).delete();
   const st=window.__st['sheets/emp1']||{};await S.db.doc('sheets/emp1').update({details:Object.assign({},st.details||{},{empType:'employed'}),day:null});
   await S.db.doc('sheets/emp1/entries/ch1').set({type:'hours',date:before,job:site,start:'08:00',finish:'16:30',breakMin:30,hours:8,approved:false,created:1,updated:1});
 },[site,before]);await p.waitForTimeout(600);
 /* People › Sam › ⏰ Working day */
 await p.evaluate(()=>{const S=window.__S;S.otab='people';S.f.prole='';S.open.add('__pemp1');window.render()});await p.waitForTimeout(600);
 await p.click('.pp-day[data-w="emp1"]');await p.waitForTimeout(400);
 ok(await p.locator('#md-days [aria-pressed="true"]').count()===5,'⏰ Working day: Mon–Fri to start with');
 ok(/5 days × 8 h = 40 hours a week/.test(await p.innerText('#md-auto')),'normal week worked out: 5 days × 8 h = 40 hours');
 await p.click('#md-days [data-d="5"]');await p.waitForTimeout(200);
 ok(/4 days × 8 h = 32 hours/.test(await p.innerText('#md-auto')),'take Friday off: 32 hours');
 await p.fill('#md-wk','30');await p.waitForTimeout(200);
 ok(/Typed in/.test(await p.innerText('#md-auto')),'type a different number');
 await p.screenshot({path:'h840-form.png'});
 await p.click('#f-save');await p.waitForTimeout(700);
 const day=await p.evaluate(()=>window.__st['sheets/emp1'].day);
 ok(day&&day.days.join()==='1,2,3,4'&&day.weekHrs===30,'saved: Mon–Thu, 30 hours a week');
 await p.evaluate(()=>{window.render()});await p.waitForTimeout(400);
 ok(/30 h a week/.test(await p.innerText('.pp-day[data-w="emp1"]')),'his card shows 30 h a week');
 /* chased only on his days */
 const lastDow=await p.evaluate(d=>new Date(d+'T12:00').getDay(),lastDay);
 await p.evaluate(async dow=>{const st=window.__st['sheets/emp1'];await window.__S.db.doc('sheets/emp1').update({day:Object.assign({},st.day,{days:[1,2,3,4,5].filter(x=>x!==dow)})})},lastDow);await p.waitForTimeout(500);
 await p.evaluate(()=>{const S=window.__S;S.otab='today';window.render()});await p.waitForTimeout(500);
 ok(!/Sam Test/.test(await p.evaluate(()=>{const c=document.querySelector('#main .chs-card');return c?c.innerText:''})),'not chased for hours on a day he doesn\'t work');
 await p.evaluate(async()=>{const st=window.__st['sheets/emp1'];await window.__S.db.doc('sheets/emp1').update({day:Object.assign({},st.day,{days:[1,2,3,4,5]})})});await p.waitForTimeout(500);
 await p.evaluate(()=>{window.render()});await p.waitForTimeout(400);
 ok(/Sam Test/.test(await p.evaluate(()=>{const c=document.querySelector('#main .chs-card');return c?c.innerText:''})),'and chased when it is one of his days');
 /* close the week: 32 h against a normal 30 */
 const mon=await p.evaluate(()=>{const d=new Date();d.setDate(d.getDate()-((d.getDay()+6)%7)-14);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')});
 await p.evaluate(async([site,mon])=>{const S=window.__S;
   for(let i=0;i<4;i++){const d=new Date(mon+'T12:00');d.setDate(d.getDate()+i);const ds=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
     await S.db.doc('sheets/emp1/entries/w'+i).set({type:'hours',date:ds,job:site,start:'08:00',finish:'16:30',breakMin:30,hours:8,approved:true,created:10+i,updated:10+i});}
   S.week=new Date(mon+'T00:00');S.otab='time';window.render();},[site,mon]);
 await p.waitForTimeout(700);
 await p.click('#wkc-open');await p.waitForTimeout(600);
 const row=await p.evaluate(()=>{const tr=[...document.querySelectorAll('#viewer-body .wkc-tbl tbody tr')].find(r=>/Sam Test/.test(r.innerText));return tr?tr.innerText.replace(/\s+/g,' '):''});
 ok(/normal 30/.test(row)&&/2(\.00)? over/.test(row),'✅ Close the week: 32 h, normal 30, 2 over ('+row+')');
 await p.locator('#viewer-body .wkc-tbl').screenshot({path:'h840-close.png'});
 }catch(e){console.log('FAIL',e.message);bad++;}
 console.log(bad?`h840: ${bad} failed`:'h840: all passed');await b.close();process.exit(bad?1:0);
})();
