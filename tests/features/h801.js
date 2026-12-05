// Programmes together (James, Dec 2026: "in the programme for each site each category should be colour coded ... lay
// into the calendar to see problems ... overlay multi programmes to see conflicts"; made-up jobs). Two jobs' programmes,
// both wanting a roofer (Dave Slate) the same week. 📅 Planner › Jobs timeline: the stage bars take their trade's colour,
// with a key; ⚠ the list says Dave Slate is down for 2 jobs at once, and Roofer is on 2 jobs at once; emp1 booked on
// both jobs one day is a clash too, and his time off shows as a 🏖 line. Ticking one job hides the clashes. On a site's
// programme the rows are coloured by trade, with the key, and 🧩 With the other jobs opens the timeline.
// Writes h801-timeline.png and h801-programme.png.
const fs=require('fs');const {chromium}=require('playwright');
let src=fs.readFileSync('harness8src.js','utf8');
const c=fs.readFileSync('crawl.js','utf8');const seedDef=c.slice(c.indexOf('const seed='),c.indexOf("src=src.replace('const store={}"));eval(seedDef.replace('const seed=','global.seed='));
const mon=(()=>{const x=new Date();x.setDate(x.getDate()-((x.getDay()+6)%7));return x;})();
const d=(n)=>{const x=new Date(mon);x.setDate(x.getDate()+n);return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');};
const A='4 Rolle Road, Exmouth',B='12 Marine Way, Exmouth';
const prog=(id,site,st)=>`store["todos/${id}"]={kind:"programme",site:"${site}",start:"${d(7)}",stages:${JSON.stringify(st)}};`;
const extra=prog('prog-4-rolle-road-exmouth',A,[{id:'a1',name:'Groundworks',days:5,trade:'Groundworker'},{id:'a2',name:'Roof',days:5,after:'a1',trade:'Roofer',who:'Dave Slate'}])
+prog('prog-12-marine-way-exmouth',B,[{id:'b1',name:'Strip roof',days:5,trade:'Roofer',who:'Dave Slate'},{id:'b2',name:'Electrics',days:3,after:'b1',trade:'Electrician'}])
+`store["plan/prg-a-a1"]={type:"work",title:"Groundworks",site:"${A}",from:"${d(7)}",to:"${d(11)}",people:[],vis:"all",progId:"prog-4-rolle-road-exmouth",stageId:"a1",created:1};
store["plan/prg-a-a2"]={type:"work",title:"Roof",site:"${A}",from:"${d(14)}",to:"${d(18)}",people:["emp1"],vis:"all",progId:"prog-4-rolle-road-exmouth",stageId:"a2",created:1};
store["plan/prg-b-b1"]={type:"work",title:"Strip roof",site:"${B}",from:"${d(14)}",to:"${d(18)}",people:["emp1"],vis:"all",progId:"prog-12-marine-way-exmouth",stageId:"b1",created:1};
store["plan/prg-b-b2"]={type:"work",title:"Electrics",site:"${B}",from:"${d(21)}",to:"${d(23)}",people:[],vis:"all",progId:"prog-12-marine-way-exmouth",stageId:"b2",created:1};
store["plan/hol1"]={type:"holiday",title:"Holiday",from:"${d(28)}",to:"${d(29)}",people:["emp1"],vis:"all",created:1};`;
src=src.replace('const store={}, listeners=[];','const store={}, listeners=[];window.__st=store;window.__blobs={};'+seed+extra);
eval(src.slice(src.indexOf('const fake='),src.indexOf('(async()=>{\n  const b=await chromium.launch();')).replace('const fake=','global.fake='));
const page_src=fs.readFileSync('timesheets.html','utf8').replace('const S = {\n  db: null','const S=window.__S={db:null').replace('function render() {','window.render=render;window.__T=()=>({pgcColour});function render() {');
let bad=0;const ok=(cond,what)=>{console.log((cond?'✅ ':'❌ ')+what);if(!cond)bad++;};
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:1300,height:1100}});ctx.setDefaultTimeout(8000);
 await ctx.route(/^https?:\/\//,r=>r.abort());
 const p=await ctx.newPage();p.on('pageerror',e=>{console.log('ERR',e.message);bad++;});
 try{await p.setContent('<!doctype html><html><head><meta charset=utf8></head><body>'+fake(true)+page_src+'</body></html>');await p.waitForTimeout(2000);await p.keyboard.press('Escape');
 if(await p.isVisible('#nl-tog'))await p.evaluate(()=>document.getElementById('nl-tog').click());await p.waitForTimeout(300);
 await p.evaluate(()=>{window.__S.otab='planner';window.__S.f.pmode='stages';window.__S.week=new Date();window.render()});await p.waitForTimeout(600);
 const key=await p.innerText('.pgx-key');
 ok(/Roofer/.test(key)&&/Groundworker/.test(key)&&/Electrician/.test(key),'a key with each trade');
 const roofCol=await p.evaluate(()=>window.__T().pgcColour('Roofer'));
 const st=await p.getAttribute('.pbs-bar[data-p="prg-a-a2"]','style');
 ok(st.includes('--pc:'+roofCol),'the roof stage bar is the roofer colour');
 const list=await p.innerText('.pgx-list');
 ok(/Dave Slate is down for 2 jobs at once/.test(list),'⚠ Dave Slate on two jobs at once');
 ok(/Sam Test is on 2 jobs/.test(list),'⚠ Sam booked on both jobs');
 ok(/Roofer on 2 jobs at once/.test(list),'👀 Roofer wanted on two jobs at once');
 ok(await p.locator('.pgx-c.bad').count()>0,'red days on the ⚠ Clashes line');
 ok(/🏖 Sam Test/.test(await p.innerText('.pbs')),'his time off shows as a line');
 await p.screenshot({path:'h801-timeline.png',fullPage:true});
 await p.click('.pgx-s[data-s="'+'4 Rolle Road, Exmouth'+'"]');await p.waitForTimeout(400);
 const l1=await p.innerText('.pgx-list');ok(!(await p.innerText('.pbs')).includes('Marine Way')&&!/Dave Slate|Roofer on/.test(l1)&&/Sam Test is on 2 jobs/.test(l1),'one job ticked: only that job; the clashes between the programmes go, Sam still double-booked');
 await p.click('.pgx-all');await p.waitForTimeout(300);
 await p.evaluate(()=>{const S=window.__S;S.otab='projects';S.f.proj='4 Rolle Road, Exmouth';S.f.projList=false;S.f.pjtab='programme';window.render()});await p.waitForTimeout(600);await p.click('.pjtst-b[data-t=programme]');await p.waitForTimeout(600);
 const rows=await p.$$eval('.pg-tbl tr.pgx-tr',t=>t.map(r=>r.getAttribute('style')));
 ok(rows.length===2&&rows[1].includes(roofCol),'programme rows coloured by trade');
 ok(/Roofer/.test(await p.innerText('.pgx-ptop')),'the programme has its key');
 await p.screenshot({path:'h801-programme.png',fullPage:true});
 await p.click('#pgx-others');await p.waitForTimeout(600);
 ok(await p.evaluate(()=>window.__S.otab==='planner'&&window.__S.f.pmode==='stages')&&await p.locator('.pgx-key').count()===1,'🧩 With the other jobs opens the timeline');
 }catch(e){console.log('FAIL',e.message);bad++;}
 console.log(bad?`h801: ${bad} failed`:'h801: all passed');await b.close();process.exit(bad?1:0);
})();
