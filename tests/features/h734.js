// Programme chart, the rest (made-up job) – James (Dec 2026): "add all the ones you say it can't do". A typical
// extension starting Mon 21 Dec 2026: bank holidays skipped (stage 2's four days run 22–24 and 29 Dec, over Christmas
// and the 28th), and counted again when untick'd; tap a bar to change what it waits for; drag a bar's left end on
// (starts later, same finish); drag ≡ to move a stage down, and ↑ Move up in the tap-a-bar box; drag a bar with a
// finger (touch, as on an iPad).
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
 const ctx=await b.newContext({viewport:{width:1180,height:900},hasTouch:true});ctx.setDefaultTimeout(8000);
 await ctx.addInitScript(()=>{try{localStorage.setItem('jeb.newlook','true');localStorage.setItem('jeb.instLater','true');localStorage.setItem('jeb.splash','1');localStorage.setItem('jeb.pgview','"chart"')}catch(e){}});
 const html='<!doctype html><html><head><meta charset=utf8></head><body>'+fake(true)+page_src+'</body></html>';
 await ctx.route(/^https?:\/\//,r=>{const u=r.request().url();if(u.startsWith('https://sitehq.test/'))return r.fulfill({status:200,contentType:'text/html; charset=utf-8',body:html});return r.abort()});
 const p=await ctx.newPage();p.on('pageerror',e=>{console.log('ERR',e.message);bad++;});
 await p.goto('https://sitehq.test/');await p.waitForTimeout(2200);await p.keyboard.press('Escape');
 await p.evaluate(s=>{const o=document.getElementById('ohq');if(o)o.hidden=true;const S=window.__S;S.otab='projects';S.f.proj=s;S.f.projList=false;S.f.pjtab='overview';window.render()},SITE);await p.waitForTimeout(600);
 await p.evaluate(()=>document.querySelector('.pjtile[data-t=programme]').click());await p.waitForTimeout(500);
 await p.evaluate(v=>{document.getElementById('pg-start').value=v},'2026-12-21');
 await p.dispatchEvent('.pg-new[data-t=extension]','click');await p.waitForTimeout(1500);
 const label=i=>p.evaluate(i=>{const b=document.querySelector(`.pgc .pgc-bar[data-i="${i}"]`);return b&&b.getAttribute('aria-label')},i);
 const names=()=>p.evaluate(()=>[...document.querySelectorAll('.pgc .pgc-row[data-i] .pgc-lab b')].map(b=>b.textContent.replace(/^\d+\.\s*/,'')));
 /* bank holidays */
 ok(await p.isChecked('#pg-bh'),'a new programme has Skip bank holidays ticked');
 let l=await label(1);
 ok(/Tue 22 Dec to Tue 29 Dec/.test(l),'stage 2 (4 days from Tue 22 Dec) skips Christmas Day and the 28th: ends Tue 29 Dec ('+l+')');
 await p.click('#pg-bh');await p.waitForTimeout(600);
 l=await label(1);
 ok(/Tue 22 Dec to Fri 25 Dec/.test(l),'untick it and they count: ends Fri 25 Dec ('+l+')');
 await p.click('#pg-bh');await p.waitForTimeout(600);
 await p.screenshot({path:'h734-chart.png'});
 /* what it waits for */
 await p.click('.pgc .pgc-bar[data-i="2"]');await p.waitForTimeout(400);
 ok(await p.locator('#pgc-af option').count()===5,'tapping a bar lets you change what it waits for (the job starting, or stages 1 and 2)');
 await p.selectOption('#pgc-af',{index:0});await p.click('#f-save');await p.waitForTimeout(500);
 l=await label(2);
 ok(/Mon 21 Dec to/.test(l),'stage 3 set to start when the job starts: Mon 21 Dec ('+l+')');
 /* the left end */
 const bar4=p.locator('.pgc .pgc-bar[data-i="4"] .pgc-hs');await p.waitForTimeout(400);await bar4.scrollIntoViewIfNeeded();await p.waitForTimeout(200);
 const l4=await label(4);const fin4=l4.slice(l4.lastIndexOf(" to ")+4);
 const hb=await bar4.boundingBox();
 await p.mouse.move(hb.x+5,hb.y+hb.height/2);await p.mouse.down();await p.mouse.move(hb.x+30,hb.y+hb.height/2,{steps:4});await p.mouse.move(hb.x+5+56,hb.y+hb.height/2,{steps:4});await p.mouse.up();await p.waitForTimeout(700);
 const l4b=await label(4);
 ok(l4b!==l4&&l4b.slice(l4b.lastIndexOf(" to ")+4)===fin4,'dragging stage 5\'s left end on: it starts later and still finishes '+fin4+' ('+l4+' → '+l4b+')');
 /* reorder */
 const n0=await names();
 const mv=p.locator('.pgc .pgc-mv[data-i="3"]');await p.waitForTimeout(400);await mv.scrollIntoViewIfNeeded();const mb=await mv.boundingBox();
 const rh=await p.evaluate(()=>document.querySelector('.pgc .pgc-row[data-i="3"]').getBoundingClientRect().height);
  await p.mouse.move(mb.x+mb.width/2,mb.y+mb.height/2);await p.mouse.down();await p.mouse.move(mb.x+mb.width/2,mb.y+mb.height/2+rh/2,{steps:4});await p.mouse.move(mb.x+mb.width/2,mb.y+mb.height/2+rh*1.15,{steps:6});await p.mouse.up();await p.waitForTimeout(700);
 const n1=await names();
 ok(n1[3]===n0[4]&&n1[4]===n0[3],'dragging ≡ on stage 4 down one row swaps it with stage 5 ('+n1[3]+' / '+n1[4]+')');
 await p.click('.pgc .pgc-bar[data-i="4"] .pgc-bl');await p.waitForTimeout(400);
 await p.click('#pgc-up');await p.waitForTimeout(600);
 const n2=await names();
 ok(n2[3]===n0[3]&&n2[4]===n0[4],'↑ Move up in the tap-a-bar box puts it back');
 /* a finger */
 const bar6=p.locator('.pgc .pgc-bar[data-i="6"]');await p.waitForTimeout(400);await bar6.scrollIntoViewIfNeeded();await p.waitForTimeout(200);
 const l6=await label(6);const b6=await bar6.boundingBox();
 const cdp=await ctx.newCDPSession(p);
 const tp=(x)=>[{x:Math.round(x),y:Math.round(b6.y+b6.height/2)}];
 const sx=b6.x+Math.min(40,b6.width/2);
 await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:tp(sx)});
 for(let k=1;k<=8;k++)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:tp(sx+k*84/8)});
 await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await p.waitForTimeout(800);
 const l6b=await label(6);
 ok(l6b&&l6b!==l6,'dragging a bar with a finger moves it ('+l6+' → '+l6b+')');
 await p.click('#pg-save2');await p.waitForTimeout(1500);
 const pr=await p.evaluate(s=>(window.__S.programmes||[]).find(x=>x.site===s),SITE);
 ok(pr&&pr.bh===true&&pr.stages[2].after===''&&+pr.stages[4].lag>0,'saved: bank holidays skipped, stage 3 waits for the start, stage 5 starts later');
 }catch(err){console.log('FAIL',String(err.message).split('\n').slice(0,6).join(' | '));bad++}
 console.log(bad?'h734: '+bad+' FAILED':'h734: all passed');
 await b.close();process.exit(bad?1:0)})();
