// 📌 Sticky notes (made-up notes and sites): ＋ Sticky note on Today sticks one up there; one stuck on a site with a
// day shows on that site's page, and on Today once its day comes; 👷 Let the trades see it copies it onto the site
// (sites/{id}.stickies), and the trades' site page shows it; ✓ tears a note off (into Deleted items) and takes it off
// the trades' copy too.
// ✥ drags a note to a new place, and the order is kept (James, Dec 2026: "can sticky notes be dragged around").
const fs=require('fs');const {chromium}=require('playwright');
let src0=fs.readFileSync('harness8src.js','utf8');
const c=fs.readFileSync('crawl.js','utf8');const seedDef=c.slice(c.indexOf('const seed='),c.indexOf("src=src.replace('const store={}"));eval(seedDef.replace('const seed=','global.seed='));
const DD='function detailsDone(d) {\n  return !!(d && d.confirmedAt);\n}';
const mk=(extra)=>{let src=src0.replace('const store={}, listeners=[];','const store={}, listeners=[];window.__st=store;window.__blobs={};'+seed+extra);eval(src.slice(src.indexOf('const fake='),src.indexOf('(async()=>{\n  const b=await chromium.launch();')).replace('const fake=','global.fake='));return fake;};
const page_src=fs.readFileSync('timesheets.html','utf8').replace('const S = {\n  db: null','const S=window.__S={db:null').replace('function render() {','window.render=render;function render() {');
let bad=0;const ok=(cond,what)=>{console.log((cond?'✅ ':'❌ ')+what);if(!cond)bad++;};
const SITE='4 Rolle Road, Exmouth';
const today=new Date().toISOString().slice(0,10);
(async()=>{const b=await chromium.launch();
 try{
 const fk=mk('');
 const ctx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true});ctx.setDefaultTimeout(8000);
 await ctx.addInitScript(()=>{try{localStorage.setItem('jeb.newlook','true');localStorage.setItem('jeb.instLater','true');localStorage.setItem('jeb.splash','1')}catch(e){}});
 const html='<!doctype html><html><head><meta charset=utf8><meta name=viewport content="width=device-width,initial-scale=1"></head><body>'+fk(true)+page_src+'</body></html>';
 await ctx.route(/^https?:\/\//,r=>r.request().url().startsWith('https://sitehq.test/')?r.fulfill({status:200,contentType:'text/html; charset=utf-8',body:html}):r.abort());
 const p=await ctx.newPage();p.on('pageerror',e=>{console.log('ERR',e.message);bad++;});
 await p.goto('https://sitehq.test/');await p.waitForTimeout(2200);await p.keyboard.press('Escape');
 await p.evaluate(()=>{window.__S.otab='today';window.render()});await p.waitForTimeout(400);
 ok(await p.isVisible('#stk-today'),'Today has 📌 Sticky notes');
 await p.click('#stk-today .stk-add');await p.waitForTimeout(400);
 await p.fill('#stk-t','Ring Dave about the lintel');await p.check('input[name=stk-col][value=p]',{force:true});
 ok(!(await p.isVisible('#stk-sh')),'the trades tick only shows for a site note');
 await p.click('#f-save');await p.waitForTimeout(800);
 const n1=await p.evaluate(()=>Object.entries(window.__st).filter(([k,v])=>/^todos\/stk-/.test(k)).map(([k,v])=>v));
 ok(n1.length===1&&n1[0].kind==='sticky'&&n1[0].col==='p'&&!n1[0].site,'saved as his own note (todos, kind sticky, pink)');
 ok(/Ring Dave/.test(await p.innerText('#stk-today')),'it shows on Today');
 /* a site note for today, shared with the trades */
 await p.click('#stk-today .stk-add');await p.waitForTimeout(400);
 await p.fill('#stk-t','Gate code 1234');await p.fill('#stk-d',today);await p.selectOption('#stk-s',SITE);await p.waitForTimeout(200);
 ok(await p.isVisible('#stk-sh'),'a site note can be shown to the trades');
 await p.check('#stk-sh');await p.screenshot({path:'h831-form.png'});await p.click('#f-save');await p.waitForTimeout(1000);
 const s2=await p.evaluate(()=>window.__st['sites/s2'].stickies);
 ok(s2&&s2.length===1&&s2[0].text==='Gate code 1234','copied onto the site for the trades');
 ok(/Gate code 1234/.test(await p.innerText('#stk-today'))&&await p.locator('#stk-today .stk-dueday').count()===1,'due today, so it shows on Today too, marked ⏰ Today');
 await p.screenshot({path:'h831-today.png'});
 /* drag: Ring Dave (second) up above Gate code (first) */
 const ord=()=>p.$$eval('#stk-today .stk-note .stk-txt',a=>a.map(x=>x.textContent));
 ok((await ord()).join('|')==='Gate code 1234|Ring Dave about the lintel','before: the note with a day first');
 const hb=await p.locator('#stk-today .stk-note:nth-child(2) .stk-mv').boundingBox();const tb=await p.locator('#stk-today .stk-note:nth-child(1)').boundingBox();
 await p.mouse.move(hb.x+hb.width/2,hb.y+hb.height/2);await p.mouse.down();
 for(let i=1;i<=8;i++){await p.mouse.move(hb.x+hb.width/2,hb.y+hb.height/2+(tb.y+10-(hb.y+hb.height/2))*i/8);await p.waitForTimeout(30);}
 await p.screenshot({path:'h831-drag.png'});
 await p.mouse.up();await p.waitForTimeout(800);
 ok((await ord()).join('|')==='Ring Dave about the lintel|Gate code 1234','✥ drag moves Ring Dave above Gate code');
 const pos=await p.evaluate(()=>Object.values(window.__st).filter(v=>v&&v.kind==='sticky').map(v=>v.text+':'+v.pos).sort().join(','));
 ok(pos==='Gate code 1234:1,Ring Dave about the lintel:0','the new order is saved');
 await p.evaluate(()=>window.render());await p.waitForTimeout(300);
 ok((await ord()).join('|')==='Ring Dave about the lintel|Gate code 1234','and stays after the page is drawn again');
 ok((await p.evaluate(()=>window.__st['sites/s2'].stickies[0].pos))===1,'the trades\' copy keeps the order too');
 /* a later site note: on the site page, not on Today */
 await p.click('#stk-today .stk-add');await p.waitForTimeout(400);
 await p.fill('#stk-t','Skip due');await p.fill('#stk-d','2099-01-01');await p.selectOption('#stk-s',SITE);await p.click('#f-save');await p.waitForTimeout(800);
 ok(!/Skip due/.test(await p.innerText('#stk-today')),'a site note for a later day isn\'t on Today yet');
 ok((await p.evaluate(()=>window.__st['sites/s2'].stickies.length))===1,'not shared, so not copied for the trades');
 await p.evaluate(s=>{const S=window.__S;S.otab='projects';S.f.proj=s;S.f.projList=false;S.f.pjtab='overview';window.render()},SITE);await p.waitForTimeout(800);
 const st=await p.innerText('.stk-sitecard');
 ok(/Gate code 1234/.test(st)&&/Skip due/.test(st)&&!/Ring Dave/.test(st)&&/Trades see it/.test(st),'the site page shows both site notes (and which the trades see), not his own');
 await p.locator('.stk-sitecard').screenshot({path:'h831-site.png'});
 /* tear off the shared one */
 const gid=await p.evaluate(()=>Object.entries(window.__st).find(([k,v])=>v&&v.text==='Gate code 1234')[0].split('/')[1]);
 await p.click(`.stk-sitecard .stk-note[data-id="${gid}"] .stk-off`);await p.waitForTimeout(1200);
 ok(!(await p.evaluate(g=>!!window.__st['todos/'+g],gid)),'✓ tears it off');
 ok((await p.evaluate(()=>window.__st['sites/s2'].stickies.length))===0,'and it comes off the trades\' copy');
 ok(await p.evaluate(()=>Object.entries(window.__st).some(([k,v])=>/^todos\/bin-/.test(k)&&JSON.stringify(v).includes('Gate code 1234'))),'it went to Deleted items');
 /* edit: tap a note */
 await p.click('.stk-sitecard .stk-ed');await p.waitForTimeout(400);
 ok((await p.inputValue('#stk-t'))==='Skip due','tapping a note opens it to change');
 await p.click('#f-cancel');await ctx.close();
 /* the trades' site page */
 const fk2=mk('store["sites/s2"].stickies=[{id:"stk-1",text:"Gate code 1234",col:"y",due:""}];');
 const DDt=page_src.replace(DD,'function detailsDone(d){return true}');
 const ctx2=await b.newContext({viewport:{width:390,height:844}});ctx2.setDefaultTimeout(8000);
 await ctx2.addInitScript(()=>{try{localStorage.setItem('jeb.instLater','true')}catch(e){}});
 const html2='<!doctype html><html><head><meta charset=utf8><meta name=viewport content="width=device-width,initial-scale=1"></head><body>'+fk2(false)+DDt+'</body></html>';
 await ctx2.route(/^https?:\/\//,r=>r.request().url().startsWith('https://sitehq.test/')?r.fulfill({status:200,contentType:'text/html; charset=utf-8',body:html2}):r.abort());
 const t=await ctx2.newPage();t.on('pageerror',e=>{console.log('ERR',e.message);bad++;});await t.goto('https://sitehq.test/');await t.waitForTimeout(2500);await t.keyboard.press('Escape');
 await t.evaluate(s=>{const S=window.__S;S.tab='plans';S.f.folder=s;S.f.stab='';window.render()},SITE);await t.waitForTimeout(600);
 ok(/Notes for this site/.test(await t.innerText('#main'))&&/Gate code 1234/.test(await t.innerText('#main')),'the trades see the shared note on the site\'s page');
 ok(await t.locator('.stk-off,.stk-ed').count()===0,'and can\'t change or tear it off');
 await t.screenshot({path:'h831-trade.png'});
 }catch(err){console.log('FAIL',String(err.message).split('\n').slice(0,6).join(' | '));bad++}
 console.log(bad?`h831: ${bad} failed`:'h831: all passed');await b.close();process.exit(bad?1:0);
})();
