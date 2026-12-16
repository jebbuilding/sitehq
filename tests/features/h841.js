// Emailing an invoice or estimate on the iPad (made-up client). James, Dec 2026: "when making a email for the invoice it doesn't
// bring my outlook up properly and the signature on my emails as it should. mite be the same for estimates too." The iPad now
// asks how: 📧 the full Outlook email (save the PDF, then Outlook opens with To, subject and message, our sign-off left off so
// his own signature goes on), or 📎 the share sheet with the PDF attached. Writes h841*.png.
const fs=require('fs');const {chromium}=require('playwright');
let src=fs.readFileSync('harness8src.js','utf8');
const c=fs.readFileSync('crawl.js','utf8');const seedDef=c.slice(c.indexOf('const seed='),c.indexOf("src=src.replace('const store={}"));eval(seedDef.replace('const seed=','global.seed='));
src=src.replace('const store={}, listeners=[];','const store={}, listeners=[];window.__st=store;window.__blobs={};'+seed);
eval(src.slice(src.indexOf('const fake='),src.indexOf('(async()=>{\n  const b=await chromium.launch();')).replace('const fake=','global.fake='));
const page_src=fs.readFileSync('timesheets.html','utf8').replace('const S = {\n  db: null','const S=window.__S={db:null').replace('function render() {','window.render=render;function render() {').replace('function smlGo(href) {','function smlGo(href) {window.__go.push(href);return;');
let bad=0;const ok=(cond,what)=>{console.log((cond?'✅ ':'❌ ')+what);if(!cond)bad++;};
(async()=>{const b=await chromium.launch();
 try{
 const ctx=await b.newContext({viewport:{width:1024,height:1300},userAgent:'Mozilla/5.0 (iPad; CPU OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1',hasTouch:true});ctx.setDefaultTimeout(8000);
 await ctx.addInitScript(()=>{try{localStorage.setItem('jeb.newlook','true');localStorage.setItem('jeb.instLater','true');localStorage.setItem('jeb.splash','1')}catch(e){}
   window.__go=[];window.__shared=null;navigator.canShare=()=>true;navigator.share=async d=>{window.__shared={title:d.title,text:d.text,files:d.files.map(f=>f.name)}};
   try{Object.defineProperty(navigator,'clipboard',{value:{writeText:async t=>{window.__clip=t}}})}catch(e){}});
 const html='<!doctype html><html><head><meta charset=utf8></head><body>'+fake(true)+page_src+'</body></html>';
 await ctx.route(/^https?:\/\//,r=>{const u=r.request().url();if(u.startsWith('https://sitehq.test/'))return r.fulfill({status:200,contentType:'text/html; charset=utf-8',body:html});if(u.includes('jspdf'))return r.fulfill({status:200,contentType:'application/javascript',body:fs.readFileSync('jspdfpkg/package/dist/jspdf.umd.min.js','utf8')});r.abort()});
 const p=await ctx.newPage();p.on('pageerror',e=>{console.log('ERR',e.message);bad++;});
 await p.goto('https://sitehq.test/');await p.waitForTimeout(2200);await p.keyboard.press('Escape');
 await p.evaluate(async()=>{const db=window.__S.db;
   await db.doc('todos/salesset').set({kind:'salesset',head:'Test Builders Ltd\n1 Test Street',bank:''});
   await db.doc('todos/inv-t1').set({kind:'sale',type:'invoice',ik:'oneoff',number:'7',client:'Sue Tester',email:'sue@example.com',status:'sent',date:'2026-12-01',title:'New back door',lines:[{d:'Fit new back door',a:800,vc:'S20',k:'lab'}],payments:[],created:1});
   await db.doc('todos/est-t1').set({kind:'sale',type:'estimate',number:'E31',client:'Sue Tester',email:'sue@example.com',status:'draft',date:'2026-12-01',title:'Garden wall',lines:[{d:'Build garden wall',a:2400,vc:'S20',k:'lab'}],payments:[],created:2});
 });await p.waitForTimeout(800);
 const openMail=async(re,est)=>{await p.evaluate(()=>{const S=window.__S;S.otab='sales';window.render()});await p.waitForTimeout(500);if(est){await p.click('#sd-tabs button[data-v=est]').catch(()=>{});await p.waitForTimeout(300);}
   const rows=p.locator('.sd-row',{hasText:'Sue Tester'});const n=await rows.count();
   for(let i=0;i<n;i++){const t=await rows.nth(i).innerText();if(re.test(t)){await rows.nth(i).click();break}}
   await p.waitForTimeout(400);await p.click('#sd-mail');await p.waitForTimeout(1200);};
 /* invoice */
 await p.evaluate(()=>{const S=window.__S;S.f.sdv='inv'});
 await openMail(/7|New back door/);
 ok(await p.inputValue('#se-to')==='sue@example.com','📧 Email the invoice: to Sue');
 const msg=await p.inputValue('#se-msg');
 ok(/Kind regards/.test(msg),'the message in the app ends with the usual sign-off');
 await p.click('#f-save');await p.waitForTimeout(1500);
 ok(await p.isVisible('.sml-box'),'on the iPad it asks how to send it');
 await p.screenshot({path:'h841-ask.png'});
 ok(/Outlook – the full email, with your signature/.test(await p.innerText('.sml-box')),'📧 In Outlook, with your signature – first choice');
 await p.click('#sml-save');await p.waitForTimeout(800);
 ok(await p.evaluate(()=>(window.__dl||[]).some(r=>/\.pdf$/.test(r.filename))),'1. Save the PDF saves it');
 ok(/Saved/.test(await p.innerText('#sml-save')),'and says ✅ Saved');
 await p.click('#sml-ol');await p.waitForTimeout(500);
 const go=await p.evaluate(()=>window.__go[window.__go.length-1]||'');
 const bd=decodeURIComponent((go.match(/body=([^&]*)/)||[])[1]||'');
 ok(/^ms-outlook:\/\/compose\?to=sue%40example\.com&subject=/.test(go),'2. Open Outlook opens the full Outlook email to Sue ('+go.slice(0,60)+'…)');
 ok(/Please find attached invoice/.test(bd)&&/New back door/.test(decodeURIComponent(go)),'with the subject and the message written in the app');
 ok(!/Kind regards/.test(bd),'without our sign-off, so his Outlook signature goes on instead');
 ok(!(await p.isVisible('.sml-box'))&&!(await p.isVisible('#se-msg')),'and the boxes close');
 const s1=await p.evaluate(()=>window.__st['todos/inv-t1']);
 ok((s1.emails||[]).length===1&&s1.emails[0].to==='sue@example.com','noted on the invoice as emailed');
 /* estimate: the share sheet */
 await p.evaluate(()=>{const S=window.__S;S.otab='sales';window.render()});await p.waitForTimeout(400);await p.click('#sd-tabs button[data-v=est]').catch(()=>{});await p.waitForTimeout(300);
 await openMail(/E31|Garden wall/,1);
 ok(/estimate/i.test(await p.inputValue('#se-msg')),'📧 Email the estimate');
 await p.click('#f-save');await p.waitForTimeout(1500);
 ok(await p.isVisible('.sml-box'),'the estimate asks the same');
 await p.click('#sml-share');await p.waitForTimeout(600);
 const sh=await p.evaluate(()=>window.__shared);
 ok(sh&&sh.files.some(f=>/^Estimate E31/.test(f))&&/Kind regards/.test(sh.text),'📎 Share sends the PDF attached, with the sign-off kept in ('+(sh&&sh.files.join(','))+')');
 ok(await p.evaluate(()=>window.__clip)==='sue@example.com','and copies her address');
 await openMail(/E31|Garden wall/,1);await p.click('#f-save');await p.waitForTimeout(1500);
 ok(await p.locator('#sml-share.primary').count()===1,'next time the share button is the main one – it remembers');
 await p.click('#sml-x');await p.waitForTimeout(300);
 }catch(e){console.log('FAIL',e.message);bad++;}
 console.log(bad?`h841: ${bad} failed`:'h841: all passed');await b.close();process.exit(bad?1:0);
})();
