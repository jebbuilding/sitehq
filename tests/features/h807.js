// Samples as a spreadsheet (James, Dec 2026: "samples need a csv file upload and download"; made-up samples). Clients ›
// Samples: ⬇ Spreadsheet (CSV) gives every sample on a line – name, type, maker, colour/code, where it's kept, notes and
// whether it's out; ⬆ Bring in a spreadsheet adds the new ones and updates one with the same name (its type and where
// it's kept), leaving its photo alone; a type the app doesn't know goes under Other. Writes h807-samples.png.
const fs=require('fs');const {chromium}=require('playwright');
let src=fs.readFileSync('harness8src.js','utf8');
const c=fs.readFileSync('crawl.js','utf8');const seedDef=c.slice(c.indexOf('const seed='),c.indexOf("src=src.replace('const store={}"));eval(seedDef.replace('const seed=','global.seed='));
const extra=`store["todos/smp-t1"]={kind:"sample",name:"Test oak worktop offcut",cat:"Worktops",maker:"Test Timber Co",code:"Oak",where:"Van",notes:"",photos:["ph1"],at:1};`;
src=src.replace('const store={}, listeners=[];','const store={}, listeners=[];window.__st=store;window.__blobs={};'+seed+extra);
eval(src.slice(src.indexOf('const fake='),src.indexOf('(async()=>{\n  const b=await chromium.launch();')).replace('const fake=','global.fake='));
const page_src=fs.readFileSync('timesheets.html','utf8').replace('const S = {\n  db: null','const S=window.__S={db:null').replace('function render() {','window.render=render;function render() {');
let bad=0;const ok=(cond,what)=>{console.log((cond?'✅ ':'❌ ')+what);if(!cond)bad++;};
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:1100,height:1000}});ctx.setDefaultTimeout(8000);
 await ctx.route(/^https?:\/\//,r=>r.abort());
 const p=await ctx.newPage();p.on('pageerror',e=>{console.log('ERR',e.message);bad++;});
 const dl=async(re)=>(await p.evaluate(()=>(window.__dl||[]).map(x=>({f:x.filename,t:typeof x.data==='string'?x.data:'[blob]'})))).filter(x=>re.test(x.f));
 try{await p.setContent('<!doctype html><html><head><meta charset=utf8></head><body>'+fake(true)+page_src+'</body></html>');await p.waitForTimeout(2000);await p.keyboard.press('Escape');
 await p.evaluate(()=>{window.__S.otab='samples';window.render()});await p.waitForTimeout(500);
 ok(await p.isVisible('#sm-csv')&&await p.locator('.smp-up #sm-in').count()===1,'Samples has ⬇ Spreadsheet (CSV) and ⬆ Bring in a spreadsheet');
 await p.click('#sm-csv');await p.waitForTimeout(400);
 const d=(await dl(/^Samples\.csv$/))[0];
 ok(d&&/"Name","Type","Maker \/ supplier","Colour \/ code","Where it's kept","Notes","In or out"/.test(d.t)&&/"Test oak worktop offcut","Worktops","Test Timber Co","Oak","Van","","In"/.test(d.t),'⬇ every sample on a line, with whether it\'s in or out');
 const csv=['Name,Type,Maker / supplier,Colour / code,Where it\'s kept,Notes','Test oak worktop offcut,Worktops,Test Timber Co,Oak,Office shelf 2,','"Test grey composite door, sample",Doors,Test Doors Ltd,Anthracite,Van,Corner piece','Test mystery board,Sheet stuff,,,,'].join('\r\n');
 await p.setInputFiles('#sm-in',{name:'samples.csv',mimeType:'text/csv',buffer:Buffer.from(csv)});await p.waitForTimeout(1500);
 const L=await p.evaluate(()=>Object.entries(window.__st).filter(([k,v])=>v&&v.kind==='sample').map(([k,v])=>v));
 const oak=L.find(x=>/oak/.test(x.name)),door=L.find(x=>/composite/.test(x.name)),mys=L.find(x=>/mystery/.test(x.name));
 ok(L.length===3,'⬆ two new ones added, the oak one not doubled ('+L.length+')');
 ok(oak&&oak.where==='Office shelf 2'&&(oak.photos||[])[0]==='ph1','the oak offcut updated: kept on office shelf 2, its photo left alone');
 ok(door&&door.name==='Test grey composite door, sample'&&door.cat==='Doors'&&door.code==='Anthracite'&&door.notes==='Corner piece','the door added with its type, colour and notes (a comma inside quotes kept)');
 ok(mys&&mys.cat==='Other','a type the app doesn\'t know goes under Other');
 ok(/Test grey composite door/.test(await p.innerText('#main')),'and it shows in the list');
 await p.screenshot({path:'h807-samples.png'});
 }catch(e){console.log('FAIL',e.message);bad++;}
 console.log(bad?`h807: ${bad} failed`:'h807: all passed');await b.close();process.exit(bad?1:0);
})();
