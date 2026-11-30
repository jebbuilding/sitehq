// Scaffold price list (made-up job 4 Rolle Road, client Sue Jones; made-up prices): in Costing, 📋 My scaffold prices is
// filled in once (per m², weeks of hire in the price, each extra week, chimney scaffold, delivery); the scaffold is then
// priced off the drawing by itself, with the working under each line; more hire weeks add an extra-hire line; the price
// goes onto an estimate; the prices are shared, so another job is priced from them straight away.
const fs=require('fs');const {chromium}=require('playwright');
let src=fs.readFileSync('harness8src.js','utf8');
const c=fs.readFileSync('crawl.js','utf8');const seedDef=c.slice(c.indexOf('const seed='),c.indexOf("src=src.replace('const store={}"));eval(seedDef.replace('const seed=','global.seed='));
src=src.replace('const store={}, listeners=[];','const store={}, listeners=[];window.__st=store;window.__blobs={};'+seed);
/* uploads kept, so pictures saved as files can be read back (as h538) */
src=src.replace('upload:async(b)=>(window.__last=b,','upload:async(b)=>{const id="up"+Math.random().toString(36).slice(2);window.__blobs[id]=b;return {id,url:"",sizeBytes:b.size,contentType:b.type}},_x:async(b)=>(window.__last=b,');
eval(src.slice(src.indexOf('const fake='),src.indexOf('(async()=>{\n  const b=await chromium.launch();')).replace('const fake=','global.fake='));
let bad=0;const ok=(cond,what)=>{console.log((cond?'✅ ':'❌ ')+what);if(!cond)bad++;};
const page_src=fs.readFileSync('timesheets.html','utf8').replace('const S = {\n  db: null','const S=window.__S={db:null').replace('function render() {','window.render=render;function render() {')
 .replace('const blobUrl = (id) => "/_blob/" + id;','const blobUrl=id=>window.__blobs[id]?URL.createObjectURL(window.__blobs[id]):"/_blob/"+id;')
 /* the tools-list entry's own function, to open it as Jobs & clients › Vans, tools and plant does */
 .replace('async function scfPick() {','window.__scfPick=scfPick;async function scfPick() {').replace('function scfBlank() {','window.__scfBlank=scfBlank;function scfBlank() {');
const SITE='4 Rolle Road, Exmouth',SITE2='9 Test Lane, Exmouth';
const LIBS=[['three.min','threepkg/package/build/three.min.js'],['jspdf.plugin.autotable','autotablepkg/package/dist/jspdf.plugin.autotable.min.js'],['jspdf.umd','jspdfpkg/package/dist/jspdf.umd.min.js'],['pdf.worker','pdfjspkg/package/build/pdf.worker.min.js'],['pdf.min','pdfjspkg/package/build/pdf.min.js']];
const fetched=[],blocked=[];
const route=ctx=>ctx.route(/^https?:\/\//,r=>{const u=r.request().url();const l=LIBS.find(([k])=>u.includes(k));if(l){fetched.push(l[0]);return r.fulfill({status:200,contentType:'application/javascript',body:fs.readFileSync(l[1],'utf8')})}if(!/fonts\.(googleapis|gstatic)|api\.postcodes\.io|api\.open-meteo\.com/.test(u))blocked.push(u);return r.abort()});
const OUT='C:/Users/User/AppData/Local/Temp/claude/0ed65cd00fdfb1af/00cdeb7f-6da0-486e-8003-08318ed39e60/scratchpad/';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await chromium.launch();
 try{
 const ctx=await b.newContext({viewport:{width:1280,height:950}});ctx.setDefaultTimeout(10000);await route(ctx);
 const p=await ctx.newPage();p.on('pageerror',e=>{console.log('ERR',e.message);bad++;});
 await p.setContent('<!doctype html><html><head><meta charset=utf8></head><body>'+fake(true)+page_src+'</body></html>');await p.waitForTimeout(2200);await p.keyboard.press('Escape');
 await p.evaluate(async()=>{const S=window.__S;await S.db.doc('settings/app').update({company:{name:'Test Builders Ltd',address:'1 Test Street, Testtown TT1 1TT',phone:'01234 567890',email:'office@example.com',website:'www.example.com'}});await S.db.doc('sites/s9').set({name:'9 Test Lane, Exmouth'});
  const u=window.claude.use;window.__uses=[];window.claude.use=n=>{window.__uses.push(n);return u(n)}});
 await p.waitForTimeout(500);
 const D=p.locator('#scf-host');const val=id=>D.locator('#'+id).inputValue();
 const openJob=async(site)=>{await p.evaluate(s=>{const S=window.__S;S.otab='projects';S.f.proj=s;S.f.projList=false;S.f.pjtab='overview';window.render()},site);await p.waitForTimeout(600);await p.click('#jb-scaf');await D.locator('#job').waitFor();await p.waitForTimeout(800)};
 const close=async()=>{await p.click('#viewer-close');await p.waitForTimeout(1200)};
 await openJob(SITE);
 /* James (Nov 2026): "building and type we only need one of them"; "start with ladders" */
 ok(await D.locator('#q_kind').count()===0&&(await D.locator('#q_style option').allInnerTexts()).join('|').includes('Block of flats')&&await D.locator('#q_acc').inputValue()==='ladder','one Building list (with bungalow, flats, commercial …), and Ladders to start with');
 await D.locator('#q_style').selectOption('flats');await p.waitForTimeout(300);
 ok(await D.locator('#q_roof').inputValue()==='flat'&&await D.locator('#q_w').inputValue()==='18'&&await D.locator('#q_storeys').inputValue()==='3','Block of flats sets a flat roof, 18 m wide, 3 storeys');
 await D.locator('#q_style').selectOption('detached');await p.waitForTimeout(300);
 ok(await D.locator('#q_roof').inputValue()==='gx'&&await D.locator('#q_w').inputValue()==='9.6'&&await D.locator('#q_e').inputValue()==='5.4','back to Detached house: a pitched roof, 9.6 m, 2 storeys');
 await D.locator('#q_acc').selectOption('stair');await p.waitForTimeout(200);
 await D.locator('#q_go').click();await p.waitForTimeout(1500);
 ok(await D.locator('#cauto').isChecked()&&await D.locator('#cplnone').isVisible()&&await D.locator('#prpg').isHidden(),'with no prices yet, the costing says to put them in under 💷 My prices');
 /* James (Nov 2026): "put the prices for the scaffolding in a tab from inside the scaffolding tab" */
 await D.locator('#cplgo').click();await p.waitForTimeout(300);
 ok(await D.locator('#prpg').isVisible()&&await D.locator('.scf-main').isHidden()&&await D.locator('#tbP').getAttribute('aria-pressed')==='true','💷 My prices opens its own page in place of the design');
 /* James (Nov 2026): "scaffold runs is per linear metre for erect, hire and strike" – per m² can still be picked */
 ok(await D.locator('#cpl_basis').inputValue()==='m','scaffold runs are priced per linear metre to start with');
 await D.locator('#cpl_basis').selectOption('m2');await D.locator('#cpl_basis').dispatchEvent('input');await p.waitForTimeout(200);
 const fillP=async(k,v)=>{const e=D.locator('#cpl_'+k);await e.fill(v);await e.dispatchEvent('input');};
 await fillP('rate','10');await fillP('weeksIn','4');await fillP('pct','10');await fillP('chim','150');await fillP('deliv','60');await p.waitForTimeout(400);
 const st=await p.evaluate(()=>{const S=window.__scaf.state();const runs=S.blocks.filter(b=>b.type==='run');return {a:runs.reduce((t,b)=>t+(+b.len||0)*(+b.ht||0),0),ch:S.blocks.filter(b=>b.type==='chim').length}});
 const tot=await D.locator('#ctot').innerText();
 const want=Math.round(st.a*10*100)/100;
 await D.locator('#prpg').screenshot({path:OUT+'scf-pricelist.png'});await D.locator('#prback').click();await p.waitForTimeout(400);
 ok(await D.locator('.scf-main').isVisible()&&await D.locator('#prpg').isHidden()&&await D.locator('#tbD').getAttribute('aria-pressed')==='true','✓ Done goes back to the design');
 ok(!(await D.locator('#cplnone').isVisible()),'the "no prices yet" note goes once they are in');
 ok(await D.locator('#cman').isHidden(),'the hand-typed rate is put away while the price list is used');
 ok(/Chimney scaffold/.test(tot)&&/1 × £150/.test(tot)&&/Delivery and collection/.test(tot),'chimney scaffold and delivery are priced off the drawing ('+st.ch+' chimney)');
 ok(tot.includes(st.a.toFixed(1)+' m²'),'the scaffold is measured off the drawing: '+st.a.toFixed(1)+' m²');
 ok(!/Extra hire/.test(tot),'no extra hire within the 4-week contract');
 await D.locator('#cweeks').fill('6');await D.locator('#cweeks').dispatchEvent('input');await p.waitForTimeout(300);
 const tot2=await D.locator('#ctot').innerText();
 const hire=Math.round(st.a*10*100)/100+150*st.ch;
 ok(/Extra hire: 2 weeks over the 4-week contract/.test(tot2)&&tot2.includes('× 10% × 2 wk'),'6 weeks needed: 2 weeks extra hire at 10% a week of the hire price');
  await D.locator('.cost').scrollIntoViewIfNeeded();await p.waitForTimeout(300);
 await D.locator('.cost').screenshot({path:OUT+'scf-prices.png'});
 /* fully adjustable with the scaffolder: change a count, a rate, and add his own item */
 const setI=async(sel,v)=>{const e=D.locator(sel);await e.fill(v);await e.dispatchEvent('input');await p.waitForTimeout(250);};
 ok(await D.locator('[data-oq=chim]').getAttribute('placeholder')===String(st.ch)&&await D.locator('[data-or=chim]').getAttribute('placeholder')==='150','this job lists each line with what was counted and the price-list rate');
 await setI('[data-oq=chim]','2');
 ok((await D.locator('#ctot').innerText()).includes('2 × £150.00')&&(await D.locator('#cja_chim').innerText())==='£300.00','2 chimney scaffolds typed in instead of the 1 counted: £300');
 await setI('[data-or=base]','11');
 ok((await D.locator('#ctot').innerText()).includes('@ £11.00 per m²'),'the scaffold rate changed to £11 for this job');
 await setI('[data-or=base]','');await setI('[data-oq=chim]','');
 await D.locator('#tbP').click();await p.waitForTimeout(300);await D.locator('#cpladd').click();await p.waitForTimeout(250);
 await setI('#cplown [data-ownf=n]','Scaffold alarm');await setI('#cplown [data-ownf=p]','45');
 await D.locator('#tbD').click();await p.waitForTimeout(400);
 ok(await D.locator('[data-oq^=o_]').count()===1,'his own item (Scaffold alarm, £45 each) shows on the job');
 await setI('[data-oq^=o_]','1');
 ok(/Scaffold alarm/.test(await D.locator('#ctot').innerText()),'1 scaffold alarm goes on the price');
 await D.locator('#cjobw').screenshot({path:OUT+'scf-adjust.png'});
 await setI('[data-oq^=o_]','');
 /* James (Nov 2026): "tie the building with a cost per tie, rakers" */
 await D.locator('#tbP').click();await p.waitForTimeout(300);await setI('#cpl_tie','12');await setI('#cpl_raker','25');await D.locator('#tbD').click();await p.waitForTimeout(400);
 const nt=+(await D.locator('[data-oq=tie]').getAttribute('placeholder'));
 ok(nt>0&&(await D.locator('#ctot').innerText()).includes(nt+' × £12.00'),'ties into the building are counted off the drawing ('+nt+') at £12 a tie');
 ok(/type how many/.test(await D.locator('#cjob').innerText())&&!/Rakers/.test(await D.locator('#ctot').innerText()),'rakers wait for a number');
 await setI('[data-oq=raker]','4');
 ok((await D.locator('#ctot').innerText()).includes('4 × £25.00')&&(await D.locator('#cja_raker').innerText())==='£100.00','4 rakers typed in: £100');
 await D.locator('#cjobw').screenshot({path:OUT+'scf-ties.png'});
 await setI('[data-oq=raker]','');await D.locator('#tbP').click();await p.waitForTimeout(300);await setI('#cpl_tie','');await setI('#cpl_raker','');await D.locator('#tbD').click();await p.waitForTimeout(400);
 /* James (Nov 2026): "parking, permits, extra boards, no board lifts, beams, extra walking, 8% … a week after 4 weeks", "inspection" */
 await D.locator('#tbP').click();await p.waitForTimeout(300);
 ok(await D.locator('#cpl_park').count()&&await D.locator('#cpl_permit').count()&&await D.locator('#cpl_board').count()&&await D.locator('#cpl_nolift').count()&&await D.locator('#cpl_walk').count()&&await D.locator('#cpl_insp').count()&&(await D.locator('#prpg').innerText()).includes('Beams (£ per m)'),'the price list has parking, permits, extra boards, lifts with no boards, beams, extra walking and inspections');
 await p.evaluate(()=>{const S=window.__scaf.state();const r=S.blocks.find(b=>b.type==='run');S.access=[...(S.access||[]),{type:'ladder',block:r.id,at:1}]});await setI('#cpl_ladder','5');await setI('#cpl_beam','7');await setI('#cpl_insp','40');await setI('#cpl_park','15');await setI('#cpl_board','3');await setI('#cpl_pct','');await D.locator('#tbD').click();await p.waitForTimeout(400);
 let tt=await D.locator('#ctot').innerText();
ok(tt.includes('6 × £40.00')&&tt.includes('6 weeks × £15.00'),'6 weeks needed: 6 inspections and 6 weeks of parking');
 ok(tt.includes('× 8% × 2 wk'),'with no % put in, each week after the 4 is 8% of the hire price');
 /* James: "ladder, beams, extra board, lifts with no boards, extra walking are per metre" */
 const lm=+(await D.locator('[data-oq=ladder]').getAttribute('placeholder')),bm=await D.locator('[data-oq=beam]').count()?+(await D.locator('[data-oq=beam]').getAttribute('placeholder')):0;
 ok(lm>0&&tt.includes(lm+' m × £5.00'),'ladder access priced by the metre of height it climbs ('+lm+' m)');
 ok(!bm||tt.includes(bm+' m × £7.00'),'beams priced by the metre ('+bm+' m)');
 await setI('[data-oq=board]','10');
 ok((await D.locator('#ctot').innerText()).includes('10 m × £3.00')&&/type how many metres/.test(await D.locator('#cjob').innerText()),'10 m of extra boards typed in on the job');
 await D.locator('#cjobw').screenshot({path:OUT+'scf-more.png'});
 await setI('[data-oq=board]','');await D.locator('#tbP').click();await p.waitForTimeout(300);await setI('#cpl_ladder','');await setI('#cpl_beam','');await setI('#cpl_insp','');await setI('#cpl_park','');await setI('#cpl_board','');await setI('#cpl_pct','10');await D.locator('#tbD').click();await p.waitForTimeout(400);
 /* this job only: a 6-week contract at 15% – no extra hire for 6 weeks; then 8 weeks is 2 × 15% */
 await D.locator('#cwin').fill('6');await D.locator('#cwin').dispatchEvent('input');await D.locator('#cpct').fill('15');await D.locator('#cpct').dispatchEvent('input');await p.waitForTimeout(300);
 ok(!/Extra hire/.test(await D.locator('#ctot').innerText()),'this job on a 6-week contract: no extra hire for 6 weeks');
 await D.locator('#cweeks').fill('8');await D.locator('#cweeks').dispatchEvent('input');await p.waitForTimeout(300);
 ok((await D.locator('#ctot').innerText()).includes('× 15% × 2 wk'),'8 weeks on that job: 2 weeks at 15%');
 await D.locator('#cwin').fill('');await D.locator('#cwin').dispatchEvent('input');await D.locator('#cpct').fill('');await D.locator('#cpct').dispatchEvent('input');await D.locator('#cweeks').fill('6');await D.locator('#cweeks').dispatchEvent('input');await p.waitForTimeout(300);
 await D.locator('#ctoest').click();await p.waitForTimeout(1500);
 const E=await p.evaluate(()=>Object.values(window.__st).filter(x=>x&&x.kind==='sale'&&x.type==='estimate'));
 const sl=E[0]?E[0].lines.filter(l=>l.scf):[];
 const extra=Math.round(hire*0.1*2*100)/100;
 ok(E.length===1&&Math.abs(sl[1].a-want)<0.02&&sl.some(l=>/Chimney scaffold/.test(l.d)&&l.a===150*st.ch)&&sl.some(l=>/Delivery/.test(l.d)&&l.a===60)&&sl.some(l=>/Extra hire/.test(l.d)&&Math.abs(l.a-extra)<0.02),'the estimate gets the scaffold at £10/m², extra hire, chimney scaffold and delivery');
 await p.waitForTimeout(400);
 await p.screenshot({path:OUT+'scf-prices-est.png'});
 /* another job: the price list is already there */
 await close();
 await openJob(SITE2);
 await D.locator('#q_go').click();await p.waitForTimeout(1500);
 ok((await D.locator('#cpl_rate').inputValue())==='10'&&/Chimney scaffold|Delivery/.test(await D.locator('#ctot').innerText()),'another job is priced from the same price list straight away');
 /* untick: back to a typed rate */
 await D.locator('#cauto').uncheck();await D.locator('#cauto').dispatchEvent('input');await p.waitForTimeout(300);
 ok(await D.locator('#cman').isVisible(),'untick it to type a rate by hand instead');
 /* on a tablet (iPad, upright) the tabs are at the top, big enough to tap */
 await p.setViewportSize({width:820,height:1180});await p.waitForTimeout(500);
 await D.locator('#tbP').click();await p.waitForTimeout(400);
 const tb=await D.locator('#tbP').boundingBox();const rate=await D.locator('#cpl_rate').boundingBox();
 ok(tb&&tb.height>=44&&rate&&rate.x+rate.width<=820&&await D.locator('#prpg').isVisible(),'on an iPad the 💷 My prices tab is big enough to tap and the price list fits the screen');
 await p.screenshot({path:OUT+'scf-pricetab-ipad.png'});
 await D.locator('#tbD').click();await p.waitForTimeout(300);
 ok(await D.locator('.scf-main').isVisible(),'and 🏗️ Design goes back');
 }catch(e){console.log('FAIL',e.message);bad++;}
 await b.close();console.log(bad?'h723: '+bad+' failed':'h723: all passed');process.exit(bad?1:0);
})();
