import {notebookCaptures} from './notebook-captures.mjs';
import {classPlan} from './class-plan.mjs';
import {showNotebook} from './notebook-looksee.mjs';
import {castles} from './shared-signin.mjs';
const castle='https://bobiscool.thinkamigbob.com';
let current;
export function openHubTask(id) { if (!current) return false; current.show(id); return true; }
export function mountHub(root,state,identity,leave,launchActivity,notebook){
 const student=root.querySelector('.platform-student-home student-bob-studio');
 if(!student||!state?.studentId){current?.dispose();return}
 const key=JSON.stringify([state.classId,state.studentId]);
 if(current?.key===key){current.refresh();return}
 current?.dispose();
 const view=document.createElement('div');
 view.innerHTML=`<style>
 #classCastleShell{position:fixed;inset:0;z-index:2147483600;display:flex;flex-direction:column;background:#102f45}
 #classCastle{display:block;flex:1;min-height:0;width:100%;border:0;background:#102f45}
 #hubBar{position:fixed;inset:0 0 auto;display:flex;align-items:center;gap:16px;padding:8px 14px;min-height:60px;background:#0d2846;color:#fff7d4;font:800 18px system-ui;border-bottom:3px solid #e8b64c;z-index:9999;box-sizing:border-box}
 #hubBar button{cursor:pointer;background:#ffdc74;color:#0c2846;font:800 16px system-ui;border-radius:24px;padding:10px 16px;border:0}
 #hubBar[hidden]{display:none!important}
 #classCastleShell[inert]{visibility:hidden;pointer-events:none}
 html.in-castle{overflow:hidden}
 html.in-castle #platform-root{visibility:hidden}
 html.in-tool{scroll-padding-top:82px}
 html.in-tool #platform-root{padding-top:74px}
 html.in-tool :is(.platform-page-heading,.platform-header,.platform-student-quest-map,.platform-student-trail-arrow,.platform-footer){display:none!important}
 html.in-tool .platform-student-home>.hub-away{display:none!important}
 html.in-tool .platform-student-home>.hub-focus{width:100%!important;max-width:1080px!important;margin:0 auto!important;grid-column:1/-1!important}
 #hubWait{position:fixed;inset:0;z-index:2147483601;display:grid;place-content:center;text-align:center;background:#0d2846;color:#ffdf83;font:700 22px system-ui}
 #hubWait[hidden]{display:none}
 #hubWait button{background:#ffe28a;color:#0d2846;padding:14px;border:0;border-radius:24px;font:700 17px system-ui;cursor:pointer}
 @media(max-width:520px){#hubBar{font-size:15px;gap:8px}#hubBar button{font-size:14px;padding:10px}}
 </style><div id="hubWait"><p>Opening Bobiscool…</p><div hidden><button type="button">Try again</button> <button type="button">Sign out</button></div></div>
 <div id="hubBar" hidden><button type="button">← Back to Bobiscool</button><span></span></div>
 <div id="classCastleShell"><iframe id="classCastle" title="Bobiscool class home" src="${castle}/?classroom=1"></iframe></div>`;
 const shell=view.querySelector('#classCastleShell');
 const frame=view.querySelector('iframe'),bar=view.querySelector('#hubBar'),wait=view.querySelector('#hubWait');
 let active='',peer,ready=false,checking=false,previous='';
 const control=new AbortController(),{signal}=control;
 const send=data=>peer?.postMessage(data,castle);
 const plan=classPlan(root,send,show,signal,key);
 function tasks(){
  const items=new Map();
  for(const el of root.querySelectorAll('.platform-student-quest-map a[data-mission-stop]')){
   const id=el.dataset.missionStop,locked=el.dataset.promptLocked==='true';
   items.set(id,{label:locked?'Reflection':el.querySelector('strong').textContent,locked,target:root.querySelector(el.getAttribute('href'))});
  }
  items.set('lookbook',{label:'My Lookbook',target:root.querySelector('.platform-student-later')});
  const backup=root.querySelector('[data-student-backup]');
  if(backup)items.set('backup',{label:'Backup activity',target:backup});
  items.set('more',{label:'More tools'});
  return items;
 }
 function update(){
  if(!ready)return;
  const list=[...tasks()].map(([id,t])=>({id,locked:!!t.locked}));
  if(JSON.stringify(list)===previous)return;
  previous=JSON.stringify(list);
  send({type:'hub:tasks',tasks:list,sketch:!!notebook,captures:!!notebook?.captures});
 }
 function lookseeForm(){
  return active==='captains-log'&&notebook?.current(key)&&tasks().has(active)&&root.querySelector('form[data-form="weekly-reflection"]');
 }
 function show(id,reset=true){
  const task=tasks().get(id);
  active=task?id:'';
  const home=!active;
  const summary=root.querySelector('.platform-student-later>summary');
  if(summary)summary.textContent='My Lookbook';
  document.documentElement.classList.toggle('in-castle',home);
  document.documentElement.classList.toggle('in-tool',!home);
  document.title=home?'Bobiscool · THINKamigBOB':task.label+' · Bobiscool';
  root.inert=home;bar.hidden=home;shell.inert=!home;
  wait.hidden=ready||!home;
  if(home){plan.visit(active);if(ready&&reset)frame.focus();return}
  bar.querySelector('span').textContent=task.label;
  const target=task.target;
  if(target?.tagName==='DETAILS')target.open=true;
  for(const node of root.querySelectorAll('.platform-student-home > *')){
   const focus=target ? node.contains(target) : node.matches(
    '[data-student-bob-name],[data-student-recovery-setup],.platform-student-header-tools,[data-skill-passport]'
   );
   const keep=node.matches('dialog,[data-student-whiteboard],.platform-classroom-whiteboard,[data-student-captains-log-reminder],[data-student-captains-log-wrap-warning]');
   node.classList.toggle('hub-away',!focus&&!keep);
   node.classList.toggle('hub-focus',focus);
  }
  plan.visit(active);
  const form=lookseeForm();
  if(form){
   if(!form.querySelector('[data-notebook]'))showNotebook(form,[],signal);
   if(ready)send({type:'hub:request-notes'});
  }
  if(reset){window.scrollTo(0,0);bar.querySelector('button').focus({preventScroll:true})}
 }
 async function verify(){
  if(checking||document.hidden)return;
  checking=true;
  try{
   const auth=await identity.session();
   if(signal.aborted)return;
   if(!auth.ok&&auth.status!==401)return;
   if(!auth.ok||auth.value.teacher||auth.value.student?.id!==state.studentId||auth.value.student?.classId!==state.classId){
    dispose();location.replace(location.pathname+'?check=1#/student/entry');return;
   }
  }finally{checking=false}
 }
 const delayed=setTimeout(()=>{if(!ready){wait.querySelector('p').textContent='The castle is taking a while.';wait.querySelector('div').hidden=false}},6500);
 wait.querySelector('button').onclick=()=>location.reload();
 wait.querySelector('button:last-child').onclick=()=>root.querySelector('[data-action="sign-out"]')?.click();
 bar.querySelector('button').onclick=()=>{if(!leave())return;show('')};
 root.addEventListener('bob-toolbox-open',event=>{
   event.preventDefault();
   const id=event.detail;
   if(!['captains-log','inventors-workshop','mission-briefing','evidence-vault'].includes(id))return;
   const task=tasks().get(id);
   if(task&&!task.locked)show(id);
 },{signal});
 root.addEventListener('click',e=>{
  if(e.target.closest('[data-action="start-due-captains-log"]'))show('captains-log');
 },{signal});
 window.addEventListener('message',e=>{
  if(e.origin!==castle||e.source!==frame.contentWindow)return;
  if(e.data?.type==='hub:ready'){
   peer=frame.contentWindow;castles.add(peer);ready=true;previous='';
   send({type:'thinkamigbob:ready'});update();plan.start();wait.hidden=true;
   identity.studentBobNameOptions().then(r=>{
    const alias=r.ok&&r.value.profile?.bobName;
    if(!signal.aborted&&typeof alias==='string'&&alias.trim())send({type:'thinkamigbob:profile',bobName:alias.trim().slice(0,40)});
   }).catch(()=>{});
   window.dispatchEvent(new Event('bob-castle-connected'));
  }
  if(ready&&!active&&e.data?.type==='hub:plan-open'&&tasks().has('inventors-workshop')&&!tasks().get('inventors-workshop').locked)plan.open(e.data);
  if(ready&&!active&&e.data?.type==='hub:captures'&&notebook?.current(key)&&tasks().has('evidence-vault')&&!tasks().get('evidence-vault').locked){
   notebookCaptures(notebook.captures,signal);return;
  }
  if(ready&&e.data?.type==='hub:notes'){
   const form=lookseeForm();
   if(form&&Array.isArray(e.data.rows))showNotebook(form,e.data.rows,signal);
   return
  }
  if(ready&&e.data?.type==='hub:sketch'){
   const file=e.data.file, task=tasks().get('evidence-vault');
   const ok=!!(task&&!task.locked&&notebook?.current(key)&&file instanceof File&&
    file.type==='image/png'&&file.size>0&&file.size<8000000&&notebook.stage(file));
   if(ok)show('evidence-vault');
   send({type:'hub:sketch-result',ok});return
  }
  if(!ready||e.data?.type!=='hub:open')return;
  const id=e.data.task;
  if(id==='exit'){root.querySelector('[data-action="sign-out"]')?.click();return}
  if(tasks().has(id))show(id);
 },{signal});
 const observer=new MutationObserver(update);
 observer.observe(root,{subtree:true,attributeFilter:['hidden','data-prompt-locked']});
 const poll=setInterval(verify,60000);
 window.addEventListener('focus',verify,{signal});
 document.addEventListener('visibilitychange',verify,{signal});
 function dispose(){
  clearInterval(poll);clearTimeout(delayed);observer.disconnect();control.abort();
  castles.delete(peer);root.inert=false;view.remove();current=null;
  document.documentElement.classList.remove('in-castle','in-tool');
 }
 current={key,dispose,show,refresh(){update();show(active,false)}};
 document.body.append(view);show('');
}

// This bridge is deliberately separate from mountHub. A preview has no identity
// client, never enters the live castles set, and never sends a real session.
export function mountStudentCastlePreview(dialog, demoFrame, page, isActive, launchActivity) {
 const previewFrame=dialog.querySelector('[data-preview-castle]');
 const toolbar=dialog.querySelector('[data-preview-castle-toolbar]');
 const status=toolbar.querySelector('[data-castle-status]');
 const fallback=toolbar.querySelector('[data-castle-fallback]');
 const dashboard=page.querySelector('[data-demo-student-dashboard]');
 const entry=page.querySelector('[data-demo-student-entry]');
 const control=new AbortController(), {signal}=control;
 let ready=false,home=true,failed=false,timeout;
 const send=data=>previewFrame.contentWindow?.postMessage(data,castle);
 const plan=classPlan(dashboard,()=>{},id=>id==='home'?showHome():showTool(id),signal);
 const tasks=new Map();
 for(const el of dashboard.querySelectorAll('.platform-student-quest-map a[data-mission-stop]')){
  const id=el.dataset.missionStop;
  const target=page.getElementById(el.getAttribute('href').split('#').at(-1));
  if(target)tasks.set(id,{label:el.querySelector('strong').textContent,locked:el.dataset.promptLocked==='true',target});
 }
 const lookbook=dashboard.querySelector('.platform-student-later');
 if(lookbook){lookbook.querySelector('summary').textContent='My Lookbook';tasks.set('lookbook',{label:'My Lookbook',target:lookbook})}
 const backup=dashboard.querySelector('[data-student-backup]');
 if(backup)tasks.set('backup',{label:'Backup activity',target:backup});
 tasks.set('more',{label:'More tools'});
 const taskList=[...tasks].map(([id,task])=>({id,locked:!!task.locked}));
 function resetTool(){
  plan.visit('');
  page.documentElement.removeAttribute('data-preview-tool');
  dashboard.querySelectorAll('.preview-tool-hidden,.preview-tool-focus').forEach(el=>el.classList.remove('preview-tool-hidden','preview-tool-focus'));
 }
 function showHome(){
  if(!isActive())return;
  home=true;resetTool();
  entry.hidden=true;dashboard.hidden=false;demoFrame.hidden=true;
  previewFrame.hidden=!supportsSafeFrame;
  status.textContent=ready?'Sample Student · Practice only':!supportsSafeFrame?'Interactive castle preview is unavailable in this browser. Practice the tools below.':previewDeployment?'The preview deployment cannot connect to the live castle. Practice the student tools below.':failed?'The castle has not connected. You can still practice the student tools below.':'Opening Bobiscool…';
  fallback.hidden=ready||(!failed&&supportsSafeFrame&&!previewDeployment);
 }
 function showTool(id){
  if(!isActive()||!tasks.has(id))return;
  const task=tasks.get(id);
  home=false;resetTool();entry.hidden=true;dashboard.hidden=false;
  demoFrame.hidden=false;previewFrame.hidden=true;
  page.documentElement.setAttribute('data-preview-tool','');
  for(const node of dashboard.querySelectorAll('.platform-student-home > *')){
   const focus=task.target?node.contains(task.target):node.matches('[data-student-bob-name],[data-student-recovery-setup],.platform-student-header-tools,[data-skill-passport]');
   if(!node.matches('dialog,[data-student-captains-log-reminder],[data-student-captains-log-wrap-warning]'))
    node.classList.toggle('preview-tool-hidden',!focus);
   node.classList.toggle('preview-tool-focus',focus);
  }
  if(task.target?.tagName==='DETAILS')task.target.open=true;
  status.textContent=task.label+' · Practice only';
  fallback.hidden=true;
  demoFrame.contentWindow.scrollTo(0,0);
  plan.visit(id);
 }
 function showEntry(){
  if(!isActive())return;
  home=false;resetTool();previewFrame.hidden=true;demoFrame.hidden=false;
  page.querySelector('[data-action="demo-first-sign-in"]').click();
  status.textContent='Practice sign-in · Sample Student only';
  fallback.hidden=true;
 }
 const supportsSafeFrame='credentialless' in previewFrame;
 const previewDeployment=location.origin!=='https://thinkamigbob-platform.pages.dev';
 fallback.replaceChildren(...[...tasks].map(([id,task])=>{
  const button=document.createElement('button');
  button.type='button';button.className='platform-button platform-button-secondary';
  button.textContent=task.label;
  button.addEventListener('click',()=>showTool(id),{signal});
  return button;
 }));
 const observe=new MutationObserver(()=>{
  if(entry.hidden&&!dashboard.hidden&&!home&&!page.documentElement.hasAttribute('data-preview-tool'))showHome();
 });
 observe.observe(entry,{attributes:true,attributeFilter:['hidden']});
 toolbar.querySelector('[data-castle-home]').addEventListener('click',showHome,{signal});
 toolbar.querySelector('[data-castle-practice]').addEventListener('click',showEntry,{signal});
 page.addEventListener('click',event=>{
  const action=event.target.closest('button[data-action]')?.dataset.action;
  if(action==='demo-return-dashboard')showHome();
  if(action==='start-due-captains-log')showTool('captains-log');
 },{signal});
 window.addEventListener('message',event=>{
  if(!isActive()||event.origin!==castle||event.source!==previewFrame.contentWindow)return;
  const data=event.data;
  if(data?.type==='hub:ready'){
   ready=true;clearTimeout(timeout);
   send({type:'thinkamigbob:ready'});
   send({type:'thinkamigbob:profile',bobName:'Sample Bob'});
   send({type:'hub:tasks',tasks:taskList});
   if(home){fallback.hidden=true;status.textContent='Sample Student · Practice only'}
  }else if(ready&&home&&data?.type==='hub:open'){
   if(data.task==='exit')showEntry();
   else if(typeof data.task==='string')showTool(data.task);
  }else if(ready&&data?.kind==='bob-note'){
   // No real messaging, student identifiers or teacher credentials are used.
   send({kind:'bob-result',key:data.key,result:{error:'Messages are disabled in this practice preview.'}});
  }else if(ready&&data?.type==='thinkamigbob:save'){
   send({type:'thinkamigbob:saveResult',request:data.request,message:'Outfit saving is disabled in this practice preview.'});
  }
 },{signal});
 toolbar.hidden=false;
 showHome();
 if(supportsSafeFrame){
  previewFrame.src=castle+'/?classroom=1';
  timeout=setTimeout(()=>{
   failed=!ready;
   if(failed&&home&&isActive()&&!previewDeployment){
    status.textContent='The castle has not connected. You can still practice the student tools below.';
    fallback.hidden=false;
   }
  },6500);
 }
 const dispose=()=>{
  control.abort();observe.disconnect();clearTimeout(timeout);
  previewFrame.hidden=true;previewFrame.removeAttribute('src');
  toolbar.hidden=true;fallback.replaceChildren();resetTool();
 };
 return Object.assign(dispose,{showTool});
}
