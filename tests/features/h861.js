// 👛 Payroll against HMRC's own test figures for payroll software, 2026 to 2027 (James, 23 Dec 2026: "can you not get it
// how it should be without the accountant"). tests/fixtures/hmrc-2026.json holds the weekly and monthly examples from GOV.UK
// (Open Government Licence): tax for England, Northern Ireland and Wales, National Insurance by letter, directors, student
// loans. Each goes through PYR.calc in the built page. HMRC accept a penny either way; so does this.
const fs=require('fs');const {chromium}=require('playwright');
const H=JSON.parse(fs.readFileSync('fixtures/hmrc-2026.json','utf8'));
let bad=0;const ok=(c,w)=>{console.log((c?'✅ ':'❌ ')+w);if(!c)bad++;};
(async()=>{const b=await chromium.launch();const p=await (await b.newContext()).newPage();p.on('pageerror',e=>{console.log('ERR',e.message);bad++;});
 await p.setContent('<!doctype html><html><body>'+fs.readFileSync('timesheets.html','utf8').replace('const S = {\n  db: null','const S=window.__S={db:null').replace('function render() {','window.__PYR=PYR;function render() {')+'</body></html>');await p.waitForTimeout(800);
 const R=await p.evaluate(H=>{
  const S=window.__S,PYR=window.__PYR,near=(a,b)=>Math.abs(a-b)<0.0101,F=P=>P===12?'monthly':'weekly';
  const run=(who,gross,n,P,ytd,x)=>{S.payroll={kind:'payroll',freq:F(P),people:{t:Object.assign({on:true,taxCode:'1257L',letter:'A',eePen:0,erPen:0},who)}};return PYR.calc('t',gross,n,F(P),ytd,x);};
  const out={tax:{},ni:{},loan:{},dir:{}};const add=(o,k,good,what)=>{(o[k]=o[k]||{n:0,bad:[]}).n++;if(!good)o[k].bad.push(what);};
  for(const s of H.tax){let y={gross:0,tax:0};for(const [code,w1,n,gross,due,toDate] of s.rows){
    if(w1||n===1)y={gross:0,tax:0};
    const c=run({taxCode:code,wk1:w1},gross,n,s.P,y);add(out.tax,s.set,near(c.tax,due),`${code} period ${n} £${gross}: ours ${c.tax}, HMRC ${due}`);
    y={gross:Math.round((y.gross+gross)*100)/100,tax:toDate};}}
  for(const [L,P,gross,ee,er] of H.ni){const c=run({letter:L},gross,1,P,{gross:0,tax:0});add(out.ni,L,near(c.eeNI,ee)&&near(c.erNI,er),`${P} £${gross}: ours ${c.eeNI}/${c.erNI}, HMRC ${ee}/${er}`);}
  for(const [plan,P,gross,due] of H.loan){const pg=/Post/.test(plan);const c=run(pg?{pgl:true}:{sl:plan.slice(-1)},gross,1,P,{gross:0,tax:0});add(out.loan,plan,(pg?c.autoPgl:c.autoSl)===due,`${P} £${gross}: ours ${pg?c.autoPgl:c.autoSl}, HMRC ${due}`);}
  for(const [L,weeks,gross,ee,er] of [['A',52,52000,3050.6,7050],['M',48,48000,2815.92,239.4]]){const c=run({letter:L,director:true},gross,12,12,{gross:0,tax:0},{ni:{gross:0,eeNI:0,erNI:0,weeks}});add(out.dir,'Directors '+L,near(c.eeNI,ee)&&near(c.erNI,er),`ours ${c.eeNI}/${c.erNI}, HMRC ${ee}/${er}`);}
  return out;},H);
 let n=0;for(const k in R)for(const s in R[k]){const x=R[k][s];n+=x.n;ok(!x.bad.length,`${k} ${s}: ${x.n-x.bad.length} of ${x.n}`);x.bad.slice(0,4).forEach(t=>console.log('     '+t));}
 ok(n>=350,n+' HMRC examples checked');
 console.log(bad?'FAILED '+bad:'ALL OK');await b.close();process.exit(bad?1:0);})();
