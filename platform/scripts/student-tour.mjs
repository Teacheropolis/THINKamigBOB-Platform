import {template} from './slides-template.mjs';
import {feedbackPractice} from './feedback.mjs';
import {practiceTeacher} from './practice-teacher.mjs';
import {notebookCaptures} from './notebook-captures.mjs';
import {classPlan} from './class-plan.mjs';
import {installActivityPlayer} from './activity-player.mjs';
import {studentTime} from './thinkery-time.mjs';
import {mountStudentEvidenceDemo} from './student-evidence-demo.mjs';
import {mountStudentSignInDemo,demoClassCode,demoStudentCode} from './student-signin-demo.mjs';
import {showNotebook} from './notebook-looksee.mjs';

const castle='https://bobiscool.thinkamigbob.com';
const steps=[
 ['home','Bobiscool'],['mission-briefing','Today’s Spark'],['inventors-workshop','The Thinkery'],
 ['evidence-vault','Evidence Vault'],['captains-log','Looksee'],['lookbook','My Lookbook'],
 ['more','More tools'],['entry','Practice sign-in']
];

// No identity, classroom API or persistent class records are used in this tour.
export function startTour({root,roster,signIn,goals,workshop,vault,looksee,speech,types,projectUrl,renderEvidence,mountApps,writing}){
 document.title='Sample Student · Bobiscool';
 root.style.display='none';
 const tour=document.createElement('div');
 tour.id='student-tour';
 root.after(tour);
 tour.innerHTML=`<style>
 body:has(#student-tour){margin:0;background:#ecf4f5}
 #student-tour{font-family:Lexend,system-ui,sans-serif;color:#123653}
 #student-tour [hidden]{display:none!important}
 #student-tour .tour-bar{position:sticky;top:0;z-index:100;display:flex;align-items:center;gap:10px;padding:10px 2vw;background:#092945;color:white;border-bottom:3px solid #e7ac44;flex-wrap:wrap}
 .tour-bar strong{margin-right:auto}.tour-bar small{display:block;font-size:12px;color:#cce3ed}
 #student-tour .tour-btn,.tour-bar select{cursor:pointer;padding:10px 15px;border-radius:11px;border:0;background:#0b6871;color:#fff;font:700 15px system-ui}
 #student-tour .tour-bar button{background:#ffda79;color:#122e45}.tour-bar select{background:white;color:#122e45}
 #student-tour .tour-page{width:min(1060px,94%);margin:22px auto 60px}
 #student-tour .tour-end{display:flex;flex-wrap:wrap;gap:10px;margin:18px 0;justify-content:flex-end}
 #student-tour .tour-box{border-radius:16px;padding:20px;background:#fff;margin:14px auto;border:1px solid #bfd7df}
 #student-tour .tour-box h2{margin-top:0}
 #student-tour [data-demo-student-entry]{width:min(680px,94%);margin:auto}
 #student-tour iframe{border:0;display:block;width:100%}
 #student-tour .tour-entry-tip{padding:12px;background:#fff2c6;border-radius:10px;margin:14px auto}
 #student-tour .tour-box img,#student-tour .tour-box video{display:block;max-width:100%;max-height:300px;margin:10px auto}
 #student-tour [data-library]{white-space:pre-wrap;overflow-wrap:anywhere}
 @media(max-width:620px){#student-tour .tour-bar{gap:5px;justify-content:space-between}.tour-bar strong{width:100%;font-size:14px}.tour-bar small{display:inline;margin-left:8px}#student-tour .tour-bar button,.tour-bar select{font-size:13px;padding:9px}}
 </style>
 <header class="tour-bar"><strong>Student preview <small>Practice only · This tab only</small></strong>
 <button type="button" class="tour-btn" data-teacher-view>Teacher Dashboard</button><button type="button" class="tour-btn" data-go="home">Castle</button>
 <select aria-label="Jump to a student screen">${steps.map(([id,name])=>`<option value="${id}">${name}</option>`).join('')}</select>
 <button type="button" class="tour-btn" data-next>Start here →</button></header>
 <div data-demo-student-entry hidden>
 <div class="tour-entry-tip">Use <b>${demoClassCode}</b>, choose <b>Sample Student</b>, then use private code <b>${demoStudentCode}</b>. Use sample details only.</div>
 <div data-production-student-signin><form class="platform-panel platform-production-entry" data-form="find-production-class">
 <h2>Enter your classroom</h2><label>Class Code<input name="classCode" required autocomplete="off" value="${demoClassCode}"></label>
 <p data-error hidden role="alert"></p><button class="tour-btn">Find My Class</button></form>${roster}</div></div>
 <div data-demo-student-dashboard>
 <h1 id="student-orientation-title" tabindex="-1" hidden>Sample Student</h1>
 <div data-screen="home"><div data-loading class="tour-box">Opening the castle…</div>
 <iframe title="Bobiscool student home" credentialless sandbox="allow-scripts allow-same-origin allow-downloads" referrerpolicy="origin"></iframe></div>
 <main class="tour-page">
 <section data-screen="mission-briefing" class="op-panel">${goals}</section>
 <section data-screen="inventors-workshop">${workshop}</section>
 <section data-screen="evidence-vault" class="platform-student-show ev" data-evidence-foundation>${vault}</section>
 <section data-screen="captains-log" class="op-panel op-log">${looksee}
 <form class="op-card"><h3>Bridge Challenge</h3>
 <label class="platform-captains-log-prompt" for="weekly-reflection-response">What did you change after your first test? How did it help your bridge?</label>
 <p><textarea id="weekly-reflection-response" maxlength="500" required rows="4" placeholder="At first, my bridge…"></textarea></p>
 ${speech}<button class="tour-btn">Save to My Lookbook</button></form></section>
 <section data-screen="lookbook"><div class="tour-box"><h2>My Lookbook</h2><p>Bridge Challenge · Practice work clears on reload.</p></div><div data-library></div></section>
 <section data-screen="more" class="tour-box"><h2>More tools</h2><p>Open the castle to customize Bob, check in, message a sample teacher or use Bob’s Engineering Notebook.</p>
 <button type="button" class="tour-btn" data-go="home">Open Bobiscool</button>
 <button type="button" class="tour-btn" data-go="entry">Practice First Sign-In</button>
 <button type="button" class="tour-btn" data-reset>Clear practice work</button></section>
 <div class="tour-end"><button type="button" class="tour-btn" data-go="home">Back to Bobiscool</button><button type="button" class="tour-btn" data-next></button></div>
 </main></div>`;
 const get=q=>tour.querySelector(q);
 const frame=get('iframe'),bar=get('header'),picker=bar.querySelector('select');
 const entry=get('[data-demo-student-entry]'),board=get('[data-demo-student-dashboard]');
 const form=get('[data-screen="captains-log"] form'),panel=get('.iw');
 const signal=new AbortController(),notes=[];
 const paired=new URLSearchParams(location.search).get('view')==='teacher';
 const session={modes:{dance:'ask',studio:'soon'}};
 board.practiceNotes=notes;
 if(paired)notes.push({activity:'Example · Pixilart',text:'How can I show the folds in my bridge?',at:Date.now(),replies:[]});
 let screen='',items=[],reflection=paired?'Example · I folded the paper into a zigzag. It held eight coins instead of two.':'',ready=false;
 if(paired)get('#weekly-reflection-response').value=reflection;
 const send=data=>frame.contentWindow?.postMessage(data,castle);
 const plan=classPlan(board,send,id=>show(id||'home'),signal.signal);
 function resize(){frame.style.height=Math.max(320,innerHeight-bar.offsetHeight)+'px'}
 new ResizeObserver(resize).observe(bar);
 window.addEventListener('resize',resize);
 function library(){
  const list=get('[data-library]');
  list.replaceChildren();
  for(const item of [...items,...(reflection?[{title:'Looksee',detail:reflection}]:[])]){
   const card=document.createElement('article'),title=document.createElement('h3');
   card.className='tour-box';title.textContent=item.title;
   card.append(title,document.createTextNode(item.detail));
   if(item.demoMediaUrl){
    const media=document.createElement(item.type===types.VIDEO?'video':'img');
    media.src=item.demoMediaUrl;media.controls=true;card.append(media);
   }
   if(item.projectUrl||item.demoFileUrl){
    const a=document.createElement('a');a.href=item.projectUrl||item.demoFileUrl;
    a.rel='noopener noreferrer';a.target='_blank';a.textContent='Open work';
    if(item.demoFileUrl)a.download=item.fileName;
    card.append(document.createElement('br'),a);
   }
   list.append(card);
  }
  if(!list.children.length)list.textContent='Save evidence or a Looksee answer to see it here.';
 }
 function show(id){
  if(!steps.some(([k])=>k===id))return;
  if(screen==='evidence-vault'&&id!==screen)get('[data-evidence-camera-preview]')&&get('[data-action="evidence-cancel"]')?.click();
  screen=id;picker.value=id;
  entry.hidden=id!=='entry';board.hidden=!entry.hidden;
  get('main').hidden=id==='home';
  for(const el of tour.querySelectorAll('[data-screen]'))el.hidden=el.dataset.screen!==id;
  const next=steps[steps.findIndex(([k])=>k===id)+1]||steps[0];
  for(const btn of tour.querySelectorAll('[data-next]')){
   btn.dataset.go=next[0];btn.textContent=id==='home'?'Start here →':id==='entry'?'Skip sign-in →':next[1]+' →';
  }
  if(id==='entry'){
   get('[data-form="find-production-class"]').hidden=false;
   get('[data-form="production-student-entry"]').hidden=true;
  }
  if(id==='captains-log')send({type:'hub:request-notes'});
  if(id==='lookbook')library();
  resize();window.scrollTo(0,0);plan.visit(id);
 }
 picker.onchange=()=>show(picker.value);
 tour.addEventListener('click',event=>{
  const btn=event.target.closest('[data-go]');
  if(btn)show(btn.dataset.go);
  writing(event);
 });
 get('[data-reset]').onclick=()=>{const url=new URL(location.href);url.searchParams.delete('view');location.replace(url.href)};
 get('[data-form="production-student-entry"]').hidden=true;
 mountStudentSignInDemo(document,signIn);
 new MutationObserver(()=>{if(screen==='entry'&&entry.hidden)show('home')}).observe(entry,{attributes:true,attributeFilter:['hidden']});
 showNotebook(form,[],signal.signal);
 form.onsubmit=e=>{e.preventDefault();reflection=get('#weekly-reflection-response').value.trim();if(reflection)show('lookbook')};
 mountApps(panel,null,true);
 const vaultDemo=mountStudentEvidenceDemo({document,types,projectUrl,
  initialItems:paired?[{example:true,id:'1',type:types.REFLECTION,savedAt:Date.now(),title:'Example · My first bridge test',activity:'Bridge Challenge',detail:'Flat paper held 2 coins. Folded paper held 8 coins.'}]:[],
  isActive:()=>!tour.querySelector('dialog[open]')&&(screen==='evidence-vault'||screen==='home'||screen==='inventors-workshop'),
  renderMarkup:demo=>{items=demo.items;session.feedback?.sync();panel.checkEvidence?.(!!items.length);return renderEvidence(demo)}});
 const player=installActivityPlayer({root:board,practice:true,onPracticeNavigate:show,getContext:()=>({key:'sample',role:'student'}),
  onHelp:()=>show('home'),onEvidence:()=>show('evidence-vault'),canCaptureEvidence:vaultDemo.canStageScreenshot,
  onScreenshot:file=>{show('evidence-vault');return vaultDemo.stageScreenshot(file)}});
 const stop=studentTime(panel,{classId:'tour',studentId:'sample'},player,()=>show('inventors-workshop'),practiceApprovals(panel,session));
 window.addEventListener('message',event=>{
  if(event.origin!==castle||event.source!==frame.contentWindow)return;
  const d=event.data||{};
  if(d.type==='hub:ready'){
   ready=true;frame.hidden=false;get('[data-loading]').hidden=true;
   send({type:'thinkamigbob:ready'});send({type:'thinkamigbob:profile',bobName:'Sample Bob'});
   send({type:'hub:tasks',sketch:true,captures:true,tasks:steps.slice(1,-1).map(([id])=>({id,locked:false}))});
   plan.start();
  }else if(ready&&d.type==='hub:plan-open')plan.open(d);
  else if(ready&&d.type==='hub:open')show(d.task==='exit'?'entry':d.task);
  else if(ready&&screen==='home'&&d.type==='hub:captures')notebookCaptures(()=>({items:items.map(item=>({...item,src:item.demoMediaUrl}))}),signal.signal);
  else if(ready&&d.type==='hub:notes'&&Array.isArray(d.rows))showNotebook(form,d.rows,signal.signal);
  else if(ready&&d.type==='hub:sketch'){
   const ok=d.file instanceof File&&vaultDemo.stageScreenshot(d.file);
   send({type:'hub:sketch-result',ok});
   if(ok)show('evidence-vault');
  }else if(ready&&d.kind==='bob-note'){
   if(d.action==='send')notes.unshift({at:Date.now(),text:d.text,mood:d.mood,seen:Date.now(),replies:[]});
   send({kind:'bob-result',key:d.key,result:{viewer:'practice',items:notes,now:Date.now()}});
  }else if(ready&&d.type==='thinkamigbob:save')send({type:'thinkamigbob:saveResult',request:d.request,message:'Practice only. Outfits are not saved.'});
 });
 const fallback=()=>{
  if(ready)return;
  get('[data-loading]').innerHTML='<h2>Sample class</h2><p>Use Chrome for the castle and notebook. You can still practice the lesson here.</p>'+steps.slice(1).map(([id,name])=>`<button type="button" class="tour-btn" data-go="${id}">${name}</button>`).join(' ');
  frame.hidden=true;
 };
 if('credentialless' in frame){frame.src=castle+'/?classroom=1';setTimeout(fallback,10000)}else fallback();
 show(paired||location.hash==="#toolbox"?"inventors-workshop":location.hash==='#signin'?'entry':'home');
 const teacher=practiceTeacher({tour,panel,board,session,read:()=>({items,reflection,notes}),show,code:demoClassCode});
 session.feedback=feedbackPractice({tour,form,show,teacher,read:()=>({items,notes}),save:text=>{reflection=text;get('#weekly-reflection-response').value=text},vaultDemo});
 const fb=new URLSearchParams(location.search).get('feedback');
 board.feedbackOpen=id=>session.feedback.open(id);
 if(fb)session.feedback.open(fb);
 else if(template){
  show('evidence-vault');
  const slides=get('[data-evidence-type="Google Slides"]');
  slides?.click();
  get('[data-slide-guide]')?.scrollIntoView({block:'center'})
 }
 else if(location.hash==='#spark')show('mission-briefing');
 else if(paired)teacher();
 window.addEventListener('pagehide',()=>{stop();player.dispose();vaultDemo();signal.abort()},{once:true});
 window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
}

function practiceApprovals(panel,session){
 return (_room,_student,render)=>{
  const modes=session.modes;
  const sample=document.createElement('div');
  sample.className='tour-entry-tip';sample.hidden=true;
  panel.querySelector('.iw-choices').append(sample);
  let current;
  const update=entry=>{current=entry;session.pending=null;render({modes,entry,now:Date.now()})};
  session.refresh=id=>{if(current?.app===id||current?.until<=Date.now()){sample.hidden=true;update(null)}else render({modes,entry:current,now:Date.now()})};
  update(null);
  return {stop(){},send({app,reason}){
   const token=crypto.randomUUID();
   update({app,token,status:'waiting',until:Date.now()+900000});
   sample.hidden=false;
   sample.innerHTML='<b>Practice teacher · '+reason+'</b> &nbsp; <button class="tour-btn" type="button">Approve 5 minutes</button> <button class="tour-btn" type="button">Not now</button>';
   sample.scrollIntoView({block:'nearest'});
   const [yes,no]=sample.querySelectorAll('button');
   session.pending=(panel.querySelector('[data-tt-app="'+app+'"] h4')?.textContent||app)+' · '+reason;
   session.actions=[yes,no];session.until=Date.now()+900000;
   yes.onclick=()=>{
    const grant={app,token,status:'playing',minutes:5,until:Date.now()+300000};
    update(grant);
    sample.innerHTML='<b>Practice timer</b> &nbsp; <button type="button" class="tour-btn">Skip to two-minute warning</button> <button type="button" class="tour-btn">End time</button>';
    const [warn,end]=sample.querySelectorAll('button');
    warn.onclick=()=>{grant.until=Date.now()+120000;update(grant);warn.disabled=true};
    end.onclick=()=>{grant.until=Date.now()-1;update(grant);sample.hidden=true};
   };
   no.onclick=()=>{update({app,token,status:'later',until:Date.now()+5000});sample.hidden=true};
  }};
 };
}
