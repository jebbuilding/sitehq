// Invoices to the right job by themselves (made-up sites 4 Rolle Road and 12 Marine Way): what Claude reads off an
// invoice now includes the delivery address / site / job reference; "Deliver to: 4 Rolle Road, Exmouth" books it to 4
// Rolle Road, "Site: 12 MARINE WAY" to 12 Marine Way – even when the last invoice from that supplier went elsewhere –
// and the receipt says so; nothing written on it leaves the supplier's usual job.
const fs=require('fs');const {chromium}=require('playwright');
let src=fs.readFileSync('harness8src.js','utf8');
const c=fs.readFileSync('crawl.js','utf8');const seedDef=c.slice(c.indexOf('const seed='),c.indexOf("src=src.replace('const store={}"));eval(seedDef.replace('const seed=','global.seed='));
const extra='store["todos/rc-old"]={kind:"acrcpt",supplier:"Test Merchants",date:"2026-11-01",total:60,vat:10,cat:"mat",paid:"card",status:"done",site:"12 Marine Way, Exmouth",created:1};';
src=src.replace('const store={}, listeners=[];','const store={}, listeners=[];window.__st=store;window.__blobs={};'+seed+extra);
eval(src.slice(src.indexOf('const fake='),src.indexOf('(async()=>{\n  const b=await chromium.launch();')).replace('const fake=','global.fake='));
let bad=0;const ok=(cond,what)=>{console.log((cond?'✅ ':'❌ ')+what);if(!cond)bad++;};
const page_src=fs.readFileSync('timesheets.html','utf8').replace('function rcsLearn(got) {','window.__rcs=rcsLearn;window.__rcsN=rcsNoticeHtml;function rcsLearn(got) {');
(async()=>{const b=await chromium.launch();
 try{
 const ctx=await b.newContext({viewport:{width:900,height:900}});ctx.setDefaultTimeout(8000);
 await ctx.route(/^https?:\/\//,r=>r.abort());
 const p=await ctx.newPage();p.on('pageerror',e=>{console.log('ERR',e.message);bad++;});
 await p.setContent('<!doctype html><html><head><meta charset=utf8></head><body>'+fake(true)+page_src+'</body></html>');await p.waitForTimeout(2500);
 const r=await p.evaluate(()=>[
   window.__rcs({supplier:'Test Merchants',total:120,deliverTo:'Deliver to: 4 Rolle Road, Exmouth'}),
   window.__rcs({supplier:'Other Supplies',total:50,deliverTo:'Site: 12 MARINE WAY'}),
   window.__rcs({supplier:'Test Merchants',total:30,deliverTo:''}),
 ]);
 ok(r[0].site==='4 Rolle Road, Exmouth'&&r[0].siteFrom,'"Deliver to: 4 Rolle Road" books it to 4 Rolle Road (though the last one from Test Merchants went to 12 Marine Way)');
 ok(r[1].site==='12 Marine Way, Exmouth','"Site: 12 MARINE WAY" books it to 12 Marine Way');
 ok(r[2].site==='12 Marine Way, Exmouth'&&!r[2].siteFrom,'nothing written on it: the supplier\'s usual job');
 const n=await p.evaluate(x=>window.__rcsN(Object.assign({status:'check'},x)),r[0]);
 ok(/Booked to 4 Rolle Road, Exmouth from what's written on it/.test(n),'the receipt says where it was booked and why');
 }catch(err){console.log('FAIL',String(err.message).split('\n').slice(0,6).join(' | '));bad++}
 console.log(bad?'h720: '+bad+' FAILED':'h720: all passed');
 await b.close();process.exit(bad?1:0)})();
