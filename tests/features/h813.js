// Worktop designer: more edge profiles and a 3D view (James, Dec 2026: "worktops need more edge profile and 3d";
// made-up kitchen). The front edge list has the new shapes (large bevel, double bevel, Dupont, cove, shark nose,
// stepped), each with its little drawing; an L-shaped kitchen with a sink, hob and upstands opens in 🧊 3D view as a
// picture that turns with the slider and by dragging, changes colour, and closes back to the design. Writes
// h813-3d.png, h813-edges.png.
const fs=require('fs');const {chromium}=require('playwright');
let src=fs.readFileSync('harness8src.js','utf8');
const c=fs.readFileSync('crawl.js','utf8');const seedDef=c.slice(c.indexOf('const seed='),c.indexOf("src=src.replace('const store={}"));eval(seedDef.replace('const seed=','global.seed='));
src=src.replace('const store={}, listeners=[];','const store={}, listeners=[];window.__st=store;window.__blobs={};'+seed);
eval(src.slice(src.indexOf('const fake='),src.indexOf('(async()=>{\n  const b=await chromium.launch();')).replace('const fake=','global.fake='));
const page_src=fs.readFileSync('timesheets.html','utf8').replace('const S = {\n  db: null','const S=window.__S={db:null').replace('function render() {','window.render=render;function render() {');
let bad=0;const ok=(cond,what)=>{console.log((cond?'✅ ':'❌ ')+what);if(!cond)bad++;};
(async()=>{const b=await chromium.launch();
 try{
 const ctx=await b.newContext({viewport:{width:1100,height:1000}});ctx.setDefaultTimeout(8000);
 await ctx.addInitScript(()=>{try{localStorage.setItem('jeb.newlook','true');localStorage.setItem('jeb.instLater','true');localStorage.setItem('jeb.splash','1')}catch(e){}});
 const html='<!doctype html><html><head><meta charset=utf8></head><body>'+fake(true)+page_src+'</body></html>';
 const LIBS=[['jspdf.plugin.autotable','autotablepkg/package/dist/jspdf.plugin.autotable.min.js'],['jspdf.umd','jspdfpkg/package/dist/jspdf.umd.min.js']];
 await ctx.route(/^https?:\/\//,r=>{const u=r.request().url();if(u.startsWith('https://sitehq.test/'))return r.fulfill({status:200,contentType:'text/html; charset=utf-8',body:html});const l=LIBS.find(([k])=>u.includes(k));if(l)return r.fulfill({status:200,contentType:'application/javascript',body:fs.readFileSync(l[1],'utf8')});return r.abort()});
 const p=await ctx.newPage();p.on('pageerror',e=>{console.log('ERR',e.message);bad++;});
 await p.goto('https://sitehq.test/');await p.waitForTimeout(2200);await p.keyboard.press('Escape');
 await p.evaluate(()=>{const o=document.getElementById('ohq');if(o)o.hidden=true;window.__S.otab='draw';window.render()});await p.waitForTimeout(500);
 await p.click('#dw-wtd');await p.waitForTimeout(400);await p.click('#wtd-new');await p.waitForTimeout(400);
 const set=async(sel,v)=>{const e=p.locator(sel);await e.fill(String(v));await e.dispatchEvent('input');await p.waitForTimeout(250);};
 await set('#wtd-name','Test L Kitchen');
 await set('#wtd [data-r="0"][data-f=len]','3000');
 await p.click('#wtd .wtd-cadd[data-r="0"][data-t=sink]');await p.waitForTimeout(400);
 await set('#wtd [data-r="0"][data-c="0"][data-cf=at]','1200');
 const edges=await p.$$eval('#wtd [data-r="0"][data-f=front] option',a=>a.map(o=>o.value));
 const NEW=['Large bevel 45°','Double bevel (top and bottom)','Dupont','Cove (scooped top)','Shark nose (undercut)','Stepped (double square)'];
 ok(NEW.every(n=>edges.includes(n)),'the front edge list has the new shapes ('+edges.length+' in all)');
 const shapes=[];
 for(const n of NEW){await p.selectOption('#wtd [data-r="0"][data-f=front]',n);await p.waitForTimeout(300);shapes.push(await p.evaluate(()=>{const s=document.querySelector('#wtd [data-r="0"][data-f=front]').closest('label').querySelector('svg polygon');return s?s.getAttribute('points'):''}));}
 ok(shapes.every(Boolean)&&new Set(shapes).size===NEW.length,'each has its own little drawing');
 await p.locator('#wtd [data-r="0"][data-f=front]').scrollIntoViewIfNeeded();await p.screenshot({path:'h813-edges.png'});
 await p.click('#wtd-radd');await p.waitForTimeout(400);
 await set('#wtd [data-r="1"][data-f=len]','2000');
 await p.click('#wtd .wtd-cadd[data-r="1"][data-t=hob]');await p.waitForTimeout(400);
 await set('#wtd [data-r="1"][data-c="0"][data-cf=at]','900');
 const up=p.locator('#wtd [data-r="0"][data-f=up]');if(await up.count()){await up.click();await p.waitForTimeout(300);}
 ok(await p.isVisible('#wtd-3d'),'the design has 🧊 3D view');
 await p.click('#wtd-3d');await p.waitForTimeout(600);
 ok(await p.isVisible('.wt3-box #wt3-cv'),'it opens a 3D picture');
 const px=()=>p.evaluate(()=>document.getElementById('wt3-cv').toDataURL().length);
 const a0=await px();
 const filled=await p.evaluate(()=>{const c=document.getElementById('wt3-cv'),g=c.getContext('2d'),d=g.getImageData(0,0,c.width,c.height).data;let n=0;for(let i=0;i<d.length;i+=16)if(Math.abs(d[i]-244)>12||Math.abs(d[i+1]-242)>12)n++;return n/(d.length/16)});
 ok(filled>0.04,'the worktops are drawn ('+Math.round(filled*100)+'% of the picture)');
 await p.screenshot({path:'h813-3d.png'});
 await p.locator('#wt3-yaw').fill('200');await p.locator('#wt3-yaw').dispatchEvent('input');await p.waitForTimeout(200);
 const a1=await px();ok(a1!==a0,'Turn changes the view');
 const bb=await p.locator('#wt3-cv').boundingBox();await p.mouse.move(bb.x+300,bb.y+200);await p.mouse.down();await p.mouse.move(bb.x+150,bb.y+260,{steps:5});await p.mouse.up();
 const a2=await px();ok(a2!==a1,'dragging turns it too');
 await p.click('.wt3-col[aria-label="Black"]');await p.waitForTimeout(200);
 ok(await px()!==a2&&await p.getAttribute('.wt3-col[aria-label="Black"]','aria-pressed')==='true','a colour can be picked');
 await p.click('#wt3-x');await p.waitForTimeout(300);
 ok(!(await p.isVisible('.wt3-box'))&&await p.isVisible('#wtd-3d'),'Close goes back to the design');
 }catch(e){console.log('FAIL',e.message);bad++;}
 console.log(bad?`h813: ${bad} failed`:'h813: all passed');await b.close();process.exit(bad?1:0);
})();
