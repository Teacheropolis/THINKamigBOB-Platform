import { castles } from './shared-signin.mjs';
const castle='https://bobiscool.thinkamigbob.com';
function forward(look, ticket){
 for(const tab of castles)if(!tab.closed)tab.postMessage({type:'thinkamigbob:outfit',look,ticket},castle);
}
const initial={grade:3,gear:[],body:'Original',trim:'Original',glitter:'Off',mood:-1,attitude:1,paused:false};
const base='/bob-studio/index.html';
class BobStudio extends HTMLElement{
 disconnectedCallback(){this.abort?.abort()}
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
  const post=(frame,data)=>frame.contentWindow?.postMessage(data,location.origin);
  function update(){
   if(!badge.hasAttribute('src'))badge.src=base+'?badge';
   badge.hidden=false;
   post(badge,{type:'look',look:current.look});
   ticket=crypto.randomUUID();
   forward(current.look,ticket);
  }
  window.addEventListener('bob-castle-connected',()=>{if(current)forward(current.look,ticket)},{signal});
  async function load(){
   open.disabled=true;
   try{
    const r=await fetch('/api/bob-studio',{headers,signal,cache:'no-store'});
    if(!r.ok)throw Error();
    const result=await r.json();
    if(signal.aborted)return;
    current={look:result.look||initial,rev:result.rev};
    update();open.textContent='Customize Bob';note.textContent=result.rev?'My Bob':'Choose a grade to get started.';
   }catch{
    current=null;badge.hidden=true;forward(null);dialog.close();
    open.textContent='Try again';note.textContent='Bob couldn’t load. Check your sign-in.';
   }finally{open.disabled=false}
  }
  open.onclick=()=>{if(busy)return;if(!current)return load();editor.src=base;dialog.showModal()};
  close.onclick=()=>dialog.close();
  dialog.oncancel=e=>{if(busy)e.preventDefault()};
  dialog.onclose=()=>editor.removeAttribute('src');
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
    if(e.origin!==location.origin)return;
    const frame=e.source===badge.contentWindow?badge:e.source===editor.contentWindow?editor:null;
    if(!frame)return;
    if(e.data?.type==='ready')post(frame,{type:'look',look:current.look});
    if(frame!==editor||!dialog.open||busy||e.data?.type!=='save')return;
   }
   busy=close.disabled=true;
   try{
    const look=e.data.look;
    const r=await fetch('/api/bob-studio',{method:'PUT',headers,signal,body:JSON.stringify({look,rev:current.rev})});
    if(signal.aborted)return;
    if([401,403,409].includes(r.status)){
     fail(r.status===409?"Bob changed. Close and reopen Bob Studio.":"Please sign in again.");dialog.close();await load();note.textContent=r.status===409?'Bob changed in another tab. Reopen to edit.':'Please sign in again.';return;
    }
    if(!r.ok)throw Error();
    const {rev}=await r.json();
    if(signal.aborted)return;
    current={look,rev};update();
    if(remote)e.source.postMessage({type:'thinkamigbob:saveResult',request:e.data.request},castle);
    else dialog.close();
    note.textContent='Your Bob is saved!';
   }catch{fail('Couldn’t save. Try again.')}
   finally{busy=close.disabled=false}
  },{signal});
  load();
 }
}
customElements.define('student-bob-studio',BobStudio);
