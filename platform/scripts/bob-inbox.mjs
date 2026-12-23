import {castles} from './shared-signin.mjs';
const bob="https://bobiscool.thinkamigbob.com";
const endpoint="/api/bob-notes";
async function call(body){
 const response=await fetch(endpoint,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body),cache:"no-store"});
 const value=await response.json();
 if(!response.ok)throw Error(value.setup?"Notes are not connected yet.":response.status===401?"Sign in as a student first.":response.status===409?"Your sign-in changed. Reopen your messages.":"Could not connect. Please try again.");
 return value;
}
window.addEventListener("message",async event=>{
 const {origin,source,data}=event;
 if(origin!==bob||!castles.has(source)||!data||data.kind!=="bob-note"||!["list","send","seen"].includes(data.action))return;
 let result;
 const studio=document.querySelector('student-bob-studio');
 if(!studio||!studio.dataset.student||!studio.dataset.room)return;
 try{result=await call({...data,classroom:studio.dataset.room,expected:studio.dataset.student,staff:false})}catch(e){result={error:e.message}}
 if(castles.has(source))source.postMessage({kind:"bob-result",key:data.key,result},bob);
});

class BobInbox extends HTMLElement {
 connectedCallback(){
  this.innerHTML=`<style>
  bob-inbox{display:block;margin:0 0 14px}
  bob-inbox button{font:inherit;cursor:pointer;font-weight:700;border:0;border-radius:10px;color:white;background:#104e67;padding:10px 16px}
  bob-inbox .notice{width:100%;text-align:left;background:#fdf5df;border:2px solid #bb8a26;color:#143249;display:flex;align-items:center;gap:12px;flex-wrap:wrap}
  bob-inbox .notice i{width:13px;height:13px;border-radius:50%;background:#627687;flex-shrink:0}
  bob-inbox .notice.urgent i{background:#cc1526;box-shadow:0 0 8px #e1202c;animation:bob-alert 1.5s infinite}
  @keyframes bob-alert{50%{opacity:.22}}
  @media(prefers-reduced-motion:reduce){bob-inbox .notice.urgent i{animation:none}}
  bob-inbox dialog{margin:auto;width:min(95vw,680px);max-height:85vh;border:0;border-radius:18px;color:#102f45;background:#f4f8fa;padding:20px}
  bob-inbox dialog::backdrop{background:#061b2ced}
  bob-inbox article{background:white;padding:16px;border-radius:12px;margin-top:12px;overflow-wrap:anywhere;border-left:5px solid #568199}
  bob-inbox article[data-rank="2"]{border-color:#c31824}
  bob-inbox textarea{display:block;margin:10px 0;border:1px solid #59728a;padding:10px;font:inherit;width:100%;border-radius:8px}
  bob-inbox header{display:flex;gap:10px;flex-wrap:wrap;align-items:center}
  bob-inbox button+button{margin-left:6px}
  </style>
  <button class="notice" type="button"><i></i>Student messages &amp; check-ins <span role="status"></span></button>
  <dialog aria-label="Student inbox"><header><strong>Student inbox</strong><button type="button">Refresh</button><button type="button">Close</button></header><p role="status"></p><section></section></dialog>`;
  const [notice,refresh,close]=this.querySelectorAll("button"),panel=this.querySelector("dialog"),status=panel.querySelector("p"),list=panel.querySelector("section");
  const summary=async()=>{
   try{
    const r=await call({staff:true,action:"list"});
    if(this.viewer&&this.viewer!==r.viewer)panel.close();
    this.viewer=r.viewer;
    notice.classList.toggle("urgent",r.urgent>0);
    notice.querySelector("span").textContent=[r.urgent?r.urgent+" need help ASAP":"",r.personal?r.personal+" need a personal reply":"",r.unread?r.unread+" to review":"All reviewed"].filter(Boolean).join(" · ");
   }catch{panel.close();notice.querySelector("span").textContent="Inbox unavailable"}
  };
  const show=async()=>{
   status.textContent="Checking messages…";
   try{
    const {items,viewer}=await call({staff:true,action:"list",details:true});
    if(!panel.open)return;
    list.replaceChildren();
    status.textContent=items.length?"Newest messages appear first. Priority requests are marked; you can reply to any note.":"No notes yet.";
    for(const item of items){
     const card=document.createElement("article");
     card.dataset.rank=item.reviewed?0:item.priority;
     const add=(tag,text)=>{const e=document.createElement(tag);e.textContent=text;card.append(e);return e};
     add("strong",item.label+" · "+(item.reviewed?"Reviewed":["Routine","Personal reply","ASAP"][item.priority]));
     add("p",new Date(item.at).toLocaleString()+(item.mood?" · "+item.mood:""));
     if(item.text)add("p",item.text);
     for(const r of item.replies)add("p",(r.bob?"Bob (automatic)":"Teacher")+" · "+new Date(r.at).toLocaleString()+" — "+r.text);
     if(!item.priority&&!item.replies.length)add("small","Bob will respond one hour after submission unless you reply first.");
     const box=add("textarea","");box.maxLength=400;box.placeholder="Write a private reply";box.setAttribute("aria-label","Reply to "+item.label);
     const feedback=add("p","");feedback.role="status";
     for(const action of item.reviewed?["reply"]:["reply","review"]){
      const button=add("button",action==="reply"?"Send reply":"Mark reviewed");
      button.type="button";
      button.onclick=async()=>{
       if(action==="reply"&&!box.value.trim()){box.focus();return}
       const buttons=card.querySelectorAll("button");buttons.forEach(b=>b.disabled=true);
       try{
        await call({staff:true,viewer,action,id:item.id,text:box.value});
        if(action==="reply"){add("p","Teacher — "+box.value);box.value=""}
        feedback.textContent=action==="reply"?"Reply sent":"Reviewed";
        card.dataset.rank=0;card.querySelector("strong").textContent=item.label+" · Reviewed";
        card.querySelector("small")?.remove();buttons[1]?.remove();summary();
       }catch{feedback.textContent="Could not save. Please retry."}
       finally{buttons.forEach(b=>b.disabled=false)}
      }
     }
     list.append(card);
    }
   }catch{status.textContent="Could not load messages. Try again."}
  };
  notice.onclick=()=>{panel.showModal();show()};
  close.onclick=()=>panel.close();panel.onclose=()=>list.replaceChildren();
  refresh.onclick=()=>{if(!Array.from(list.querySelectorAll("textarea")).some(t=>t.value)||confirm("Discard draft replies and refresh?"))show()};
  summary();this.timer=setInterval(summary,15000);
 }
 disconnectedCallback(){clearInterval(this.timer)}
}
if(!customElements.get("bob-inbox"))customElements.define("bob-inbox",BobInbox);
