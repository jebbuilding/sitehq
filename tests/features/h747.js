// ◧ Side by side (made-up client) – James (Dec 2026): "i will also need to be able to work on the different part of
// the app at the same time like estimating and looking at the new enquiry information or plans". On a costing sheet
// for an enquiry, ◧ Enquiry & plans beside opens a panel on the right with what they want, their budget, contact
// details and their plans and photos, while the costing sheet stays open and usable on the left; a plan (PDF) opens
// inside the panel and zooms; another enquiry can be picked; ✕ closes it and the page has the whole screen again. The
// Estimating page, the estimator, quick costing and a client's page have the button too. On a phone the panel sits
// along the bottom.
const fs=require('fs');const {chromium}=require('playwright');
let src=fs.readFileSync('harness8src.js','utf8');
const c=fs.readFileSync('crawl.js','utf8');const seedDef=c.slice(c.indexOf('const seed='),c.indexOf("src=src.replace('const store={}"));eval(seedDef.replace('const seed=','global.seed='));
src=src.replace('const store={}, listeners=[];','const store={}, listeners=[];window.__st=store;window.__blobs={};'+seed);
eval(src.slice(src.indexOf('const fake='),src.indexOf('(async()=>{\n  const b=await chromium.launch();')).replace('const fake=','global.fake='));
const page_src=fs.readFileSync('timesheets.html','utf8').replace('const S = {\n  db: null','const S=window.__S={db:null').replace('function render() {','window.render=render;window.__T=()=>({viewClient});function render() {')
 .replace('const blobUrl = (id) => "/_blob/" + id;','const blobUrl=id=>window.__blobs[id]?URL.createObjectURL(window.__blobs[id]):"/_blob/"+id;');
let bad=0;const ok=(cond,what)=>{console.log((cond?'✅ ':'❌ ')+what);if(!cond)bad++;};
/* a tiny one-page PDF "plan" */
function tinyPdf(){
  const objs=['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 420] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>',
    null,'<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>'];
  const stream='BT /F1 28 Tf 60 300 Td (Test ground floor plan) Tj ET 4 w 60 60 m 535 60 l 535 260 l 60 260 l h S';
  objs[3]='<< /Length '+stream.length+' >>\nstream\n'+stream+'\nendstream';
  let out='%PDF-1.4\n';const offs=[];
  objs.forEach((o,i)=>{offs.push(out.length);out+=(i+1)+' 0 obj\n'+o+'\nendobj\n'});
  const x=out.length;out+='xref\n0 '+(objs.length+1)+'\n0000000000 65535 f \n'+offs.map(o=>String(o).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size '+(objs.length+1)+' /Root 1 0 R >>\nstartxref\n'+x+'\n%%EOF';
  return Buffer.from(out,'latin1').toString('base64');
}
(async()=>{const b=await chromium.launch();
 try{
 const ctx=await b.newContext({viewport:{width:1280,height:900}});ctx.setDefaultTimeout(10000);
 await ctx.addInitScript(()=>{try{localStorage.setItem('jeb.newlook','true');localStorage.setItem('jeb.instLater','true');localStorage.setItem('jeb.splash','1')}catch(e){}});
 const html='<!doctype html><html><head><meta charset=utf8></head><body>'+fake(true)+page_src+'</body></html>';
 await ctx.route(/^https?:\/\//,r=>{const u=r.request().url();if(u.startsWith('https://sitehq.test/'))return r.fulfill({status:200,contentType:'text/html; charset=utf-8',body:html});
  if(u.includes('pdf.worker.min'))return r.fulfill({status:200,contentType:'application/javascript',body:fs.readFileSync('pdfjspkg/package/build/pdf.worker.min.js','utf8')});
  if(u.includes('pdf.min'))return r.fulfill({status:200,contentType:'application/javascript',body:fs.readFileSync('pdfjspkg/package/build/pdf.min.js','utf8')});
  r.abort()});
 const p=await ctx.newPage();p.on('pageerror',e=>{console.log('ERR',e.message);bad++;});
 await p.goto('https://sitehq.test/');await p.waitForTimeout(2200);await p.keyboard.press('Escape');
 const pdf64=tinyPdf();
 await p.evaluate(async(pdf64)=>{
  const bin=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
  const png='iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFBQIAX8jx0gAAAABJRU5ErkJggg==';
  window.__blobs.plan747=new Blob([bin(pdf64)],{type:'application/pdf'});
  window.__blobs.photo747=new Blob([bin(png)],{type:'image/png'});
  window.getFileBlob=undefined;
  await window.__S.db.doc('todos/cl-test747').set({kind:'client',name:'Test Beside Person',stage:'enquiry',phone:'07000 000747',email:'test747@example.test',address:'7 Test Road\nExmouth',postcode:'EX8 7AA',work:'Rear extension',desc:'Single storey rear extension with bifolds',budget:'£55,000',docs:[{assetId:'plan747',name:'Ground floor plan.pdf',type:'application/pdf'}],media:[{id:'photo747',kind:'photo'}],created:Date.now()});
  await window.__S.db.doc('todos/cl-test747b').set({kind:'client',name:'Test Other Person',stage:'enquiry',work:'Garage conversion',created:Date.now()-1000});
 },pdf64);
 await p.waitForTimeout(600);
 /* the fake asset store: files come from window.__blobs */
 await p.evaluate(()=>{const S=window.__S;const u=S.assets;if(u){const g=u.get;u.get=async id=>window.__blobs[id]||g.call(u,id)}});
 await p.evaluate(()=>{const o=document.getElementById('ohq');if(o)o.hidden=true;window.__S.otab='estim';window.render()});await p.waitForTimeout(500);
 ok(await p.isVisible('#est-sbs'),'the Estimating page has ◧ Enquiry & plans beside');
 await p.click('#csh-new');await p.waitForTimeout(500);
 await p.selectOption('#csh-cl','cl-test747');await p.waitForTimeout(400);
 await p.click('#csh-sbs');await p.waitForTimeout(600);
 ok(await p.isVisible('#sbs')&&(await p.inputValue('#sbs-pick'))==='cl-test747','◧ on the costing sheet opens the panel on its enquiry');
 const txt=await p.innerText('#sbs');
 ok(/Rear extension/.test(txt)&&/Single storey rear extension with bifolds/.test(txt)&&/£55,000/.test(txt)&&/07000 000747/.test(txt)&&/7 Test Road, Exmouth, EX8 7AA/.test(txt),'it shows what they want, the budget, phone and address');
 ok((await p.locator('#sbs .sbs-f').count())===2,'…and their plan and photo');
 const vb=await p.locator('#viewer').boundingBox(),pb=await p.locator('#sbs').boundingBox();
 ok(vb&&pb&&vb.x+vb.width<=pb.x+1&&pb.width>400,'the costing sheet moves over to make room – side by side ('+Math.round(vb.width)+' + '+Math.round(pb.width)+')');
 /* still usable on the left */
 await p.fill('#csh [data-cf=name]','Test beside job');
 ok((await p.inputValue('#csh [data-cf=name]'))==='Test beside job'&&await p.isVisible('#sbs'),'the costing sheet can be typed in with the panel open');
 /* the plan opens in the panel */
 await p.locator('#sbs .sbs-f').filter({hasText:'Ground floor plan'}).click();
 await p.waitForSelector('#sbs canvas.sbs-pg',{timeout:15000}).catch(()=>{});await p.waitForTimeout(800);
 ok((await p.locator('#sbs canvas.sbs-pg').count())===1,'the plan (a PDF) opens in the panel, page by page');
 const w0=await p.locator('#sbs canvas.sbs-pg').evaluate(e=>e.getBoundingClientRect().width);
 await p.click('#sbs-zi');await p.waitForTimeout(200);
 const w1=await p.locator('#sbs canvas.sbs-pg').evaluate(e=>e.getBoundingClientRect().width);
 ok(w1>w0*1.2,'＋ zooms in ('+Math.round(w0)+' → '+Math.round(w1)+')');
 await p.click('#sbs-zo');await p.waitForTimeout(200);
 await p.screenshot({path:'h747-beside.png'});
 await p.click('#sbs-back');await p.waitForTimeout(300);
 ok((await p.locator('#sbs .sbs-f').count())===2,'‹ back to the enquiry');
 /* another enquiry */
 await p.selectOption('#sbs-pick','cl-test747b');await p.waitForTimeout(300);
 ok(/Garage conversion/.test(await p.innerText('#sbs'))&&/No plans or photos/.test(await p.innerText('#sbs')),'another enquiry can be picked');
 /* it stays while moving round the app */
 await p.click('#csh-back');await p.waitForTimeout(600);
 ok(await p.isVisible('#sbs'),'it stays open going back to Estimating');
 /* ✕ */
 await p.click('#sbs-x');await p.waitForTimeout(300);
 ok(!(await p.isVisible('#sbs'))&&!(await p.evaluate(()=>document.body.classList.contains('sbs-on'))),'✕ closes it');
 /* a client's page */
 await p.evaluate(()=>{const c=window.__S.clients.find(x=>x.id==='cl-test747');window.__T().viewClient(c)});await p.waitForTimeout(500);
 if(await p.isVisible('#cv-sbs')){await p.click('#cv-sbs');await p.waitForTimeout(400);
  ok(await p.isVisible('#sbs')&&(await p.inputValue('#sbs-pick'))==='cl-test747','a client\'s page: ◧ Keep beside');}
 else ok(false,'a client\'s page has ◧ Keep beside');
 /* on a phone: along the bottom */
 await p.setViewportSize({width:390,height:844});await p.waitForTimeout(400);
 const pb2=await p.locator('#sbs').boundingBox(),vb2=await p.locator('#viewer').boundingBox();
 ok(pb2&&pb2.y>300&&pb2.width>380&&vb2&&vb2.y+vb2.height<=pb2.y+1,'on a phone it sits along the bottom, the page above it');
 await p.screenshot({path:'h747-phone.png'});
 }catch(err){console.log('FAIL',String(err.message).split('\n').slice(0,6).join(' | '));bad++}
 console.log(bad?'h747: '+bad+' FAILED':'h747: all passed');
 await b.close();process.exit(bad?1:0)})();
