// Variations signed on the client's phone (made-up job and client) – James (Dec 2026): "Variations are priced, approved
// on the customer's phone, and added to the next invoice … links to the right clause in your T&Cs". A variation on
// 4 Rolle Road for Sue Jones (portal linked): 📲 Send it to their phone to sign puts it in her portal's sign-offs (the
// work, the price, the agreement naming clause 7 of the terms); she signs in her portal; on James's side it's picked
// up – signed on her phone, locked, the signed sheet made with the clause – and an estimate's payment plan for the job
// shows it and puts it on the next stage invoice.
const fs=require('fs');const {chromium}=require('playwright');
let src=fs.readFileSync('harness8src.js','utf8');
const c=fs.readFileSync('crawl.js','utf8');const seedDef=c.slice(c.indexOf('const seed='),c.indexOf("src=src.replace('const store={}"));eval(seedDef.replace('const seed=','global.seed='));
const extra='store["todos/c1"].portalUid="u9";';
src=src.replace('const store={}, listeners=[];','const store={}, listeners=[];window.__st=store;window.__blobs={};'+seed+extra);
src=src.replace('upload:async(b)=>(window.__last=b,','upload:async(b)=>{const id="up"+Math.random().toString(36).slice(2);window.__blobs[id]=b;return {id,url:"",sizeBytes:b.size,contentType:b.type}},_x:async(b)=>(window.__last=b,');
eval(src.slice(src.indexOf('const fake='),src.indexOf('(async()=>{\n  const b=await chromium.launch();')).replace('const fake=','global.fake='));
const page_src=fs.readFileSync('timesheets.html','utf8').replace('const S = {\n  db: null','const S=window.__S={db:null').replace('function render() {','window.render=render;function render() {')
 .replace('const blobUrl = (id) => "/_blob/" + id;','const blobUrl=id=>window.__blobs[id]?URL.createObjectURL(window.__blobs[id]):"/_blob/"+id;')
 .replace('async function getFileBlob(id) {','async function getFileBlob(id) {if(window.__blobs[id])return window.__blobs[id];');
let bad=0;const ok=(cond,what)=>{console.log((cond?'✅ ':'❌ ')+what);if(!cond)bad++;};
const SITE='4 Rolle Road, Exmouth';
(async()=>{const b=await chromium.launch();
 try{
 const ctx=await b.newContext({viewport:{width:1100,height:1000}});ctx.setDefaultTimeout(8000);
 await ctx.addInitScript(()=>{try{localStorage.setItem('jeb.instLater','true');localStorage.setItem('jeb.splash','1')}catch(e){}});
 const html='<!doctype html><html><head><meta charset=utf8></head><body>'+fake(true)+page_src+'</body></html>';
 await ctx.route(/^https?:\/\//,r=>{const u=r.request().url();if(u.startsWith('https://sitehq.test/'))return r.fulfill({status:200,contentType:'text/html; charset=utf-8',body:html});if(u.includes('jspdf'))return r.fulfill({status:200,contentType:'application/javascript',body:fs.readFileSync('jspdfpkg/package/dist/jspdf.umd.min.js','utf8')});return r.abort()});
 const p=await ctx.newPage();p.on('pageerror',e=>{console.log('ERR',e.message);bad++;});
 await p.goto('https://sitehq.test/');await p.waitForTimeout(2200);await p.keyboard.press('Escape');
 const vars=()=>p.evaluate(()=>Object.entries(window.__st).filter(([k,v])=>v&&v.kind==='variation').map(([k,v])=>Object.assign({id:k.replace('todos/','')},v)));
 /* his terms, with a clause about extra work */
 await p.evaluate(()=>window.__S.db.doc('todos/salesset').set(Object.assign({},window.__S.salesSet||{},{kind:'salesset',terms:'1. Payment is due within 14 days of the invoice.\n7. Variations: any extra work the client asks for will be priced and agreed in writing before it is done.\n8. Waste is removed from site.'})));await p.waitForTimeout(400);
 /* a variation, not signed yet */
 await p.evaluate(s=>window.__S.db.doc('todos/var-t1').set({kind:'variation',site:s,clientId:'c1',client:'Sue Jones',title:'Test extra socket in the loft',details:'Two double sockets by the eaves',photos:[],amt:180,vc:'S20',status:'open',number:'V1',created:Date.now()}),SITE);
 await p.waitForTimeout(600);
 await p.evaluate(()=>{const S=window.__S;S.otab='sales';S.f.sv='var';window.render()});await p.waitForTimeout(600);
 await p.click('#main .vr-row');await p.waitForTimeout(500);
 ok(await p.isVisible('#vr-phone'),'a variation not signed yet has 📲 Send it to their phone to sign');
 await p.screenshot({path:'h738-open.png'});
 await p.click('#vr-phone');await p.waitForTimeout(1200);
 const sign=await p.evaluate(()=>Object.entries(window.__st).filter(([k])=>/^portal\/u9\/signs\//.test(k)).map(([k,v])=>Object.assign({k},v)));
 ok(sign.length===1&&sign[0].kind==='variation'&&/Test extra socket/.test(sign[0].title)&&sign[0].amount==='216'&&/clause 7/.test(sign[0].statement),'it is in Sue\'s portal to sign: the work, £216 with VAT, and the agreement naming clause 7 ('+(sign[0]&&sign[0].statement)+')');
 let v=(await vars())[0];
 ok(v.status==='open'&&v.req&&v.req.id&&v.clause&&v.clause.no==='7','the variation waits for her, and keeps clause 7');
 /* Sue signs on her phone */
 await p.evaluate(k=>{const cv=document.createElement('canvas');cv.width=200;cv.height=60;const g=cv.getContext('2d');g.beginPath();g.moveTo(10,40);g.lineTo(190,20);g.stroke();return window.__S.db.doc(k).update({status:'signed',signedName:'Sue Jones',signedAt:Date.now(),sig:cv.toDataURL('image/png'),locked:true})},sign[0].k);
 await p.evaluate(()=>{const S=window.__S;S.otab='sales';S.f.sv='var';window.render()});await p.waitForTimeout(3000);
 v=(await vars())[0];
 ok(v.status==='signed'&&v.sign&&v.sign.onPhone&&v.sign.name==='Sue Jones'&&v.sign.pdfId&&v.sign.sigId,'picked up: signed by Sue on her phone, with her signature and the signed sheet');
 if(v.sign&&v.sign.pdfId){const t=await p.evaluate(async id=>{const b=window.__blobs[id];const ab=await b.arrayBuffer();let s='';new Uint8Array(ab).forEach(c=>s+=String.fromCharCode(c));return s},v.sign.pdfId);fs.writeFileSync('h738.pdf',Buffer.from(t,'latin1'));
  ok(/Clause 7: Variations: any extra work/.test(t)&&/made under clause/.test(t),'the signed sheet names clause 7 and quotes it');}
 const docs=await p.evaluate(()=>Object.entries(window.__st).filter(([k,v])=>/^portal\/u9\/docs\//.test(k)&&v&&/\(signed\)/.test(v.title||'')).length);
 if(docs!==1)console.log(await p.evaluate(()=>Object.keys(window.__st).filter(k=>k.indexOf('portal/u9')===0).join(' ')));ok(docs===1,'a copy of the signed sheet is in her portal');
 /* the payment plan */
 await p.evaluate(s=>{const db=window.__S.db;return Promise.all([db.doc('todos/est-t1').set({kind:'sale',type:'estimate',number:'E1',site:s,clientId:'c1',client:'Sue Jones',status:'accepted',date:'2026-11-01',lines:[{d:'Loft conversion',a:20000,vc:'S20',k:'lab'}],payments:[]}),db.doc('todos/ppl-est-t1').set({kind:'payplan',estId:'est-t1',stages:[{id:'s1',name:'Deposit',pct:20},{id:'s2',name:'Stage 1',pct:40},{id:'s3',name:'Completion',pct:40}]})])},SITE);
 await p.waitForTimeout(800);
 const est=await p.evaluate(()=>(window.__S.sales||[]).find(x=>x.id==='est-t1'));
 ok(!!est,'an estimate with a payment plan for the job');
 await p.evaluate(()=>{const S=window.__S;S.otab='sales';S.f.sv='est';window.render()});await p.waitForTimeout(500);
 await p.evaluate(()=>{const b=[...document.querySelectorAll('#main .sd-row, #main [data-id="est-t1"]')].find(x=>/E1|est-t1/.test(x.textContent+x.dataset.id));if(b)b.click()});await p.waitForTimeout(800);
 const card=await p.locator('.ppl-vars').count()?await p.innerText('.ppl-vars'):'';
 ok(/1 signed variation \(V1\)/.test(card)&&/next invoice/.test(card),'the estimate\'s payment plan shows V1 going on the next invoice ('+card+')');
 await p.click('#ppl-go');await p.waitForTimeout(1500);
 const inv=await p.evaluate(()=>Object.values(window.__st).find(x=>x&&x.kind==='sale'&&x.type==='invoice'&&x.fromId==='est-t1'));
 v=(await vars())[0];
 ok(inv&&inv.lines.some(l=>/Variation V1: Test extra socket/.test(l.d)&&+l.a===180)&&v.invId,'the deposit invoice has V1 on it (£180), and V1 is marked invoiced');
 }catch(err){console.log('FAIL',String(err.message).split('\n').slice(0,6).join(' | '));bad++}
 console.log(bad?'h738: '+bad+' FAILED':'h738: all passed');
 await b.close();process.exit(bad?1:0)})();
