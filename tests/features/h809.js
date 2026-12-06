// ⚠️ Weather warnings on Today (James, Dec 2026: "give me weather warnings for heavy rain, below 5 cold and anything that
// could cause issues for building works"; made-up forecast). With a forecast for the base and a site: heavy rain, cold
// below 5°C, frost, gusts of 40 mph+, thunder, snow, fog and heat each show under their day with what it means on site;
// a mild dry day shows nothing; days after the next 7 are left out; tapping a warning opens that place's forecast,
// where the day is marked too. Writes h809-weather.png.
const fs=require('fs');const {chromium}=require('playwright');
let src=fs.readFileSync('harness8src.js','utf8');
const c=fs.readFileSync('crawl.js','utf8');const seedDef=c.slice(c.indexOf('const seed='),c.indexOf("src=src.replace('const store={}"));eval(seedDef.replace('const seed=','global.seed='));
const D=n=>{const x=new Date();x.setDate(x.getDate()+n);return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');};
const day=(n,o)=>Object.assign({d:D(n),rain:10,mm:0,max:12,min:8,gust:20,phrase:'Partly sunny'},o);
const fc={at:Date.now(),places:[
 {name:'Exmouth, Devon',key:'base',days:[day(0),day(1,{rain:85,mm:14,phrase:'Heavy rain'}),day(2,{min:3}),day(3,{min:-2,phrase:'Clear'}),day(4,{gust:80}),day(5,{phrase:'Thunderstorms'}),day(6,{phrase:'Fog'}),day(9,{rain:95,mm:30})]},
 {name:'4 Rolle Road',site:'4 Rolle Road, Exmouth',key:'s1',days:[day(0,{phrase:'Snow showers',min:1}),day(1,{rain:80,mm:9}),day(2,{max:30,min:15})]}]};
src=src.replace('const store={}, listeners=[];','const store={}, listeners=[];window.__st=store;window.__blobs={};'+seed+'store["settings/forecast"]='+JSON.stringify(fc)+';');
eval(src.slice(src.indexOf('const fake='),src.indexOf('(async()=>{\n  const b=await chromium.launch();')).replace('const fake=','global.fake='));
const page_src=fs.readFileSync('timesheets.html','utf8').replace('const S = {\n  db: null','const S=window.__S={db:null').replace('function render() {','window.render=render;function render() {');
let bad=0;const ok=(cond,what)=>{console.log((cond?'✅ ':'❌ ')+what);if(!cond)bad++;};
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:1100,height:1400}});ctx.setDefaultTimeout(8000);
 await ctx.addInitScript(()=>{try{localStorage.setItem('jeb.newlook','true');localStorage.setItem('jeb.instLater','true');localStorage.setItem('jeb.splash','1')}catch(e){}});
 const html='<!doctype html><html><head><meta charset=utf8></head><body>'+fake(true)+page_src+'</body></html>';
 await ctx.route(/^https?:\/\//,r=>r.request().url().startsWith('https://sitehq.test/')?r.fulfill({status:200,contentType:'text/html; charset=utf-8',body:html}):r.abort());
 const p=await ctx.newPage();p.on('pageerror',e=>{console.log('ERR',e.message);bad++;});
 try{await p.goto('https://sitehq.test/');await p.waitForTimeout(2200);await p.keyboard.press('Escape');
 await p.evaluate(()=>{const o=document.getElementById('ohq');if(o)o.hidden=true;window.__S.otab='today';window.render()});await p.waitForTimeout(600);
 ok(await p.isVisible('.fcw-card'),'Today has ⚠️ Weather warnings');
 const t=await p.innerText('.fcw-card');
 ok(/Heavy rain \(14 mm\)/.test(t)&&/no concrete, render or roof stripping/.test(t)&&/Exmouth, 4 Rolle Road/.test(t),'heavy rain, with what it means, at the base and the site');
 ok(/Cold – down to 3°C/.test(t)&&/below 5°C/.test(t),'cold below 5°C');
 ok(/Frost \(-2°C\)/.test(t),'frost');
 ok(/Gusts 50 mph/.test(t),'gusts of 40 mph or more');
 ok(/Thunderstorms/.test(t)&&/Snow or sleet/.test(t)&&/Fog/.test(t)&&/Hot – 30°C/.test(t),'thunder, snow, fog and heat too');
 ok(!/30 mm/.test(t)&&!/Today[\s\S]{0,5}Partly/.test(t),'nothing for days after the next 7');
 await p.locator('.fcw-card').screenshot({path:'h809-weather.png'});
 await p.click('.fcw-row >> nth=0');await p.waitForTimeout(500);
 ok(/Weather forecast/.test(await p.innerText('#viewer-body'))&&await p.locator('#viewer-body .fcv-warn').count()>0,'tapping a warning opens the forecast, the day marked');
 }catch(e){console.log('FAIL',e.message);bad++;}
 console.log(bad?`h809: ${bad} failed`:'h809: all passed');await b.close();process.exit(bad?1:0);
})();
