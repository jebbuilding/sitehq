// Weather forecast (made-up forecast): tap the weather on the date bar → 🌦️ Weather forecast, the base first (10 days:
// sky, high/low, rain, gusts in mph), days to watch marked (heavy rain, gusts 40 mph+, frost); the site's own forecast
// from its chip; also in Jobs & clients.
const fs=require('fs');const {chromium}=require('playwright');
let src=fs.readFileSync('harness8src.js','utf8');
const c=fs.readFileSync('crawl.js','utf8');const seedDef=c.slice(c.indexOf('const seed='),c.indexOf("src=src.replace('const store={}"));eval(seedDef.replace('const seed=','global.seed='));
const pad=n=>String(n).padStart(2,'0');const day=k=>{const x=new Date();x.setDate(x.getDate()+k);return x.getFullYear()+'-'+pad(x.getMonth()+1)+'-'+pad(x.getDate())};
const days=(warm)=>[...Array(10).keys()].map(k=>({d:day(k),phrase:k===1?'Heavy rain':k===2?'Sunny':'Cloudy',rain:k===1?90:10,mm:k===1?12:0,max:warm?14:9,min:k===3?-2:7,gust:k===2?72:20}));
const extra=`store["settings/forecast"]=${JSON.stringify({at:Date.now(),places:[{name:'Exmouth, Devon',days:days(false)},{name:'4 Rolle Road',site:'4 Rolle Road, Exmouth',days:days(true)}]})};
store["settings/weather"]=${JSON.stringify({at:Date.now(),places:[{name:'Exmouth',temp:9,wind:8,icon:7,phrase:'Cloudy'}]})};`;
src=src.replace('const store={}, listeners=[];','const store={}, listeners=[];window.__st=store;window.__blobs={};'+seed+extra);
eval(src.slice(src.indexOf('const fake='),src.indexOf('(async()=>{\n  const b=await chromium.launch();')).replace('const fake=','global.fake='));
let bad=0;const ok=(cond,what)=>{console.log((cond?'✅ ':'❌ ')+what);if(!cond)bad++;};
const page_src=fs.readFileSync('timesheets.html','utf8').replace('const S = {\n  db: null','const S=window.__S={db:null').replace('function render() {','window.render=render;function render() {');
const OUT='C:/Users/User/AppData/Local/Temp/claude/0ed65cd00fdfb1af/00cdeb7f-6da0-486e-8003-08318ed39e60/scratchpad/';
(async()=>{const b=await chromium.launch();
 try{
 const ctx=await b.newContext({viewport:{width:1100,height:900},deviceScaleFactor:1.5});ctx.setDefaultTimeout(8000);
 await ctx.addInitScript(()=>{try{localStorage.setItem('jeb.newlook','true');localStorage.setItem('jeb.instLater','true');localStorage.setItem('jeb.splash','1')}catch(e){}});
 const html='<!doctype html><html><head><meta charset=utf8></head><body>'+fake(true)+page_src+'</body></html>';
 await ctx.route(/^https?:\/\//,r=>{const u=r.request().url();
   if(u.startsWith('https://sitehq.test/'))return r.fulfill({status:200,contentType:'text/html; charset=utf-8',body:html});
   if(u.includes('geocoding-api.open-meteo.com'))return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify({results:[{name:'Sidmouth',admin2:'Devon',latitude:50.68,longitude:-3.24}]})});
   if(u.includes('api.open-meteo.com/v1/forecast')){const n=new URL(u).searchParams.get('latitude').split(',').length;const one=()=>({current:{temperature_2m:8,weather_code:3,wind_speed_10m:10},daily:{time:[...Array(10).keys()].map(k=>day(k)),weather_code:Array(10).fill(61),temperature_2m_max:Array(10).fill(11),temperature_2m_min:Array(10).fill(5),precipitation_probability_max:Array(10).fill(80),precipitation_sum:Array(10).fill(6),wind_gusts_10m_max:Array(10).fill(30)}});return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(n>1?[...Array(n)].map(one):one())})}
   if(u.includes('postcodes.io'))return r.fulfill({status:404,body:'{}'});
   r.abort()});
 const p=await ctx.newPage();p.on('pageerror',e=>{console.log('ERR',e.message);bad++;});
 await p.goto('https://sitehq.test/');await p.waitForTimeout(2500);await p.keyboard.press('Escape');
 await p.evaluate(()=>{const o=document.getElementById('ohq');if(o)o.hidden=true});
 ok(await p.isVisible('#nb-wx'),'the weather on the date bar can be tapped');
 await p.click('#nb-wx');await p.waitForTimeout(500);
 const v=await p.innerText('#viewer-body');
 ok(/Weather forecast/.test(v)&&(await p.locator('.fcv-day').count())===10,'🌦️ Weather forecast: 10 days');
 ok(/Heavy rain/.test(v)&&/Gusts 45 mph/.test(v)&&/Frost/.test(v),'days to watch: heavy rain, gusts 45 mph, frost');
 ok(await p.locator('.fcv-warn').count()===3,'three days marked');
 await p.screenshot({path:OUT+'forecast.png'});
 await p.click('.fcv-pl[data-i="1"]');await p.waitForTimeout(300);
 ok(/14°/.test(await p.innerText('.fcv-days'))&&(await p.getAttribute('.fcv-pl[data-i="1"]','aria-pressed'))==='true','the site\'s own forecast from its chip');
 /* ＋ Add a place */
 await p.click('#fcv-add');await p.waitForTimeout(300);
 await p.fill('#fcv-q','Sidmouth');await p.click('#f-save');await p.waitForTimeout(2500);
 const S2=await p.evaluate(()=>({pl:(window.__S.settings||{}).wxPlaces,fc:(window.__S.wxFc.places||[]).map(x=>x.name+(x.extra?'*':''))}));
 ok(S2.pl&&S2.pl[0].name==='Sidmouth, Devon'&&S2.fc.includes('Sidmouth, Devon*'),'＋ Add a place: Sidmouth is kept and gets its own forecast ('+S2.fc.join(', ')+')');
 ok(await p.isVisible('.fcv-pl[aria-pressed=true]:has-text("Sidmouth")')&&await p.isVisible('#fcv-rm'),'it opens on Sidmouth, with Remove');
 await p.screenshot({path:OUT+'forecast-place.png'});
 await p.click('#fcv-rm');await p.waitForTimeout(600);
 ok(((await p.evaluate(()=>(window.__S.settings||{}).wxPlaces))||[]).length===0,'and it can be removed');
 }catch(err){console.log('FAIL',String(err.message).split('\n').slice(0,6).join(' | '));bad++}
 console.log(bad?'h716: '+bad+' FAILED':'h716: all passed');
 await b.close();process.exit(bad?1:0)})();
