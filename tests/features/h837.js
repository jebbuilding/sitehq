// Self-employed not working for us for a while (made-up people and sites). James, Dec 2026: "i need away to mark self
// empolyed off from working if they arent working for me like for a week but also maybe longer". ⏸ Not working for us
// on their card in People (and ⏸ Longer on ⏰ No hours): a planner entry only James sees; not chased; Book trades warns;
// ▶ Back working ends it. Writes h837*.png.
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
 await p.evaluate(async([site,before,d])=>{const S=window.__S;
   for(const [k] of Object.entries(window.__st)) if(/^sheets\/[^/]+\/entries\//.test(k)) await S.db.doc(k).delete();
   for(const [k,v] of Object.entries(window.__st)) if(/^(plan|planprivate)\//.test(k)) await S.db.doc(k).delete();
   await S.db.doc('sheets/emp1/entries/ch1').set({type:'hours',date:before,job:site,start:'08:00',finish:'16:30',breakMin:30,hours:8,approved:false,created:1,updated:1});
   const st=window.__st['sheets/emp1']||{};await S.db.doc('sheets/emp1').update({details:Object.assign({},st.details||{},{empType:'cis'})});
   await S.db.doc('plan/bk1').set({type:'work',title:'Fit kitchen',site,from:d,to:d,people:['emp1'],vis:'all',created:1});
 },[site,before,lastDay]);
 await p.waitForTimeout(600);
 const today=async()=>{await p.evaluate(()=>{const S=window.__S;S.otab='today';window.render()});await p.waitForTimeout(500);return p.evaluate(()=>{const c=document.querySelector('#main .chs-card');return c?c.innerText:''});};
 let card=await today();
 ok(/Sam Test/.test(card)&&await p.isVisible('#main .chs-away[data-w="emp1"]'),'booked CIS with no hours: listed, with ⏸ Longer');
 /* People: his card */
 const people=async()=>{await p.evaluate(()=>{const S=window.__S;S.otab='people';S.f.prole='';S.open.add('__pemp1');window.render()});await p.waitForTimeout(600);};
 await people();
 ok(await p.isVisible('.awy-set[data-w="emp1"]'),'his card in People has ⏸ Not working for us');
 await p.click('.awy-set[data-w="emp1"]');await p.waitForTimeout(400);
 await p.fill('#awy-from',lastDay);await p.click('#awy-len [data-v="2w"]');await p.fill('#awy-note','On another firm\'s job');
 ok(!(await p.isVisible('#awy-to')),'Last day only shows for To a day');await p.screenshot({path:'h837-form.png'});
 await p.click('#f-save');await p.waitForTimeout(800);
 const rec=await p.evaluate(()=>Object.entries(window.__st).filter(([k])=>/^planprivate\/away-/.test(k)).map(([k,v])=>v));
 const two=await p.evaluate(d=>{const x=new Date(d+'T12:00');x.setDate(x.getDate()+13);return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0')},lastDay);
 ok(rec.length===1&&rec[0].away&&rec[0].type==='holiday'&&rec[0].from===lastDay&&rec[0].to===two&&rec[0].people[0]==='emp1','kept as a planner entry only James sees, for two weeks');
 await people();
 const line=await p.evaluate(()=>{const l=document.querySelector('.awy-line');return l?l.innerText:''});
 ok(/Not working for us until/.test(line)&&/another firm/.test(line),'his card says so ('+line.replace(/\s+/g,' ').slice(0,80)+')');
 await p.locator('.awy-line').screenshot({path:'h837-card.png'});
 card=await today();
 ok(!/Sam Test/.test(card),'not chased for hours while away');
 /* change to until I say */
 await people();await p.click('.awy-ch[data-w="emp1"]');await p.waitForTimeout(400);
 await p.click('#awy-len [data-v="open"]');await p.click('#f-save');await p.waitForTimeout(800);
 await people();
 ok(/until you say/.test(await p.innerText('.awy-line')),'✎ Change › Until I say');
 /* back working */
 await p.click('.awy-back[data-w="emp1"]');await p.waitForTimeout(800);
 await people();
 const r2=await p.evaluate(()=>Object.entries(window.__st).filter(([k])=>/^planprivate\/away-/.test(k)).map(([k,v])=>v));
 const yest=await p.evaluate(()=>{const x=new Date();x.setDate(x.getDate()-1);return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0')});
 ok(r2.length===1&&r2[0].to===yest&&!r2[0].open&&await p.isVisible('.awy-set[data-w="emp1"]'),'▶ Back working ends it yesterday');
 /* ⏸ Longer from ⏰ No hours (the day after he came back, he's on the list again only if booked: he is on lastDay, but that's covered) */
 await p.evaluate(async()=>{for(const [k] of Object.entries(window.__st)) if(/^planprivate\//.test(k)) await window.__S.db.doc(k).delete();});await p.waitForTimeout(400);
 card=await today();
 await p.click('#main .chs-away[data-w="emp1"]');await p.waitForTimeout(400);
 ok((await p.inputValue('#awy-from'))===lastDay,'⏸ Longer opens it from that day');
 await p.click('#awy-len [data-v="1w"]');await p.click('#f-save');await p.waitForTimeout(800);
 card=await today();
 ok(!/Sam Test/.test(card),'and he drops off the list');
 }catch(e){console.log('FAIL',e.message);bad++;}
 console.log(bad?`h837: ${bad} failed`:'h837: all passed');await b.close();process.exit(bad?1:0);
})();
