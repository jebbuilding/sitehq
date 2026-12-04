// Programme chart (made-up job) – James (Dec 2026): "the way they designed the schedule tool, I like it and simple, could
// we do something similar for the sites scheduling". A typical extension on 4 Rolle Road, shown as 📊 Chart: a bar for
// each stage coloured by its trade (guessed from the name), weeks across the top; tap a bar to give it a trade and
// who; drag it two days on (two delay days, the stages after it move); stretch its end (more days); make a stage a key
// date (◆) and one drying (not put on the planner); By trade groups the bars; a long-lead order shows its order-by
// date; 📄 A3 PDF; fits an iPad.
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
 const ctx=await b.newContext({viewport:{width:1180,height:900}});ctx.setDefaultTimeout(8000);
 await ctx.addInitScript(()=>{try{localStorage.setItem('jeb.newlook','true');localStorage.setItem('jeb.instLater','true');localStorage.setItem('jeb.splash','1')}catch(e){}});
 const html='<!doctype html><html><head><meta charset=utf8></head><body>'+fake(true)+page_src+'</body></html>';
 const LIBS=[['jspdf.plugin.autotable','autotablepkg/package/dist/jspdf.plugin.autotable.min.js'],['jspdf.umd','jspdfpkg/package/dist/jspdf.umd.min.js']];
 await ctx.route(/^https?:\/\//,r=>{const u=r.request().url();if(u.startsWith('https://sitehq.test/'))return r.fulfill({status:200,contentType:'text/html; charset=utf-8',body:html});const l=LIBS.find(([k])=>u.includes(k));if(l)return r.fulfill({status:200,contentType:'application/javascript',body:fs.readFileSync(l[1],'utf8')});return r.abort()});
 const p=await ctx.newPage();p.on('pageerror',e=>{console.log('ERR',e.message);bad++;});
 await p.goto('https://sitehq.test/');await p.waitForTimeout(2200);await p.keyboard.press('Escape');
 const open=async()=>{await p.evaluate(s=>{const o=document.getElementById('ohq');if(o)o.hidden=true;const S=window.__S;S.otab='projects';S.f.proj=s;S.f.projList=false;S.f.pjtab='overview';window.render()},SITE);await p.waitForTimeout(600);await p.evaluate(()=>document.querySelector('.pjtile[data-t=programme]').click());await p.waitForTimeout(500)};
 await open();
 await p.dispatchEvent('.pg-new[data-t=extension]','click');await p.waitForTimeout(1500);
 ok(await p.locator('.pg-view button[data-v=chart]').count()===1&&await p.isVisible('.pg-tbl'),'the Programme has 📋 Table / 📊 Chart (the table to start, as before)');
 await p.click('.pg-view button[data-v=chart]');await p.waitForTimeout(600);
 ok(await p.locator('.pgc .pgc-bar').count()===12&&!(await p.isVisible('.pg-tbl')),'📊 Chart: a bar for each of the 12 stages');
 const cols=await p.evaluate(()=>[...new Set([...document.querySelectorAll('.pgc .pgc-bar')].map(b=>b.style.getPropertyValue('--c')))].length);
 ok(cols>=6,'bars coloured by trade, guessed from the stage names ('+cols+' colours)');
 ok(/w\/c/.test(await p.innerText('.pgc .pgc-wks'))&&await p.locator('.pgc .pgc-d.pgc-we').count()>=8,'weeks across the top, weekends shaded');
 await p.screenshot({path:'h733-chart.png'});
 const dates=()=>p.evaluate(s=>{const pr=(window.__S.programmes||[]).find(x=>x.site===s);return pr&&pr.stages.map(x=>[x.name,+x.days,+x.lag||0,x.trade||'',x.who||'',x.kind||''])},SITE);
 /* tap a bar */
 await p.click('.pgc .pgc-bar[data-i="1"]');await p.waitForTimeout(400);
 ok(await p.isVisible('#pgc-tr')&&await p.isVisible('#pgc-who'),'tapping a bar opens it: trade, who, days, delay');
 await p.fill('#pgc-tr','Groundworks');await p.fill('#pgc-who','Test Digger Ltd');await p.click('#f-save');await p.waitForTimeout(500);
 ok(/Test Digger Ltd/.test(await p.innerText('.pgc')),'the bar now says who');
 /* drag the third bar two days on, stretch the fourth */
 const bar=p.locator('.pgc .pgc-bar[data-i="2"]');
 const bb=await bar.boundingBox();
 const before=await p.evaluate(()=>document.querySelector('.pgc .pgc-bar[data-i="3"]').style.left);
 await p.mouse.move(bb.x+20,bb.y+bb.height/2);await p.mouse.down();await p.mouse.move(bb.x+50,bb.y+bb.height/2,{steps:5});await p.mouse.move(bb.x+20+56,bb.y+bb.height/2,{steps:5});await p.mouse.up();await p.waitForTimeout(700);
 const after=await p.evaluate(()=>document.querySelector('.pgc .pgc-bar[data-i="3"]').style.left);
 ok(parseFloat(after)>parseFloat(before),'dragging stage 3 on moves the stages after it ('+before+' → '+after+')');
 ok(/Changes not saved yet/.test(await p.innerText('#main')),'…shown as changes not saved yet');
 const b4=p.locator('.pgc .pgc-bar[data-i="4"] .pgc-hd');await b4.scrollIntoViewIfNeeded();await p.waitForTimeout(200);const hb=await b4.boundingBox();
 const w0=await p.evaluate(()=>parseFloat(document.querySelector('.pgc .pgc-bar[data-i="4"]').style.width));
 await p.mouse.move(hb.x+5,hb.y+hb.height/2);await p.mouse.down();await p.mouse.move(hb.x+40,hb.y+hb.height/2,{steps:4});await p.mouse.move(hb.x+5+84,hb.y+hb.height/2,{steps:4});await p.mouse.up();await p.waitForTimeout(700);
 const w1=await p.evaluate(()=>parseFloat(document.querySelector('.pgc .pgc-bar[data-i="4"]').style.width));
 ok(w1>w0,'stretching stage 5\'s end makes it longer ('+w0+' → '+w1+'px)');
 /* a key date and a drying stage */
 await p.click('.pgc .pgc-bar[data-i="6"]');await p.waitForTimeout(400);
 await p.selectOption('#pgc-k','mile');await p.fill('#pgc-nm','Test building control visit');await p.click('#f-save');await p.waitForTimeout(500);
 ok(await p.locator('.pgc .pgc-ms[data-i="6"]').count()===1,'a stage made a key date shows as ◆');
 await p.click('.pgc .pgc-bar[data-i="8"]');await p.waitForTimeout(400);
 await p.selectOption('#pgc-k','wait');await p.fill('#pgc-nm','Test plaster drying');await p.click('#f-save');await p.waitForTimeout(500);
 ok(await p.locator('.pgc .pgc-bar.pgc-wait[data-i="8"]').count()===1,'a drying stage is hatched');
 await p.$eval('#pg-save2',b=>b.click());await p.waitForSelector('.pg-unsaved',{state:'detached',timeout:15000}).catch(()=>{});await p.waitForTimeout(800);
 const st=await dates();
 ok(st&&st[1][3]==='Groundworks'&&st[1][4]==='Test Digger Ltd'&&st[2][2]>=1&&st[2][2]<=2&&st[4][1]>4&&st[6][5]==='mile'&&st[8][5]==='wait','saved: trade and who, the delay from the drag (1 or 2 working days – a drag across a weekend counts working days), longer stage, the key date and the drying ('+JSON.stringify([st[2],st[4]])+')');
 const plan=await p.evaluate(()=>(window.__S.plan||[]).filter(x=>x.progId&&/rolle/.test(x.progId)).map(x=>x.title));
 ok(plan.length===11&&!plan.some(t=>/drying/.test(t)),'on the planner: every stage but the drying ('+plan.length+')');
 /* by trade */
 await p.click('.pgc .pgc-grpseg button[data-v="1"]');await p.waitForTimeout(500);
 ok(await p.locator('.pgc .pgc-grp').count()>=5,'By trade groups the bars under each trade');
 await p.screenshot({path:'h733-bytrade.png'});
 await p.click('.pgc .pgc-grpseg button[data-v="0"]');await p.waitForTimeout(400);
 /* a long-lead order */
 /* put in the app's memory – again if a live update from the fake backend replaces the list first (GitHub's slower machines) */
 for(let k=0;k<6;k++){await p.evaluate(s=>{if((window.__S.longLeads||[]).some(x=>x.id==='ll-test'))return;const pr=window.__S.programmes.find(x=>x.site===s);const it={id:'tw1',what:'Test windows',weeks:6,stage:pr.stages[6+0].id};window.__S.longLeads=(window.__S.longLeads||[]).concat([{id:'ll-test',kind:'longlead',site:s,items:[it]}]);window.render()},SITE);await p.waitForTimeout(500);if(await p.locator('.pgc .pgc-ord').count())break;}
 ok(await p.locator('.pgc .pgc-ord').count()===1&&/Test windows/.test(await p.innerText('.pgc .pgc-ord')),'a long-lead order shows with its order-by date');
 /* PDF */
 await p.click('#pg-pdf');await p.waitForTimeout(3000);
 const pdf=await p.evaluate(async()=>{const r=(window.__dl||[]).slice(-1)[0];if(!r)return null;const ab=await r.data.arrayBuffer();let s='';new Uint8Array(ab).forEach(c=>s+=String.fromCharCode(c));return {name:r.filename,b64:btoa(s)}});
 ok(pdf&&/Programme/.test(pdf.name),'📄 Programme PDF made: '+(pdf&&pdf.name));
 if(pdf){fs.writeFileSync('h733.pdf',Buffer.from(pdf.b64,'base64'));const t=Buffer.from(pdf.b64,'base64').toString('latin1');
  ok(/MediaBox \[0 0 1190\.55 841\.89\]/.test(t)||/1190\.5/.test(t),'…A3 landscape');
  ok(/Programme - 4 Rolle Road/.test(t)&&/Test Digger Ltd/.test(t)&&/Order: Test windows/.test(t)&&/Groundworks/.test(t),'…with the job, who, the order and the trades');}
 await p.setViewportSize({width:820,height:1180});await p.waitForTimeout(400);
 const ov=()=>p.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth);
 const oc=await ov();await p.click('.pg-view button[data-v=tbl]');await p.waitForTimeout(400);const ot=await ov();await p.click('.pg-view button[data-v=chart]');await p.waitForTimeout(400);
 ok(oc<=ot,'on an iPad the chart scrolls inside its own box – no wider than the table view ('+oc+' / '+ot+'px)');
 await p.screenshot({path:'h733-ipad.png'});
 }catch(err){console.log('FAIL',String(err.message).split('\n').slice(0,6).join(' | '));bad++}
 console.log(bad?'h733: '+bad+' FAILED':'h733: all passed');
 await b.close();process.exit(bad?1:0)})();
