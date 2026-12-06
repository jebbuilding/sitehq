// 🔍 Compare 4 forecasts (James, Dec 2026: "on the main weather page can you take multi sources of weather and compare
// them to get a better idea of the weather"; made-up forecasts). The forecast page for the base: 🔍 Compare 4 forecasts
// asks Open-Meteo for the Met Office, European, American and German forecasts for its map position and shows each day
// side by side – a day they all call dry and alike says ✅ They agree; a day where two say rain, two dry says ⚠️ They
// don't agree, 2 of 4 say rain; the lows and gusts as a range. Writes h810-compare.png.
const fs=require('fs');const {chromium}=require('playwright');
let src=fs.readFileSync('harness8src.js','utf8');
const c=fs.readFileSync('crawl.js','utf8');const seedDef=c.slice(c.indexOf('const seed='),c.indexOf("src=src.replace('const store={}"));eval(seedDef.replace('const seed=','global.seed='));
const D=n=>{const x=new Date();x.setDate(x.getDate()+n);return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');};
const day=(n,o)=>Object.assign({d:D(n),rain:10,mm:0,max:12,min:8,gust:20,phrase:'Partly sunny'},o);
const fc={at:Date.now(),places:[
 {name:'Exmouth, Devon',key:'base',lat:50.62,lon:-3.41,days:[day(0),day(1,{rain:85,mm:14,phrase:'Heavy rain'}),day(2,{min:3}),day(3,{min:-2,phrase:'Clear'}),day(4,{gust:80}),day(5,{phrase:'Thunderstorms'}),day(6,{phrase:'Fog'}),day(9,{rain:95,mm:30})]},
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
 const om={daily:{time:[D(0),D(1)]}};
 const M=['ukmo_seamless','ecmwf_ifs025','gfs_seamless','icon_seamless'];
 M.forEach((m,i)=>{om.daily['precipitation_sum_'+m]=[0,[6,4,0,0.2][i]];om.daily['temperature_2m_max_'+m]=[11,12];om.daily['temperature_2m_min_'+m]=[6,[1,2,6,7][i]];om.daily['wind_gusts_10m_max_'+m]=[30,[40,45,80,50][i]];});
 let asked='';
 await p.route(/api.open-meteo.com/,r=>{const u=r.request().url();if(/models=/.test(u))asked=u;r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(/models=/.test(u)?om:{})})});
 await p.click('#fcw-open');await p.waitForTimeout(500);
 ok(await p.isVisible('#fcv-cmp'),'the forecast page has 🔍 Compare 4 forecasts');
 await p.click('#fcv-cmp');await p.waitForTimeout(800);
 ok(/ukmo_seamless/.test(asked)&&/ecmwf/.test(asked)&&/gfs/.test(asked)&&/icon/.test(asked)&&/latitude=50.620/.test(asked),'it asks for the Met Office, European, American and German forecasts for the base');
 const days=p.locator('#fcv-cmpbox .fcv-cday');
 ok(await days.count()===2,'each day side by side');
 const a=await days.nth(0).innerText(),b2=await days.nth(1).innerText();
 ok(/They agree/.test(a)&&/All say dry/.test(a)&&["Met Office (UK)","European","American","German"].every(x=>a.includes(x)),'today: all dry and alike – ✅ They agree, all four listed');
 ok(/don't agree/.test(b2)&&/2 of 4 say rain/.test(b2)&&/Low 1° to 7°/.test(b2)&&/Gusts 25 mph to 50 mph/.test(b2),'tomorrow: 2 of 4 say rain, lows 1° to 7° – ⚠️ They do not agree');
 await p.locator('#fcv-cmpbox').screenshot({path:'h810-compare.png'});
 }catch(e){console.log('FAIL',e.message);bad++;}
 console.log(bad?`h810: ${bad} failed`:'h810: all passed');await b.close();process.exit(bad?1:0);
})();
