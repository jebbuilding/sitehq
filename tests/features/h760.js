// Estimate layouts, PDFs added to the end, terms always on (James, Dec 2026: "in estimate allow me choices for layout
// like basic, the breakdown with each cost next to it and extras", "a way to add pdfs to it", "estimates should have
// the terms and conditions automatically onto the pdf"). Owner: a new estimate shows five layout tiles; Breakdown
// table picked; + Add an optional extra puts on an optional section; a PDF and a picture added to the end; the terms
// box emptied – the PDF still has the standard terms, a table with Qty/Rate/Amount, the optional extra, and the added
// pages after the terms. An invoice has the 📎 box but no layout tiles, and its PDF has the costs table.
const fs=require('fs');const {chromium}=require('playwright');
let src=fs.readFileSync('harness8src.js','utf8');
const c=fs.readFileSync('crawl.js','utf8');const seedDef=c.slice(c.indexOf('const seed='),c.indexOf("src=src.replace('const store={}"));eval(seedDef.replace('const seed=','global.seed='));
src=src.replace('const store={}, listeners=[];','const store={}, listeners=[];window.__st=store;window.__blobs={};'+seed);
src=src.replace('upload:async(b)=>(window.__last=b,','upload:async(b)=>{const id="up"+Math.random().toString(36).slice(2);window.__blobs[id]=b;return {id,url:"",sizeBytes:b.size,contentType:b.type}},_x:async(b)=>(window.__last=b,');
eval(src.slice(src.indexOf('const fake='),src.indexOf('(async()=>{\n  const b=await chromium.launch();')).replace('const fake=','global.fake='));
const page_src=fs.readFileSync('timesheets.html','utf8').replace('function render() {','window.__T=()=>({sdSaveSet});function render() {').replace('async function getFileBlob(id) {','async function getFileBlob(id) {if(window.__blobs[id])return window.__blobs[id];').replace('const blobUrl = (id) => "/_blob/" + id;','const blobUrl=id=>window.__blobs[id]?URL.createObjectURL(window.__blobs[id]):"/_blob/"+id;');
let bad=0;const ok=(cond,what)=>{console.log((cond?'✅ ':'❌ ')+what);if(!cond)bad++;};
/* a one-page PDF made here (made-up drawing note) */
const mkPdf=()=>{const objs=['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [3 0 R] /Count 1 >>','<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>',null,'<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>'];
 const st='BT /F1 24 Tf 72 760 Td (Test drawing sheet) Tj ET';objs[3]='<< /Length '+st.length+' >>\nstream\n'+st+'\nendstream';
 let out='%PDF-1.4\n';const off=[];objs.forEach((o,i)=>{off.push(out.length);out+=(i+1)+' 0 obj\n'+o+'\nendobj\n';});
 const x=out.length;out+='xref\n0 '+(objs.length+1)+'\n0000000000 65535 f \n'+off.map(n=>String(n).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size '+(objs.length+1)+' /Root 1 0 R >>\nstartxref\n'+x+'\n%%EOF\n';return Buffer.from(out,'latin1');};
const savePdf=async(p,name)=>{const b64=await p.evaluate(async()=>{const r=window.__dl[window.__dl.length-1];const u=new Uint8Array(await r.data.arrayBuffer());let s='';u.forEach(x=>s+=String.fromCharCode(x));return btoa(s)});const buf=Buffer.from(b64,'base64');fs.writeFileSync(name,buf);return buf.toString('latin1');};
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:1100,height:1000}});ctx.setDefaultTimeout(8000);const p=await ctx.newPage();p.on('pageerror',e=>{console.log('ERR',e.message);bad++;});
 await ctx.route(/^https?:\/\//,r=>{const u=r.request().url();if(u.includes('jspdf'))return r.fulfill({status:200,contentType:'application/javascript',body:fs.readFileSync('jspdfpkg/package/dist/jspdf.umd.min.js','utf8')});if(u.includes('pdf.worker.min'))return r.fulfill({status:200,contentType:'application/javascript',body:fs.readFileSync('pdfjspkg/package/build/pdf.worker.min.js','utf8')});if(u.includes('pdf.min.js'))return r.fulfill({status:200,contentType:'application/javascript',body:fs.readFileSync('pdfjspkg/package/build/pdf.min.js','utf8')});r.abort()});
 const sales=()=>p.evaluate(()=>Object.entries(window.__st).filter(([k,v])=>v&&v.kind==='sale').map(([k,v])=>Object.assign({id:k},v)));
 try{await p.setContent('<!doctype html><html><head><meta charset=utf8></head><body>'+fake(true)+page_src+'</body></html>');await p.waitForTimeout(2000);await p.keyboard.press('Escape');
 const png=await p.screenshot({clip:{x:0,y:0,width:120,height:80}});
 /* standard terms, as Setup › My terms would save them */
 await p.evaluate(()=>window.__T().sdSaveSet({head:'Test Builders Ltd - 1 Test Street - Exeter',terms:'# Payment\nPayment is due within 14 days of each invoice.',termsTitle:'Terms and Conditions'}));
 await p.click('#tabs .tab[data-t=sales]');await p.waitForTimeout(300);
 if(await p.isVisible('#sd-close')){await p.click('#sd-close');await p.waitForTimeout(300);}
 await p.click('#sd-tabs button[data-v=est]');await p.waitForTimeout(300);
 await p.click('#sd-new');await p.waitForTimeout(400);
 const tiles=await p.$$eval('.esl-tile',x=>x.map(e=>e.dataset.v+':'+e.getAttribute('aria-checked')));
 ok(tiles.length===5&&tiles.includes('total:false')&&tiles.includes('table:false')&&tiles.includes('all:true'),'five layout tiles, Every line picked to start: '+tiles.join(' '));
 ok(/Basic/.test(await p.innerText('.esl-tiles'))&&/Breakdown table/.test(await p.innerText('.esl-tiles')),'named Basic, Breakdown table…');
 await p.fill('#sd-client','Ms Layout Test');await p.fill('#sd-title','Kitchen refit');
 let hl=await p.$$('#sd-lines .sd-line');await (await hl[0].$('.sd-ld')).fill('Fit base units');await (await hl[0].$('.sd-lmode')).click();await (await hl[0].$('.sd-lq')).fill('8');await (await hl[0].$('.sd-lr')).fill('95');
 await p.click('#sd-addl');hl=await p.$$('#sd-lines .sd-line');await (await hl[1].$('.sd-ld')).fill('Tiling');await (await hl[1].$('.sd-la')).fill('640');
 /* + Add a section (job), then + Add a line to this section: the line is marked as in that section */
 await p.click('#sd-addh');await p.waitForTimeout(200);
 ok(/One part of the job/.test(await p.innerText('#sd-lines .sd-hrow .sd-hhelp')),'a new section says what it is for');
 await p.fill('#sd-lines .sd-hrow .sd-lhx','Kitchen');
 await p.click('#sd-lines .sd-hrow .sd-haddl');await p.waitForTimeout(400);
 hl=await p.$$('#sd-lines .sd-line');
 ok(hl.length===4&&await hl[3].evaluate(e=>e.classList.contains('sd-insec'))&&/in Kitchen/.test(await hl[3].innerText()),'+ Add a line to this section: a line under it, marked in Kitchen');
 await (await hl[3].$('.sd-ld')).fill('Kitchen wall units');await (await hl[3].$('.sd-la')).fill('300');await p.waitForTimeout(150);
 ok(/Section total\s+£300\.00/.test(await p.innerText('#sd-lines .sd-hrow .sd-ltot')),'its price counts in the section total');
 await p.click('.esl-tile[data-v=table]');
 ok(await p.inputValue('#sd-bd')==='table'&&await p.getAttribute('.esl-tile[data-v=table]','aria-checked')==='true','Breakdown table picked');
 await p.click('#esl-opt');await p.waitForTimeout(200);
 hl=await p.$$('#sd-lines .sd-line');const oh=hl[hl.length-1];
 ok(await oh.getAttribute('data-h')==='1'&&await (await oh.$('.sd-hopt')).isChecked(),'+ Add an optional extra: a section with Optional extra ticked');
 await (await oh.$('.sd-lhx')).fill('Oak worktop upgrade');await (await oh.$('.sd-ha')).fill('450');
 /* empty the terms box: the PDF still gets the standard terms */
 await p.evaluate(()=>{document.getElementById('sd-terms').value='';});
 await p.setInputFiles('#esl-file',[{name:'Drawing.pdf',mimeType:'application/pdf',buffer:mkPdf()},{name:'Photo.png',mimeType:'image/png',buffer:png}]);
 await p.waitForTimeout(1500);
 const rows=await p.$$eval('#esl-list .esl-row',x=>x.map(e=>e.textContent));
 ok(rows.length===2&&/Drawing\.pdf/.test(rows[0])&&/Photo\.jpg/.test(rows[1]),'PDF and picture listed to go on the end: '+rows.join(' | '));
 await p.click('#esl-list .esl-up');
 ok(/Photo/.test(await p.innerText('#esl-list .esl-row')),'▲ moves the picture first');
 await p.click('#esl-list .esl-up');
 await p.click('#sd-save');await p.waitForTimeout(600);
 const rec=(await sales()).find(x=>x.client==='Ms Layout Test');
 ok(rec&&rec.lines.some(l=>l.h&&l.d==='Kitchen')&&rec.bd==='table'&&(rec.addPdfs||[]).length===2&&rec.addPdfs[0].name==='Drawing.pdf'&&rec.lines.some(l=>l.h&&l.opt),'saved: table layout, two files to add (PDF first), the optional section');
 ok(rec&&!String(rec.terms||'').trim(),'saved with the terms box empty');
 if(!(await p.isVisible('#sd-pdf'))){await p.click('.sd-row');await p.waitForTimeout(400);}
 await p.click('#sd-pdf');await p.waitForTimeout(5000);
 const dl=await p.evaluate(()=>(window.__dl||[]).map(r=>r.filename));
 ok(/Estimate .*Ms Layout Test\.pdf/.test(dl[dl.length-1]||''),'estimate PDF made: '+dl[dl.length-1]);
 const raw=await savePdf(p,'h760-estimate.pdf');
 const pages=(raw.match(/\/Type \/Page\b/g)||[]).length;
 ok(/\(Description\) Tj/.test(raw)&&/\(Qty\) Tj/.test(raw)&&/\(Amount\) Tj/.test(raw)&&/\(Kitchen\) Tj/.test(raw)&&/760\.00/.test(raw)&&/1,700\.00/.test(raw),'the costs as a table: Description, Qty, Rate, Amount');
 ok(/\(Total Ex VAT\) Tj/.test(raw)&&/\(Total Inc VAT\) Tj/.test(raw)&&!/\+VAT/.test(raw),'Ex VAT goes with the words Total Ex VAT, not after the figure');
 ok(/Optional extras/.test(raw)&&/Oak worktop upgrade/.test(raw),'the optional extra on its own');
 ok(/within 14 days of each invoice/.test(raw),'the standard terms are on it even though the box was empty');
 ok(pages>=4,'the drawing and the photo added after the terms: '+pages+' pages');
 await p.click('#sd-close');await p.waitForTimeout(300);
 /* an invoice: the 📎 box, no layout tiles, a costs table in the PDF */
 await p.click('#sd-tabs button[data-v=inv]');await p.waitForTimeout(300);
 await p.click('#sd-new');await p.waitForTimeout(400);
 ok(await p.$('#esl-file')&&!(await p.$('.esl-tile')),'invoice: 📎 PDFs and pictures, no layout tiles');
 await p.fill('#sd-client','Mr Invoice Test');
 hl=await p.$$('#sd-lines .sd-line');await (await hl[0].$('.sd-ld')).fill('Labour');await (await hl[0].$('.sd-lmode')).click();await (await hl[0].$('.sd-lq')).fill('3');await (await hl[0].$('.sd-lr')).fill('220');
 await p.click('#sd-pdf');await p.waitForTimeout(3000);
 const raw2=await savePdf(p,'h760-invoice.pdf');
 ok(/\(Description\) Tj/.test(raw2)&&/\(Amount due\) Tj/.test(raw2)&&/\(Total Ex VAT\) Tj/.test(raw2)&&!/\+VAT/.test(raw2)&&/660\.00/.test(raw2),'invoice PDF: costs table and the amount due box');
 ok(!/\(Qty\) Tj/.test(raw2)&&!/\(Rate\) Tj/.test(raw2)&&!/220\.00/.test(raw2),'invoice PDF: no Qty or Rate columns, just the amount');
 }catch(e){console.log('FAIL',e.message.split('\n').slice(0,4).join(' | '));bad++;}
 await p.screenshot({path:'h760.png'});
 await b.close();console.log(bad?'h760: '+bad+' failed':'h760: all passed');process.exit(bad?1:0);})();
