// Chat: seen or not (James, Dec 2026: "in chat allow me to know if they have seen it or not"). Made-up people. James
// opens a chat with a new message from Sam: the chat notes he has seen it. He replies: ✓ (sent). Sam sees it: ✓✓ in
// colour and "Seen 14:32" under it. In the whole-team chat his message shows "Seen by Sam Test" once Sam has seen it.
// Sam (a trade) opening the team chat is noted as seen too.
const fs=require('fs');const {chromium}=require('playwright');
let src0=fs.readFileSync('harness8src.js','utf8');
const c=fs.readFileSync('crawl.js','utf8');const seedDef=c.slice(c.indexOf('const seed='),c.indexOf("src=src.replace('const store={}"));eval(seedDef.replace('const seed=','global.seed='));
const HOOK='function render() {';
let page_src=fs.readFileSync('timesheets.html','utf8');
let bad=0;const ok=(cond,what)=>{console.log((cond?'✅ ':'❌ ')+what);if(!cond)bad++;};
ok(page_src.split(HOOK).length===2,'render hook found once');
page_src=page_src.replace('const S = {\n  db: null','const S=window.__S={db:null').replace(HOOK,'window.render=render;window.__T=()=>({openChat});'+HOOK);
const extra='store["chats/dm1"]={kind:"dm",members:["owner","emp1"],created:1,lastAt:Date.now()-60000,lastBy:"emp1",lastName:"Sam Test",lastText:"On site now"};store["msgs/dm1/m/x1"]={by:"emp1",byName:"Sam Test",text:"On site now",at:Date.now()-60000};';
function mk(owner){let src=src0.replace('const store={}, listeners=[];','const store={}, listeners=[];window.__st=store;window.__blobs={};'+seed+extra);eval(src.slice(src.indexOf('const fake='),src.indexOf('(async()=>{\n  const b=await chromium.launch();')).replace('const fake=','global.fake='));return global.fake(owner);}
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:1000,height:1000}});ctx.setDefaultTimeout(8000);
 await ctx.route(/^https?:\/\//,r=>r.abort());
 const open=async(owner)=>{const p=await ctx.newPage();p.on('pageerror',e=>{console.log('ERR',e.message);bad++;});await p.setContent('<!doctype html><html><head><meta charset=utf8></head><body>'+mk(owner)+page_src+'</body></html>');await p.waitForTimeout(2000);await p.keyboard.press('Escape');return p;};
 const chatDoc=(p,id)=>p.evaluate(id=>window.__st['chats/'+id],id);
 const send=async(p,t)=>{await p.fill('#cm-text',t);await p.click('#cm-send');await p.waitForTimeout(900);};
 try{
 const p=await open(true);
 await p.evaluate(()=>{const S=window.__S;S.otab='chat';S.tab='chat';window.render();window.__T().openChat('dm1')});await p.waitForTimeout(1600);
 let d=await chatDoc(p,'dm1');
 ok(d&&d.seen_owner>d.lastAt-1,'opening the chat notes that James has seen Sam\'s message');
 await send(p,'Great, thanks');
 const tick=()=>p.evaluate(()=>{const m=[...document.querySelectorAll('#chat-msgs .msg.me')].pop();const t=m&&m.querySelector('.mtick');return t?{t:t.textContent.trim(),on:t.classList.contains('on'),by:(m.querySelector('.mseenby')||{}).textContent||''}:null});
 let t=await tick();
 ok(t&&t.t==='✓'&&!t.on&&!t.by,'his reply shows ✓ (sent, not seen yet): '+JSON.stringify(t));
 /* Sam opens it on his phone */
 await p.evaluate(()=>window.__S.db.doc('chats/dm1').update({seen_emp1:Date.now()}));await p.waitForTimeout(600);
 t=await tick();
 ok(t&&t.t==='✓✓'&&t.on&&/^Seen \d\d:\d\d$/.test(t.by),'once Sam has seen it: ✓✓ and '+(t&&t.by));
 await p.screenshot({path:'h761-dm.png'});
 /* the whole-team chat: Seen by names */
 await p.evaluate(()=>window.__T().openChat('team'));await p.waitForTimeout(1200);
 await send(p,'Skip arrives at 10');
 t=await tick();ok(t&&t.t==='✓'&&!t.by,'team chat: ✓ until someone sees it');
 await p.evaluate(()=>window.__S.db.doc('chats/team').update({seen_emp1:Date.now()}));await p.waitForTimeout(600);
 t=await tick();ok(t&&t.on&&/Seen by Sam Test/.test(t.by),'team chat: '+(t&&t.by));
 /* an older message of his, before Sam last looked, is ✓✓ too; nothing is noted while the app is in the background */
 await p.close();
 /* Sam (a trade) opens the team chat with James's message in it */
 const s=await open(false);
 await s.evaluate(()=>{const S=window.__S;S.tab='chat';window.render();window.__T().openChat('team')});await s.waitForTimeout(1600);
 d=await chatDoc(s,'team');
 ok(d&&d.seen_emp1>0,'Sam opening the team chat notes that he has seen it');
 }catch(e){console.log('FAIL',e.message.split('\n').slice(0,4).join(' | '));bad++;}
 await b.close();console.log(bad?'h761: '+bad+' failed':'h761: all passed');process.exit(bad?1:0);})();
