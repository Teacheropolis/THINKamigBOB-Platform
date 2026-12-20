import { castles } from './shared-signin.mjs';
const castle='https://bobiscool.thinkamigbob.com';
function forward(look, ticket){
 for(const tab of castles)if(!tab.closed)tab.postMessage({type:'thinkamigbob:outfit',look,ticket},castle);
}
const initial={grade:3,gear:[],body:'Original',trim:'Original',glitter:'Off',mood:-1,attitude:1,paused:false};
const base=new URL('../bob-studio/index.html',location.href).href;
const studioOrigin=new URL(base).origin;
class BobStudio extends HTMLElement{
 disconnectedCallback(){this.abort?.abort();this.currentLook=null;window.dispatchEvent(new Event('bob-native-look-changed'))}
 connectedCallback(){
  const controller=this.abort=new AbortController(),{signal}=controller;
  const viewer=encodeURIComponent(JSON.stringify([this.dataset.room,this.dataset.student]));
  const headers={'X-Bob-Viewer':viewer,'Content-Type':'application/json'};
  this.style.display='block';
  this.innerHTML=`<div style="display:flex;align-items:center;justify-content:center;gap:18px;padding:10px;background:#102f45;color:white;border-radius:16px;margin:12px auto">
   <iframe title="My Bob" hidden style="width:108px;height:112px;border:0;pointer-events:none" tabindex="-1"></iframe>
   <div><button type="button" disabled style="background:#ffd062;color:#102f45;padding:10px 17px;border-radius:12px;font-weight:bold">Customize Bob</button>
   <div role="status" style="font-size:14px;margin-top:4px">Finding your Bob…</div></div>
   </div><dialog style="width:min(1080px,96vw);max-width:96vw;border:2px solid gold;background:#091c36;border-radius:16px;padding:0" aria-label="Bob Studio">
   <button type="button" style="float:right;color:white;background:#183659;margin:4px 12px;padding:6px 12px">Close</button>
   <iframe title="Customize Bob" style="display:block;width:100%;height:80dvh;border:0"></iframe></dialog>`;
  const [badge,editor]=this.querySelectorAll('iframe'),[open,close]=this.querySelectorAll('button');
  const note=this.querySelector('[role=status]'),dialog=this.querySelector('dialog');
  let current,ticket,busy=false;
  const post=(frame,data)=>frame.contentWindow?.postMessage(data,studioOrigin);
  function update(){
   if(!badge.hasAttribute('src'))badge.src=base+'?badge';
   badge.hidden=false;
   post(badge,{type:'look',look:current.look});
   ticket=crypto.randomUUID();
   forward(current.look,ticket);
   this.currentLook=current.look;window.dispatchEvent(new Event('bob-native-look-changed'));
  }
  window.addEventListener('bob-castle-connected',()=>{if(current)forward(current.look,ticket)},{signal});
  async function load(){
   open.disabled=true;
   try{
    const r=await fetch('/api/bob-studio',{headers,signal,cache:'no-store'});
    if(!r.ok)throw Error();
    const result=await r.json();
    if(signal.aborted)return;
    current={look:result.look||{...initial,grade:result.grade,attitude:result.grade-2},rev:result.rev};
    update();open.textContent='Customize Bob';note.textContent=result.rev?'My Bob':'Choose a look for Bob.';
   }catch{
    current=null;this.currentLook=null;window.dispatchEvent(new Event('bob-native-look-changed'));badge.hidden=true;forward(null);dialog.close();
    open.textContent='Try again';note.textContent='Bob couldn’t load. Check your sign-in.';
   }finally{open.disabled=false}
  }
  open.onclick=()=>{if(busy)return;if(!current)return load();editor.src=base;dialog.showModal()};
  let ready=false;
  function finish(){
   if(!busy)dialog.close();
  }
  close.onclick=finish;
  dialog.oncancel=e=>{e.preventDefault();finish()};
  dialog.onclose=()=>{ready=false;editor.removeAttribute('src')};
  window.addEventListener('pointermove',e=>{
   if(!current||dialog.open||current.look.paused)return;
   const r=badge.getBoundingClientRect();
   post(badge,{type:'aim',clientX:e.clientX-r.left,clientY:e.clientY-r.top});
  },{signal});
  window.addEventListener('message',async e=>{
   const remote=e.origin===castle && castles.has(e.source) && e.data?.type==='thinkamigbob:save';
   if(!current)return;
   const fail=message=>{
    if(remote)e.source.postMessage({type:'thinkamigbob:saveResult',request:e.data.request,message},castle);
    else post(editor,{type:'error',message});
   };
   if(remote){
    if(!ticket||ticket!==e.data.ticket)return fail('Bob changed. Close and reopen Bob Studio.');
    if(busy||dialog.open)return fail('Finish editing on your dashboard first.');
   }else{
    if(e.origin!==studioOrigin)return;
    const frame=e.source===badge.contentWindow?badge:e.source===editor.contentWindow?editor:null;
    if(!frame)return;
    if(e.data?.type==='ready'){
     if(frame===editor)ready=true;
     post(frame,{type:'look',look:current.look,autosave:true});
    }
    if(frame===editor&&!busy&&e.data?.type==='close')return dialog.close();
    if(frame!==editor||!dialog.open||busy||e.data?.type!=='save')return;
   }
   busy=true;
   try{
    const look=e.data.look;
    const r=await fetch('/api/bob-studio',{method:'PUT',headers,signal:AbortSignal.any([signal,AbortSignal.timeout(10000)]),body:JSON.stringify({look,rev:current.rev})});
    if(signal.aborted)return;
    if([401,403,409].includes(r.status)){
     fail(r.status===409?"Bob changed. Close and reopen Bob Studio.":"Please sign in again.");dialog.close();await load();note.textContent=r.status===409?'Bob changed in another tab. Reopen to edit.':'Please sign in again.';return;
    }
    if(!r.ok)throw Error();
    const {rev}=await r.json();
    if(signal.aborted)return;
    current={look,rev};update();
    if(remote)e.source.postMessage({type:'thinkamigbob:saveResult',request:e.data.request},castle);
    else if(e.data.automatic)post(editor,{type:'saved'});
    else dialog.close();
    note.textContent='Your Bob is saved!';
   }catch{fail('Couldn’t save. Try again.')}
   finally{busy=close.disabled=false}
  },{signal});
  load();
 }
}
customElements.define('student-bob-studio',BobStudio);

class BobGrades extends HTMLElement {
 async connectedCallback(){
  const url='/api/bob-studio?classId='+encodeURIComponent(this.dataset.room);
  this.textContent='Loading Bob Studio grades…';
  try{
   const result=await fetch(url,{cache:'no-store'});
   if(!result.ok)throw Error();
   const data=await result.json();
   if(!this.isConnected)return;
   const overrides=new Map(data.overrides);
   this.innerHTML='<details style="padding:14px 0"><summary style="font-weight:bold;cursor:pointer">Bob Studio grade</summary><p>Set the grade once for this class. Students see their options the next time they sign in. K–2 share grade 3 options and grades 7–12 share grade 6 options.</p></details>';
   const panel=this.firstChild;
   function select(label,value,empty){
    const row=document.createElement('label'),input=document.createElement('select');
    row.style.cssText='display:flex;gap:1em;align-items:center;margin:8px 0';
    row.textContent=label;
    input.add(new Option(empty,''));
    for(let i=0;i<=12;i++)input.add(new Option(i?'Grade '+i:'Kindergarten',String(i)));
    input.value=value??'';
    row.append(input);return {row,input};
   }
   const room=select('Class grade',data.grade,'Choose grade');
   const mixed=document.createElement('details');
   mixed.innerHTML='<summary>Different grades for individual students</summary>';
   const students=[];
   for(const [id,name] of JSON.parse(this.dataset.students)){
    const {row,input}=select(name,overrides.get(id),'Use class grade');
    students.push([id,input]);mixed.append(row);
   }
   const save=document.createElement('button'),status=document.createElement('p');
   save.type='button';save.className='platform-button platform-button-primary';save.textContent='Save grades';
   status.setAttribute('role','status');
   panel.append(room.row,mixed,save,status);
   panel.onchange=()=>{status.textContent='Choose Save grades to apply your changes.'};
   save.onclick=async()=>{
    if(room.input.value===''){status.textContent='Choose a class grade first.';return}
    save.disabled=true;status.textContent='Saving…';
    try{
     const body={grade:+room.input.value,rev:data.rev,overrides:students.filter(([,el])=>el.value!=='').map(([id,el])=>[id,+el.value])};
     const response=await fetch(url,{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
     if(!response.ok)throw Error();
     data.rev=(await response.json()).rev;
     status.textContent='Grades saved. Students can sign in again for their updated choices.';
    }catch{status.textContent='Could not save grades. Reopen the roster and try again.'}
    finally{save.disabled=false}
   };
  }catch{this.textContent='Could not load Bob Studio grades. Reopen the roster to try again.'}
 }
}
customElements.define('bob-grades',BobGrades);
