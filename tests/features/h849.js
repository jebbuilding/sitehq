// QR posters (made-up logo, sites and policies). James, 22 Dec 2026: "with qr sign in the writing covers up my logo and
// should be another one that would bring up all site health and safety, rams" – on both posters nothing is over the logo and
// no lines are on top of each other, with a short address and a long one; the H&S page also has the company's safety policy
// and insurance. Writes h849-*.png.
const fs=require('fs');const {chromium}=require('playwright');
let src=fs.readFileSync('harness8src.js','utf8');
const c=fs.readFileSync('crawl.js','utf8');const seedDef=c.slice(c.indexOf('const seed='),c.indexOf("src=src.replace('const store={}"));eval(seedDef.replace('const seed=','global.seed='));
const LONG='Flat 12, The Old Harbourmasters House, Lower Esplanade Road, Exmouth, Devon';
const extra='store["sites/s9"]={name:"'+LONG+'",address:"'+LONG+'",active:true};store["sites/s2"].lat=50.62;store["sites/s2"].lon=-3.41;store["docs/hr1"]={site:"4 Rolle Road, Exmouth",cat:"rams",title:"RAMS – roof work (test)",fileName:"rams.pdf",assetId:"a31",contentType:"application/pdf",uploaded:1};';
src=src.replace('const store={}, listeners=[];','const store={}, listeners=[];window.__st=store;window.__blobs={};'+seed+extra);
eval(src.slice(src.indexOf('const fake='),src.indexOf('(async()=>{\n  const b=await chromium.launch();')).replace('const fake=','global.fake='));
const LOGO=(()=>{const z=require('zlib');const crc=b=>{let c=~0;for(const x of b){c^=x;for(let k=0;k<8;k++)c=c&1?(c>>>1)^0xedb88320:c>>>1}return (~c)>>>0};const ch=(t,d)=>{const b=Buffer.concat([Buffer.from(t),d]);const l=Buffer.alloc(4);l.writeUInt32BE(d.length);const e=Buffer.alloc(4);e.writeUInt32BE(crc(b));return Buffer.concat([l,b,e])};const W=300,H=120;const hd=Buffer.alloc(13);hd.writeUInt32BE(W,0);hd.writeUInt32BE(H,4);hd[8]=8;hd[9]=2;const row=Buffer.concat([Buffer.from([0]),Buffer.alloc(W*3,90)]);return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),ch('IHDR',hd),ch('IDAT',z.deflateSync(Buffer.concat(Array(H).fill(row)))),ch('IEND',Buffer.alloc(0))])})();
let bad=0;const ok=(cond,what)=>{console.log((cond?'✅ ':'❌ ')+what);if(!cond)bad++;};
const page_src=fs.readFileSync('timesheets.html','utf8').replace('const S = {\n  db: null','const S=window.__S={db:null').replace('function initHsQr() {','window.initHsQr=initHsQr;function initHsQr() {').replace('function render() {','window.render=render;function render() {');
const SITE='4 Rolle Road, Exmouth';
(async()=>{const b=await chromium.launch();
 try{
 const ctx=await b.newContext({viewport:{width:1100,height:1000},deviceScaleFactor:1.5});ctx.setDefaultTimeout(8000);
 await ctx.addInitScript(()=>{try{localStorage.setItem('jeb.newlook','true');localStorage.setItem('jeb.instLater','true');localStorage.setItem('jeb.splash','1')}catch(e){}});
 const html='<!doctype html><html><head><meta charset=utf8></head><body>'+fake(true)+page_src+'</body></html>';
 await ctx.route(/^https?:\/\//,r=>{const u=r.request().url();
   if(u.startsWith('https://sitehq.test/_blob/'))return r.fulfill({status:200,contentType:'image/png',body:LOGO});
   if(u.startsWith('https://sitehq.test/'))return r.fulfill({status:200,contentType:'text/html; charset=utf-8',body:html});
   if(u.includes('qrcode'))return r.fulfill({status:200,contentType:'application/javascript',body:fs.readFileSync('qrlib/package/qrcode.js','utf8')});
   if(u.includes('jspdf'))return r.fulfill({status:200,contentType:'application/javascript',body:fs.readFileSync('jspdfpkg/package/dist/jspdf.umd.min.js','utf8')});
   r.abort()});
 const p=await ctx.newPage();p.on('pageerror',e=>{console.log('ERR',e.message);bad++;});
 await p.goto('https://sitehq.test/');await p.waitForTimeout(2200);await p.keyboard.press('Escape');
 await p.evaluate(s=>{const o=document.getElementById('ohq');if(o)o.hidden=true;const S=window.__S;S.otab='projects';S.f.proj=s;S.f.projList=false;S.f.pjtab='overview';window.render()},SITE);await p.waitForTimeout(600);
 await p.addScriptTag({content:fs.readFileSync('pdfjspkg/package/build/pdf.min.js','utf8')});
 const worker=fs.readFileSync('pdfjspkg/package/build/pdf.worker.min.js','utf8');
 /* where the logo, each line of writing and the QR code are on the page, in mm from the top */
 const poster=async(sel,site,png)=>{
   await p.evaluate(s=>{const S=window.__S;S.f.proj=s;window.render()},site);await p.waitForTimeout(400);
   const n0=await p.evaluate(()=>(window.__dl||[]).length);
   await p.click('.qrcard '+sel);await p.waitForFunction(n=>(window.__dl||[]).length>n,n0);
   return p.evaluate(async([w])=>{pdfjsLib.GlobalWorkerOptions.workerSrc=URL.createObjectURL(new Blob([w],{type:'text/javascript'}));
     const d=window.__dl.slice(-1)[0];const doc=await pdfjsLib.getDocument({data:new Uint8Array(await d.data.arrayBuffer())}).promise;const pg=await doc.getPage(1);const mm=25.4/72;
     const tx=(await pg.getTextContent()).items.filter(i=>i.str.trim()).map(i=>({s:i.str,x:i.transform[4]*mm,w:i.width*mm,top:297-(i.transform[5]+i.height*.8)*mm,bot:297-(i.transform[5]-i.height*.2)*mm}));
     const ops=await pg.getOperatorList();let m=[1,0,0,1,0,0];const im=[];const st=[];
     ops.fnArray.forEach((f,i)=>{const A=ops.argsArray[i];if(f===pdfjsLib.OPS.save)st.push(m);else if(f===pdfjsLib.OPS.restore)m=st.pop()||m;else if(f===pdfjsLib.OPS.transform){const[a,b,c,d2,e,g]=A;m=[m[0]*a+m[2]*b,m[1]*a+m[3]*b,m[0]*c+m[2]*d2,m[1]*c+m[3]*d2,m[0]*e+m[2]*g+m[4],m[1]*e+m[3]*g+m[5]];}else if(/^paint.*Image/.test(Object.keys(pdfjsLib.OPS).find(k=>pdfjsLib.OPS[k]===f)))im.push({x:m[4]*mm,w:m[0]*mm,top:297-(m[5]+m[3])*mm,bot:297-m[5]*mm});});
     const vp=pg.getViewport({scale:1.4});const cv=document.createElement('canvas');cv.width=vp.width;cv.height=vp.height;await pg.render({canvasContext:cv.getContext('2d'),viewport:vp}).promise;
     /* the QR code: the first and last rows down the page with the black corner square at its left */
     return {n:d.filename,tx,im,png:cv.toDataURL('image/png').split(',')[1]}},[worker]).then(r=>{fs.writeFileSync(png,Buffer.from(r.png,'base64'));return r});};
 const clear=r=>{const L=r.im[0];return !!L&&!r.tx.some(t=>t.x<L.x+L.w&&t.x+t.w>L.x&&t.top<L.bot&&t.bot>L.top)};
 const lines=r=>{const s=r.tx.slice().sort((a,b)=>a.top-b.top);return s.every((t,i)=>!i||Math.abs(t.top-s[i-1].top)<.5||t.top>=s[i-1].bot-1.2)&&s.every(t=>t.x>=5&&t.x+t.w<=205&&t.bot<=292)};
 ok(/Sign-in QR poster/.test(await p.innerText('.qrcard'))&&/Health & safety and RAMS QR poster/.test(await p.innerText('.qrcard')),'the QR card has both posters, named: Sign-in, and Health & safety and RAMS');
 for(const [nm,site] of [['short',SITE],['long',LONG]]){
  const a=await poster('.qr-app',site,'h849-signin-'+nm+'.png');
  ok(clear(a)&&lines(a),'sign-in poster, '+nm+' address: nothing over the logo, no lines on top of each other');
  const h=await poster('.hsq-poster',site,'h849-hs-'+nm+'.png');
  ok(clear(h)&&lines(h),'health & safety poster, '+nm+' address: the same');
 }
 const p2=await ctx.newPage();p2.on('pageerror',e=>{console.log('ERR',e.message);bad++;});
 await p2.goto('https://sitehq.test/#hs=s2');await p2.waitForSelector('#viewer-body .hsq-h');
 await p2.evaluate(()=>{window.__S.policies=[{id:'p1',need:'hs',cat:'policy',title:'Health and safety policy',assetId:'a1'},{id:'p2',need:'equal',cat:'policy',title:'Equality policy',assetId:'a2'},{id:'p3',need:'el',cat:'insurance',title:'Employer\'s liability certificate',assetId:'a3'}];history.replaceState(null,'','#hs=s2')});
 await p2.evaluate(()=>window.initHsQr());await p2.waitForTimeout(1500);
 const v=await p2.innerText('#viewer-body');
 ok(/RAMS – roof work \(test\)/.test(v)&&/Health and safety policy/.test(v)&&/Employer's liability/.test(v)&&!/Equality policy/.test(v),'the H&S page: the site\'s RAMS, the company safety policy and insurance, not the other policies');
 }catch(err){console.log('FAIL',String(err.message).split('\n').slice(0,6).join(' | '));bad++}
 console.log(bad?'h849: '+bad+' FAILED':'h849: all passed');
 await b.close();process.exit(bad?1:0)})();
