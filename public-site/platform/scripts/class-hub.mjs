import {installNativeBobiscool} from './native-bobiscool.mjs';
import {installHomeActivityDock} from './activity-player.mjs';
import {collectStudentHubTasks,resolveStudentHubTask,focusStudentHubTool,installStudentHubMenu} from './student-hub-tools.mjs';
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
 #classCastleStage{position:relative;flex:1;min-height:0;overflow:auto;overscroll-behavior:contain;background:#091e38}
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
 @media(max-width:520px){#hubBar{font-size:15px;gap:8px}#hubBar button{font-size:14px;padding:10px}}
 </style>
 <div id="hubBar" hidden><button type="button">← Back to Bobiscool</button><span></span></div>
 <div id="classCastleShell"><div id="classCastleStage"></div></div>`;
 const shell=view.querySelector('#classCastleShell'),bar=view.querySelector('#hubBar');
 const control=new AbortController(),{signal}=control;
 let active='',activeTargets=[],checking=false;
 const signOut=()=>root.querySelector('[data-action="sign-out"]')?.click();
 const native=installNativeBobiscool({
  mount:view.querySelector('#classCastleStage'),state,getStudio:()=>root.querySelector('student-bob-studio'),
  onSettings:()=>navigate('my-bob'),onSignOut:signOut
 });
 const dock=installHomeActivityDock({root,mount:native.websiteTools,launch:launchActivity});
 function tasks(){return collectStudentHubTasks(root)}
 const menu=installStudentHubMenu({mount:native.classTools,getTasks:tasks,onOpen:navigate});
 function update(){menu.refresh();native.refresh()}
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
  native.show(home);menu.show(home);dock.show(home);
  if(home){if(reset){shell.querySelector('#classCastleStage').scrollTop=0;native.focus()}return}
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
 bar.querySelector('button').onclick=()=>navigate('');
 root.addEventListener('click',e=>{
  if(e.target.closest('[data-action="start-due-captains-log"]'))navigate('captains-log');
  if(active&&e.target.closest('[data-student-calendar-activity-link][href="#student-todays-activities"]')){e.preventDefault();if(tasks().has('inventors-workshop'))navigate('inventors-workshop')}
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
  clearInterval(poll);observer.disconnect();control.abort();
  dock.dispose();menu.dispose();native.dispose();root.inert=false;view.remove();current=null;
  document.documentElement.classList.remove('in-castle','in-tool');
 }
 current={key,dispose,navigate,refresh(){update();dock.refresh();show(active,false)}};
 document.body.append(view);show('');
}

// The practice home uses the actual native visual shell with fictional state.
// It never receives a live identity or sends practice messages to the API.
export function mountStudentCastlePreview(dialog, demoFrame, page, isActive, launchActivity) {
 const nativeMount=dialog.querySelector('[data-preview-native-bobiscool]');
 const toolbar=dialog.querySelector('[data-preview-castle-toolbar]');
 const status=toolbar.querySelector('[data-castle-status]');
 const fallback=toolbar.querySelector('[data-castle-fallback]');
 const dashboard=page.querySelector('[data-demo-student-dashboard]');

 const entry=page.querySelector('[data-demo-student-entry]');
 const control=new AbortController(), {signal}=control;
 let home=true;
 const lookbookSummary=dashboard.querySelector('.platform-student-later>summary');
 if(lookbookSummary)lookbookSummary.textContent='My Lookbook';
 const tasks=()=>collectStudentHubTasks(dashboard);
 const native=installNativeBobiscool({mount:nativeMount,practice:true,onSettings:()=>showTool('my-bob'),onSignOut:showEntry});
 const dock=installHomeActivityDock({root:dashboard,mount:native.websiteTools,launch:launchActivity});
 const menu=installStudentHubMenu({mount:native.classTools,getTasks:tasks,onOpen:showTool});
 function resetTool(){
  page.documentElement.removeAttribute('data-preview-tool');
  dashboard.querySelectorAll('.preview-tool-hidden,.preview-tool-focus').forEach(el=>el.classList.remove('preview-tool-hidden','preview-tool-focus'));
 }
 function showHome(){
  if(!isActive())return;
  home=true;dock.show(true);resetTool();
  entry.hidden=true;dashboard.hidden=false;demoFrame.hidden=true;
  nativeMount.hidden=false;native.show(true);status.textContent='Sample Student · Practice only';
  fallback.hidden=true;menu.show(true);menu.refresh();nativeMount.scrollTop=0;
 }
 function showTool(id){
  if(!isActive())return;
  if(id==='more'){showHome();menu.openMore();return}
  const task=resolveStudentHubTask(tasks(),id);
  if(!task)return;
  home=false;dock.show(false);resetTool();entry.hidden=true;dashboard.hidden=false;
  demoFrame.hidden=false;nativeMount.hidden=true;native.show(false);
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
  home=false;dock.show(false);resetTool();nativeMount.hidden=true;native.show(false);demoFrame.hidden=false;
  page.querySelector('[data-action="demo-first-sign-in"]').click();
  status.textContent='Practice sign-in · Sample Student only';
  fallback.hidden=true;
 }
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
 toolbar.hidden=false;
 showHome();
 const dispose=()=>{
  control.abort();observe.disconnect();dock.dispose();menu.dispose();native.dispose();
  nativeMount.hidden=true;
  toolbar.hidden=true;fallback.replaceChildren();resetTool();
 };
 return Object.assign(dispose,{showTool});
}
