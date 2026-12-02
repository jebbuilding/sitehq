// Estimating tidy-ups (made-up data) – James (Dec 2026): "Only have the last 7 jobs on the front page of the estimator
// for each costing sheets, quick costing and job estimator"; "I need to be able to delete them from inside each estimate
// costing and on the front page of the estimator"; "in the estimator the enquiry & plans tab needs changing by loosing
// the beside on it and that should come up with just the jobs to cost tab list". The Estimating page shows the last 7
// costing sheets and quick costings (Show all N for the rest), each row with a 🗑 (tap twice; it goes to Deleted items);
// inside a costing sheet or quick costing there's 🗑 Delete at the top. The estimator's home shows the last 7 jobs
// (Show all), and inside a job there's 🗑 Delete this job. ◧ Enquiry & plans (no "beside") lists just the Jobs to cost.
const fs=require('fs');const {chromium}=require('playwright');
let src=fs.readFileSync('harness8src.js','utf8');
const c=fs.readFileSync('crawl.js','utf8');const seedDef=c.slice(c.indexOf('const seed='),c.indexOf("src=src.replace('const store={}"));eval(seedDef.replace('const seed=','global.seed='));
src=src.replace('const store={}, listeners=[];','const store={}, listeners=[];window.__st=store;window.__blobs={};'+seed);
eval(src.slice(src.indexOf('const fake='),src.indexOf('(async()=>{\n  const b=await chromium.launch();')).replace('const fake=','global.fake='));
const page_src=fs.readFileSync('timesheets.html','utf8').replace('const S = {\n  db: null','const S=window.__S={db:null').replace('function render() {','window.render=render;function render() {');
let bad=0;const ok=(cond,what)=>{console.log((cond?'✅ ':'❌ ')+what);if(!cond)bad++;};
(async()=>{const b=await chromium.launch();
 try{
 const ctx=await b.newContext({viewport:{width:1180,height:950}});ctx.setDefaultTimeout(10000);
 await ctx.addInitScript(()=>{try{localStorage.setItem('jeb.newlook','true');localStorage.setItem('jeb.instLater','true');localStorage.setItem('jeb.splash','1')}catch(e){}});
 const html='<!doctype html><html><head><meta charset=utf8></head><body>'+fake(true)+page_src+'</body></html>';
 await ctx.route(/^https?:\/\//,r=>r.request().url().startsWith('https://sitehq.test/')?r.fulfill({status:200,contentType:'text/html; charset=utf-8',body:html}):r.abort());
 const p=await ctx.newPage();p.on('pageerror',e=>{console.log('ERR',e.message);bad++;});
 await p.goto('https://sitehq.test/');await p.waitForTimeout(2200);await p.keyboard.press('Escape');
 /* 9 costing sheets, 9 quick costings, a job to cost and a job to see */
 await p.evaluate(async()=>{const db=window.__S.db,t=Date.now();
  for(let i=1;i<=9;i++){
   await db.doc('todos/cs-t'+i).set({kind:'costsheet',name:'Test sheet '+i,stages:[{id:'s1',n:'Site set up'}],lines:[],mkMat:15,mkLab:0,cont:0,vat:20,updated:t-(10-i)*60000});
   await db.doc('todos/qc-t'+i).set({kind:'qcost',name:'Test costing '+i,lines:[],mk:15,cont:0,vat:20,updated:t-(10-i)*60000});
  }
  await db.doc('todos/cl-t751a').set({kind:'client',name:'Test Cost Person',stage:'visit',work:'Kitchen extension',created:t});
  await db.doc('todos/cl-t751b').set({kind:'client',name:'Test See Person',stage:'enquiry',work:'Porch',created:t-1000});
 });
 await p.waitForTimeout(600);
 const est=async()=>{await p.evaluate(()=>{const o=document.getElementById('ohq');if(o)o.hidden=true;const v=document.getElementById('viewer');if(v&&!v.hidden&&window.closeViewer)closeViewer();window.__S.otab='estim';window.render()});await p.waitForTimeout(500)};
 await est();
 const names=async(k)=>p.$$eval('.'+k+'-open > span > b',x=>x.map(e=>e.textContent));
 let cn=await names('csh'),qn=await names('qcs');
 ok(cn.length===7&&cn[0]==='Test sheet 9'&&cn[6]==='Test sheet 3','the last 7 costing sheets, newest first');
 ok(qn.length===7&&qn[0]==='Test costing 9','the last 7 quick costings');
 ok(/Show all 9/.test(await p.innerText('#csh-more'))&&/Show all 9/.test(await p.innerText('#qcs-more')),'…with Show all 9 for the rest');
 await p.screenshot({path:'h751-list.png'});
 await p.click('#csh-more');await p.waitForTimeout(400);
 ok((await names('csh')).length===9&&/Show the last 7/.test(await p.innerText('#csh-more')),'Show all shows all 9, and back');
 await p.click('#csh-more');await p.waitForTimeout(300);
 /* 🗑 on a row */
 const del=p.locator('.csh-lrow').filter({hasText:'Test sheet 9'}).locator('.csh-ldel');
 await del.click();await p.waitForTimeout(200);
 ok(/Tap again/.test(await del.innerText())&&(await names('csh')).includes('Test sheet 9'),'🗑 on a row asks again first');
 await del.click();await p.waitForTimeout(600);
 cn=await names('csh');
 ok(!cn.includes('Test sheet 9')&&cn.length===7&&cn[0]==='Test sheet 8'&&!(await p.evaluate(()=>!!window.__st['todos/cs-t9'])),'…then it\'s deleted (the next one moves up)');
 const ql=p.locator('.qcs-lrow').filter({hasText:'Test costing 9'}).locator('.qcs-ldel');await ql.click();await ql.click();await p.waitForTimeout(600);
 ok(!(await names('qcs')).includes('Test costing 9'),'a quick costing can be deleted from its row too');
 /* inside a costing sheet */
 await p.locator('.csh-open').filter({hasText:'Test sheet 8'}).click();await p.waitForTimeout(500);
 ok(await p.isVisible('#csh-tdel'),'inside a costing sheet: 🗑 Delete at the top');
 await p.click('#csh-tdel');await p.waitForTimeout(200);await p.click('#csh-tdel');await p.waitForTimeout(700);
 ok(!(await p.isVisible('#csh'))&&!(await p.evaluate(()=>!!window.__st['todos/cs-t8'])),'…two taps and it\'s deleted and closed');
 await est();
 await p.locator('.qcs-open').filter({hasText:'Test costing 8'}).click();await p.waitForTimeout(500);
 await p.click('#qcs-tdel');await p.waitForTimeout(200);await p.click('#qcs-tdel');await p.waitForTimeout(700);
 ok(!(await p.evaluate(()=>!!window.__st['todos/qc-t8'])),'…and inside a quick costing');
 /* the estimator */
 await est();
 ok(/^◧ Enquiry & plans$/.test((await p.innerText('#est-sbs')).trim()),'the button says ◧ Enquiry & plans (no "beside")');
 await p.click('#ejp-go');await p.waitForTimeout(2500);
 const fr=p.frames().find(f=>f!==p.mainFrame());
 await fr.evaluate(()=>{const L=[];for(let i=1;i<=9;i++){const j=blankJob();j.title='Test job '+i;L.unshift(j)}S.jobs=L;S.cur=L[0].id;save();setTab('home')});await p.waitForTimeout(500);
 const jt=async()=>fr.$$eval('.jobcard .jc-title',x=>x.map(e=>e.textContent));
 let jn=await jt();
 ok(jn.length===7&&jn[0]==='Test job 9'&&/Show all 9 jobs/.test(await fr.innerText('#homeAll')),'the estimator shows the last 7 jobs, with Show all 9 jobs');
 await fr.click('#homeAll');await p.waitForTimeout(300);
 ok((await jt()).length===9,'…Show all shows them all');
 /* inside a job */
 await fr.locator('.jobcard').filter({hasText:'Test job 9'}).click();await p.waitForTimeout(500);
 ok(await fr.isVisible('#jobDel'),'inside a job: 🗑 Delete this job');
 await fr.click('#jobDel');await p.waitForTimeout(200);
 ok(/Tap again/.test(await fr.innerText('#jobDel')),'…asks again');
 await fr.click('#jobDel');await p.waitForTimeout(600);
 ok(await fr.isVisible('#tab-home')&&!(await jt()).includes('Test job 9')&&/Deleted jobs \(1\)/.test(await fr.innerText('#binOpen')),'…then it\'s deleted (into Deleted jobs) and you\'re back on the jobs');
 /* ◧ Enquiry & plans: just the jobs to cost */
 await p.click('#ejp-sbs');await p.waitForTimeout(500);
 const opts=await p.$$eval('#sbs-pick option',o=>o.map(x=>x.value+'|'+x.textContent));
 ok(/Jobs to cost/.test(await p.innerText('#sbs .sbs-h'))&&opts.length===1&&/Test Cost Person/.test(opts[0]),'◧ Enquiry & plans lists just the Jobs to cost ('+opts.join(', ')+')');
 await p.screenshot({path:'h751-tocost.png'});
 }catch(err){console.log('FAIL',String(err.message).split('\n').slice(0,6).join(' | '));bad++}
 console.log(bad?'h751: '+bad+' FAILED':'h751: all passed');
 await b.close();process.exit(bad?1:0)})();
