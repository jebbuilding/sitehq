// Commercial clients (made-up): 📝 New enquiry › 🏢 Commercial asks for the Business name (at the top, by the name and
// address) and the contact's position; both are saved and show on the client's page. An estimate for them fills in the
// business name, and keeps it under their name at the top of the address. Domestic hides both.
const fs=require('fs');const {chromium}=require('playwright');
let src=fs.readFileSync('harness8src.js','utf8');
const c=fs.readFileSync('crawl.js','utf8');const seedDef=c.slice(c.indexOf('const seed='),c.indexOf("src=src.replace('const store={}"));eval(seedDef.replace('const seed=','global.seed='));
src=src.replace('const store={}, listeners=[];','const store={}, listeners=[];window.__st=store;window.__blobs={};'+seed);
eval(src.slice(src.indexOf('const fake='),src.indexOf('(async()=>{\n  const b=await chromium.launch();')).replace('const fake=','global.fake='));
const page_src=fs.readFileSync('timesheets.html','utf8').replace('const S = {\n  db: null','const S=window.__S={db:null').replace('function render() {','window.render=render;window.__T=()=>({sdEdit});function render() {');
let bad=0;const ok=(cond,what)=>{console.log((cond?'✅ ':'❌ ')+what);if(!cond)bad++;};
(async()=>{const b=await chromium.launch();
 try{
 const ctx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true});ctx.setDefaultTimeout(8000);
 await ctx.addInitScript(()=>{try{localStorage.setItem('jeb.newlook','true');localStorage.setItem('jeb.instLater','true');localStorage.setItem('jeb.splash','1')}catch(e){}});
 const html='<!doctype html><html><head><meta charset=utf8><meta name=viewport content="width=device-width,initial-scale=1"></head><body>'+fake(true)+page_src+'</body></html>';
 await ctx.route(/^https?:\/\//,r=>r.request().url().startsWith('https://sitehq.test/')?r.fulfill({status:200,contentType:'text/html; charset=utf-8',body:html}):r.abort());
 const p=await ctx.newPage();p.on('pageerror',e=>{console.log('ERR',e.message);bad++;});
 await p.goto('https://sitehq.test/');await p.waitForTimeout(2200);await p.keyboard.press('Escape');
 await p.evaluate(()=>{const S=window.__S;S.otab='clients';S.f.clf='all';window.render()});await p.waitForTimeout(400);
 await p.click('#cl-enq');await p.waitForTimeout(400);await p.click('#ne-new');await p.waitForTimeout(600);
 ok(!(await p.isVisible('#cf-biz'))&&!(await p.isVisible('#cf-role')),'no business name until Commercial is picked');
 await p.click('#cf-ctype button[data-v=commercial]');await p.waitForTimeout(200);
 ok(await p.isVisible('#cf-biz')&&await p.isVisible('#cf-role'),'🏢 Commercial asks for the business name and their position');
 const top=await p.evaluate(()=>document.getElementById('cf-biz').getBoundingClientRect().top<document.getElementById('cf-main').getBoundingClientRect().top);
 ok(top,'the business name is at the top, above the name and address');
 await p.click('#cf-ctype button[data-v=domestic]');await p.waitForTimeout(200);
 ok(!(await p.isVisible('#cf-biz')),'Domestic hides it');
 await p.click('#cf-ctype button[data-v=commercial]');await p.waitForTimeout(200);
 await p.fill('#cf-biz','Exe Valley Care Homes Ltd');
 await p.fill('#cf-main .cfm-f','Priya');await p.fill('#cf-main .cfm-l','Shah').catch(()=>{});
 await p.fill('#cf-role','Facilities Manager');await p.fill('#cf-phone','07700 900456');
 await p.fill('#cf-ano','2');await p.fill('#cf-astreet','Harbour Road');await p.fill('#cf-atown','Exmouth');await p.fill('#cf-pc','ex8 1zz');
 await p.locator('#cf-biz').scrollIntoViewIfNeeded();await p.screenshot({path:'h826-form.png'});
 await p.click('#f-save');await p.waitForTimeout(1500); const cl=await p.evaluate(()=>Object.entries(window.__st).find(([k,v])=>v&&/Priya/.test(v.name||'')&&v.stage));
 ok(cl&&cl[1].business==='Exe Valley Care Homes Ltd'&&cl[1].contactRole==='Facilities Manager'&&cl[1].clientType==='commercial','saved: business name and position ('+JSON.stringify(cl&&{b:cl[1].business,r:cl[1].contactRole})+')');
 const vt=await p.innerText('.cldet').catch(()=>'');
 ok(/Exe Valley Care Homes Ltd/.test(vt)&&/Facilities Manager/.test(vt),'the client page shows the business and their position');
 await p.screenshot({path:'h826-client.png'});
 /* an estimate for them */
 await p.evaluate(()=>window.__T().sdEdit({type:'estimate'}));await p.waitForTimeout(800);
 await p.selectOption('#sd-cl',cl[0].replace(/^todos\//,''));await p.waitForTimeout(300);
 ok(await p.inputValue('#sd-biz')==='Exe Valley Care Homes Ltd','picking the client fills in the business name on the estimate');
 const got=await p.evaluate(()=>[...document.querySelectorAll('.ap-full:has(#sd-addr) .ap-in')].map(i=>i.dataset.ap+'='+i.value).join('|'));
 ok(/no=2\|street=Harbour Road/.test(got),'…and the address boxes still fill properly ('+got+')');
 await p.locator('#sd-biz').scrollIntoViewIfNeeded();await p.screenshot({path:'h826-est.png'});
 await p.click('#sd-save');await p.waitForTimeout(1200);
 const est=await p.evaluate(()=>Object.values(window.__st).find(v=>v&&v.type==='estimate'&&/Priya/.test(v.client||'')));
 ok(est&&est.business==='Exe Valley Care Homes Ltd','the estimate keeps the business name (printed under their name, above the address)');
 }catch(err){console.log('FAIL',String(err.message).split('\n').slice(0,6).join(' | '));bad++}
 console.log(bad?`h826: ${bad} failed`:'h826: all passed');await b.close();process.exit(bad?1:0);
})();
