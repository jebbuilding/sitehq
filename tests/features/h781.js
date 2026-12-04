// PC sums in the 📐 Estimator (James, Dec 2026: "In estimates and estimator i need to be able to say its a PC Sum"; the
// Estimator's own example job). A line's form has "Price is: A fixed price / PC sum / Provisional sum"; picking PC sum
// marks the line "PC sum" on the estimate; the quote (every line) says "(PC sum)" by it and lists it under "Included
// allowances" with the note that allowances follow the actual cost; the quote PDF does the same. SiteHQ's own estimates
// already had it (sales-calc.js SD_ALLOW). Writes h781-quote.pdf.
const fs=require('fs');const {chromium}=require('playwright');
let bad=0;const ok=(cond,what)=>{console.log((cond?'✅ ':'❌ ')+what);if(!cond)bad++;};
(async()=>{const b=await chromium.launch();
 try{
 const ctx=await b.newContext({viewport:{width:900,height:1000}});ctx.setDefaultTimeout(8000);
 await ctx.route(/^https?:\/\//,r=>{const u=r.request().url();if(u.includes('jspdf-autotable'))return r.fulfill({status:200,contentType:'application/javascript',body:fs.readFileSync('autotablepkg/package/dist/jspdf.plugin.autotable.min.js','utf8')});if(u.includes('jspdf'))return r.fulfill({status:200,contentType:'application/javascript',body:fs.readFileSync('jspdfpkg/package/dist/jspdf.umd.min.js','utf8')});r.abort()});
 const p=await ctx.newPage();p.on('pageerror',e=>{console.log('ERR',e.message);bad++;});
 await p.setContent(fs.readFileSync('../src/estimator/estimator.html','utf8'));await p.waitForTimeout(1500);
 await p.evaluate(()=>{openJob('example','estimate');});await p.waitForTimeout(500);
 const id=await p.evaluate(()=>job().items.find(it=>!it.optional).id);
 await p.evaluate(id=>{OPENSEC.add(resolve(job().items.find(x=>x.id===id)).section);renderEstimate()},id);await p.waitForTimeout(300);
 await p.click(`.entry[data-line="${id}"]`);await p.waitForTimeout(400);
 ok(await p.isVisible('#e-al'),'the line has "Price is"');
 ok(await p.$$eval('#e-al option',o=>o.map(x=>x.textContent).join('|')).then(t=>/fixed price/.test(t)&&/PC sum/.test(t)&&/Provisional sum/.test(t)),'…fixed price, PC sum or provisional sum');
 await p.selectOption('#e-al','pc');
 await p.click('#sheet button[type=submit]');await p.waitForTimeout(400);
 const it=await p.evaluate(id=>job().items.find(x=>x.id===id),id);
 ok(it.al==='pc','saved as a PC sum');
 ok(/PC sum/.test(await p.innerText(`.entry[data-line="${id}"]`)),'the estimate marks the line PC sum');
 await p.evaluate(()=>{S.co.detail='lines';setTab('quote')});await p.waitForTimeout(500);
 const q=await p.innerText('#tab-quote');
 ok(new RegExp(it.desc.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'\\s*\\(PC sum\\)').test(q),'the quote says (PC sum) by the line');
 ok(/Included allowances/i.test(q)&&/actual cost, up or down/.test(q),'…and lists it under Included allowances');
 await p.evaluate(()=>{DL={save:async r=>{window.__dl=r}};});
 await p.evaluate(async()=>{const j=job(),T=totals(j);await downloadPdf(j,T,quoteLines(j,T));});await p.waitForTimeout(800);
 const s=await p.evaluate(async()=>{const r=window.__dl;if(!r)return '';const u=new Uint8Array(await r.data.arrayBuffer());let s='';for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode.apply(null,u.subarray(i,i+8192));return s});
 fs.writeFileSync('h781-quote.pdf',Buffer.from(s,'latin1'));
 ok(/PC sum\\?\)/.test(s)&&/INCLUDED ALLOWANCES/.test(s),'the quote PDF has it too');
 /* back to a fixed price */
 await p.evaluate(()=>setTab('estimate'));await p.waitForTimeout(300);
 await p.click(`.entry[data-line="${id}"]`);await p.waitForTimeout(400);await p.selectOption('#e-al','');await p.click('#sheet button[type=submit]');await p.waitForTimeout(300);
 ok(!(await p.evaluate(id=>job().items.find(x=>x.id===id).al,id)),'it can go back to a fixed price');
 }catch(e){console.log('FAIL',e.message);bad++;}
 console.log(bad?`h781: ${bad} failed`:'h781: all passed');await b.close();process.exit(bad?1:0);
})();
