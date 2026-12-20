import {castles} from './shared-signin.mjs';
import {installHomeActivityDock} from './activity-player.mjs';
import {collectStudentHubTasks,resolveStudentHubTask,castleTaskList,focusStudentHubTool,installStudentHubMenu} from './student-hub-tools.mjs';
const castle='https://bobiscool.thinkamigbob.com';
let current;
export function openHubTask(id) { if (!current) return false; current.navigate(id); return true; }
export function mountHub(root,state,identity,leave,launchActivity){
 const student=root.querySelector('.platform-student-home student-bob-studio');
 if(!student||!state?.studentId){current?.dispose();return}
 const key=JSON.stringify([state.classId,state.studentId]);
 if(current?.key===key){current.refresh();return}
 current?.dispose();
 const view=document.createElement('div');
 view.innerHTML=`<style>
 #classCastleShell{position:fixed;inset:0;z-index:2147483600;display:flex;flex-direction:column;background:#102f45}
 #classCastleStage{position:relative;display:flex;flex:1;min-height:0;flex-direction:column}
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
 #hubWait{position:absolute;inset:0;z-index:2147483601;display:grid;place-content:center;text-align:center;background:#0d2846;color:#ffdf83;font:700 22px system-ui}
 #hubWait[hidden]{display:none}
 #hubWait button{background:#ffe28a;color:#0d2846;padding:14px;border:0;border-radius:24px;font:700 17px system-ui;cursor:pointer}
 @media(max-width:520px){#hubBar{font-size:15px;gap:8px}#hubBar button{font-size:14px;padding:10px}}
 </style>
 <div id="hubBar" hidden><button type="button">← Back to Bobiscool</button><span></span></div>
 <div id="classCastleShell"><div data-home-tools-mount></div><div data-home-activity-mount></div><div id="classCastleStage"><div id="hubWait"><p>Opening Bobiscool…</p><div hidden><button type="button">Try again</button> <button type="button">Sign out</button></div></div><iframe id="classCastle" title="Bobiscool class home" src="${castle}/?classroom=1"></iframe></div></div>`;
 const shell=view.querySelector('#classCastleShell');
 const dock=installHomeActivityDock({root,mount:view.querySelector('[data-home-activity-mount]'),launch:launchActivity});
 const frame=view.querySelector('iframe'),bar=view.querySelector('#hubBar'),wait=view.querySelector('#hubWait');
 let active='',activeTargets=[],peer,ready=false,checking=false,previous='';
 const control=new AbortController(),{signal}=control;
 const send=data=>peer?.postMessage(data,castle);
 function tasks(){return collectStudentHubTasks(root)}
 const menu=installStudentHubMenu({mount:view.querySelector('[data-home-tools-mount]'),getTasks:tasks,onOpen:navigate,onSignOut:()=>root.querySelector('[data-action="sign-out"]')?.click()});
 function update(){
  menu.refresh();
  if(!ready)return;
  const list=castleTaskList(tasks());
  if(JSON.stringify(list)===previous)return;
  previous=JSON.stringify(list);
  send({type:'hub:tasks',tasks:list});
 }
 function navigate(id){
  if(!leave())return;
  if(id==='more'){show('');menu.openMore();return}
  show(id);
 }
 function show(id,reset=true){
  const task=resolveStudentHubTask(tasks(),id);
  active=task?.id||'';activeTargets=task?(task.targets||[task.target]):[];
  const home=!active;
  const summary=root.querySelector('.platform-student-later>summary');
  if(summary&&summary.textContent!=='My Lookbook')summary.textContent='My Lookbook';
  document.documentElement.classList.toggle('in-castle',home);
  document.documentElement.classList.toggle('in-tool',!home);
  document.title=home?'Bobiscool · THINKamigBOB':task.label+' · Bobiscool';
  root.inert=home;bar.hidden=home;shell.inert=!home;
  wait.hidden=ready||!home;
  menu.show(home);dock.show(home);
  if(home){if(ready&&reset)frame.focus();return}
  bar.querySelector('span').textContent=task.label;
  focusStudentHubTool(root,task.targets||task.target,{
   hiddenClass:'hub-away',focusClass:'hub-focus',
   keepSelector:'dialog,[data-student-whiteboard],.platform-classroom-whiteboard,[data-student-captains-log-reminder],[data-student-captains-log-wrap-warning]'
  });
  if(reset){window.scrollTo(0,0);bar.querySelector('button').focus({preventScroll:true});if(!task.primary&&!task.targets)task.target.scrollIntoView({block:'start'})}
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
 bar.querySelector('button').onclick=()=>navigate('');
 root.addEventListener('click',e=>{
  if(e.target.closest('[data-action="start-due-captains-log"]'))navigate('captains-log');
  if(active&&e.target.closest('[data-student-calendar-activity-link][href="#student-todays-activities"]')){e.preventDefault();if(tasks().has('inventors-workshop'))navigate('inventors-workshop')}
 },{signal});
 window.addEventListener('message',e=>{
  if(e.origin!==castle||e.source!==frame.contentWindow)return;
  if(e.data?.type==='hub:ready'){
   peer=frame.contentWindow;castles.add(peer);ready=true;previous='';
   send({type:'thinkamigbob:ready'});update();wait.hidden=true;
   identity.studentBobNameOptions().then(r=>{
    const alias=r.ok&&r.value.profile?.bobName;
    if(!signal.aborted&&typeof alias==='string'&&alias.trim())send({type:'thinkamigbob:profile',bobName:alias.trim().slice(0,40)});
   }).catch(()=>{});
   window.dispatchEvent(new Event('bob-castle-connected'));
  }
  if(!ready||e.data?.type!=='hub:open')return;
  const id=e.data.task;
  if(id==='exit'){root.querySelector('[data-action="sign-out"]')?.click();return}
  if(id==='more'||tasks().has(id))navigate(id);
 },{signal});
 const observer=new MutationObserver(()=>{
  update();
  if(active){
   const current=resolveStudentHubTask(tasks(),active);
   const targets=current?(current.targets||[current.target]):[];
   if(current?.id!==active||targets.length!==activeTargets.length||targets.some((target,i)=>target!==activeTargets[i]))show(active,false);
  }
 });
 observer.observe(root,{subtree:true,childList:true,attributeFilter:['hidden','data-prompt-locked','aria-disabled']});
 const poll=setInterval(verify,60000);
 window.addEventListener('focus',verify,{signal});
 document.addEventListener('visibilitychange',verify,{signal});
 function dispose(){
  clearInterval(poll);clearTimeout(delayed);observer.disconnect();control.abort();
  castles.delete(peer);dock.dispose();menu.dispose();root.inert=false;view.remove();current=null;
  document.documentElement.classList.remove('in-castle','in-tool');
 }
 current={key,dispose,navigate,refresh(){update();dock.refresh();show(active,false)}};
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
 const dock=installHomeActivityDock({root:dashboard,mount:toolbar,launch:launchActivity});
 const entry=page.querySelector('[data-demo-student-entry]');
 const control=new AbortController(), {signal}=control;
 let ready=false,home=true,failed=false,timeout;
 const send=data=>previewFrame.contentWindow?.postMessage(data,castle);
 const lookbookSummary=dashboard.querySelector('.platform-student-later>summary');
 if(lookbookSummary)lookbookSummary.textContent='My Lookbook';
 const tasks=()=>collectStudentHubTasks(dashboard);
 const menu=installStudentHubMenu({mount:fallback,getTasks:tasks,onOpen:showTool});
 function resetTool(){
  page.documentElement.removeAttribute('data-preview-tool');
  dashboard.querySelectorAll('.preview-tool-hidden,.preview-tool-focus').forEach(el=>el.classList.remove('preview-tool-hidden','preview-tool-focus'));
 }
 function showHome(){
  if(!isActive())return;
  home=true;dock.show(true);resetTool();
  entry.hidden=true;dashboard.hidden=false;demoFrame.hidden=true;
  previewFrame.hidden=!supportsSafeFrame;
  status.textContent=ready?'Sample Student · Practice only':!supportsSafeFrame?'Interactive castle preview is unavailable in this browser. Practice the tools below.':previewDeployment?'The preview deployment cannot connect to the live castle. Practice the student tools below.':failed?'The castle has not connected. You can still practice the student tools below.':'Opening Bobiscool…';
  fallback.hidden=false;menu.show(true);menu.refresh();
 }
 function showTool(id){
  if(!isActive())return;
  if(id==='more'){showHome();menu.openMore();return}
  const task=resolveStudentHubTask(tasks(),id);
  if(!task)return;
  home=false;dock.show(false);resetTool();entry.hidden=true;dashboard.hidden=false;
  demoFrame.hidden=false;previewFrame.hidden=true;
  page.documentElement.setAttribute('data-preview-tool','');
  focusStudentHubTool(dashboard,task.targets||task.target,{
   hiddenClass:'preview-tool-hidden',focusClass:'preview-tool-focus',
   keepSelector:'dialog,[data-student-captains-log-reminder],[data-student-captains-log-wrap-warning]'
  });
  status.textContent=task.label+' · Practice only';
  fallback.hidden=true;menu.show(false);
  demoFrame.contentWindow.scrollTo(0,0);
  if(!task.primary&&!task.targets)task.target.scrollIntoView({block:'start'});
 }
 function showEntry(){
  if(!isActive())return;
  home=false;dock.show(false);resetTool();previewFrame.hidden=true;demoFrame.hidden=false;
  page.querySelector('[data-action="demo-first-sign-in"]').click();
  status.textContent='Practice sign-in · Sample Student only';
  fallback.hidden=true;
 }
 const supportsSafeFrame='credentialless' in previewFrame;
 const previewDeployment=location.origin!=='https://thinkamigbob-platform.pages.dev';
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
  if(event.target.closest('[data-student-calendar-activity-link]')){event.preventDefault();showTool('inventors-workshop')}
  if(action==='open-student-calendar-day'){
   const button=event.target.closest('button[data-action]');
   const detail=button.closest('.platform-student-calendar')?.querySelector('[data-student-calendar-detail]');
   if(detail){
    const {calendarToday,calendarWork,calendarDate,calendarActivity}=button.dataset;
    const symbol=calendarToday==='true'?'TODAY':calendarWork==='true'?'SAVED':'—';
    detail.querySelector('strong').textContent=symbol+' '+calendarDate;
    detail.querySelector('span').textContent=calendarWork==='true'?'Main activity: '+calendarActivity:'No saved work';
    detail.querySelector('[data-student-calendar-activity-link]').hidden=calendarWork!=='true'||!tasks().has('inventors-workshop');
    button.closest('.platform-student-calendar-days')?.querySelectorAll('.is-selected').forEach(day=>day.classList.remove('is-selected'));
    button.classList.add('is-selected');
   }
  }
 },{signal});
 // Practice-only styles; do not persist changes to any student record.
 const nameplate=dashboard.querySelector('[data-student-nameplate]');
 if(nameplate){
  nameplate.querySelector('.platform-student-nameplate-customizer > p').textContent='Practice changes stay in this preview.';
  nameplate.addEventListener('change',event=>{
   const control=event.target;
   const key=control.dataset.studentNameplateControl;
   const values=key==='font'?['slab','classic','cursive','playful']:key==='background'?['cream','brass','blue','green','parchment']:null;
   if(values?.includes(control.value)){
    const prefix='platform-student-nameplate-'+(key==='font'?'font-':'bg-');
    nameplate.classList.remove(...values.map(value=>prefix+value));
    nameplate.classList.add(prefix+control.value);
   }else if(key==='color'&&/^#[0-9a-f]{6}$/i.test(control.value)){
    nameplate.style.setProperty('--student-name-color',control.value);
   }
  },{signal});
 }
 window.addEventListener('message',event=>{
  if(!isActive()||event.origin!==castle||event.source!==previewFrame.contentWindow)return;
  const data=event.data;
  if(data?.type==='hub:ready'){
   ready=true;clearTimeout(timeout);
   send({type:'thinkamigbob:ready'});
   send({type:'thinkamigbob:profile',bobName:'Sample Bob'});
   send({type:'hub:tasks',tasks:castleTaskList(tasks())});
   if(home){fallback.hidden=false;status.textContent='Sample Student · Practice only'}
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
  control.abort();observe.disconnect();clearTimeout(timeout);dock.dispose();menu.dispose();
  previewFrame.hidden=true;previewFrame.removeAttribute('src');
  toolbar.hidden=true;fallback.replaceChildren();resetTool();
 };
 return Object.assign(dispose,{showTool});
}
