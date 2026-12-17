// ⭐ Google review box on an invoice (made-up client and link). James, Dec 2026: "in an invoice i want to be able to add about
// doing a review with a qr and they can click on it to take them to google review", with his Google Review Guide. Writes
// h844*.png and h844-invoice.pdf.
const fs=require('fs');const {chromium}=require('playwright');
let src=fs.readFileSync('harness8src.js','utf8');
const c=fs.readFileSync('crawl.js','utf8');const seedDef=c.slice(c.indexOf('const seed='),c.indexOf("src=src.replace('const store={}"));eval(seedDef.replace('const seed=','global.seed='));
src=src.replace('const store={}, listeners=[];','const store={}, listeners=[];window.__st=store;window.__blobs={};'+seed);
eval(src.slice(src.indexOf('const fake='),src.indexOf('(async()=>{\n  const b=await chromium.launch();')).replace('const fake=','global.fake='));
const page_src=fs.readFileSync('timesheets.html','utf8').replace('const S = {\n  db: null','const S=window.__S={db:null').replace('function render() {','window.render=render;function render() {');
let bad=0;const ok=(cond,what)=>{console.log((cond?'✅ ':'❌ ')+what);if(!cond)bad++;};
const LIBS=u=>u.includes('jspdf')?['jspdfpkg/package/dist/jspdf.umd.min.js']:u.includes('qrcode-generator')?['qrlib/package/qrcode.js']:u.includes('pdf.worker.min')?['pdfjspkg/package/build/pdf.worker.min.js']:u.includes('pdf.min.js')?['pdfjspkg/package/build/pdf.min.js']:null;
(async()=>{const b=await chromium.launch();
 try{
 const ctx=await b.newContext({viewport:{width:1100,height:1200}});ctx.setDefaultTimeout(8000);
 await ctx.addInitScript(()=>{try{localStorage.setItem('jeb.newlook','true');localStorage.setItem('jeb.instLater','true');localStorage.setItem('jeb.splash','1')}catch(e){}});
 const html='<!doctype html><html><head><meta charset=utf8></head><body>'+fake(true)+page_src+'</body></html>';
 await ctx.route(/^https?:\/\//,r=>{const u=r.request().url();if(u.startsWith('https://sitehq.test/'))return r.fulfill({status:200,contentType:'text/html; charset=utf-8',body:html});const l=LIBS(u);if(l)return r.fulfill({status:200,contentType:'application/javascript',body:fs.readFileSync(l[0],'utf8')});r.abort()});
 const p=await ctx.newPage();p.on('pageerror',e=>{console.log('ERR',e.message);bad++;});
 await p.goto('https://sitehq.test/');await p.waitForTimeout(2200);await p.keyboard.press('Escape');
 await p.evaluate(async()=>{const db=window.__S.db;
   await db.doc('todos/salesset').set({kind:'salesset',head:'Test Builders Ltd\n1 Test Street',nextInv:20});
   const st=window.__st['settings/app']||{};await db.doc('settings/app').update({company:Object.assign({},st.company||{},{reviewUrl:''})});
   await db.doc('todos/inv-t1').set({kind:'sale',type:'invoice',ik:'oneoff',number:'7',client:'Sue Tester',email:'sue@example.com',status:'draft',date:'2026-12-01',title:'Garden wall',lines:[{d:'Build garden wall',a:2400,vc:'S20',k:'lab'}],payments:[],created:3});
 });await p.waitForTimeout(800);
 await p.evaluate(()=>{const S=window.__S;S.otab='sales';window.render()});await p.waitForTimeout(500);
 await p.locator('.sd-row',{hasText:'Sue Tester'}).first().click();await p.waitForTimeout(600);
 ok(await p.isVisible('#sd-rev'),'the invoice has ⭐ Add the Google review box');
 ok(!(await p.isChecked('#sd-rev')),'not ticked while there\'s no review link yet');
 ok(await p.isVisible('#sd-revurl'),'and asks for the Google review link');
 await p.check('#sd-rev');await p.fill('#sd-revurl','https://g.page/r/TEST123/review');
 await p.locator('.srv-f').screenshot({path:'h844-tick.png'});
 await p.click('#sd-save');await p.waitForTimeout(800);
 ok(await p.evaluate(()=>(window.__st['settings/app'].company||{}).reviewUrl)==='https://g.page/r/TEST123/review','the link is kept in Company details');
 ok(await p.evaluate(()=>window.__st['todos/inv-t1'].review)===true,'and the invoice remembers the tick');
 await p.locator('.sd-row',{hasText:'Sue Tester'}).first().click();await p.waitForTimeout(600);
 ok(await p.isChecked('#sd-rev')&&!(await p.isVisible('#sd-revurl')),'opened again: still ticked, the link isn\'t asked for again');
 await p.click('#sd-pdf');await p.waitForTimeout(3500);
 const pdf=await p.evaluate(async()=>{const r=(window.__dl||[]).filter(x=>/\.pdf$/.test(x.filename)).pop();if(!r)return null;const u=new Uint8Array(await r.data.arrayBuffer());let s='';u.forEach(x=>s+=String.fromCharCode(x));return btoa(s)});
 ok(!!pdf,'the invoice PDF is made');
 const buf=Buffer.from(pdf||'','base64');fs.writeFileSync('h844-invoice.pdf',buf);
 const txt=buf.toString('latin1');
 const links=(txt.match(/\/URI \(([^)]*)\)/g)||[]);
 ok(links.filter(l=>/g\.page\/r\/TEST123\/review/.test(l)).length>=2,'the PDF links to the review page – the words and the QR code can both be tapped ('+links.length+' links)');
 ok(/\/Subtype \/Image/.test(txt),'with the QR code picture');
 /* look at it */
 await p.evaluate(async b64=>{await new Promise((res,rej)=>{if(window.pdfjsLib)return res();const s=document.createElement('script');s.src='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';s.onload=res;s.onerror=rej;document.head.appendChild(s)});
   window.pdfjsLib.GlobalWorkerOptions.workerSrc='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
   const bin=atob(b64);const u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);
   const doc=await window.pdfjsLib.getDocument({data:u}).promise;const pg=await doc.getPage(doc.numPages);const vp=pg.getViewport({scale:1.6});
   const c=document.createElement('canvas');c.id='h844c';c.width=vp.width;c.height=vp.height;c.style.cssText='position:fixed;left:0;top:0;z-index:99999;background:#fff';document.body.appendChild(c);
   await pg.render({canvasContext:c.getContext('2d'),viewport:vp}).promise;
   const tc=await pg.getTextContent();window.__ptxt=tc.items.map(i=>i.str).join(' ');},pdf);
 await p.waitForTimeout(300);
 const pt=await p.evaluate(()=>window.__ptxt||'');
 ok(/appreciate a Google review/.test(pt)&&/type of project/.test(pt)&&/Tap here to leave your review/.test(pt)&&/Scan to start your review/.test(pt),'the box: his words, the points to mention, tap here and scan');
 await p.locator('#h844c').screenshot({path:'h844-pdf.png'});
 await p.evaluate(()=>document.getElementById('h844c').remove());
 /* ✏️ change the wording: heading, take a point away, add one, no QR code */
 await p.click('#srv-edit');await p.waitForTimeout(400);
 ok(/review box wording/.test(await p.innerText('#sheettitle')),'✏️ Change the wording opens the wording');
 await p.fill('#srv-head','Happy with the work? Tell Google');
 const pts=(await p.inputValue('#srv-pts')).split('\n').filter(x=>!/location/.test(x)).concat(['How tidy we left the site']).join('\n');
 await p.fill('#srv-pts',pts);await p.uncheck('#srv-qr');
 await p.screenshot({path:'h844-wording.png'});
 await p.click('#f-save');await p.waitForTimeout(600);
 const rev=await p.evaluate(()=>window.__st['todos/salesset'].rev);
 ok(rev&&rev.head==='Happy with the work? Tell Google'&&rev.points.includes('How tidy we left the site')&&!rev.points.some(x=>/location/.test(x))&&rev.qr===false,'saved: new heading, one point taken away, one added, no QR code');
 await p.evaluate(()=>{window.__dl=[]});
 await p.click('#sd-pdf');await p.waitForTimeout(3500);
 const pdf2=await p.evaluate(async()=>{const r=(window.__dl||[]).filter(x=>/\.pdf$/.test(x.filename)).pop();const u=new Uint8Array(await r.data.arrayBuffer());let s='';u.forEach(x=>s+=String.fromCharCode(x));return btoa(s)});
 const pt2=await p.evaluate(async b64=>{const bin=atob(b64);const u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);const doc=await window.pdfjsLib.getDocument({data:u}).promise;const pg=await doc.getPage(doc.numPages);
   const vp=pg.getViewport({scale:1.6});const c=document.createElement('canvas');c.id='h844c';c.width=vp.width;c.height=vp.height;c.style.cssText='position:fixed;left:0;top:0;z-index:99999;background:#fff';document.body.appendChild(c);await pg.render({canvasContext:c.getContext('2d'),viewport:vp}).promise;
   return (await pg.getTextContent()).items.map(i=>i.str).join(' ')},pdf2);
 ok(/Happy with the work\? Tell Google/.test(pt2)&&/How tidy we left the site/.test(pt2)&&!/location of the project/.test(pt2)&&!/Scan to start/.test(pt2)&&/Tap here to leave your review/.test(pt2),'the invoice uses the new wording, without the QR code');
 await p.locator('#h844c').screenshot({path:'h844-pdf2.png'});
 await p.evaluate(()=>document.getElementById('h844c').remove());
 /* a new final / one-off invoice starts ticked now the link is set */
 await p.evaluate(()=>{const S=window.__S;S.otab='sales';window.render()});await p.waitForTimeout(400);
 await p.click('#sd-close').catch(()=>{});await p.waitForTimeout(200);
 await p.evaluate(()=>{const S=window.__S;S.otab='sales';window.render()});await p.waitForTimeout(400);
 await p.click('#sd-new');await p.waitForTimeout(500);
 ok(await p.isChecked('#sd-rev')&&!(await p.isVisible('#sd-revurl')),'a new invoice starts with the review box ticked, no need to type the link again');
 }catch(e){console.log('FAIL',e.message);bad++;}
 console.log(bad?`h844: ${bad} failed`:'h844: all passed');await b.close();process.exit(bad?1:0);
})();
