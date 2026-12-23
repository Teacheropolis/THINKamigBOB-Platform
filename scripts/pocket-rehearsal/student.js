import { renderStudentReplyInbox } from "/student-reply-inbox.mjs";
import { helpSources, helpKinds, availableHelpSources, validHelpAttempts } from "/help-scaffold.mjs";
const el=id=>document.getElementById(id);
let students=[],revision=0,prior="",helpPrior="",helpRevision=0;
let attempts=[],helpOpen=false,helpReady=false,helpSending=false;
let activities=[],searchChoices=[],contextKey="",contextRevision=0,resourceMode="",workState=new Map();
const activity=()=>activities.find(a=>a.id===el("assigned-activity").value);
const helpOptions=()=>({searchAllowed:searchChoices.length>0,unavailable:activity()?[]:["directions","tutorial","example"]});
async function api(path,method="GET",data) {
  const req={method,headers:{"X-Pocket-Rehearsal":"1"}};
  if(data){req.headers["Content-Type"]="application/json";req.body=JSON.stringify(data)}
  const response=await fetch(path,req);
  if(!response.ok){
    const details=await response.json().catch(()=>({}));
    throw Error(details.error==="try-three-first"?"Try three different ways to get help first.":details.error==="already-open"?"You already have an open request. Wait for your teacher to resolve it.":"Could not connect. Make sure the Mac rehearsal server is running.");
  }
  return response.json();
}
const add=(p,tag,text,cls)=>{const a=document.createElement(tag);a.textContent=text;if(cls)a.className=cls;p.append(a);return a};
function updateHelpSend(){
  const urgent=el("help-priority").checked,ready=validHelpAttempts(attempts,urgent,helpOptions());
  el("help-send").disabled=!(helpReady&&!helpOpen&&!helpSending&&ready&&el("help-note").value.trim());
  el("help-send").textContent=helpOpen?"Request sent — waiting for teacher":urgent?"✋ Ask for urgent help":ready?"✋ Ask my teacher for help":"Try 3 ways first ("+attempts.length+"/3)";
  for(const id of ["try-still","try-fixed","try-source","help-kind","try-reset","open-source"])el(id).disabled=helpSending||helpOpen;
}
function showSource(){
  const source=helpSources[el("try-source").value];
  if(!source)return;
  el("try-step-title").textContent=source.icon+" "+source.label;
  el("try-step-tip").textContent=source.tip;
  const key=el("try-source").value,action={directions:"📋 Open the directions",tutorial:"▶ Open BOB’s tutorial",example:"🔍 Open the example",reference:"📚 Open the help resource",search:"🌐 Choose a search engine"}[key];
  el("open-source").hidden=!action;el("open-source").textContent=action||"";
}
function renderTryThree(preserveSource=false){
  const progress=el("try-progress");progress.replaceChildren();
  progress.setAttribute("aria-label",`${attempts.length} of 3 attempts completed`);
  for(let i=0;i<3;i++)add(progress,"span",i<attempts.length?"✓ "+(i+1):String(i+1),i<attempts.length?"done":i===attempts.length?"current":"");
  const done=el("try-completed");done.replaceChildren();done.hidden=attempts.length===0;
  for(const source of attempts)add(done,"li",helpSources[source].label+" — tried");
  el("try-step").hidden=attempts.length===3;el("try-done").hidden=attempts.length!==3;el("try-reset").hidden=attempts.length===0;
  const select=el("try-source"),previous=select.value;select.replaceChildren();
  for(const [index,source] of availableHelpSources(el("help-kind").value,attempts,helpOptions()).entries()){
    const option=add(select,"option",helpSources[source].icon+" "+helpSources[source].label+(index===0?" (recommended)":""));option.value=source;
  }
  if(preserveSource&&[...select.options].some(o=>o.value===previous))select.value=previous;
  showSource();updateHelpSend();
}
function resetAttempts(){attempts=[];renderTryThree()}
for(const [kind,entry] of Object.entries(helpKinds)){const option=add(el("help-kind"),"option",entry.label);option.value=kind;}
el("help-kind").value="step";
el("help-kind").addEventListener("change",()=>{resetAttempts();el("help-status").textContent=""});
el("help-topic").addEventListener("input",()=>{if(attempts.length){resetAttempts();el("help-status").textContent="New activity? Try 3 for this activity."}});
el("help-note").addEventListener("input",updateHelpSend);
el("help-priority").addEventListener("change",updateHelpSend);
el("try-source").addEventListener("change",()=>{showSource();if(!el("open-source").hidden)openResource(el("try-source").value)});
el("open-source").addEventListener("click",()=>openResource(el("try-source").value));
el("activity-start").addEventListener("click",()=>openResource("activity"));
el("activity-directions").addEventListener("click",()=>openResource("directions"));
el("activity-tutorial").addEventListener("click",()=>openResource("tutorial"));
el("assigned-activity").addEventListener("change",()=>{resetAttempts();el("help-status").textContent="Try 3 for this activity."});
function closeResource(focus){const dialog=el("resource-dialog");if(dialog.open)dialog.close();resourceMode="";el(focus)?.focus()}
el("resource-close").addEventListener("click",()=>closeResource("try-source"));
el("back-question").addEventListener("click",()=>closeResource("help-note"));
el("back-help").addEventListener("click",()=>closeResource("try-source"));
el("back-activity").addEventListener("click",()=>openResource("activity"));
el("resource-dialog").addEventListener("close",()=>{resourceMode=""});
function openResource(mode){
  const a=activity(),dialog=el("resource-dialog"),container=el("resource-body");if(!a&&mode!=="search")return;
  resourceMode=mode;container.replaceChildren();el("resource-activity").textContent=a?.title||"";
  el("resource-title").textContent=({directions:"📋 Reread the directions",tutorial:"▶ BOB’s tutorial",example:"🔍 Activity example",reference:"📚 Help resource",activity:"▶ "+a?.title,search:"🌐 Search for help"})[mode]||"Help";
  el("back-activity").hidden=mode==="activity";el("back-help").textContent=mode==="activity"?"🤝 Return to help":"🤝 Back to help";
  if(mode==="directions"||mode==="tutorial"){const list=add(container,"ol","");for(const step of a[mode])add(list,"li",step);}
  else if(mode==="example"||mode==="reference")add(container,"p",a[mode]);
  else if(mode==="search"){
    add(container,"p","Choose a site your teacher has allowed. Search for a few words about your problem. Never type your name, school, password, or private information.");
    if(!searchChoices.length)add(container,"p","Your teacher has turned off online search. Choose another way to get help.");
    for(const engine of searchChoices){const link=add(container,"a",`Open ${engine.name} ↗`,"resource-link");link.href="/rehearsal/search/go?engine="+encodeURIComponent(engine.id);link.target="_blank";link.rel="noopener noreferrer";}
    add(container,"p","When you finish, close the search tab and return here to tell BOB if you are still stuck.","muted");
  }else if(mode==="activity")renderActivity(container,a);
  if(!dialog.open)dialog.showModal();
}
function renderActivity(container,a){
  const key=el("student").value+"/"+a.id;
  if(a.id==="circuit"){
    const state=workState.get(key)||{wire:false,switch:false};workState.set(key,state);
    const demo=add(container,"div","","circuit-demo"),lamp=add(demo,"p","","lamp"),status=add(demo,"p","");status.setAttribute("role","status");
    const wire=add(demo,"button","Connect wires"),sw=add(demo,"button","Close switch");for(const b of [wire,sw]){b.type="button";b.style.margin="4px";}
    const refresh=()=>{lamp.textContent=state.wire&&state.switch?"💡":"◯";status.textContent=state.wire&&state.switch?"The bulb lights!":"The bulb is off.";wire.textContent=state.wire?"Disconnect wires":"Connect wires";sw.textContent=state.switch?"Open switch":"Close switch";};wire.onclick=()=>{state.wire=!state.wire;refresh()};sw.onclick=()=>{state.switch=!state.switch;refresh()};refresh();
  }else if(a.id==="pixel"){
    const state=workState.get(key)||{color:"#2777b4",cells:Array(36).fill("#ffffff")};workState.set(key,state);
    const palette=add(container,"div","","palette"),grid=add(container,"div","","pixel-grid");const shades=[["Blue","#2777b4"],["Gold","#f0c362"],["Green","#28a277"],["Red","#c94d52"],["Erase","#ffffff"]];
    for(const [label,color] of shades){const b=add(palette,"button",label);b.type="button";b.style.background=color;b.setAttribute("aria-pressed",String(state.color===color));b.onclick=()=>{state.color=color;for(const [i,node] of [...palette.children].entries())node.setAttribute("aria-pressed",String(shades[i][1]===color))};}
    for(let i=0;i<36;i++){const b=add(grid,"button","");b.type="button";b.style.background=state.cells[i];b.setAttribute("aria-label",`Paint pixel row ${Math.floor(i/6)+1} column ${i%6+1}`);b.onclick=()=>{state.cells[i]=state.color;b.style.background=state.color};}
  }
  const directions=add(container,"button","📋 Directions");directions.type="button";directions.style.marginTop="12px";directions.onclick=()=>openResource("directions");
  const tutorial=add(container,"button","▶ BOB’s tutorial");tutorial.type="button";tutorial.style.margin="12px 0 0 8px";tutorial.onclick=()=>openResource("tutorial");
}
async function refreshContext(){
  const request=++contextRevision;
  try{const context=await api("/rehearsal/student/help-context");if(request!==contextRevision)return;const key=JSON.stringify(context);if(key===contextKey)return;contextKey=key;
    const select=el("assigned-activity"),prev=select.value;activities=context.activities||[];searchChoices=context.searchEngines||[];
    select.replaceChildren();for(const a of activities){const option=add(select,"option",a.title);option.value=a.id;}if(activities.some(a=>a.id===prev))select.value=prev;
    if(!searchChoices.length&&attempts.includes("search")){attempts=attempts.filter(a=>a!=="search");el("help-status").textContent="Online search is off. Choose another way to get help."}
    renderTryThree(true);if(resourceMode==="search"&&el("resource-dialog").open)openResource("search");
  }catch{if(request===contextRevision){searchChoices=[];contextKey="";attempts=attempts.filter(a=>a!=="search");renderTryThree(true);if(resourceMode==="search"&&el("resource-dialog").open)openResource("search");}}
}
el("try-still").addEventListener("click",()=>{const source=el("try-source").value;if(attempts.length<3&&Object.hasOwn(helpSources,source)&&!attempts.includes(source)){attempts.push(source);renderTryThree();el("help-status").textContent=""}});
el("try-reset").addEventListener("click",()=>{resetAttempts();el("help-status").textContent=""});
el("try-fixed").addEventListener("click",()=>{el("help-note").value="";el("help-priority").checked=false;resetAttempts();el("help-status").textContent="Nice work! You solved it. No request was sent."});
renderTryThree();
async function refresh(){
  if(!students.length)return;
  const id=el("student").value,attempt=++revision;
  try{
    const r=await api("/rehearsal/student/inbox?student="+encodeURIComponent(id));
    if(attempt!==revision||id!==el("student").value)return;
    const key=JSON.stringify(r.items);if(key===prior)return;prior=key;
    const container=el("inbox");container.replaceChildren();
    renderStudentReplyInbox(container,r.items||[],async(noteId,until)=>{
      if(id!==el("student").value)return;
      await api("/rehearsal/student/read","POST",{student:id,id:noteId,until});
      if(id===el("student").value){prior="";await refresh()}
    });
  }catch(e){if(attempt===revision){prior="";el("inbox").textContent=e.message}}
}
async function refreshHelp(){
  if(!students.length)return;
  const id=el("student").value,attempt=++helpRevision;
  try {
    const r=await api("/rehearsal/student/help?student="+encodeURIComponent(id));
    if(attempt!==helpRevision||id!==el("student").value)return;
    const key=JSON.stringify(r.items);helpReady=true;helpOpen=(r.items||[]).some(item=>item.status!=="resolved");updateHelpSend();if(key===helpPrior)return;helpPrior=key;
    const container=el("help-items");container.replaceChildren();
    const items=r.items||[];
    if(!items.length)add(container,"p","No help requests yet.","muted");
    for(const item of items){
      const card=add(container,"article","","help-card");card.dataset.state=item.status;card.dataset.priority=item.priority?"true":"false";
      const labels={waiting:"✋ Waiting for help",replied:"💬 Teacher replied",queued:item.position===1?"Next in line":"#"+item.position+" in line",onTheWay:"🚶 Teacher on the way",helping:"🤝 Helping now",resolved:"✓ Resolved"};
      add(card,"strong",labels[item.status]||"Help request");
      if(item.priority)add(card,"span","Priority help","priority");
      if(item.topic)add(card,"p",item.topic,"muted");
      add(card,"p",item.text);
      if(item.attempts?.length)add(card,"p","I tried: "+item.attempts.map(source=>helpSources[source]?.short||source).join(" · "),"muted");
      add(card,"p",item.message);
      if(item.reply)add(card,"p","Teacher: "+item.reply,"reply");
    }
    updateHelpSend();
  }catch(e){if(attempt===helpRevision){helpPrior="";el("help-items").textContent=e.message;helpReady=false;updateHelpSend()}}
}
el("help-form").addEventListener("submit",async event=>{
  event.preventDefault();const id=el("student").value,urgent=el("help-priority").checked;
  if(helpSending||!helpReady||helpOpen||!validHelpAttempts(attempts,urgent,helpOptions())||!el("help-note").value.trim())return;
  helpSending=true;updateHelpSend();
  try {
    await api("/rehearsal/student/help","POST",{student:id,text:el("help-note").value,topic:el("help-topic").value,priority:urgent,attempts:[...attempts]});
    if(el("student").value===id){helpOpen=true;el("help-note").value="";el("help-priority").checked=false;resetAttempts();el("help-status").textContent="Your teacher can see your request.";helpPrior="";await refreshHelp();}
  }catch(e){if(el("student").value===id){el("help-status").textContent=e.message;helpPrior="";await refreshHelp()}}
  finally{helpSending=false;updateHelpSend()}
});
function selected(){revision++;prior="";helpRevision++;helpPrior="";helpReady=false;helpOpen=false;el("help-status").textContent="";el("help-note").value="";el("help-topic").value="";el("help-priority").checked=false;el("help-kind").value="step";resetAttempts();el("help-items").textContent="Checking for help requests…";el("inbox").replaceChildren();const s=students.find(s=>String(s.index)===el("student").value);el("who").textContent=s?s.name+" · "+s.label:"";refresh();refreshHelp()}
el("student").addEventListener("change",selected);
el("refresh").addEventListener("click",()=>{refresh();refreshHelp()});
document.addEventListener("visibilitychange",()=>{if(!document.hidden){refresh();refreshHelp();refreshContext()}});
el("form").addEventListener("submit",async event=>{
  event.preventDefault();const id=el("student").value;el("send").disabled=true;el("status").className="";
  try{await api("/rehearsal/student/send","POST",{student:id,mood:el("mood").value,text:el("note").value,personal:el("personal").checked,urgent:el("urgent").checked});
    if(el("student").value===id){el("note").value="";el("urgent").checked=false;el("status").textContent="Sent to your teacher.";refresh()}
  }catch(e){el("status").className="error";el("status").textContent=e.message}
  finally{el("send").disabled=false}
});
(async()=>{try{const r=await api("/rehearsal/students");students=r.students;for(const s of students){const option=add(el("student"),"option",s.name+" ("+s.label+")");option.value=s.index}await refreshContext();selected();setInterval(()=>{if(!document.hidden){refresh();refreshHelp();refreshContext()}},2000)}catch(e){el("status").textContent=e.message;el("send").disabled=true}})();
