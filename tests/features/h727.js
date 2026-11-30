// Tailored chimney scaffold and guardrail heights (made-up job 4 Rolle Road): guardrails are at 0.5m and 1.0m above the
// boards (top rail at least 950mm, no gap over 470mm – Work at Height Regulations); the chimney scaffold can leave out a side
// (closed off with guardrails and a toe board, and flagged to be designed), have a wider gap to the stack (flagged), a
// second boarded lift lower down, and be tied by tubes boxed round the stack; the client PDF sentence follows.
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
const OUT=__dirname+"/../";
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
 await openJob(SITE);
 await D.locator('#q_acc').selectOption('stair');await p.waitForTimeout(300);
 await D.locator('#q_go').click();await p.waitForTimeout(1800);
 const mods=()=>p.evaluate(()=>window.__scaf.models().map(m=>({kind:m.kind,H:m.H,boarded:m.boarded,cap:m.caption,open:m.chimOpen,boxed:m.chimBoxed,parts:(m.P||[]).map(q=>({n:q.role,nm:q.name,a:q.a,b:q.b,c:q.c,k:q.k}))})));
 let M=await mods();
 const ch=M.find(m=>m.kind==='chim'),rn=M.find(m=>m.kind==='run');
 ok(!!ch&&!!rn,'a quick design with a chimney scaffold');
 const railY=(m,nm)=>[...new Set(m.parts.filter(q=>q.n===nm&&q.a&&q.b&&Math.abs(q.a[1]-q.b[1])<1e-6).map(q=>+(q.a[1]-m.H).toFixed(2)))];
 ok(railY(ch,'Main guardrail').includes(1)&&railY(ch,'Middle guardrail').includes(0.5),'chimney platform: guardrails 1.0m and 0.5m above it ('+railY(ch,'Main guardrail')+' / '+railY(ch,'Middle guardrail')+')');
 const names=await p.evaluate(()=>{const S=window.__scaf.state();return S.blocks.filter(b=>b.type==='chim').map(b=>b.id)});
 const cid=names[0];
 const std0=ch.parts.filter(q=>q.n==='Chimney scaffold standard').length;
 /* pick the chimney scaffold on the Plan and tailor it */
 await D.locator('#vP').click();await p.waitForTimeout(500);
 await D.locator(`[data-sel="b:${cid}"]`).first().click({force:true});await p.waitForTimeout(500);
 ok(await D.locator('#props [data-pf=no_s1]').count()===1&&await D.locator('#props [data-pf=gap]').count()===1&&await D.locator('#props [data-pf=lower]').count()===1&&await D.locator('#props [data-pf=tie]').count()===1,'the chimney scaffold has: leave out a side, gap to the stack, a lower lift, tie to the stack');
 const sideTxt=await D.locator('#props').innerText();
 ok(/Leave out the side facing the (front|back|left|right)/.test(sideTxt),'each side is named by where it faces');
 await D.locator('#props [data-pf=no_s1]').check();await p.waitForTimeout(800);
 M=await mods();let c2=M.find(m=>m.kind==='chim');
 const std1=c2.parts.filter(q=>q.n==='Chimney scaffold standard').length;
 ok(c2.open===1&&std1<std0&&/on 3 sides/.test(c2.cap),'leaving out a side: fewer standards, on 3 sides ('+std0+' → '+std1+')');
 const toes=c2.parts.filter(q=>q.n==='Toe board').length;
 ok(toes>=5,'the open ends are closed off with toe boards and guardrails ('+toes+' toe boards)');
 ok(/doesn't go all round the stack/.test(await D.locator('#warn').innerText()),'and it says to get it designed');
 await D.locator('#props [data-pf=gap]').fill('0.45');await D.locator('#props [data-pf=gap]').dispatchEvent('input');await D.locator('#props [data-pf=gap]').dispatchEvent('change');await p.waitForTimeout(800);
 ok(/gap to the stack is over 300mm/.test(await D.locator('#warn').innerText()),'a 450mm gap to the stack is flagged');
 await D.locator('#props [data-pf=lower]').check();await p.waitForTimeout(800);
 await D.locator('#props [data-pf=tie]').check();await p.waitForTimeout(800);
 M=await mods();c2=M.find(m=>m.kind==='chim');
 ok(c2.boxed&&c2.parts.filter(q=>q.n==='Tie tube boxed round the stack').length===4,'tied by four tubes boxed round the stack');
 ok((c2.boarded||[]).length===1&&/isn.t tall enough/.test(await D.locator('#warn').innerText()),'this stack is too short above the roof for a second lift – it says so');
 /* a taller stack: a second boarded lift lower down */
 await p.evaluate(()=>{const S=window.__scaf.state();S.chims[0].top=+(+S.chims[0].top+3).toFixed(2)});
 await D.locator('#props [data-pf=lower]').uncheck();await p.waitForTimeout(500);await D.locator('#props [data-pf=lower]').check();await p.waitForTimeout(900);
 M=await mods();c2=M.find(m=>m.kind==='chim');
 ok((c2.boarded||[]).length===2&&/lower platform/.test(c2.cap)&&c2.parts.some(q=>q.at===undefined||true)&&railY({parts:c2.parts,H:c2.boarded[1]},'Main guardrail').includes(1),'a stack 3m taller: a second boarded lift lower down, with its own guardrails ('+c2.cap+')');
 await D.locator('#v3').click();await p.waitForTimeout(1200);
 await D.locator('#stage').scrollIntoViewIfNeeded();await D.locator('#stage').screenshot({path:OUT+'h727-chimney.png'});
 }catch(e){console.log('FAIL',e.message);bad++;}
 await b.close();console.log(bad?'h727: '+bad+' failed':'h727: all passed');process.exit(bad?1:0);
})();
