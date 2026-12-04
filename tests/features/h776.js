// SOS always has /// what3words (James, Dec 2026: "sos should have 3 words in it also"; made-up data). With the phone's
// location turned off and no site pin, SOS still shows the /// what3words button – what3words' own map, which finds where
// you are – and says to read the 3 words to 999. Once the phone has a location it opens the map at that spot.
const fs=require('fs');const {chromium}=require('playwright');
let src=fs.readFileSync('harness8src.js','utf8');
const c=fs.readFileSync('crawl.js','utf8');const seedDef=c.slice(c.indexOf('const seed='),c.indexOf("src=src.replace('const store={}"));eval(seedDef.replace('const seed=','global.seed='));
src=src.replace('const store={}, listeners=[];','const store={}, listeners=[];window.__st=store;window.__blobs={};'+seed);
eval(src.slice(src.indexOf('const fake='),src.indexOf('(async()=>{\n  const b=await chromium.launch();')).replace('const fake=','global.fake='));
const page_src=fs.readFileSync('timesheets.html','utf8').replace('const S = {\n  db: null','const S=window.__S={db:null');
let bad=0;const ok=(cond,what)=>{console.log((cond?'✅ ':'❌ ')+what);if(!cond)bad++;};
(async()=>{const b=await chromium.launch();
 for(const geo of [false,true]){
  const ctx=await b.newContext({viewport:{width:375,height:740},isMobile:true,hasTouch:true});ctx.setDefaultTimeout(8000);const p=await ctx.newPage();p.on('pageerror',e=>{console.log('ERR',e.message);bad++;});
  await ctx.route(/^https?:\/\//,r=>r.abort());
  try{await p.setContent('<!doctype html><html><head><meta charset=utf8><meta name=viewport content="width=device-width,initial-scale=1"></head><body>'+fake(true)+page_src+'</body></html>');await p.waitForTimeout(2000);await p.keyboard.press('Escape');
   if(geo)await p.evaluate(()=>{const pos={coords:{latitude:50.6197,longitude:-3.4135,accuracy:8},timestamp:Date.now()};Object.defineProperty(navigator,'geolocation',{value:{getCurrentPosition:(ok)=>setTimeout(()=>ok(pos),50),watchPosition:(ok)=>{setTimeout(()=>ok(pos),50);return 1},clearWatch(){}}});});
   await p.click('#sosbtn');await p.waitForTimeout(1500);
   const h=await p.getAttribute('.sos-box .sos-w3w','href').catch(()=>'');
   if(!geo){
    ok(h==='https://map.what3words.com/','no location yet: SOS still has /// what3words, opening the what3words map ('+h+')');
    ok(/find your 3 words/.test(await p.innerText('.sos-box .sos-w3w').catch(()=>''))&&/Read the 3 words to 999/.test(await p.innerText('.sos-box')),'it says to read the 3 words to 999');
    await p.screenshot({path:'h776-sos.png'});
   }else ok(/^https:\/\/map\.what3words\.com\/50\.6197\d*,-3\.4135\d*$/.test(h||''),'with the phone\'s location: the what3words map at that spot ('+h+')');
  }catch(e){console.log('FAIL',e.message);bad++;}
  await ctx.close();
 }
 console.log(bad?`h776: ${bad} failed`:'h776: all passed');await b.close();process.exit(bad?1:0);
})();
