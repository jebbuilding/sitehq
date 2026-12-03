// Owner on a phone (made-up data): Today shows the date once, on the weather and who's-on-site card (not above the
// title, not in the greeting); Me and Two screens sit in one row under the title; and SOS scrolls to the bottom, with
// its Emergency title and ✕ staying at the top (James, Dec 2026: "when i open sos on my phone i can not scroll down and
// two screens and me are just floating around … the date is on there twice").
const fs=require('fs');const {chromium}=require('playwright');
let src=fs.readFileSync('harness8src.js','utf8');
const c=fs.readFileSync('crawl.js','utf8');const seedDef=c.slice(c.indexOf('const seed='),c.indexOf("src=src.replace('const store={}"));eval(seedDef.replace('const seed=','global.seed='));
src=src.replace('const store={}, listeners=[];','const store={}, listeners=[];window.__st=store;window.__blobs={};'+seed);
eval(src.slice(src.indexOf('const fake='),src.indexOf('(async()=>{\n  const b=await chromium.launch();')).replace('const fake=','global.fake='));
const page_src=fs.readFileSync('timesheets.html','utf8').replace('const S = {\n  db: null','const S=window.__S={db:null');
let bad=0;const ok=(cond,what)=>{console.log((cond?'✅ ':'❌ ')+what);if(!cond)bad++;};
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:375,height:740},isMobile:true,hasTouch:true});ctx.setDefaultTimeout(8000);const p=await ctx.newPage();p.on('pageerror',e=>{console.log('ERR',e.message);bad++;});
 await ctx.route(/^https?:\/\//,r=>r.abort());
 try{await p.setContent('<!doctype html><html><head><meta charset=utf8><meta name=viewport content="width=device-width,initial-scale=1"></head><body>'+fake(true)+page_src+'</body></html>');await p.waitForTimeout(2000);await p.keyboard.press('Escape');
 await p.click('#nl-tog');await p.waitForTimeout(600);
 const day=new Date().toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long'});
 const n=await p.evaluate(d=>{const t=document.body.innerText;const h=getComputedStyle(document.getElementById('h1'),'::before').content;return {all:t.split(d).length-1,before:h}},day);
 ok(n.all===1&&(n.before==='none'||n.before==='normal'||n.before==='""'),'the date is on Today once – on the weather and on-site card ('+JSON.stringify(n)+')');
 const r=await p.evaluate(()=>['me-btn','dual-btn','h1'].map(id=>{const e=document.getElementById(id);if(!e)return null;const x=e.getBoundingClientRect();return [Math.round(x.left),Math.round(x.top),Math.round(x.bottom)]}));
 console.log(JSON.stringify(r));
 ok(r[0]&&r[1]&&Math.abs(r[0][1]-r[1][1])<3&&r[0][1]>=r[2][2]-2&&r[0][0]<r[1][0],'Me and Two screens in one row, under the title');
 await p.click('#sosbtn');await p.waitForTimeout(600);
 const s=await p.evaluate(()=>{const b=document.querySelector('.sos-box');return [b.scrollHeight,b.clientHeight,getComputedStyle(b).overflowY,Math.round(b.getBoundingClientRect().bottom),innerHeight]});
 ok(s[0]>s[1]&&s[2]==='auto'&&s[3]<=s[4]+1,'SOS fits the screen and scrolls inside ('+s.join(',')+')');
 await p.evaluate(()=>{const b=document.querySelector('.sos-box');b.scrollTop=b.scrollHeight});await p.waitForTimeout(400);
 ok(await p.evaluate(()=>{const b=document.querySelector('.sos-box');return b.scrollTop>0&&b.scrollTop+b.clientHeight>=b.scrollHeight-2}),'it scrolls right down to the 111 and 101 numbers');
 ok(await p.isVisible('.sos-small a[href="tel:111"]'),'111 is on screen at the bottom');
 const hb=await p.evaluate(()=>{const h=document.querySelector('.sos-head').getBoundingClientRect(),b=document.querySelector('.sos-box').getBoundingClientRect();return h.top-b.top});
 ok(hb<12,'the Emergency title and ✕ stay at the top while scrolled');
 await p.screenshot({path:'h757-sos.png'});
 await p.click('.sos-x');await p.waitForTimeout(300);
 ok(!(await p.$('.sos-mask')),'✕ closes it');
 await p.screenshot({path:'h757-today.png'});
 }catch(e){console.log('FAIL',e.message);bad++;}
 console.log(bad?`h757: ${bad} failed`:'h757: all passed');await b.close();process.exit(bad?1:0);
})();
