const el=id=>document.getElementById(id);
let students=[],revision=0,prior="";
async function api(path,method="GET",data) {
  const req={method,headers:{"X-Pocket-Rehearsal":"1"}};
  if(data){req.headers["Content-Type"]="application/json";req.body=JSON.stringify(data)}
  const response=await fetch(path,req);
  if(!response.ok)throw Error("Could not connect. Make sure the Mac rehearsal server is running.");
  return response.json();
}
const add=(p,tag,text,cls)=>{const a=document.createElement(tag);a.textContent=text;if(cls)a.className=cls;p.append(a);return a};
async function refresh(){
  if(!students.length)return;
  const id=el("student").value,attempt=++revision;
  try{
    const r=await api("/rehearsal/student/inbox?student="+encodeURIComponent(id));
    if(attempt!==revision||id!==el("student").value)return;
    const key=JSON.stringify(r.items);if(key===prior)return;prior=key;
    const container=el("inbox");container.replaceChildren();
    if(!r.items?.length)add(container,"p","No messages yet.","muted");
    for(const item of r.items||[]){
      const card=add(container,"article","","thread");
      add(card,"time",new Date(item.at).toLocaleTimeString([], {hour:"numeric",minute:"2-digit"}));
      if(item.mood)add(card,"h3",item.mood);
      if(item.text)add(card,"p",item.text);
      for(const reply of item.replies||[]){const box=add(card,"div","","reply");add(box,"strong",reply.bob?"Bob (automatic)":"Teacher replied");add(box,"p",reply.text)}
      if(!item.replies?.length)add(card,"p","Waiting for a reply.","muted");
    }
  }catch(e){if(attempt===revision){prior="";el("inbox").textContent=e.message}}
}
function selected(){revision++;prior="";el("inbox").replaceChildren();const s=students.find(s=>String(s.index)===el("student").value);el("who").textContent=s?s.name+" · "+s.label:"";refresh()}
el("student").addEventListener("change",selected);
el("refresh").addEventListener("click",refresh);
el("form").addEventListener("submit",async event=>{
  event.preventDefault();const id=el("student").value;el("send").disabled=true;el("status").className="";
  try{await api("/rehearsal/student/send","POST",{student:id,mood:el("mood").value,text:el("note").value,personal:el("personal").checked,urgent:el("urgent").checked});
    if(el("student").value===id){el("note").value="";el("urgent").checked=false;el("status").textContent="Sent to your teacher.";refresh()}
  }catch(e){el("status").className="error";el("status").textContent=e.message}
  finally{el("send").disabled=false}
});
(async()=>{try{const r=await api("/rehearsal/students");students=r.students;for(const s of students){const option=add(el("student"),"option",s.name+" ("+s.label+")");option.value=s.index}selected();setInterval(refresh,4000)}catch(e){el("status").textContent=e.message;el("send").disabled=true}})();
