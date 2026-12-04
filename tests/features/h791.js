// Prices learn from finished jobs (James, Dec 2026 – the accounts joined up: "all"; made-up jobs and figures). Three
// finished jobs, aiming for 20% profit: Mrs Ash £10,000 (labour £5,000 of £4,000), Mr Birch £20,000 (labour £9,600 of
// £8,000, materials £7,400 of £8,000) and Mr Cole £10,000 (all to price; his review says "Allow a day for the stairs").
// 💡 What finished jobs teach your prices: 15% made against 20%; labour 116% of what was priced (over on 2 of 3) →
// allow about 16% more; materials 96% → about right; a 33% mark-up would have made 20% (costs £34,000 against
// £32,000 allowed: 34/32 ÷ 0.8 − 1 = 32.8%) → ✓ Use 33% on new quick costings.
const fs=require('fs');const {chromium}=require('playwright');
let src=fs.readFileSync('harness8src.js','utf8');
const c=fs.readFileSync('crawl.js','utf8');const seedDef=c.slice(c.indexOf('const seed='),c.indexOf("src=src.replace('const store={}"));eval(seedDef.replace('const seed=','global.seed='));
const job=(id,name,work,price,cost,lab,labS,mat,matS,note)=>`store["todos/${id}"]={kind:"client",name:"${name}",work:"${work}",stage:"done",site:"12 Marine Way, Exmouth",doneAt:Date.now()-30*86400000,created:1,notes:[],review:{at:1,stars:4,well:"",bad:"",next:"",price:"${note||""}",nums:{price:${price},cost:${cost},profit:${price-cost},pct:${Math.round((price-cost)/price*100)},target:20,hours:0,vars:0,varNet:0,callbacks:0,parts:[{name:"Labour (your team and subbies)",budget:${lab},spent:${labS}},{name:"Materials and hire",budget:${mat},spent:${matS}}]}}};`;
const extra=job('prl-a','Mrs Ash','Kitchen',10000,9000,4000,5000,4000,4000)+job('prl-b','Mr Birch','Extension',20000,17000,8000,9600,8000,7400)+job('prl-c','Mr Cole','Loft',10000,8000,4000,4000,4000,4000,'Allow a day for the stairs');
src=src.replace('const store={}, listeners=[];','const store={}, listeners=[];window.__st=store;window.__blobs={};'+seed+extra);
eval(src.slice(src.indexOf('const fake='),src.indexOf('(async()=>{\n  const b=await chromium.launch();')).replace('const fake=','global.fake='));
const page_src=fs.readFileSync('timesheets.html','utf8').replace('const S = {\n  db: null','const S=window.__S={db:null').replace('function render() {','window.render=render;function render() {');
let bad=0;const ok=(cond,what)=>{console.log((cond?'✅ ':'❌ ')+what);if(!cond)bad++;};
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:1100,height:1300}});ctx.setDefaultTimeout(8000);const p=await ctx.newPage();p.on('pageerror',e=>{console.log('ERR',e.message);bad++;});await ctx.route(/^https?:\/\//,r=>r.abort());
 try{await p.setContent('<!doctype html><html><head><meta charset=utf8></head><body>'+fake(true)+page_src+'</body></html>');await p.waitForTimeout(2000);await p.keyboard.press('Escape');
 await p.click('#nl-tog').catch(()=>{});await p.waitForTimeout(300);
 await p.evaluate(()=>{const S=window.__S;S.otab='estim';window.render();});await p.waitForTimeout(400);
 ok(await p.isVisible('#prl-go'),'📐 Estimating has 💡 What finished jobs teach your prices');
 await p.click('#prl-go');await p.waitForTimeout(400);
 const v=await p.innerText('.prl');
 ok(/3 finished jobs/.test(v),'3 finished jobs');
 ok(/Profit made\s*15%/.test(v)&&/Aiming for\s*20%/.test(v),'15% made, aiming for 20%');
 ok(/Labour[^\n]*116%[^\n]*over on 2 of 3 jobs[^\n]*about 16% more/.test(v),'labour 116% of what was priced, over on 2 of 3 – allow about 16% more');
 ok(/Materials and hire came to 96%[^\n]*about right/.test(v),'materials 96% – about right');
 ok(/mark-up of 33%/.test(v)&&/quick costings use 20%/.test(v),'a 33% mark-up would have made 20%; quick costings use 20%');
 ok(/Mr Cole: Allow a day for the stairs/.test(v),'the pricing lesson from Mr Cole\'s review');
 await p.locator('.prl').screenshot({path:'h791-lessons.png'});
 await p.click('#prl-use');await p.waitForTimeout(400);
 /* (the test page has no browser storage, so the saved mark-up can't be read back here) */
 ok(/New quick costings start at 33% mark-up/.test(await p.evaluate(()=>[...document.querySelectorAll('.toast')].map(x=>x.textContent).join(' | '))),'✓ Use 33%: new quick costings start at 33%');
 }catch(e){console.log('FAIL',e.message);bad++;}
 console.log(bad?`h791: ${bad} failed`:'h791: all passed');await b.close();process.exit(bad?1:0);
})();
