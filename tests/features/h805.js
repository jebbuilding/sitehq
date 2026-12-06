// Geo-tagged photos upright only (James, Dec 2026: "when they take photos with the geotag and they turn their phone to
// landscape tell them not to as it needs to be portrait. If they dont have geotag then its fine to be on landscape";
// made-up pictures). Sam's photo form: a sideways photo with 📍 Geo-tag ticked → "📱 A photo is sideways" and Send
// photos won't send it; untick Geo-tag and the warning goes; an upright photo is fine. The app's own camera, held
// sideways with Geo-tag ticked: "📱 Turn your phone upright" over the picture and the button is off; turned upright it
// goes; with Geo-tag unticked sideways is fine. Writes h805-camera.png.
const fs=require('fs');const {chromium}=require('playwright');
let src0=fs.readFileSync('harness8src.js','utf8');
const c=fs.readFileSync('crawl.js','utf8');const seedDef=c.slice(c.indexOf('const seed='),c.indexOf("src=src.replace('const store={}"));eval(seedDef.replace('const seed=','global.seed='));
const DD='function detailsDone(d) {\n  return !!(d && d.confirmedAt);\n}';
let page_src=fs.readFileSync('timesheets.html','utf8').replace('const S = {\n  db: null','const S=window.__S={db:null').replace('function render() {','window.render=render;window.__T=()=>({viewClient});function render() {')
 .replace('async function getFileBlob(id) {','async function getFileBlob(id) {if(window.__blobs[id])return window.__blobs[id];');
let bad=0;const ok=(cond,what)=>{console.log((cond?'✅ ':'❌ ')+what);if(!cond)bad++;};
ok(page_src.split(DD).length===2&&page_src.includes('if(window.__blobs[id])return window.__blobs[id];'),'test hooks found');
const trade_src=page_src.replace(DD,'function detailsDone(d){return true}');
let src=src0.replace('const store={}, listeners=[];','const store={}, listeners=[];window.__st=store;window.__blobs={};'+seed);
src=src.replace('upload:async(b)=>(window.__last=b,','upload:async(b)=>{const id="up"+Math.random().toString(36).slice(2);window.__blobs[id]=b;return {id,url:"",sizeBytes:b.size,contentType:b.type}},_x:async(b)=>(window.__last=b,');
eval(src.slice(src.indexOf('const fake='),src.indexOf('(async()=>{\n  const b=await chromium.launch();')).replace('const fake=','global.fake='));
const SITE='4 Rolle Road, Exmouth';
const pic=async(p,w,h)=>Buffer.from((await p.evaluate(([w,h])=>{const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');x.fillStyle='#8a6';x.fillRect(0,0,w,h);return c.toDataURL('image/jpeg',.8)},[w,h])).split(',')[1],'base64');
(async()=>{const b=await chromium.launch({args:['--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream']});
 try{
 const tctx=await b.newContext({viewport:{width:1000,height:700}});tctx.setDefaultTimeout(8000);
 const thtml='<!doctype html><html><head><meta charset=utf8></head><body>'+fake(false)+trade_src+'</body></html>';
 await tctx.route(/^https?:\/\//,r=>r.request().url().startsWith('https://sitehq.test/')?r.fulfill({status:200,contentType:'text/html; charset=utf-8',body:thtml}):r.abort());
 const t=await tctx.newPage();t.on('pageerror',e=>{console.log('ERR',e.message);bad++;});
 await t.goto('https://sitehq.test/');await t.waitForTimeout(2200);await t.keyboard.press('Escape');
 await t.evaluate(()=>{window.__S.tab='photos';window.render()});await t.waitForTimeout(500);await t.click('#addP');await t.waitForTimeout(500);
 await t.locator('#p-geo').check();
 ok(/upright \(portrait\)/.test(await t.innerText('#sheet')),'the form says to hold the phone upright for geo-tagged photos');
 const wide=await pic(t,1200,800),tall=await pic(t,800,1200);
 await t.setInputFiles('#p-file',{name:'wide.jpg',mimeType:'image/jpeg',buffer:wide});await t.waitForTimeout(600);
 ok(await t.isVisible('#p-land')&&/A photo is sideways/.test(await t.innerText('#p-land')),'a sideways photo with Geo-tag on: 📱 A photo is sideways');
 await t.evaluate(()=>{const s=document.getElementById('p-site');if(s.tagName==='SELECT'){const o=[...s.options].findIndex(x=>/Rolle/.test(x.textContent));s.selectedIndex=o>0?o:1}else s.value='4 Rolle Road, Exmouth';s.dispatchEvent(new Event('change'))});
 await t.evaluate(()=>{const s=document.getElementById('p-cat');if(!s.value&&s.options.length>1)s.selectedIndex=1;});
 const n0=await t.evaluate(()=>Object.keys(window.__st).filter(k=>/\/photos\//.test(k)).length);
 await t.click('#f-save');await t.waitForTimeout(1200);
 const n1=await t.evaluate(()=>Object.keys(window.__st).filter(k=>/\/photos\//.test(k)).length);
 ok(n1===n0&&/portrait/.test(await t.innerText('#sheet')),'Send photos won\'t send it: it says to take it again upright');
 await t.locator('#p-geo').uncheck();await t.waitForTimeout(500);
 ok(await t.isHidden('#p-land'),'untick Geo-tag: landscape is fine, the warning goes');
 await t.locator('#p-geo').check();
 await t.setInputFiles('#p-file',{name:'tall.jpg',mimeType:'image/jpeg',buffer:tall});await t.waitForTimeout(600);
 ok(await t.isHidden('#p-land'),'an upright photo with Geo-tag on: no warning');
 /* the app's own camera */
 const camb=t.locator('#sheet .camb').first();await camb.scrollIntoViewIfNeeded();await camb.click();await t.waitForTimeout(1200);
 ok(await t.isVisible('.qcam .qcam-turn')&&/Turn your phone upright/.test(await t.innerText('.qcam-turn'))&&await t.evaluate(()=>document.querySelector('.qcam-shot').classList.contains('qcam-off')),'the camera held sideways with Geo-tag on: 📱 Turn your phone upright, the button is off');
 await t.screenshot({path:'h805-camera.png'});
 await t.click('.qcam-shot');await t.waitForTimeout(400);
 ok(await t.locator('.qcam .qcam-th').count()===0,'tapping it takes nothing');
 await t.setViewportSize({width:700,height:1000});await t.waitForTimeout(500);
 ok(await t.isHidden('.qcam .qcam-turn'),'turned upright: the message goes');
 await t.waitForFunction(()=>{const v=document.querySelector('.qcam-v');return v&&v.videoWidth>0},null,{timeout:8000});
 await t.click('.qcam-shot');await t.waitForTimeout(500);
 ok(await t.locator('.qcam .qcam-th').count()===1,'and a photo can be taken');
 await t.click('.qcam-x');await t.waitForTimeout(300);
 await t.setViewportSize({width:1000,height:700});await t.locator('#p-geo').uncheck();
 await camb.click();await t.waitForTimeout(1000);
 ok(await t.isHidden('.qcam .qcam-turn'),'Geo-tag unticked: sideways is fine');
 await t.click('.qcam-x');
 }catch(e){console.log('FAIL',e.message);bad++;}
 console.log(bad?`h805: ${bad} failed`:'h805: all passed');await b.close();process.exit(bad?1:0);
})();
