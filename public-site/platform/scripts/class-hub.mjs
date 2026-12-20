import {castles} from './shared-signin.mjs';
const castle='https://bobiscool.thinkamigbob.com';
let current;
export function mountHub(root,state,identity,leave){
 const student=root.querySelector('.platform-student-home student-bob-studio');
 if(!student||!state?.studentId){current?.dispose();return}
 const key=JSON.stringify([state.classId,state.studentId]);
 if(current?.key===key){current.refresh();return}
 current?.dispose();
 const view=document.createElement('div');
 view.innerHTML=`<style>
 #classCastle{position:fixed;inset:0;z-index:2147483600;width:100%;height:100%;border:0;background:#102f45}
 #hubBar{position:fixed;inset:0 0 auto;display:flex;align-items:center;gap:16px;padding:8px 14px;min-height:60px;background:#0d2846;color:#fff7d4;font:800 18px system-ui;border-bottom:3px solid #e8b64c;z-index:9999;box-sizing:border-box}
 #hubBar button{cursor:pointer;background:#ffdc74;color:#0c2846;font:800 16px system-ui;border-radius:24px;padding:10px 16px;border:0}
 #hubBar[hidden]{display:none!important}
 #classCastle[inert]{visibility:hidden;pointer-events:none}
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
 <iframe id="classCastle" title="Bobiscool class home" src="${castle}/?classroom=1"></iframe>`;
 const frame=view.querySelector('iframe'),bar=view.querySelector('#hubBar'),wait=view.querySelector('#hubWait');
 let active='',peer,ready=false,checking=false,previous='';
 const control=new AbortController(),{signal}=control;
 const send=data=>peer?.postMessage(data,castle);
 function tasks(){
  const items=new Map();
  for(const el of root.querySelectorAll('.platform-student-quest-map a[data-mission-stop]')){
   const id=el.dataset.missionStop,locked=el.dataset.promptLocked==='true';
   items.set(id,{label:locked?'Reflection':el.querySelector('strong').textContent,locked,target:root.querySelector(el.getAttribute('href'))});
  }
  items.set('lookbook',{label:'My Lookbook',target:root.querySelector('.platform-student-later')});
  const board=root.querySelector('[data-student-whiteboard-launch]:not([hidden])');
  if(board)items.set('board',{label:'Whiteboard',target:board});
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
  send({type:'hub:tasks',tasks:list});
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
  root.inert=home;bar.hidden=home;frame.inert=!home;
  wait.hidden=ready||!home;
  if(home){if(ready&&reset)frame.focus();return}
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
 root.addEventListener('click',e=>{
  if(e.target.closest('[data-action="start-due-captains-log"]'))show('captains-log');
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
 current={key,dispose,refresh(){update();show(active,false)}};
 document.body.append(view);show('');
}
