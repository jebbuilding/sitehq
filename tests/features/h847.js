// Site page shows everything (made-up job and client). James, Dec 2026: "the site pages of the sites is not right. I should be
// able to see all the infomation as it is without going into the edit info or edit details" – 📋 Job details on his site
// page: every detail written out, what isn't filled in yet (✎ Add them), the client's 🔑 keys & alarm (codes behind Show)
// and 🏠 property info. Writes h847*.png.
const fs=require('fs');const {chromium}=require('playwright');
let src=fs.readFileSync('harness8src.js','utf8');
const c=fs.readFileSync('crawl.js','utf8');const seedDef=c.slice(c.indexOf('const seed='),c.indexOf("src=src.replace('const store={}"));eval(seedDef.replace('const seed=','global.seed='));
src=src.replace('const store={}, listeners=[];','const store={}, listeners=[];window.__st=store;window.__blobs={};'+seed);
/* uploads kept, so pictures saved as files can be read back (as h538) */
src=src.replace('upload:async(b)=>(window.__last=b,','upload:async(b)=>{const id="up"+Math.random().toString(36).slice(2);window.__blobs[id]=b;return {id,url:"",sizeBytes:b.size,contentType:b.type}},_x:async(b)=>(window.__last=b,');
eval(src.slice(src.indexOf('const fake='),src.indexOf('(async()=>{\n  const b=await chromium.launch();')).replace('const fake=','global.fake='));
let bad=0;const ok=(cond,what)=>{console.log((cond?"✅ ":"❌ ")+what);if(!cond)bad++;};
const page_src=fs.readFileSync('timesheets.html','utf8').replace('const S = {\n  db: null','const S=window.__S={db:null').replace('function render() {','window.render=render;function render() {')
 .replace('const blobUrl = (id) => "/_blob/" + id;','const blobUrl=id=>window.__blobs[id]?URL.createObjectURL(window.__blobs[id]):"/_blob/"+id;');
const SITE='4 Rolle Road, Exmouth',SITE2='9 Test Lane, Exmouth';
const LIBS=[['three.min','threepkg/package/build/three.min.js'],['jspdf.plugin.autotable','autotablepkg/package/dist/jspdf.plugin.autotable.min.js'],['jspdf.umd','jspdfpkg/package/dist/jspdf.umd.min.js'],['pdf.worker','pdfjspkg/package/build/pdf.worker.min.js'],['pdf.min','pdfjspkg/package/build/pdf.min.js']];
const JOB={work:'Loft conversion',scope:'Dormer loft conversion with en-suite.',hours:'8am to 5pm',access:'Park on the drive.',safety:'Watch the low beam on the landing.'};
(async()=>{const b=await chromium.launch();
 try{
 const ctx=await b.newContext({viewport:{width:1180,height:1400}});ctx.setDefaultTimeout(8000);await ctx.route(/^https?:\/\//,r=>r.abort());const p=await ctx.newPage();p.on('pageerror',e=>{console.log('ERR',e.message);bad++;});
 await p.setContent('<!doctype html><html><head><meta charset=utf8></head><body>'+fake(true)+page_src+'</body></html>');await p.waitForTimeout(2200);await p.keyboard.press('Escape');
 await p.click('#nl-tog').catch(()=>{});await p.waitForTimeout(500);
 const cid=await p.evaluate(async([s,J])=>{const S=window.__S;const sr=S.sites.find(x=>x.name===s);await S.db.doc('todos/sj-'+sr.id).set({kind:'sitejob',site:s,siteId:sr.id,job:J,vis:'all',groups:[],people:[],perms:{},updated:1});
   const c=S.clients.find(x=>x.site===s);if(c){await S.db.doc('todos/'+c.id).update({keyLoc:'Key safe by the back door',keyCode:'4321',prop:{stopcock:'Under the kitchen sink',boiler:'Combi in the loft'}});}return c&&c.id;},[SITE,JOB]);
 ok(!!cid,'the job has a client');
 await p.waitForTimeout(700);
 await p.evaluate(s=>{const S=window.__S;S.otab='projects';S.f.proj=s;S.f.projList=false;S.f.pjSite=s;S.f.pjtab='overview';window.render()},SITE);await p.waitForTimeout(800);
 const card=p.locator('.sjinner,.sjcard').first();let t=await card.innerText();
 ok(/Dormer loft conversion/.test(t)&&/Park on the drive/.test(t)&&/low beam/.test(t)&&/8am to 5pm/.test(t),'📋 Job details written out on the page');
 ok(/Not filled in yet:.*Start date.*Finish date/.test(t)&&/Toilet, welfare/.test(t)&&await p.isVisible('#sj-add'),'and what isn\'t filled in yet, with ✎ Add them');
 ok(/Keys & alarm/.test(t)&&/Key safe by the back door/.test(t)&&!/4321/.test(t),'the client\'s keys, with the code hidden');
 await card.locator('.sj-show').click();await p.waitForTimeout(200);
 ok(/4321/.test(await card.innerText()),'Show shows the key safe code');
 ok(/Under the kitchen sink/.test(t)&&/Combi in the loft/.test(t),'🏠 property info: stop cock and boiler');
 /* James, 22 Dec 2026: "brings up the clients details twice it only needs to be the details about the job and who see it needs to be just on an edit tab" */
 ok(!/Sue Jones/.test(t)&&!/Contacts/.test(t),'the job card doesn\'t say the client\'s details again');
 const whole=await p.innerText('#main');
 ok((whole.match(/07700900111/g)||[]).length===1,'the client\'s number is on the site page once ('+(whole.match(/07700900111/g)||[]).length+')');
 ok(!/Change who sees it|Who sees what|can see this site/.test(whole),'who sees it isn\'t on the page');
 await card.screenshot({path:'h847-owner.png'});
 await p.click('#sj-add');await p.waitForTimeout(500);
 ok(/Who can see this site\?/.test(await p.innerText('body')),'who sees it is in ✎ Edit');
 ok(await p.isVisible('#sheettitle')&&/Job details/.test(await p.innerText('#sheettitle')),'✎ Add them opens the job details to fill in');
 }catch(e){console.log('FAIL',e.message);bad++;}
 console.log(bad?`h847: ${bad} failed`:'h847: all passed');await b.close();process.exit(bad?1:0);
})();
