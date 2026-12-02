// 📊 Costing sheet (made-up job and spreadsheet) – James (Dec 2026), sending his extension spreadsheet: "this is what i
// do for estimates at the moment to price it. would be good something like this but better". 📐 Estimating › ＋ New
// costing sheet: his usual stages; in Foundations 7 m³ of concrete at £170 (£1,190) and a groundworker 4 days at £200
// (£800); a CDM line with a price and no quantity is flagged; the totals table by stage, 15% on materials (£178.50),
// £2,168.50 before VAT, £433.70 VAT, £2,602.20; saved; a new sheet remembers the concrete's price; 📄 Make it an
// estimate gives a section for each stage with the mark-up in the prices; 📥 Bring in a spreadsheet reads a workbook laid
// out like his (a sheet per stage, materials then labour, a Totals sheet left out); it fits a phone.
const fs=require('fs');const {chromium}=require('playwright');
const XLSX=require('../xlsxpkg/package/xlsx.js');
let src=fs.readFileSync('harness8src.js','utf8');
const c=fs.readFileSync('crawl.js','utf8');const seedDef=c.slice(c.indexOf('const seed='),c.indexOf("src=src.replace('const store={}"));eval(seedDef.replace('const seed=','global.seed='));
src=src.replace('const store={}, listeners=[];','const store={}, listeners=[];window.__st=store;window.__blobs={};'+seed);
eval(src.slice(src.indexOf('const fake='),src.indexOf('(async()=>{\n  const b=await chromium.launch();')).replace('const fake=','global.fake='));
const page_src=fs.readFileSync('timesheets.html','utf8').replace('const S = {\n  db: null','const S=window.__S={db:null').replace('function render() {','window.render=render;function render() {');
let bad=0;const ok=(cond,what)=>{console.log((cond?'✅ ':'❌ ')+what);if(!cond)bad++;};
/* a made-up workbook laid out like his: a Totals sheet, then a sheet per stage */
function book(){
  const wb=XLSX.utils.book_new();
  const stage=(mat,lab)=>{const rows=[['Materials Pricing Sheet'],[],['Number:','Frame:','','','Unit Price:','Quanity:','Subtotal:']];
    mat.forEach((m,i)=>rows.push([i+1,m[0],'','',m[1],m[2],'']));while(rows.length<29)rows.push([rows.length-2]);
    rows.push(['','','','','','Subtotal:',0]);lab.forEach((l,i)=>rows.push([i+1,l[0],'','',l[1],i?'Labour:':0.2,'']));rows.push(['','','Subtotal:','',0]);return XLSX.utils.aoa_to_sheet(rows)};
  XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet([['','','','','Materials','Labour'],[1,'Site set up','','',0,0]]),'Totals');
  XLSX.utils.book_append_sheet(wb,stage([['Test toilet hire',30,12],['Test CDM pack',120,''],['Test skip',350,2]],[]),'Site set up');
  XLSX.utils.book_append_sheet(wb,stage([['Test muck away',400,3],['Test concrete',170,7],['Tile and half','','']],[['Labour',2800],['Test pump',300]]),'Foundations');
  return XLSX.write(wb,{type:'buffer',bookType:'xlsx'});
}
(async()=>{const b=await chromium.launch();
 try{
 const ctx=await b.newContext({viewport:{width:1100,height:1000}});ctx.setDefaultTimeout(8000);
 await ctx.addInitScript(()=>{try{localStorage.setItem('jeb.newlook','true');localStorage.setItem('jeb.instLater','true');localStorage.setItem('jeb.splash','1')}catch(e){}});
 const html='<!doctype html><html><head><meta charset=utf8></head><body>'+fake(true)+page_src+'</body></html>';
 await ctx.route(/^https?:\/\//,r=>{const u=r.request().url();if(u.startsWith('https://sitehq.test/'))return r.fulfill({status:200,contentType:'text/html; charset=utf-8',body:html});if(u.includes('xlsx'))return r.fulfill({status:200,contentType:'application/javascript',body:fs.readFileSync('xlsxpkg/package/dist/xlsx.full.min.js','utf8')});r.abort()});
 const p=await ctx.newPage();p.on('pageerror',e=>{console.log('ERR',e.message);bad++;});
 await p.goto('https://sitehq.test/');await p.waitForTimeout(2200);await p.keyboard.press('Escape');
 const est=async()=>{await p.evaluate(()=>{const o=document.getElementById('ohq');if(o)o.hidden=true;window.__S.otab='estim';window.render()});await p.waitForTimeout(400)};
 await est();
 ok(await p.isVisible('#csh-new')&&await p.isVisible('#csh-in'),'📐 Estimating has 📊 Costing sheets: ＋ New costing sheet and 📥 Bring in a spreadsheet');
 await p.click('#csh-new');await p.waitForTimeout(400);
 const names=await p.$$eval('#csh .csh-sn',x=>x.map(e=>e.textContent));
 ok(names.length===12&&names[0]==='1. Site set up'&&names[2]==='3. Foundations','it starts with the usual stages ('+names.length+')');
 await p.fill('#csh [data-cf=name]','Test Road – rear extension');
 /* Foundations: concrete and a groundworker */
 const st=async n=>p.locator('#csh .csh-stage').nth(n);
 await (await st(2)).locator('summary').click();
 await (await st(2)).locator('.csh-add[data-k=mat]').click();await p.waitForTimeout(200);
 let row=(await st(2)).locator('.csh-row').last();
 await row.locator('.csh-d').fill('Test concrete');await row.locator('.csh-q').fill('7');await row.locator('.csh-u').selectOption('m³');await row.locator('.csh-r').fill('170');
 ok((await row.locator('.csh-lt').innerText())==='£1,190.00','7 m³ of concrete at £170 = £1,190 as it is typed');
 await (await st(2)).locator('.csh-add[data-k=lab]').click();await p.waitForTimeout(200);
 row=(await st(2)).locator('.csh-row').last();
 ok(await row.locator('.csh-k').inputValue()==='lab'&&await row.locator('.csh-u').inputValue()==='day','＋ 👷 Labour adds a labour line in days');
 await row.locator('.csh-d').fill('Test groundworker');await row.locator('.csh-q').fill('4');await row.locator('.csh-r').fill('200');
 ok(/£1,990\.00/.test(await (await st(2)).locator('.csh-ss').innerText()),'the stage totals itself: £1,990.00');
 /* Site set up: a price with no quantity */
 await (await st(0)).locator('summary').click();
 await (await st(0)).locator('.csh-add[data-k=mat]').click();await p.waitForTimeout(200);
 row=(await st(0)).locator('.csh-row').last();
 await row.locator('.csh-d').fill('Test CDM pack');await row.locator('.csh-q').fill('');await row.locator('.csh-r').fill('120');
 ok((await row.locator('.csh-lt').innerText())==='no quantity'&&/no quantity/.test(await (await st(0)).locator('.csh-ss').innerText()),'a price with no quantity is flagged (it adds nothing)');
 const tbl=await p.innerText('#csh-table');
 ok(/Foundations\s+£1,190\.00\s+£800\.00\s+£1,990\.00/.test(tbl),'the totals table by stage, as his Totals sheet: materials, labour, total');
 const sum=await p.innerText('#csh-sum');
 ok(/Mark-up on materials, plant & hire \(15%\)\s+£178\.50/.test(sum)&&/Price before VAT\s+£2,168\.50/.test(sum)&&/VAT \(20%\)\s+£433\.70/.test(sum)&&/Total for the client\s+£2,602\.20/.test(sum),'15% on materials, then VAT: £2,602.20 for the client');
 ok((await p.innerText('#csh-big'))==='£2,602.20','the total is kept in view');
 await p.waitForTimeout(1200);
 const saved=await p.evaluate(()=>Object.entries(window.__st).filter(([k,v])=>/^todos\/cs-/.test(k)&&v&&v.kind==='costsheet').map(([k,v])=>v));
 ok(saved.length===1&&saved[0].lines.length===3&&saved[0].name==='Test Road – rear extension','it saves itself (todos/cs-…, owner-only)');
 await p.screenshot({path:'h746-sheet.png',fullPage:false});
 await p.evaluate(()=>document.getElementById('csh-table').scrollIntoView());await p.waitForTimeout(200);
 await p.screenshot({path:'h746-totals.png'});
 /* the percentages can be changed: 20% on materials, 10% on labour, 5% contingency, then back */
 await p.fill('#csh [data-cf=mkMat]','20');await p.fill('#csh [data-cf=mkLab]','10');await p.fill('#csh [data-cf=cont]','5');await p.waitForTimeout(200);
 const s2=await p.innerText('#csh-sum');
 ok(/\(20%\)\s+£238\.00/.test(s2)&&/\(10%\)\s+£80\.00/.test(s2)&&/Contingency \(5%\)\s+£115\.40/.test(s2)&&/Price before VAT\s+£2,423\.40/.test(s2)&&(await p.innerText('#csh-big'))==='£2,908.08','the percentages can be changed and everything follows: 20% materials, 10% labour, 5% contingency – £2,908.08');
 await p.selectOption('#csh-vat','0');await p.waitForTimeout(200);
 ok((await p.innerText('#csh-big'))==='£2,423.40','…and the VAT (none: £2,423.40)');
await p.selectOption('#csh-vat','z');await p.waitForTimeout(200);
{ const sz=await p.innerText('#csh-sum'); ok(/VAT \(0% – zero-rated\)\s+£0\.00/.test(sz)&&(await p.innerText('#csh-big'))==='£2,423.40'&&(await p.inputValue('#csh-vat'))==='z','zero-rated VAT can be picked: shown as 0% zero-rated, £2,423.40'); }
 await p.fill('#csh [data-cf=mkMat]','15');await p.fill('#csh [data-cf=mkLab]','0');await p.fill('#csh [data-cf=cont]','0');await p.selectOption('#csh-vat','20');await p.waitForTimeout(800);
 /* the estimate */
 await p.click('#csh-est');await p.waitForTimeout(800);
 const heads=await p.$$eval('.sd-lhx',x=>x.map(e=>e.value));
 ok(heads.length===1&&heads[0]==='Foundations','📄 the estimate has a section for each stage with costs ('+heads.join(', ')+')');
 const ev=await p.evaluate(()=>[...document.querySelectorAll('input,textarea')].filter(i=>i.offsetParent).map(i=>i.value).join('|'));
 ok(/Test concrete/.test(ev)&&/195\.5/.test(ev)&&/Test groundworker/.test(ev),'…the concrete at £195.50 a m³ (15% in), the groundworker at £200');
 await p.evaluate(()=>{const b=document.querySelector('#f-cancel');if(b)b.click();if(window.closeViewer)closeViewer()});await p.waitForTimeout(300);
 await p.keyboard.press('Escape');await p.waitForTimeout(300);
 /* a new sheet remembers the price */
 await est();await p.click('#csh-new');await p.waitForTimeout(400);
 await (await st(2)).locator('summary').click();
 await (await st(2)).locator('.csh-add[data-k=mat]').click();await p.waitForTimeout(200);
 row=(await st(2)).locator('.csh-row').last();
 await row.locator('.csh-d').fill('Test concrete');await row.locator('.csh-d').dispatchEvent('change');await p.waitForTimeout(200);
 ok(await row.locator('.csh-r').inputValue()==='170'&&await row.locator('.csh-u').inputValue()==='m³','an item priced before: its last price and unit go in (£170 a m³)');
 await p.click('#csh-back');await p.waitForTimeout(400);
 /* 📥 bring in a spreadsheet */
 await est();
 await p.setInputFiles('#csh-in',{name:'Test Lane extension.xlsx',mimeType:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',buffer:book()});
 await p.waitForTimeout(2500);
 ok(await p.isVisible('#csh'),'📥 the spreadsheet opens as a costing sheet');
 const inames=await p.$$eval('#csh .csh-sn',x=>x.map(e=>e.textContent));
 ok(inames.join('|')==='1. Site set up|2. Foundations','each sheet a stage, the Totals sheet left out ('+inames.join(', ')+')');
 const imp=await p.evaluate(()=>{const v=Object.values(window.__st).find(v=>v&&v.kind==='costsheet'&&v.from==='Test Lane extension.xlsx');return v&&v.lines.map(l=>[l.k,l.d,l.q,l.r].join(':'))});
 console.log(JSON.stringify(imp));
 ok(imp&&imp.includes('mat:Test toilet hire:12:30')&&imp.includes('mat:Test concrete:7:170')&&imp.includes('lab:Labour:1:2800')&&imp.includes('lab:Test pump:1:300'),'its materials (price × how many) and labour (amounts) are read');
 ok(imp&&!imp.some(x=>/Tile and half/.test(x)),'…empty rows are left out');
 ok(imp&&imp.includes('mat:Test CDM pack::120')&&/no quantity/.test(await p.innerText('#csh')),'…and its price-with-no-quantity line is flagged');
 ok(/Brought in from Test Lane extension\.xlsx/.test(await p.innerText('#csh')),'it says where it came from');
 /* on a phone */
 await p.setViewportSize({width:390,height:844});await p.waitForTimeout(300);
 await p.click('#csh-all');await p.waitForTimeout(300);
 const wide=await p.evaluate(()=>document.querySelector('#csh').scrollWidth<=document.querySelector('#csh').clientWidth+2);
 ok(wide,'it fits a phone');
 await p.screenshot({path:'h746-phone.png'});
 }catch(err){console.log('FAIL',String(err.message).split('\n').slice(0,6).join(' | '));bad++}
 console.log(bad?'h746: '+bad+' FAILED':'h746: all passed');
 await b.close();process.exit(bad?1:0)})();
