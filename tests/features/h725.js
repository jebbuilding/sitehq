// Photos with nothing on them (made-up photo): Sam adds a photo with 🖼️ Nothing on the photo ticked – the picture
// goes up as taken, no stamp box, with the site, date and location still saved on the record – and one without it,
// which gets the usual stamp. The tick is remembered for next time.
const fs=require('fs');const {chromium}=require('playwright');
let src0=fs.readFileSync('harness8src.js','utf8');
const c=fs.readFileSync('crawl.js','utf8');const seedDef=c.slice(c.indexOf('const seed='),c.indexOf("src=src.replace('const store={}"));eval(seedDef.replace('const seed=','global.seed='));
const DD='function detailsDone(d) {\n  return !!(d && d.confirmedAt);\n}';
let page_src=fs.readFileSync('timesheets.html','utf8').replace('const S = {\n  db: null','const S=window.__S={db:null').replace('function render() {','window.render=render;function render() {');
let bad=0;const ok=(cond,what)=>{console.log((cond?'✅ ':'❌ ')+what);if(!cond)bad++;};
ok(page_src.split(DD).length===2,'details hook found');
const trade_src=page_src.replace(DD,'function detailsDone(d){return true}');
let src=src0.replace('const store={}, listeners=[];','const store={}, listeners=[];window.__st=store;window.__blobs={};'+seed);
eval(src.slice(src.indexOf('const fake='),src.indexOf('(async()=>{\n  const b=await chromium.launch();')).replace('const fake=','global.fake='));
const JPG=fs.readFileSync('fixtures/test.jpg').toString('base64');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:1000,height:1000}});ctx.setDefaultTimeout(8000);
 const html='<!doctype html><html><head><meta charset=utf8></head><body>'+fake(false)+trade_src+'</body></html>';
 await ctx.route(/^https?:\/\//,r=>r.request().url().startsWith('https://sitehq.test/')?r.fulfill({status:200,contentType:'text/html; charset=utf-8',body:html}):r.abort());
 try{
 const t=await ctx.newPage();t.on('pageerror',e=>{console.log('ERR',e.message);bad++;});
 await t.goto('https://sitehq.test/');await t.waitForTimeout(2200);await t.keyboard.press('Escape');
 /* how far the top-left corner of the sent photo is from the original (0 = the same) */
 const diff=()=>t.evaluate(async b64=>{const orig=await createImageBitmap(new Blob([Uint8Array.from(atob(b64),c=>c.charCodeAt(0))],{type:'image/jpeg'}));const sent=await createImageBitmap(window.__last);
   const px=bm=>{const cv=document.createElement('canvas');cv.width=200;cv.height=120;const g=cv.getContext('2d');g.drawImage(bm,0,0,bm.width*0.3,bm.height*0.3,0,0,200,120);return g.getImageData(0,0,200,120).data};
   const a=px(orig),c=px(sent);let s=0;for(let i=0;i<a.length;i+=4)s+=Math.abs(a[i]-c[i])+Math.abs(a[i+1]-c[i+1])+Math.abs(a[i+2]-c[i+2]);return {d:s/(a.length/4)/3,w:sent.width,ow:orig.width}},JPG);
 const send=async clean=>{await t.evaluate(()=>{window.__S.tab='photos';window.render()});await t.waitForTimeout(500);await t.click('#addP');await t.waitForTimeout(500);
   await t.setInputFiles('#p-file','fixtures/test.jpg');
   if(!(await t.inputValue('#p-site').catch(()=>'')))await t.evaluate(()=>{const s=document.getElementById('p-site');if(s.tagName==='SELECT')s.selectedIndex=1;else s.value='9 Test Lane';s.dispatchEvent(new Event('change'))});
   await t.evaluate(()=>{const s=document.getElementById('p-cat');if(!s.value&&s.options.length>1)s.selectedIndex=1;});
   await t.locator('#p-geo').uncheck();if(clean)await t.locator('#p-clean').check();else await t.locator('#p-clean').uncheck();
   await t.click('#f-save');await t.waitForTimeout(2500);};
 await t.evaluate(()=>{window.__S.tab='photos';window.render()});await t.waitForTimeout(500);await t.click('#addP');await t.waitForTimeout(500);
 ok(await t.locator('#p-clean').count()===1&&!(await t.locator('#p-clean').isChecked())&&/Nothing on the photo/.test(await t.innerText('#sheet')),'the photo form has 🖼️ Nothing on the photo, off to start with');
 await t.screenshot({path:'h725-form.png'});
 await t.click('#f-cancel');await t.waitForTimeout(300);
 await send(true);
 const d1=await diff();
 const rec=await t.evaluate(()=>Object.entries(window.__st).filter(([k,v])=>/\/photos\//.test(k)&&v&&v.clean).map(([k,v])=>v));
 ok(d1.d<6&&d1.w===d1.ow,'ticked: the photo goes up as taken – nothing on it (difference '+d1.d.toFixed(1)+')');
 ok(rec.length===1&&rec[0].site&&rec[0].takenAt,'its site and date are still saved with it');
 await t.click('#addP');await t.waitForTimeout(400);
 ok(await t.locator('#p-clean').isChecked(),'the tick is remembered next time');
 await t.click('#f-cancel');await t.waitForTimeout(300);
 await send(false);
 const d2=await diff();
 ok(d2.d>20,'unticked: the usual stamp goes on (difference '+d2.d.toFixed(1)+')');
 }catch(err){console.log('FAIL',String(err.message).split('\n').slice(0,6).join(' | '));bad++}
 console.log(bad?'h725: '+bad+' FAILED':'h725: all passed');
 await b.close();process.exit(bad?1:0)})();
