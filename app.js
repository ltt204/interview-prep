
const $=s=>document.querySelector(s), app=$('#app');
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const pick=a=>a[Math.random()*a.length|0];
const CATS={numerical:'Numerical Reasoning',verbal:'Verbal Reasoning',abstract:'Abstract Reasoning',critical:'Critical Thinking',geo_tech:'Technical (GeoComply JD)',geo_company:'GeoComply Knowledge',geo_case:'Scenarios',docker:'Docker (junior)',geo_hard:'GeoComply: harder',terraform:'Terraform (basics quiz)'};
const GEO=['geo_tech','geo_case','geo_hard','geo_company','terraform'];
const L='ABCDE';
// shortcut: section sizes/times for AlphaSphere are guesses (only "~20 min total" is known); edit here.
const MOCKS={
 geo:{name:'GeoComply intern (estimated format)',sections:[{cat:'geo_mix',title:'Cognitive test',n:25,min:10},{cat:'geo_company',title:'About GeoComply',n:5,min:2}]},
 geohard:{name:'GeoComply HARD (same timing, tougher questions)',sections:[{cat:'geo_hard',title:'Cognitive test (hard)',n:20,min:10},{cat:'geo_company',title:'About GeoComply',n:5,min:2}]},
 momo:{name:'Momo Cognitive Test',sections:[{cat:'numerical',n:12,min:10},{cat:'verbal',n:15,min:10},{cat:'abstract',n:50,min:10},{cat:'critical',n:16,min:12}]},
 alpha:{name:'AlphaSphere (guessed split of ~20 min)',sections:[{cat:'personality',n:40,min:8},{cat:'abstract',n:25,min:12}]}
};
let BANK;
const store={get:()=>JSON.parse(localStorage.stats||'{}'),add(cat,c,t){const s=this.get();s[cat]=s[cat]||{c:0,t:0};s[cat].c+=c;s[cat].t+=t;localStorage.stats=JSON.stringify(s)}};

// per-answer log on the server (answers.jsonl), used to find weak spots
function record(mode,q,k,sec){return {at:new Date().toISOString(),mode,cat:q.cat,q:q.cat=='abstract'?'abstract '+q.type:q.text,rule:q.why,chosen:k==null?null:q.cat=='abstract'?L[k]:q.opts[k],answer:q.cat=='abstract'?L[q.ans]:q.opts[q.ans],ok:k===q.ans,sec}}
function send(rows){fetch('log',{method:'POST',body:JSON.stringify(rows)}).then(r=>{if(!r.ok)throw 0}).catch(()=>alert('Answer log not saved. Is server.py running?'))}

// ---------- abstract reasoning generator ----------
const SHAPES=['M50 12 L82 55 L62 55 L62 88 L38 88 L38 55 L18 55 Z','M22 18 H46 V54 H78 V78 H22 Z','M18 66 A32 32 0 0 1 82 66 Z','M28 12 H36 V88 H28 Z M36 12 L80 32 L36 52 Z'];
const SIZES=[.6,.8,1];
function svg(it,sz){
 let g='<g transform="translate(50 46) rotate('+it.rot+') scale('+(SIZES[it.size]*.85)+') translate(-50 -50)"><path d="'+SHAPES[it.shape]+'" fill="'+(it.fill?'#222':'#fff')+'" stroke="#222" stroke-width="4" fill-rule="evenodd"/></g>';
 for(let i=0;i<it.n;i++)g+='<circle cx="'+(50+(i-(it.n-1)/2)*12)+'" cy="93" r="4" fill="#d33"/>';
 return '<svg viewBox="0 0 100 100" width="'+(sz||84)+'" height="'+(sz||84)+'">'+g+'</svg>';
}
const key=o=>JSON.stringify(o);
// correct figure + 4 near misses, each differing in one attribute
function choices(ok){
 const seen=new Set([key(ok)]), wrong=[];
 while(wrong.length<4){
  const o={...ok}, a=pick(['rot','fill','size','n','shape']);
  if(a=='rot')o.rot=(o.rot+pick([45,90,180,270]))%360;
  if(a=='fill')o.fill=1-o.fill;
  if(a=='size')o.size=(o.size+pick([1,2]))%3;
  if(a=='n')o.n=o.n+(o.n>=5?-1:o.n<=0?1:pick([1,-1]));
  if(a=='shape')o.shape=(o.shape+pick([1,2,3]))%4;
  if(!seen.has(key(o))){seen.add(key(o));wrong.push(o)}
 }
 const all=shuffle([ok,...wrong]);
 return {opts:all.map(o=>svg(o,70)),ans:all.findIndex(o=>key(o)==key(ok))};
}
const figure=()=>({shape:pick([0,1,2,3]),rot:pick([0,90,180,270]),fill:pick([0,1]),size:pick([0,1,2]),n:pick([0,1,2])});
const NAMES={shape:'shape',rot:'rotation',fill:'fill',size:'size',n:'number of dots'};
function genSequence(){
 const rules=shuffle(['rot','fill','size','n','shape']).slice(0,Math.random()<.4?3:2), has=r=>rules.includes(r);
 const step=pick([45,90,-90,135]), nd=pick([1,-1]);
 const b={shape:pick([0,1,2,3]),rot:pick([0,90,180,270]),fill:pick([0,1]),size:pick([0,1,2]),n:has('n')?(nd>0?pick([0,1]):4):pick([0,1,2])};
 const at=k=>({shape:has('shape')?(b.shape+k)%4:b.shape,rot:has('rot')?(((b.rot+k*step)%360)+360)%360:b.rot,fill:has('fill')?(b.fill+k)%2:b.fill,size:has('size')?(b.size+k)%3:b.size,n:has('n')?b.n+nd*k:b.n});
 const seq=[0,1,2,3].map(at), ok=at(4);
 const why={rot:'Rotation changes by '+step+'° each step.',fill:'Fill alternates solid/empty.',size:'Size cycles small→medium→large.',n:'Red dots '+(nd>0?'increase':'decrease')+' by 1 each step.',shape:'Shapes repeat in the order arrow → L → half-circle → flag, then start again.'};
 return {cat:'abstract',type:'sequence',ctx:'<div class="seq">'+seq.map(s=>svg(s)).join('')+'<b style="font-size:40px">?</b></div>',text:'Which figure comes next in the sequence?',...choices(ok),why:rules.map(r=>why[r]).join(' ')};
}
// 3x3 grid: one attribute changes down the rows, another across the columns, sometimes a third diagonally
function genMatrix(){
 const [r,c,d]=shuffle(['shape','rot','size','n']), diag=Math.random()<.5, b=figure();
 const vals={shape:shuffle([0,1,2,3]),rot:shuffle([0,90,180,270]),size:shuffle([0,1,2]),n:shuffle([0,1,2,3])};
 const at=(y,x)=>{const o={...b,[r]:vals[r][y],[c]:vals[c][x]};if(diag)o[d]=vals[d][(x+y)%3];return o};
 const cells=[0,1,2,3,4,5,6,7].map(i=>svg(at(Math.floor(i/3),i%3)));
 return {cat:'abstract',type:'matrix',ctx:'<div class="mx">'+cells.join('')+'<b>?</b></div>',text:'Which figure completes the grid?',...choices(at(2,2)),
  why:'Down the rows the '+NAMES[r]+' changes; across the columns the '+NAMES[c]+' changes.'+(diag?' The '+NAMES[d]+' appears once in every row and column.':'')};
}
// A is to B as C is to ?
function genAnalogy(){
 const rules=shuffle(['rot','fill','size','n']).slice(0,2), step=pick([90,-90,180]), ds=pick([1,-1]), dn=pick([1,-1]);
 const start=()=>{const o=figure();if(rules.includes('size'))o.size=ds>0?pick([0,1]):pick([1,2]);if(rules.includes('n'))o.n=dn>0?pick([0,1,2]):pick([1,2,3]);return o};
 const change=o=>{const t={...o};if(rules.includes('rot'))t.rot=(t.rot+step+360)%360;if(rules.includes('fill'))t.fill=1-t.fill;if(rules.includes('size'))t.size+=ds;if(rules.includes('n'))t.n+=dn;return t};
 const A=start(), C=start();C.shape=(A.shape+pick([1,2,3]))%4;
 const why={rot:'rotates by '+step+'°',fill:'swaps solid/empty',size:'gets one size '+(ds>0?'bigger':'smaller'),n:(dn>0?'gains':'loses')+' one dot'};
 return {cat:'abstract',type:'analogy',ctx:'<div class="seq">'+svg(A)+'<b>→</b>'+svg(change(A))+'</div><div class="seq">'+svg(C)+'<b>→</b><b>?</b></div>',text:'The first figure changes into the second. What does the third change into?',...choices(change(C)),
  why:'The figure '+rules.map(k=>why[k]).join(' and ')+'.'};
}
// four figures share one attribute, one does not. Every other attribute value appears at least twice,
// so no second figure can stand out on a single attribute.
function genOdd(){
 const k=pick(['shape','fill','size','n','rot']), range={shape:[0,1,2,3],fill:[0,1],size:[0,1,2],n:[0,1,2,3],rot:[0,90,180,270]};
 const base=figure(), [same,other]=shuffle(range[k]), figs=[0,1,2,3,4].map(i=>({...base,[k]:i?same:other}));
 const free=shuffle(['shape','fill','size','n'].filter(a=>a!=k&&!(k=='rot'&&a=='shape'))).slice(0,2);
 for(const a of free){const [x,y]=shuffle(range[a]);shuffle([x,x,y,y,y]).forEach((v,i)=>figs[i][a]=v)}
 const all=shuffle(figs.map((f,i)=>({f,odd:!i})));
 return {cat:'abstract',type:'odd one out',ctx:'',text:'Which figure is the odd one out?',opts:all.map(o=>svg(o.f,70)),ans:all.findIndex(o=>o.odd),figs:all.map(o=>o.f),
  why:'The other four share the same '+NAMES[k]+'.'};
}
const GENS=[genSequence,genMatrix,genAnalogy,genOdd];
// ---------- personality profile
const TRAITS={E:'Extraversion',A:'Agreeableness',O:'Openness',C:'Conscientiousness',S:'Emotional stability'};
const mean=a=>a.reduce((x,y)=>x+y,0)/a.length;
function profile(qs,ans){
 return Object.entries(TRAITS).map(([t,name])=>{
  const side=key=>qs.map((q,i)=>q.trait==t&&q.key==key&&ans[i]!=null?(key>0?ans[i]+1:5-ans[i]):null).filter(x=>x!=null);
  const p=side(1),m=side(-1),all=[...p,...m];
  // a big gap between the two wordings of one trait suggests contradictory answers
  return {name,score:all.length?mean(all):null,mixed:p.length>0&&m.length>0&&Math.abs(mean(p)-mean(m))>=1.5};
 });
}
function profileHtml(qs,ans){
 const done=ans.filter(x=>x!=null).length, extreme=ans.filter(x=>x===0||x===4).length;
 return '<div class="card"><h2>Workplace personality</h2><p>'+done+' / '+qs.length+' answered. No right or wrong: this is a practice profile, not the real scoring.</p><table><tr><th>Dimension</th><th>Score (1-5)</th><th>Consistency</th></tr>'+profile(qs,ans).map(r=>'<tr><td>'+r.name+'</td><td>'+(r.score==null?'-':r.score.toFixed(1))+'</td><td>'+(r.score==null?'-':r.mixed?'⚠ answers contradict':'ok')+'</td></tr>').join('')+'</table>'+(done&&extreme/done>.6?'<p>⚠ Most answers are at the extremes.</p>':'')+'</div>';
}

// ---------- question building ----------
function prep(q){
 if(q.fixed)return q;
 const o=shuffle(q.opts.map((t,i)=>({t,c:i==q.ans})));
 return {...q,opts:o.map(x=>x.t),ans:o.findIndex(x=>x.c)};
}
function build(cat,n,bank=BANK){
 // shortcut: the real mix is unknown (only 25 q / 10 min is published); mostly job-post topics plus some logic
 if(cat=='geo_mix')return shuffle([...build('geo_tech',18,bank),...build('geo_case',4,bank),...build('numerical',3,bank)]);
 if(cat=='abstract')return shuffle(Array.from({length:n},(_,i)=>GENS[i%GENS.length])).map(g=>g());
 if(cat=='personality'){
  // same number of items per trait and per wording direction
  const per=n/10;
  return shuffle(Object.keys(TRAITS).flatMap(t=>[1,-1].flatMap(key=>shuffle(BANK.personality.filter(p=>p.trait==t&&p.key==key)).slice(0,per)))).map(p=>({...p,cat,opts:['Strongly disagree','Disagree','Neutral','Agree','Strongly agree'],ans:-1,fixed:true}));
 }
 const qs=shuffle(bank[cat]).slice(0,n).map(q=>prep({...q,cat}));
 return cat=='geo_case'?qs.sort((a,b)=>a.ctx.localeCompare(b.ctx)):qs;
}
function qHtml(q,idx,total){
 return '<div class="muted">'+(CATS[q.cat]||'Workplace personality')+' · '+(idx+1)+' / '+total+'</div>'+(q.ctx?'<div class="card">'+q.ctx+'</div>':'')+'<div class="q">'+q.text+'</div>';
}
function optBtn(q,i,cls){return '<button class="opt '+(cls||'')+'" data-i="'+i+'"><b>'+L[i]+'</b> <span>'+q.opts[i]+'</span></button>'}

// ---------- screens ----------
function home(){
 const s=store.get();
 app.innerHTML='<h1>Aptitude test prep</h1><div class="grid">'+
 '<div class="card"><h2>📘 Learn</h2><p>Base knowledge and strategy for each section.</p><button class="p" onclick="learn()">Open</button></div>'+
 '<div class="card"><h2>🎯 Training</h2><p>Pick a category, practise with instant feedback.</p><button class="p" onclick="trainSetup()">Open</button></div>'+
 '<div class="card"><h2>⏱ Mock test</h2><p>Full timed exam, section by section.</p><button class="p" onclick="mockSetup()">Open</button></div>'+
 '<div class="card"><h2>🌍 GeoComply intern</h2><p>Notes, practice and mock for G\'intern.</p><button class="p" onclick="geoHome()">Open</button></div>'+
 '<div class="card"><h2>🐳 Docker</h2><p>Junior-level quiz with notes.</p><button class="p" onclick="dockerHome()">Open</button></div></div>'+
 '<div class="card"><h2>Your training accuracy</h2>'+(Object.keys(s).length?'<table>'+Object.entries(s).map(([k,v])=>'<tr><td>'+CATS[k]+'</td><td>'+v.c+' / '+v.t+'</td><td>'+Math.round(100*v.c/v.t)+'%</td></tr>').join('')+'</table>':'<p class="muted">Nothing yet.</p>')+'</div>';
}
function geoHome(){
 app.innerHTML='<a onclick="home()">← Home</a><h1>GeoComply intern</h1><div class="card"><h2>Study</h2><button class="p" onclick="learn(\'geo\')">Notes and video questions</button></div><div class="card"><h2>Training</h2>'+GEO.map(k=>'<button class="opt" onclick="train(\''+k+'\')">'+CATS[k]+'</button>').join('')+'<p>Questions per round: <select id="cnt"><option>10</option><option>20</option><option>50</option></select></p></div><div class="card"><h2>Mock test</h2><p>25 questions in 10 min, then 5 about GeoComply in 2 min. The topic mix is an estimate.</p><button class="p" onclick="mock(\'geo\')">Start</button></div><div class="card"><h2>Harder mock</h2><p>20 tougher questions in 10 min (about 30 s each), then 5 about GeoComply in 2 min.</p><button class="p" onclick="mock(\'geohard\')">Start harder mock</button></div>';
}
function dockerHome(){
 app.innerHTML='<a onclick="home()">← Home</a><h1>Docker (junior)</h1><div class="card">'+BANK.learn.find(l=>l.id=='docker').html+'</div><div class="card"><h2>Quiz</h2><p>Questions per round: <select id="cnt"><option>10</option><option>20</option><option selected>50</option></select></p><button class="p" onclick="train(\'docker\')">Start</button></div>';
}
function learn(group){
 app.innerHTML='<a onclick="home()">← Home</a><h1>Learn</h1>'+BANK.learn.filter(l=>l.group==group).map(l=>'<details class="card" '+(l.id=='strategy'||l.id=='geo_plan'?'open':'')+'><summary><b>'+l.title+'</b></summary>'+l.html+'</details>').join('');
}
function trainSetup(){
 app.innerHTML='<a onclick="home()">← Home</a><h1>Training</h1><div class="card"><p>Category</p>'+Object.entries(CATS).filter(([k])=>!GEO.includes(k)).map(([k,v])=>'<button class="opt" onclick="train(\''+k+'\')">'+v+'</button>').join('')+'<p>Questions per round: <select id="cnt"><option>10</option><option>20</option><option>50</option></select></p></div>';
}
function train(cat){
 const n=+$('#cnt').value, qs=build(cat,n), back=GEO.includes(cat)?'geoHome':cat=='docker'?'dockerHome':'trainSetup'; let i=0,score=0;
 const show=()=>{
  if(i>=qs.length){store.add(cat,score,qs.length);app.innerHTML='<h1>Done</h1><div class="card"><h2>'+score+' / '+qs.length+'</h2><button class="p" onclick="'+back+'()">Back</button> <button onclick="'+back+'();train(\''+cat+'\')">Again</button></div>';return}
  const q=qs[i], t0=Date.now();
  app.innerHTML='<a onclick="'+back+'()">← Quit</a>'+qHtml(q,i,qs.length)+q.opts.map((_,k)=>optBtn(q,k)).join('')+'<p class="muted">Keys: 1–5 choose · Space or Enter next</p><div id="fb"></div>';
  app.querySelectorAll('.opt').forEach(b=>b.onclick=()=>{
   const k=+b.dataset.i; if(k==q.ans)score++;
   send([record('train',q,k,Math.round((Date.now()-t0)/1000))]);
   app.querySelectorAll('.opt').forEach(x=>{x.disabled=true;if(+x.dataset.i==q.ans)x.classList.add('ok')});
   if(k!=q.ans)b.classList.add('bad');
   $('#fb').innerHTML='<div class="why">'+(k==q.ans?'✅ Correct. ':'❌ Answer: '+L[q.ans]+'. ')+q.why+'</div><p><button class="p" id="nx">'+(i+1<qs.length?'Next':'Finish')+'</button></p>';
   $('#nx').onclick=()=>{i++;show()};
  });
 };
 show();
}
function mockSetup(){
 app.innerHTML='<a onclick="home()">← Home</a><h1>Mock test</h1>'+Object.entries(MOCKS).filter(([k])=>!k.startsWith('geo')).map(([k,m])=>'<div class="card"><h2>'+m.name+'</h2><table>'+m.sections.map(s=>'<tr><td>'+(s.title||CATS[s.cat]||'Workplace personality')+'</td><td>'+s.n+' q</td><td>'+s.min+' min</td></tr>').join('')+'</table><p class="muted">Each section is timed separately; you cannot return to a finished section.</p><button class="p" onclick="mock(\''+k+'\')">Start</button></div>').join('');
}
function mock(key){
 const secs=MOCKS[key].sections.map(s=>({...s,qs:build(s.cat,s.n,s.cat=='personality'?BANK:BANK.mock),ans:[]})); let si=0,qi=0,deadline,timer;
 const intro=()=>{
  if(si>=secs.length)return results();
  const s=secs[si]; clearInterval(timer);
  app.innerHTML='<h1>Section '+(si+1)+' / '+secs.length+'</h1><div class="card"><h2>'+(s.title||CATS[s.cat]||'Workplace personality')+'</h2><p>'+s.qs.length+' questions · '+s.min+' minutes</p>'+(s.cat=='personality'?'<p>No right answers. Be honest and consistent.</p>':'')+'<button class="p" id="go">Start section</button></div>';
  $('#go').onclick=()=>{qi=0;deadline=Date.now()+s.min*60000;timer=setInterval(tick,250);draw()};
 };
 const tick=()=>{const r=Math.max(0,deadline-Date.now()),t=$('#tm');if(t){t.textContent=Math.floor(r/60000)+':'+String(Math.floor(r/1000)%60).padStart(2,'0');t.classList.toggle('low',r<60000)}if(!r){si++;intro()}};
 const draw=()=>{
  const s=secs[si],q=s.qs[qi];
  app.innerHTML='<div class="top"><b>'+MOCKS[key].name+'</b><span class="timer" id="tm"></span></div>'+qHtml(q,qi,s.qs.length)+q.opts.map((_,k)=>optBtn(q,k,s.ans[qi]===k?'sel':'')).join('')+
   '<div class="nav">'+s.qs.map((_,k)=>'<button class="'+(s.ans[k]!=null?'done ':'')+(k==qi?'cur':'')+'" data-g="'+k+'">'+(k+1)+'</button>').join('')+'</div>'+
   '<p class="muted">Keys: 1–5 choose · Space or → next · ← back · Enter finish section (press twice)</p><button id="pv" '+(qi?'':'disabled')+'>← Prev</button> <button id="nx" '+(qi<s.qs.length-1?'':'disabled')+'>Next →</button> <button class="p" id="fin">Finish section</button>';
  app.querySelectorAll('.opt').forEach(b=>b.onclick=()=>{s.ans[qi]=+b.dataset.i;draw()});
  app.querySelectorAll('[data-g]').forEach(b=>b.onclick=()=>{qi=+b.dataset.g;draw()});
  $('#pv').onclick=()=>{qi--;draw()};$('#nx').onclick=()=>{qi++;draw()};
  $('#fin').onclick=e=>{const b=e.currentTarget;if(b.dataset.sure){si++;intro();return}b.dataset.sure=1;b.textContent='Tap again to finish ('+s.qs.filter((_,k)=>s.ans[k]==null).length+' unanswered)'};
  tick();
 };
 const results=()=>{
  clearInterval(timer);
  const scored=secs.filter(s=>s.cat!='personality');
  scored.forEach(s=>s.qs.forEach((q,k)=>store.add(q.cat,s.ans[k]===q.ans?1:0,1)));
  send(scored.flatMap(s=>s.qs.map((q,k)=>record('mock:'+key,q,s.ans[k]))));
  app.innerHTML='<h1>Results</h1>'+secs.map(s=>{
   if(s.cat=='personality')return profileHtml(s.qs,s.ans);
   const c=s.qs.filter((q,k)=>s.ans[k]===q.ans).length;
   return '<div class="card"><h2>'+(s.title||CATS[s.cat])+': '+c+' / '+s.qs.length+'</h2><details><summary>Review mistakes</summary>'+s.qs.map((q,k)=>s.ans[k]===q.ans?'':'<div class="card">'+qHtml(q,k,s.qs.length)+'<p>Your answer: '+(s.ans[k]==null?'<i>none</i>':L[s.ans[k]])+' · Correct: <b>'+L[q.ans]+'</b></p>'+(q.cat=='abstract'?'<div class="seq">'+q.opts.map((o,j)=>'<div>'+L[j]+o+'</div>').join('')+'</div>':q.opts.map((o,j)=>'<div>'+L[j]+'. '+o+'</div>').join(''))+'<div class="why">'+q.why+'</div></div>').join('')+'</details></div>';
  }).join('')+'<button class="p" onclick="home()">Home</button>';
 };
 intro();
}
// keyboard: 1-5 choose, Space/arrows move, Enter = next (training) / finish section (mock) / start section
document.addEventListener('keydown',e=>{
 if(e.ctrlKey||e.metaKey||e.altKey||/^(SELECT|INPUT|TEXTAREA)$/.test(e.target.tagName))return;
 const click=sel=>{const b=document.querySelector(sel);if(b&&!b.disabled){e.preventDefault();b.click();return true}};
 if(/^[1-5]$/.test(e.key))click('.opt[data-i="'+(e.key-1)+'"]');
 else if(e.key=='ArrowRight')click('#nx');
 else if(e.key==' '){if(document.querySelector('.opt[data-i]'))e.preventDefault();click('#nx')}// no page scroll on question screens
 else if(e.key=='ArrowLeft')click('#pv');
 else if(e.key=='Enter')click('#fin')||click('#nx')||click('#go');
});
fetch('questions.json',{cache:'no-store'}).then(r=>r.json()).then(b=>{BANK=b;home()}).catch(()=>app.innerHTML='<p>Could not load questions.json. Run <code>./run.sh</code> and open http://localhost:8000</p>');
