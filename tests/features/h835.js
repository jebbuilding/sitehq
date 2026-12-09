// Chasing missing hours (made-up people and sites).
// 1. ✕ Not working on a row takes them off the list and records it; ↩ Undo puts them back; ✕ They weren't working too.
// 2. Self-employed (CIS) people are only chased for a day they were booked on the planner, with a tag saying so;
//    their own phone only asks then too. Writes h835*.png.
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
 const setType=async t=>{await p.evaluate(async t=>{const S=window.__S;const st=window.__st['sheets/emp1']||{};await S.db.doc('sheets/emp1').update({details:Object.assign({},st.details||{},{empType:t})});},t);await p.waitForTimeout(500);};
 await p.evaluate(async([site,before])=>{const S=window.__S;
   for(const [k] of Object.entries(window.__st)) if(/^sheets\/[^/]+\/entries\//.test(k)) await S.db.doc(k).delete();
   for(const [k,v] of Object.entries(window.__st)) if(/^sheets\/[^/]+\/signoffs\//.test(k)&&v.type==='prompt') await S.db.doc(k).delete();
   for(const [k,v] of Object.entries(window.__st)) if(/^plan\//.test(k)) await S.db.doc(k).delete();
   await S.db.doc('sheets/emp1/entries/ch1').set({type:'hours',date:before,job:site,start:'08:00',finish:'16:30',breakMin:30,hours:8,approved:false,created:1,updated:1});
 },[site,before]);
 await setType('employed');
 const today=async()=>{await p.evaluate(()=>{const S=window.__S;S.otab='today';window.render()});await p.waitForTimeout(500);return p.evaluate(()=>{const c=document.querySelector('#main .chs-card');return c?c.innerText:''});};
 let card=await today();
 ok(/No hours for/.test(card)&&/Sam Test/.test(card)&&await p.isVisible('#main .chs-off[data-w="emp1"]'),'employed: ⏰ No hours lists Sam with ✕ Not working');
 await p.screenshot({path:'h835-list.png'});
 await p.click('#main .chs-off[data-w="emp1"]');await p.waitForTimeout(700);
 const rec=await p.evaluate(d=>window.__st['todos/chsoff-emp1-'+d],lastDay);
 ok(rec&&rec.kind==='chsoff'&&rec.who==='emp1'&&rec.date===lastDay,'✕ Not working records it (owner-only, todos)');
 card=await today();
 ok(!/No hours for/.test(card)&&/marked not working/.test(card),'Sam drops off the list, with a line saying so');
 await p.screenshot({path:'h835-off.png'});
 await p.click('#main .chs-undo');await p.waitForTimeout(700);
 card=await today();
 ok(/No hours for/.test(card)&&/Sam Test/.test(card)&&!(await p.evaluate(d=>window.__st['todos/chsoff-emp1-'+d],lastDay)),'↩ Undo puts him back');
 ok(await p.evaluate(()=>!(window.__S.binItems||[]).some(x=>/chsoff/.test(JSON.stringify(x)))),'and doesn\'t fill Deleted items');
 const all=await p.innerText('#main .chs-alloff');
 await p.click('#main .chs-alloff');await p.waitForTimeout(700);
 card=await today();
 ok(/weren't working|None of them/.test(all)&&!/No hours for/.test(card),'✕ '+all.trim()+' clears the list');
 await p.click('#main .chs-undo');await p.waitForTimeout(700);
 /* 2. self-employed */
 await setType('cis');
 card=await today();
 ok(!/Sam Test/.test(card),'CIS: not chased just because he usually puts hours in');
 await p.evaluate(async([site,d])=>{await window.__S.db.doc('plan/bk1').set({type:'work',title:'Fit kitchen',site,from:d,to:d,people:['emp1'],vis:'all',created:1});},[site,lastDay]);
 await p.waitForTimeout(600);
 card=await today();
 ok(/Sam Test/.test(card)&&/Self-employed \(CIS\)/.test(card)&&/Booked on/.test(card),'booked on the planner that day: listed, tagged Self-employed (CIS)');
 await p.screenshot({path:'h835-self.png'});
 /* the trade's own nudge */
 const t=await page(ctx,false,false);
 const nudge=async booked=>{await t.evaluate(async([site,before,booked,d])=>{const S=window.__S;S.team.emp1=Object.assign({},S.team.emp1,{details:Object.assign({},(S.team.emp1||{}).details,{empType:'cis'})});S.plan=booked?[{id:'bk1',type:'work',site,from:d,to:d,people:['emp1']}]:[];S.mine.entries=[{id:'ch1',type:'hours',date:before,job:site,start:'08:00',finish:'16:30',hours:8}];S.tab='time';window.render()},[site,before,booked,lastDay]);await t.waitForTimeout(400);return t.isVisible('#main .chs-put[data-d="'+lastDay+'"]');};
 const me=await t.evaluate(()=>window.__S.me);
 ok(me==='emp1','trade page is Sam');
 ok(!(await nudge(false)),'CIS trade not booked: his phone doesn\'t ask for that day');
 ok(await nudge(true),'booked: it asks');
 await t.close();
 }catch(e){console.log('FAIL',e.message);bad++;}
 console.log(bad?`h835: ${bad} failed`:'h835: all passed');await b.close();process.exit(bad?1:0);
})();
