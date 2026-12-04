// VAT number on estimates and invoices (made-up number 999 8888 77), James Dec 2026: "invoices and estinmates should show my
// vat number". With no VAT number saved, the estimate screen says so; once it's in Company details, the estimate PDF and
// the invoice PDF both say "VAT Registration Number: 999888877" under their number. Writes h775-est.pdf / h775-inv.pdf.
const fs=require('fs');const {chromium}=require('playwright');
let src=fs.readFileSync('harness8src.js','utf8');
const c=fs.readFileSync('crawl.js','utf8');const seedDef=c.slice(c.indexOf('const seed='),c.indexOf("src=src.replace('const store={}"));eval(seedDef.replace('const seed=','global.seed='));
src=src.replace('const store={}, listeners=[];','const store={}, listeners=[];window.__st=store;window.__blobs={};'+seed);
eval(src.slice(src.indexOf('const fake='),src.indexOf('(async()=>{\n  const b=await chromium.launch();')).replace('const fake=','global.fake='));
let page_src=fs.readFileSync('timesheets.html','utf8');
let bad=0;const ok=(cond,what)=>{console.log((cond?'✅ ':'❌ ')+what);if(!cond)bad++;};
ok(page_src.includes('const S = {\n  db: null')&&page_src.includes('function render() {'),'test hooks found');
page_src=page_src.replace('const S = {\n  db: null','const S=window.__S={db:null').replace('function render() {','window.render=render;window.__T=()=>({sdPdf,sdEdit:typeof sdEdit!=="undefined"?sdEdit:null});function render() {');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:1100,height:1000}});ctx.setDefaultTimeout(8000);const p=await ctx.newPage();p.on('pageerror',e=>{console.log('ERR',e.message);bad++;});
 await ctx.route(/^https?:\/\//,r=>{if(r.request().url().includes('jspdf'))return r.fulfill({status:200,contentType:'application/javascript',body:fs.readFileSync('jspdfpkg/package/dist/jspdf.umd.min.js','utf8')});r.abort()});
 try{await p.setContent('<!doctype html><html><head><meta charset=utf8></head><body>'+fake(true)+page_src+'</body></html>');await p.waitForTimeout(2000);await p.keyboard.press('Escape');
 const doc=(type)=>({type,number:type==='estimate'?'E-TEST-1':'I-TEST-1',date:'2026-12-04',client:'Mr Test Vat',address:'1 Test Road\nExmouth',title:type==='estimate'?'Estimate':'Invoice',lines:[{d:'Test work',a:'1000',vc:'S20',k:'lab'}],status:'draft'});
 const pdfText=async(type)=>p.evaluate(async(d)=>{const bl=await window.__T().sdPdf(d);const u=new Uint8Array(await bl.arrayBuffer());let s='';for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode.apply(null,u.subarray(i,i+8192));return s;},doc(type));
 /* no VAT number yet: the estimate screen warns */
 await p.evaluate(()=>{const S=window.__S;S.settings=Object.assign({},S.settings,{company:Object.assign({},(S.settings||{}).company,{vatNo:''})});});
 let s0=await pdfText('estimate');
 ok(!/VAT Registration Number/.test(s0),'no VAT number saved: none printed');
 const opened=await p.evaluate((d)=>{const f=window.__T().sdEdit;if(!f)return false;f(d);return true;},doc('estimate'));
 if(opened){await p.waitForTimeout(500);ok(/VAT number isn't saved/.test(await p.innerText('body')),'the estimate screen says the VAT number isn\'t saved');await p.click('#f-cancel').catch(()=>{});await p.keyboard.press('Escape').catch(()=>{});}
 /* saved in Company details */
 await p.evaluate(()=>window.__S.db.doc('settings/app').update({company:{name:'Test Builders Ltd',vatNo:'999888877'}}));await p.waitForTimeout(500);
 const se=await pdfText('estimate');fs.writeFileSync('h775-est.pdf',Buffer.from(se,'latin1'));
 ok(/VAT Registration Number: 999888877/.test(se),'the estimate PDF shows the VAT number under the estimate number');
 const si=await pdfText('invoice');fs.writeFileSync('h775-inv.pdf',Buffer.from(si,'latin1'));
 ok(/VAT Registration Number: 999888877/.test(si)&&/TAX INVOICE/.test(si),'the invoice PDF (a tax invoice) shows it too');
 }catch(e){console.log('FAIL',e.message);bad++;}
 console.log(bad?`h775: ${bad} failed`:'h775: all passed');await b.close();process.exit(bad?1:0);
})();
