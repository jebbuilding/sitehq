// Letters sent (made-up planning applications): ticking a lead and downloading the Mailing list (CSV) asks to mark it
// as sent and records it in Letters sent as "Mailing list"; Letters sent opens with an 📊 Overview (sent, replied,
// quoted, won, reply rate; by month, type, council and letter) and 🗺️ Map of letters sent, its pins coloured by how
// each went, with No reply yet / Won / … options, and a pin's card sets the outcome. James, Dec 2026.
const fs=require('fs');const {chromium}=require('playwright');
let src=fs.readFileSync('harness8src.js','utf8');
const c=fs.readFileSync('crawl.js','utf8');const seedDef=c.slice(c.indexOf('const seed='),c.indexOf("src=src.replace('const store={}"));eval(seedDef.replace('const seed=','global.seed='));
src=src.replace('const store={}, listeners=[];','const store={}, listeners=[];window.__st=store;window.__blobs={};'+seed);
eval(src.slice(src.indexOf('const fake='),src.indexOf('(async()=>{\n  const b=await chromium.launch();')).replace('const fake=','global.fake='));
let bad=0;const ok=(cond,what)=>{console.log((cond?'✅ ':'❌ ')+what);if(!cond)bad++;};
let page_src=fs.readFileSync('timesheets.html','utf8');
ok(page_src.includes('const S = {\n  db: null'),'test hooks found');
page_src=page_src.replace('const S = {\n  db: null','const S=window.__S={db:null').replace('function render() {','window.render=render;function render() {');
const now=new Date();const ym=now.getFullYear()+'-'+String(now.getMonth()+1).padStart(2,'0');
(async()=>{const b=await chromium.launch();
 try{
 const ctx=await b.newContext({viewport:{width:1150,height:950},acceptDownloads:true});ctx.setDefaultTimeout(8000);
 await ctx.route(/^https?:\/\//,r=>r.abort());
 const p=await ctx.newPage();p.on('pageerror',e=>{console.log('ERR',e.message);bad++;});
 await p.setContent('<!doctype html><html><head><meta charset=utf8></head><body>'+fake(true)+page_src+'</body></html>');await p.waitForTimeout(2200);await p.keyboard.press('Escape');
 await p.evaluate(async()=>{const S=window.__S;const co=Object.assign({},(S.settings||{}).company||{},{lat:50.62,lon:-3.41});await S.db.doc('settings/app').update({company:co});S.settings=Object.assign({},S.settings,{company:co});});
 await p.evaluate(async ym=>{const S=window.__S;const col='data/users/'+S.me+'/leads/apps/';
  await S.db.doc(col+'m1').set({address:'1 Map Street, Northtown',council:'Northtown',month:ym,category:'single',status:'Pending',postcode:'NT1 1AA',lat:50.70,lon:-3.53,ref:'N/1',town:'Northtown',desc:'Single-storey rear extension',date:ym+'-01'});
  await S.db.doc(col+'m2').set({address:'2 Map Road, Northtown',council:'Northtown',month:ym,category:'loft',status:'Pending',postcode:'NT2 2BB',lat:50.55,lon:-3.50,ref:'N/2',sent:true,sentDate:ym+'-03',letter:'homeowner',outcome:'won',desc:'Dormer loft',date:ym+'-01'});
  await S.db.doc(col+'m3').set({address:'3 Map Lane, Northtown',council:'Northtown',month:ym,category:'two',status:'Pending',postcode:'NT3 3CC',lat:50.68,lon:-3.24,ref:'N/3',sent:true,sentDate:ym+'-02',letter:'original',desc:'Two-storey side',date:ym+'-01'});},ym);
 await p.evaluate(()=>{const S=window.__S;S.otab='leads';window.render()});await p.waitForTimeout(800);await p.evaluate(()=>window.render());await p.waitForTimeout(400);
 await p.check('.ld-pick[data-id=m1]');await p.waitForTimeout(300);
 p.on('download',()=>{});
 await p.click('#ld-csv');await p.waitForTimeout(800);
 ok(await p.isVisible('#ld-yes'),'after the mailing list it asks to mark the ticked lead as sent');
 await p.click('#ld-yes');await p.waitForTimeout(800);
 const m1=await p.evaluate(()=>{const S=window.__S;return window.__st['data/users/'+S.me+'/leads/apps/m1']});
 ok(m1&&m1.sent&&m1.letter==='mailing'&&m1.sentDate,'recorded as sent, by Mailing list');
 await p.click('.ld-tabs [data-v=sent]');await p.waitForTimeout(500);
 const ov=await p.innerText('.ld-ov');
 ok(/3\s*Letters sent/.test(ov)&&/1\s*Won/.test(ov)&&/33%\s*Reply rate/.test(ov),'📊 Overview: 3 sent, 1 won, 33% reply rate');
 await p.click('.ld-ovmore summary');await p.waitForTimeout(600);if(!(await p.locator('.ld-ovmore[open]').count())){await p.click('.ld-ovmore summary');await p.waitForTimeout(600);}
 const more=await p.innerText('.ld-ovmore');
 ok(/By month sent/.test(more)&&/By type of job/.test(more)&&/By council/.test(more)&&/Mailing list/.test(more)&&/Homeowner letter/.test(more),'…by month, type of job, council and letter');
 await p.screenshot({path:'h833-overview.png'});
 await p.click('#ld-smap');await p.waitForTimeout(800);
 const pins=()=>p.evaluate(()=>[...document.querySelectorAll('#sm-map .sm-pin')].map(x=>x.className.replace('sm-pin','').trim()));
 let pc=await pins();
 ok(pc.length===3&&pc.filter(x=>/ldnone/.test(x)).length===2&&pc.filter(x=>/ldsent/.test(x)).length===1,'🗺️ the map has the 3 letters, coloured by how they went ('+pc.join(', ')+')');
 await p.screenshot({path:'h833-map.png'});
 await p.click('#sm-f button[data-v="won"]');await p.waitForTimeout(300);
 pc=await pins();ok(pc.length===1&&/ldsent/.test(pc[0]),'Won shows just the one won');
 await p.click('#sm-f button[data-v="none"]');await p.waitForTimeout(300);
 pc=await pins();ok(pc.length===2,'No reply yet shows the other two');
 await p.click('#sm-map .sm-pin.ldnone');await p.waitForTimeout(300);
 await p.selectOption('#sm-card .ld-mout','replied');await p.waitForTimeout(600);
 const rep=await p.evaluate(()=>{const S=window.__S;return ['m1','m3'].map(k=>(window.__st['data/users/'+S.me+'/leads/apps/'+k]||{}).outcome).filter(Boolean)});
 ok(rep.includes('replied'),'a pin\'s card sets how it went: Replied');
 }catch(err){console.log('FAIL',String(err.message).split('\n').slice(0,6).join(' | '));bad++}
 console.log(bad?`h833: ${bad} failed`:'h833: all passed');await b.close();process.exit(bad?1:0);
})();
