// Weather on the programme chart (made-up forecast) – James (Dec 2026): "flag days when rain or frost would stop roofing,
// rendering, concrete or brickwork, so you can shuffle the week before the lads turn up". A typical extension starting
// today on 4 Rolle Road and a forecast of heavy rain all week: the foundations pour is flagged (🌧️ over its days, an
// amber outline and a Weather to watch list); indoor stages aren't; no forecast, no warnings.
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
 await ctx.addInitScript(()=>{try{localStorage.setItem('jeb.newlook','true');localStorage.setItem('jeb.instLater','true');localStorage.setItem('jeb.splash','1');localStorage.setItem('jeb.pgview','"chart"')}catch(e){}});
 const html='<!doctype html><html><head><meta charset=utf8></head><body>'+fake(true)+page_src+'</body></html>';
 await ctx.route(/^https?:\/\//,r=>r.request().url().startsWith('https://sitehq.test/')?r.fulfill({status:200,contentType:'text/html; charset=utf-8',body:html}):r.abort());
 const p=await ctx.newPage();p.on('pageerror',e=>{console.log('ERR',e.message);bad++;});
 await p.goto('https://sitehq.test/');await p.waitForTimeout(2200);await p.keyboard.press('Escape');
 const open=async()=>{await p.evaluate(s=>{const o=document.getElementById('ohq');if(o)o.hidden=true;const S=window.__S;S.otab='projects';S.f.proj=s;S.f.projList=false;S.f.pjtab='overview';window.render()},SITE);await p.waitForTimeout(600);await p.evaluate(()=>document.querySelector('.pjtile[data-t=programme]').click());await p.waitForTimeout(600)};
 /* no forecast yet */
 await p.evaluate(()=>{window.__S.wxFc=null;window.__S.wxFeed=null});
 await open();
 await p.dispatchEvent('.pg-new[data-t=extension]','click');await p.waitForTimeout(1500);
 ok(await p.locator('.pgc .pgc-bar').count()===12&&await p.locator('.pgc .pgc-wxl').count()===0,'no forecast: the chart has no weather warnings');
 /* a wet week */
 await p.evaluate(()=>{const days=[];const d=new Date();for(let k=0;k<10;k++){const x=new Date(d);x.setDate(d.getDate()+k);const di=x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');days.push({d:di,rain:85,mm:12,max:9,min:6,gust:30,phrase:'Heavy rain'})}window.__S.wxFc={at:Date.now(),places:[{name:'Exmouth, Devon',days}]};window.render()});
 await p.waitForTimeout(700);
 const w=await p.locator('.pgc .pgc-wxl').count()?await p.innerText('.pgc .pgc-wxl'):'';
 ok(/Weather to watch/.test(w)&&/Dig and pour foundations/.test(w)&&/rain 85%/.test(w)&&/concrete/.test(w),'a wet week: the foundations pour is listed under Weather to watch ('+w.split('\n').slice(0,3).join(' | ')+')');
 ok(await p.locator('.pgc .pgc-bar.pgc-wxbad[data-i="1"]').count()===1&&await p.locator('.pgc .pgc-wx').count()>=2,'its bar is outlined, with 🌧️ over the wet days');
 ok(await p.locator('.pgc .pgc-bar.pgc-wxbad[data-i="9"]').count()===0,'indoor work (Second fix) isn\'t flagged');
 await p.screenshot({path:'h736-wx.png'});
 }catch(err){console.log('FAIL',String(err.message).split('\n').slice(0,6).join(' | '));bad++}
 console.log(bad?'h736: '+bad+' FAILED':'h736: all passed');
 await b.close();process.exit(bad?1:0)})();
