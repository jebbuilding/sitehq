// Want to work for us (James, Dec 2026: "a way to keep the details of potential employees, subbies if they send their
// details in, in the category of the trade they are"; made-up people). People › 🙋 Want to work for us: + Add Tom Roof
// (roofer, subcontractor, £180 a day, with a CV photo made in the test) and Lee Labour (labourer, employee). They show under Roofer and
// Labourer; the search finds Tom by his area; ✅ Take them on opens Add a trade with Lee's name, mobile and trade filled
// in, and once saved he shows as Taken on (and drops off the open list). Delete asks twice and goes to Deleted items.
// Writes h796-list.png.
const fs=require('fs');const {chromium}=require('playwright');
let src=fs.readFileSync('harness8src.js','utf8');
const c=fs.readFileSync('crawl.js','utf8');const seedDef=c.slice(c.indexOf('const seed='),c.indexOf("src=src.replace('const store={}"));eval(seedDef.replace('const seed=','global.seed='));
src=src.replace('const store={}, listeners=[];','const store={}, listeners=[];window.__st=store;window.__blobs={};'+seed);
eval(src.slice(src.indexOf('const fake='),src.indexOf('(async()=>{\n  const b=await chromium.launch();')).replace('const fake=','global.fake='));
const page_src=fs.readFileSync('timesheets.html','utf8').replace('const S = {\n  db: null','const S=window.__S={db:null').replace('function render() {','window.render=render;function render() {');
let bad=0;const ok=(cond,what)=>{console.log((cond?'✅ ':'❌ ')+what);if(!cond)bad++;};
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:900,height:1300}});ctx.setDefaultTimeout(8000);const p=await ctx.newPage();p.on('pageerror',e=>{console.log('ERR',e.message);bad++;});await ctx.route(/^https?:\/\//,r=>r.abort());
 const cands=async()=>Object.entries(await p.evaluate(()=>window.__st)).filter(([k,v])=>k.startsWith('todos/cand-')&&v&&v.kind==='candidate').map(([k,v])=>Object.assign({path:k},v));
 try{await p.setContent('<!doctype html><html><head><meta charset=utf8></head><body>'+fake(true)+page_src+'</body></html>');await p.waitForTimeout(2000);await p.keyboard.press('Escape');
 if(await p.isVisible('#nl-tog'))await p.evaluate(()=>document.getElementById('nl-tog').click());await p.waitForTimeout(300);
 await p.evaluate(()=>{window.__S.otab='people';window.__S.f.prole='';window.render()});await p.waitForTimeout(400);
 await p.click('#pp-rf button[data-v=cand]');await p.waitForTimeout(300);
 ok(/No one yet/.test(await p.innerText('#main')),'🙋 Want to work for us starts empty');
 await p.click('#cnd-add');await p.waitForTimeout(300);
 await p.fill('#cnd-n','Tom Roof');await p.selectOption('#cnd-t','Roofer');await p.selectOption('#cnd-as','sub');await p.fill('#cnd-m','07700 900111');await p.fill('#cnd-a','Budleigh Salterton');await p.fill('#cnd-r','180');await p.selectOption('#cnd-h','Recommended');await p.fill('#cnd-no','Slate and tile. Recommended by Dave.');
 await p.setInputFiles('#cnd-up',{name:'tom-cv.png',mimeType:'image/png',buffer:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==','base64')});
 await p.click('#f-save');await p.waitForTimeout(1200);
 await p.click('#cnd-add');await p.waitForTimeout(300);
 await p.click('#f-save');await p.waitForTimeout(200);
 ok(/Put their name/.test(await p.innerText('#sheet')),'it asks for a name');
 await p.fill('#cnd-n','Lee Labour');await p.selectOption('#cnd-t','Labourer');await p.selectOption('#cnd-as','employee');await p.fill('#cnd-m','07700 900222');await p.fill('#cnd-e','lee@example.com');
 await p.click('#f-save');await p.waitForTimeout(800);
 let L=await cands();
 ok(L.length===2&&L.some(x=>x.name==='Tom Roof'&&x.trade==='Roofer'&&x.as==='sub'&&x.rate==='180'&&x.files.length===1&&x.status==='keen'),'both saved (owner-only, in todos), Tom with his CV photo');
 const grp=await p.$$eval('.cnd-grp .dayh span:first-child',e=>e.map(x=>x.textContent));
 ok(grp.join('|')==='Labourer|Roofer','grouped by trade: Labourer, Roofer');
 ok(/Want to work for us \(2\)/.test(await p.innerText('#pp-rf')),'the button says 2');
 const tom=await p.innerText('.cnd-card:has-text("Tom Roof")');
 ok(/Subcontractor · Budleigh Salterton · £180 a day/.test(tom)&&/07700 900111/.test(tom)&&/Recommended/.test(tom)&&/tom-cv\.png/.test(tom),'Tom\'s card: subbie, area, day rate, phone, how, his CV');
 await p.screenshot({path:'h796-list.png',fullPage:true});
 await p.fill('#cnd-q','budleigh');await p.waitForTimeout(700);
 ok(await p.locator('.cnd-card:visible').count()===1&&/Tom Roof/.test(await p.innerText('.cnd-card:visible')),'search finds Tom by where he lives');
 await p.fill('#cnd-q','');await p.waitForTimeout(700);
 await p.click('.cnd-card:has-text("Lee Labour") .cnd-take');await p.waitForTimeout(400);
 ok(await p.inputValue('#dt-fullName')==='Lee Labour'&&await p.inputValue('#dt-mobile')==='07700 900222'&&await p.inputValue('#dt-role')==='employee','✅ Take them on: Add a trade with his name, mobile and employee filled in');
 await p.click('#f-save');await p.waitForTimeout(1200);
 await p.evaluate(()=>{window.__S.otab='people';window.__S.f.prole='cand';window.render()});await p.waitForTimeout(400);
 ok(await p.locator('.cnd-card').count()===1&&/Want to work for us \(1\)/.test(await p.innerText('#pp-rf')),'once saved Lee drops off the open list');
 await p.selectOption('#cnd-st','taken');await p.waitForTimeout(300);
 ok(/Lee Labour/.test(await p.innerText('#main'))&&/Taken on/.test(await p.innerText('.cnd-card')),'and shows under Taken on');
 await p.selectOption('#cnd-st','open');await p.waitForTimeout(300);
 await p.click('.cnd-card:has-text("Tom Roof") .cnd-del');await p.waitForTimeout(100);
 ok(/Tap again/.test(await p.innerText('.cnd-del')),'Delete asks to be sure');
 await p.click('.cnd-card:has-text("Tom Roof") .cnd-del');await p.waitForTimeout(1200);
 L=await cands();
 ok(L.length===1&&L[0].name==='Lee Labour','Tom deleted');
 }catch(e){console.log('FAIL',e.message);bad++;}
 console.log(bad?`h796: ${bad} failed`:'h796: all passed');await b.close();process.exit(bad?1:0);
})();
