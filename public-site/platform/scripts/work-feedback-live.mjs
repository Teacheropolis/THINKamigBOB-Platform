import {createSessionStore} from './platform-session.mjs';
import {WORK_TYPES,coaching,normalizeWork,settingsOf} from './work-feedback-core.mjs';
import {mountFeedbackPractice} from './feedback-practice.mjs';
// Standalone module loaded by both platform indexes; does not replace existing
// Brainery coaching, Think & Vote peer voting, or the teacher's Evidence Vault.
const session=createSessionStore(window.sessionStorage);
const $=(s,root=document)=>root.querySelector(s);
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n};
const button=(text,fn,primary=false)=>{const n=el('button',text,primary?'wf-primary':'');n.type='button';n.onclick=fn;return n};
const label=(name,input)=>{const n=el('label');n.append(el('span',name),input);return n};
const select=(options,selected)=>{const n=el('select');for(const [v,t] of options)n.add(new Option(t,v,v===selected,v===selected));return n};
const field=(name,value='',rows=3)=>{const n=el('textarea');n.value=value;n.rows=rows;n.maxLength=1200;n.setAttribute('aria-label',name);return n};
const time=value=>new Date(value).toLocaleString([], {dateStyle:'medium',timeStyle:'short'});
const CSS=`
.wf-launch,.wf-context{font:inherit;cursor:pointer;color:#14364c;background:#fff5dc;border:2px solid #bb903b;font-weight:750;border-radius:10px;padding:9px 14px;margin:5px 0;min-height:38px}.wf-launch[data-unread="true"]{background:#f9df98;border-color:#946311}.wf-context{font-size:.84rem;background:#eff6f1;border:1px solid #80a790;color:#204f3c;padding:7px 10px}.wf-dialog{color:#163b3a;background:#f7f8f1;border:1px solid #a6b9ad;border-radius:16px;width:min(940px,96vw);max-height:88vh;margin:auto;padding:19px;overflow:auto;font:inherit;z-index:2147483000}.wf-dialog::backdrop{background:#102e38d9}.wf-dialog *{box-sizing:border-box}.wf-dialog h2,.wf-dialog h3,.wf-dialog p{margin:0 0 10px}.wf-dialog p{line-height:1.45;overflow-wrap:anywhere}.wf-row{display:flex;align-items:center;gap:9px;flex-wrap:wrap}.wf-row.wf-between{justify-content:space-between}.wf-grid{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:13px}.wf-panel{background:white;border:1px solid #b7cbbd;border-radius:12px;padding:15px;margin:12px 0;min-width:0}.wf-dialog label{display:grid;gap:4px;margin:9px 0;font-weight:650}.wf-dialog input,.wf-dialog select,.wf-dialog textarea{font:inherit;color:#173a3c;background:white;border:1px solid #8fa69b;border-radius:7px;padding:9px;width:100%;min-width:0}.wf-dialog input[type=checkbox]{width:auto}.wf-dialog button{cursor:pointer;font:inherit;border:1px solid #88a69a;border-radius:8px;background:white;color:#1b5041;padding:8px 12px;min-height:37px;font-weight:700}.wf-dialog button.wf-primary{background:#27674d;color:#fff;border-color:#27674d}.wf-dialog button:disabled{opacity:.5;cursor:not-allowed}.wf-dialog button:focus-visible,.wf-dialog input:focus-visible,.wf-dialog textarea:focus-visible,.wf-dialog select:focus-visible{outline:3px solid #a4742c;outline-offset:3px}.wf-dialog .wf-note{color:#506460;font-size:.88rem}.wf-message{padding:12px;border:1px solid #b1c8bc;border-left:5px solid #41815a;border-radius:8px;margin:10px 0;background:#fff}.wf-message.teacher{border-left-color:#315d89}.wf-message.unread{background:#fff8e5;border-color:#b99138}.wf-tag{font-weight:700;color:#594112;background:#f7e2a9;border-radius:30px;padding:3px 8px;font-size:.82rem}.wf-dialog .wf-status{font-weight:700;color:#285d4b;margin:7px 0}.wf-check{display:flex!important;align-items:center}.wf-list{display:grid;gap:6px}.wf-list button{text-align:left}.wf-warnings{color:#79521a}.wf-dialog [hidden]{display:none!important}@media(max-width:720px){.wf-grid{grid-template-columns:1fr}.wf-dialog{padding:12px}}`;
const css=el('style',CSS);document.head.append(css);
let active=null,lastLaunch=null,board=null,observer=null,scheduled=false;
const demoHost=()=>document.querySelector('.platform-teacher-overview, .platform-student-home, .iw-sample');
function context(){
 const state=session.read(),role=state.role;
 const root=$('#platform-root');
 if(!root)return null;
 if(role==='teacher'&&root.querySelector('.platform-teacher-overview')){
  const room=root.querySelector('bob-help-settings[data-class-id]')?.dataset.classId;
  return {role,room:room||'preview',viewer:state.teacherId||'preview-teacher',preview:!room||state.teacherId?.startsWith('teacher-preview')};
 }
 if(role==='student'&&root.querySelector('.platform-student-home')){
  const production=root.querySelector('student-bob-studio[data-room][data-student]');
  return {role,room:state.classId||'preview',viewer:state.studentId||'preview-student',preview:!production||state.studentId?.startsWith('student-preview')};
 }
 if(location.hash.includes('/preview/')&&demoHost())return {role:location.hash.includes('student')?'student':'teacher',room:'preview',viewer:'preview',preview:true};
 return null;
}
const key=ctx=>ctx&&[ctx.role,ctx.room,ctx.viewer,ctx.preview].join('|');
const current=ctx=>active===ctx&&key(context())===ctx.key;
async function request(ctx,action=null,body={},params={}){
 const q=new URLSearchParams({classId:ctx.room,expected:ctx.viewer,...params});
 const res=await fetch('/api/work-feedback?'+q,{credentials:'include',cache:'no-store',signal:ctx.controller.signal,...(action?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,...body})}:{})});
 const data=await res.json();if(!res.ok)throw Error(data.error||'feedback-unavailable');
 if(!current(ctx)||data.viewer&&data.viewer!==ctx.viewer||data.room&&data.room!==ctx.room)throw Error('sign-in-changed');
 return data;
}
function status(ctx,text){if(current(ctx)&&ctx.status)ctx.status.textContent=text}
function readable(e){return String(e?.message||'').replaceAll('-',' ')}
function close(ctx){ctx.dialog?.close();ctx.dialog?.remove();globalThis.speechSynthesis?.cancel();ctx.dialog=null;ctx.body=null;ctx.status=null;ctx.review=null;}
function openDialog(ctx,title){
 if(ctx.dialog?.open)return;
 const d=el('dialog',undefined,'wf-dialog');d.setAttribute('aria-label',title);
 const header=el('div',undefined,'wf-row wf-between'),h=el('h2',title);
 header.append(h,button('Close',()=>d.close()));const statusLine=el('p','','wf-status');statusLine.role='status';const body=el('div');
 d.append(header,statusLine,body);document.body.append(d);ctx.dialog=d;ctx.status=statusLine;ctx.body=body;d.addEventListener('close',()=>{if(ctx.dialog===d){close(ctx);lastLaunch?.focus?.()}});d.showModal();
}
function updateBadge(ctx,data){
 if(!current(ctx))return;
 ctx.data=data;
 const n=data?.unread||0;
 document.querySelectorAll('[data-work-feedback-launch]').forEach(b=>{b.textContent=ctx.role==='teacher'?'Feedback & grading':n?'My feedback · '+n+' new':'My feedback';b.dataset.unread=String(n>0);});
 if(ctx.role==='student')document.querySelectorAll('[data-work-feedback-context]').forEach(b=>{const count=(data?.messages||[]).filter(m=>!m.read&&m.title===b.dataset.feedbackTitle).length;b.textContent=(b.dataset.feedbackCaption||'BOB help & feedback')+(count?' · '+count+' new':'')});
}
async function poll(ctx,sync=false){
 if(ctx.preview||!current(ctx)||ctx.polling)return;
 ctx.polling=true;
 try{const data=await request(ctx,sync?'sync-native':null);updateBadge(ctx,data);
  if(ctx.role==='student'&&ctx.dialog?.open&&ctx.inbox)renderMessages(ctx,data,ctx.inbox);
 }catch{}finally{ctx.polling=false}
}
function renderMessages(ctx,data,host){
 host.replaceChildren(el('h3','My feedback'));if(data.boost)host.append(el('p','BrainBoost balance: '+data.boost.balance,'wf-note'));
 if(data.pending?.length)host.append(el('p',data.pending.map(p=>p.title+' · BOB feedback due '+time(p.dueAt)).join('\n'),'wf-note'));
 if(!data.messages?.length)host.append(el('p','No feedback yet. Turn in work or ask your teacher to review it.'));
 for(const m of data.messages||[]){
  const card=el('article',undefined,'wf-message '+(m.source==='teacher'?'teacher ':'')+(!m.read?'unread':''));
  const row=el('div',undefined,'wf-row');row.append(el('strong',m.source==='teacher'?'Teacher feedback':'BOB’s extended feedback'));if(!m.read)row.append(el('span','New','wf-tag'));card.append(row,el('p',m.title+' · '+time(m.dueAt),'wf-note'));
  const parts=m.feedback?[m.feedback.strength,m.feedback.next,m.feedback.question,m.feedback.limit]:[m.comment,m.ratings?.map((x,i)=>x===null?'':m.criteria[i]+': '+x+'/3').filter(Boolean).join(' · '),m.score!==null&&m.score!==undefined?'Teacher score: '+m.score+'/'+m.maxScore:''];
  parts.filter(Boolean).forEach(t=>card.append(el('p',t)));
  const actions=el('div',undefined,'wf-row');
  if(!m.read)actions.append(button('Mark as read',async()=>{try{updateBadge(ctx,await request(ctx,'read',{id:m.id}));renderMessages(ctx,ctx.data,host)}catch(e){status(ctx,readable(e))}}));
  actions.append(button('Read to me',async()=>{if(globalThis.speechSynthesis){speechSynthesis.cancel();speechSynthesis.speak(new SpeechSynthesisUtterance(parts.filter(Boolean).join('. ')));}if(!m.read)try{updateBadge(ctx,await request(ctx,'read',{id:m.id}));renderMessages(ctx,ctx.data,host)}catch{}}));
  if(m.workKey)actions.append(button('Revise my work',async()=>{const w=data.works.find(w=>w.key===m.workKey);if(w){if(!m.read)try{updateBadge(ctx,await request(ctx,'read',{id:m.id}));}catch{}renderStudent(ctx,{...w,sourceKey:w.key,revisionOf:w.id,...(w.source==='whiteboard'?{assignmentId:w.sourceRef}:{})});status(ctx,'Improve your work and turn it in again. For original board or activity evidence, update the original activity first.');}}));
  card.append(actions);host.append(card);
 }
}
function readWorkForm(ctx,form,activity){
 const raw=String(activity?.id||activity?.sourceKey||form.key);let hash=2166136261;for(const ch of raw)hash=Math.imul(hash^ch.charCodeAt(0),16777619);const key=activity?.sourceKey?.startsWith('student:')?activity.sourceKey:'student:'+raw.slice(0,175)+':'+(hash>>>0).toString(36);
 return {key,type:form.type.value,title:form.title.value,goal:activity?.goal||activity?.directions||'',response:form.answer.value,evidence:form.evidence.value,explanation:form.explanation.value,artifact:form.artifact.checked};
}
function renderStudent(ctx,activity){
 const host=ctx.body;host.replaceChildren();
 const grid=el('div',undefined,'wf-grid'),work=el('section',undefined,'wf-panel'),inbox=el('section',undefined,'wf-panel');ctx.inbox=inbox;
 work.append(el('h3',activity?.title?'Work with BOB: '+activity.title:'Work with BOB'));
 if(activity?.directions||activity?.goal)work.append(el('p',activity.directions||activity.goal,'wf-note'));
 const type=select(Object.entries(WORK_TYPES),activity?.type||'activity'),title=el('input');title.maxLength=100;title.value=activity?.title||'';title.placeholder='Activity name';
 const answer=field('Answer, notes or what I made',activity?.response),evidence=field('Evidence or observation',activity?.evidence),explanation=field('Explain your thinking',activity?.explanation),artifact=el('input');artifact.type='checkbox';artifact.checked=!!activity?.artifact;
 const artifactLabel=label('I included a picture, drawing or project in my original activity',artifact);artifactLabel.className='wf-check';
 work.append(label('Activity type',type),label('Activity name',title),label('Answer, notes or what I made',answer),label('Evidence or observation',evidence),label('Explain your thinking',explanation),artifactLabel);
 const form={type,title,answer,evidence,explanation,artifact,key:crypto.randomUUID()},actions=el('div',undefined,'wf-row'),help=el('div',undefined,'wf-note');const nativeBoard=activity?.assignmentId;
 const run=async(action,fn)=>{try{const data=await fn();if(!current(ctx)||!ctx.dialog?.open)return;if(action==='help'){help.replaceChildren();if(!data.help){help.append(el('p','Your teacher has turned off BOB’s automatic coaching for this class.'));return}for(const t of [data.help.strength,data.help.next,data.help.question,data.help.limit].filter(Boolean))help.append(el('p',t));}
 else{updateBadge(ctx,data);renderMessages(ctx,data,inbox);status(ctx,'Work turned in. Check My feedback for BOB’s or your teacher’s response.');}}catch(e){status(ctx,readable(e))}};
 actions.append(button('I need BOB’s help',()=>run('help',()=>request(ctx,'help',{work:{...readWorkForm(ctx,form,activity),title:title.value.trim()||'My learning activity'}}))));
 actions.append(button(nativeBoard?'Turn in saved organizer':'Turn in for feedback',()=>{
  if(!title.value.trim()){title.focus();status(ctx,'Add your activity name.');return}
  if(nativeBoard){if(!confirm('Turn in the saved organizer for private feedback? Save Now on your board first if you made changes.'))return;return run('submit',()=>request(ctx,'submit-organizer',{assignmentId:nativeBoard,title:title.value,explanation:explanation.value}));}
  return run('submit',()=>request(ctx,'submit',{work:readWorkForm(ctx,form,activity)}));
 },true));
 work.append(actions,help,el('p','This is a private feedback submission; it does not replace the original activity or Evidence Vault turn-in.','wf-note'));
 grid.append(work,inbox);host.append(grid);renderMessages(ctx,ctx.data||{},inbox);
}
async function teacherReview(ctx,studentId,workId){
 try{
  const result=await request(ctx,null,{}, {studentId});if(!ctx.dialog?.open)return;
  const work=result.works.find(w=>w.id===workId);if(!work)throw Error('work changed');
  const panel=ctx.review;panel.replaceChildren(el('h3',work.title),el('p',WORK_TYPES[work.type]+' · '+time(work.submittedAt),'wf-note'));
  for(const [t,v] of [['Answer / notes',work.response],['Evidence',work.evidence],['Explanation',work.explanation]])panel.append(el('strong',t),el('p',v||'Not included in this feedback record'));
  if(work.artifact)panel.append(el('p','Visual or project evidence entry included; inspect original work before judging accuracy.'));
  if(work.revisedAfterFeedback){
    panel.append(el('p','Student made a revision after reading earlier feedback.','wf-tag'));
    const awarded=result.boost?.awards?.includes(work.id),award=button(awarded?'BrainBoost awarded':'Award 1 BrainBoost for verified improvement',async()=>{award.disabled=true;try{await request(ctx,'award-revision',{studentId,workId});award.textContent='BrainBoost awarded';status(ctx,'One BrainBoost awarded for this revision.')}catch(e){award.disabled=false;status(ctx,readable(e))}});award.disabled=!!awarded;panel.append(award);
  }
  const suggestion=coaching(work,'guided',true);
  panel.append(el('strong','BOB’s evidence check'),el('p',suggestion.strength),el('p',suggestion.next),el('p',suggestion.limit,'wf-note'));
  const comment=field('Teacher comment'),criteria=ctx.data.settings.criteria,ratings=criteria.map(c=>select([['','Not rated'],['0','0 — Not yet'],['1','1 — Developing'],['2','2 — Meets'],['3','3 — Extends']],''));
  panel.append(button('Use BOB’s suggestion as a draft',()=>{comment.value=suggestion.strength+' '+suggestion.next;comment.focus()}),el('h3','Optional rubric ratings'));
  const total=el('p','No grade assigned','wf-note');ratings.forEach((r,i)=>{panel.append(label(criteria[i],r));r.onchange=()=>{total.textContent=ratings.every(x=>x.value!=='')?'Teacher score: '+ratings.reduce((n,x)=>n+Number(x.value),0)+'/'+(ratings.length*3):'Not fully rated'}});panel.append(total,label('Private teacher feedback',comment));
  const send=button('Send teacher feedback',async()=>{
   send.disabled=true;try{const native=ctx.data.native;ctx.data={...await request(ctx,'send',{studentId,workId,comment:comment.value,ratings:ratings.map(r=>r.value)}),native};status(ctx,'Teacher feedback sent privately.');renderTeacher(ctx)}catch(e){status(ctx,readable(e));send.disabled=false}
  },true);panel.append(send);
  for(const m of result.messages.filter(m=>m.workKey===work.key&&m.source==='teacher').reverse())panel.append(el('p','Previous teacher feedback: '+m.comment+' · '+time(m.dueAt),'wf-note'));
 }catch(e){status(ctx,readable(e))}
}
function teacherAnytime(ctx,s){
 const panel=ctx.review;panel.replaceChildren(el('h3','Feedback for '+s.label),el('p','Send a private comment at any time, even before the student submits. This does not count as a completed work review unless you review a submission.'));
 const title=el('input');title.maxLength=100;title.placeholder='Activity or check-in';const comment=field('Teacher comment');
 panel.append(label('Activity or feedback title',title),label('Private teacher feedback',comment),button('Send feedback',async()=>{try{const native=ctx.data.native;ctx.data={...await request(ctx,'send-anytime',{studentId:s.id,title:title.value,comment:comment.value}),native};renderTeacher(ctx);status(ctx,'Feedback sent privately.')}catch(e){status(ctx,readable(e))}},true));
}
function renderTeacher(ctx){
 const data=ctx.data,host=ctx.body;if(!data||!ctx.dialog?.open)return;host.replaceChildren();
 const settings=el('section',undefined,'wf-panel');settings.append(el('h3','BOB feedback settings'));
 const timing=select([['immediate','Immediately'],['hour','One hour after submission'],['off','Teacher only (no extended BOB feedback)']],data.settings.timing);
 const help=select([['quick','Quick start'],['guided','Guided coaching'],['step','Step-by-step coaching'],['off','Teacher-led (no automatic help)']],data.settings.help);
 const policy=select([['continue','Continue until everyone is reviewed'],['daily','Start a new cycle each school day']],data.settings.policy);
 const criteria=el('textarea');criteria.rows=3;criteria.value=data.settings.criteria.join('\n');criteria.maxLength=600;
 settings.append(button('Refresh class work',async()=>{try{ctx.data=await request(ctx);renderTeacher(ctx);status(ctx,'Class work refreshed.')}catch(e){status(ctx,readable(e))}}),label('Extended review',timing),label('On-demand help',help),label('Random rotation',policy),label('Rubric criteria (one per line, up to six)',criteria),button('Save feedback settings',async()=>{try{const native=ctx.data.native;ctx.data={...await request(ctx,'settings',{settings:{timing:timing.value,help:help.value,policy:policy.value,criteria:criteria.value.split('\n')}}),native};status(ctx,'Settings saved for future submissions.');renderTeacher(ctx)}catch(e){status(ctx,readable(e))}},true));
 const rotation=el('section',undefined,'wf-panel'),r=data.rotation;rotation.append(el('h3','Teacher feedback rotation'),el('p',r.reviewed.length+' of '+data.students.length+' reviewed · Cycle '+r.cycle),button(r.queue.length?'View selected students':'Choose 3 random students',async()=>{try{ctx.data=await request(ctx,'choose');renderTeacher(ctx);status(ctx,ctx.data.rotation.queue.length?ctx.data.rotation.queue.length+' students selected.':'No eligible unreviewed student work yet.')}catch(e){status(ctx,readable(e))}},true));
 const list=el('div',undefined,'wf-list');
 const sorted=[...data.students].sort((a,b)=>Number(r.queue.includes(b.id))-Number(r.queue.includes(a.id))||a.label.localeCompare(b.label));
 for(const s of sorted){const details=el('details');details.open=r.queue.includes(s.id);details.append(el('summary',s.label+(r.queue.includes(s.id)?' · selected':r.reviewed.includes(s.id)?' · reviewed':'')+' ('+s.works.length+')'));
  details.append(button('Give feedback now',()=>teacherAnytime(ctx,s)));const recent=[...s.works].sort((a,b)=>b.submittedAt-a.submittedAt);for(const w of recent)details.append(button(w.title+' · '+WORK_TYPES[w.type],()=>teacherReview(ctx,s.id,w.id)));
  for(const w of (data.native||[]).filter(w=>w.studentId===s.id&&!recent.some(x=>x.key==='native:'+w.id))){details.append(button('Review original work: '+w.title,async()=>{try{const native=ctx.data.native;ctx.data={...await request(ctx,'import-native',{id:w.id,studentId:s.id}),native};renderTeacher(ctx);const imported=ctx.data.students.find(x=>x.id===s.id)?.works.find(x=>x.key==='native:'+w.id||w.kind==='captains-log'&&x.title===w.title);if(imported)await teacherReview(ctx,s.id,imported.id);else status(ctx,'Original work added. Select it to review.')}catch(e){status(ctx,readable(e))}}));}
  if(!recent.length&&!data.native?.some(w=>w.studentId===s.id))details.append(el('p','No feedback submissions yet.','wf-note'));list.append(details);
 }
 rotation.append(list);
 if(data.native?.length){const native=el('details');native.append(el('summary','Recent original Evidence Vault and Looksee work'));for(const w of data.native){const s=data.students.find(x=>x.id===w.studentId);if(!s)continue;native.append(button(s.label+' · '+w.title,async()=>{try{const previous=ctx.data.native;ctx.data=await request(ctx,'import-native',{id:w.id,studentId:w.studentId});ctx.data.native=previous;renderTeacher(ctx);status(ctx,'Original work added for private feedback.');}catch(e){status(ctx,readable(e))}}))}rotation.append(native);}
 const review=el('section',undefined,'wf-panel');review.append(el('h3','Review work'),el('p','Choose a student’s submission. You can give feedback to any student, even outside the random selection.'));
 ctx.review=review;const grid=el('div',undefined,'wf-grid'),left=el('div');left.append(settings,rotation);grid.append(left,review);host.append(grid);
}
async function launch(ctx,activity=null){
 if(!current(ctx))return;
 if(ctx.dialog?.open){if(activity&&ctx.role==='student'&&!ctx.preview)renderStudent(ctx,activity);return;}
 openDialog(ctx,ctx.role==='teacher'?'BOB’s Feedback Assistant':'My Feedback and BOB Help');
 if(ctx.preview){const practice=el('div');ctx.body.append(practice);mountFeedbackPractice(practice);return;}
 if(ctx.role==='student'){renderStudent(ctx,activity);await poll(ctx,true);if(ctx.dialog?.open&&ctx.inbox)renderMessages(ctx,ctx.data||{},ctx.inbox);return;}
 status(ctx,'Loading class feedback…');
 try{ctx.data=await request(ctx);if(ctx.dialog?.open){renderTeacher(ctx);status(ctx,'Choose work to review or select three students.')}}catch(e){status(ctx,readable(e))}
}
function mountLaunch(ctx,host){
 if(!host||host.querySelector(':scope > [data-work-feedback-launch]'))return;
 const b=button(ctx.role==='teacher'?'Feedback & grading':'My feedback',()=>{lastLaunch=b;void launch(ctx)});b.className='wf-launch';b.dataset.workFeedbackLaunch='';host.prepend(b);if(ctx.data)updateBadge(ctx,ctx.data);
}
function mountContext(ctx,host,activity,caption='BOB help & feedback'){
 if(!host||host.querySelector(':scope > [data-work-feedback-context]'))return;
 const b=button(caption,()=>{lastLaunch=b;void launch(ctx,activity)});b.className='wf-context';b.dataset.workFeedbackContext='';b.dataset.feedbackTitle=activity?.title||'';b.dataset.feedbackCaption=caption;host.append(b);
}
function scan(){
 const next=context(),k=key(next);
 if(k!==active?.key){
  if(active){active.controller.abort();close(active);clearInterval(active.timer)}
  document.querySelectorAll('[data-work-feedback-launch],[data-work-feedback-context]').forEach(x=>x.remove());active=null;board=null;
  if(next){active={...next,key:k,controller:new AbortController()};const ctx=active;if(!ctx.preview&&ctx.role==='student'){void poll(ctx,true);ctx.timer=setInterval(()=>{if(!document.hidden)void poll(ctx,true)},60000);}}
 }
 const ctx=active;if(!ctx)return;
 const tv=$('.tv-room[open]:not(.tv-detail) .tv-header');
 if(ctx.role==='teacher'){mountLaunch(ctx,$('.platform-teacher-overview')||demoHost());if(tv)mountLaunch(ctx,tv);return;}
 const home=$('.platform-student-home')||demoHost();mountLaunch(ctx,$('#hubBar')||$('.platform-student-header-tools')||home);
 if(ctx.preview)return;
 if(tv){const prompt=$('.tv-room[open] .tv-prompt h2')?.textContent||'Think & Vote';mountContext(ctx,tv,{id:'vote:'+prompt,title:prompt,type:'vote'},'BOB help & feedback');}
 document.querySelectorAll('[data-ask-activity]').forEach(host=>{if(host.hidden||host.closest('[hidden],[inert]'))return;try{const a=JSON.parse(host.dataset.askActivity);mountContext(ctx,host,{id:a.id,title:a.title,directions:a.directions,type:String(a.id).includes('write')?'writing':'activity'})}catch{}});
 const boardHost=$('[data-student-whiteboard]:not([hidden]) .platform-whiteboard-save-state');if(boardHost&&board)mountContext(ctx,boardHost,{...board,type:'organizer'},'BOB help / turn in organizer');
 const vault=$('[data-evidence-foundation]');if(vault)mountContext(ctx,vault,{id:'evidence-vault',type:'evidence',title:'Evidence Vault'});
 const look=$('.platform-student-finish');if(look)mountContext(ctx,look,{id:'looksee',type:'reflection',title:'Looksee reflection'});
}
document.addEventListener('click',e=>{const a=e.target.closest('[data-action="student-open-whiteboard"]');if(a&&a.dataset.assignmentId){board={assignmentId:a.dataset.assignmentId,id:a.dataset.assignmentId,title:a.dataset.assignmentTitle||a.textContent.trim()};document.querySelectorAll('.platform-whiteboard-save-state [data-work-feedback-context]').forEach(x=>x.remove())}},true);
function schedule(){if(scheduled)return;scheduled=true;queueMicrotask(()=>{scheduled=false;scan()})}
observer=new MutationObserver(schedule);observer.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden']});window.addEventListener('hashchange',schedule);window.addEventListener('thinkamigbob:feedback-source-saved',()=>{if(active?.role==='student')void poll(active,true)});scan();
