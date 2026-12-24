import {MODES,LANES,emptyPlan,dateKey,validDay,normalizePlan,activatePlan,studentView,completeTask,teacherRows,orderFor,taskActive,makeGroups,safeLink} from "./thinkery-planner-core.mjs?v=thinktank-activities-2";

const make=(tag,attrs={},...children)=>{
  const element=document.createElement(tag);
  for(const [k,v] of Object.entries(attrs)){
    if(k==="class")element.className=v;
    else if(k==="text")element.textContent=v;
    else if(k==="onclick")element.onclick=v;
    else if(k==="onchange")element.onchange=v;
    else if(v!==false&&v!=null)element.setAttribute(k,v===true?"":String(v));
  }
  for(const item of children.flat())if(item!=null)element.append(item instanceof Node?item:document.createTextNode(String(item)));
  return element;
};
const btn=(label,run,attrs={})=>make("button",{type:"button",onclick:run,...attrs},label);
const input=(attrs={})=>make("input",attrs);
const clone=x=>JSON.parse(JSON.stringify(x));
const uuid=()=>crypto.randomUUID();
const option=(value,label)=>make("option",{value},label);
const select=(entries,value,attrs={})=>{const s=make("select",attrs,...entries.map(([k,v])=>option(k,v)));s.value=value;return s};
const label=(name,el)=>make("label",{},name,el);
const row=(...children)=>make("div",{class:"tp-row"},...children);
const formatDay=day=>new Date(day+"T12:00:00").toLocaleDateString([],{weekday:"short",month:"short",day:"numeric"});
const key=(room)=>"thinkery-planner-fictional-v1:"+room;
function previewRead(room){try{return JSON.parse(sessionStorage.getItem(key(room))||"null")||{revision:0,plan:emptyPlan(),progress:{}}}catch{return {revision:0,plan:emptyPlan(),progress:{}}}}
function previewWrite(room,state){sessionStorage.setItem(key(room),JSON.stringify(state))}
async function request(method,room,body,progress=false){
  const url=new URL("/api/thinkery-planner",location.origin);
  if(room)url.searchParams.set("classId",room);
  if(progress)url.searchParams.set("progress","1");
  const res=await fetch(url,{method,credentials:"same-origin",cache:"no-store",...(body?{headers:{"Content-Type":"application/json"},body:JSON.stringify(body)}:{})});
  let result;try{result=await res.json()}catch{throw Error("Classroom planner is unavailable.")}
  if(!res.ok){const error=Error(result.error==="planner-changed"?"Another teacher or tab updated this plan. Reload and try again.":result.error||"Could not confirm the planner change.");error.status=res.status;throw error}
  return result;
}
const previewRoster=rows=>(rows||[]).filter(s=>s.active!==false).map(s=>({id:s.id,label:(()=>{const n=String(s.displayName||s.name||s.label||"Student").split(/\s+/);return n[0]+(n.length>1?" "+n.at(-1)[0]+".":"")})()}));
const STYLES=`
.tp-planner{background:#eef7f5;border:1px solid #8fbabb;border-left:5px solid #167777;padding:12px;border-radius:14px;color:#15394b;display:grid;gap:10px}
.tp-planner h3,.tp-planner h4,.tp-planner p{margin:0}
.tp-planner .tp-row,.tp-row{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.tp-planner .tp-row>*{max-width:100%}
.tp-planner .tp-spread{justify-content:space-between}
.tp-planner .tp-choice{display:grid;grid-template-columns:repeat(auto-fit,minmax(136px,1fr));gap:7px}
.tp-planner button[aria-pressed=true]{color:white!important;background:#126b72!important;border-color:#126b72!important}
.tp-planner .tp-groups,.tp-planner .tp-composer,.tp-planner .tp-card{border:1px solid #b4d5d4;border-radius:12px;background:white;padding:10px;display:grid;gap:7px;color:#15394b}
.tp-planner label{display:grid;gap:4px;min-width:0}
.tp-planner .tp-roster{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:6px;max-height:220px;overflow:auto}
.tp-planner .tp-roster label,.tp-planner .tp-check{display:flex;align-items:center;gap:5px}
.tp-planner .tp-card small{color:#245668}
.tp-planner .tp-card strong{overflow-wrap:anywhere}
.tp-assignment-grid{display:grid;gap:10px;grid-template-columns:repeat(auto-fill,minmax(min(100%,284px),1fr));align-items:start}
#quick-assign .tp-assignment .tb-info p{margin:0}

.tp-planner .tp-error{color:#9b2632;font-weight:700}
.tp-planner .tp-order-row{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:7px;border:1px solid #cee0de;background:#fff;padding:5px 8px;border-radius:9px}
.tp-planner .tp-order-row button{padding:4px 8px!important;min-height:34px!important}
.tp-planner textarea,.tp-planner input:not([type=checkbox]){width:100%}
.tp-planner button:disabled{opacity:.55}
.tp-student-grid[hidden],.tp-student-note[hidden]{display:none!important}
#quick-assign.tp-ready [data-other-days].tp-superseded{display:none!important}
#quick-assign.tp-ready [data-core-order],#quick-assign.tp-ready .tb-info label:has(select[aria-label^="Priority for "]){display:none!important}
#quick-assign.tp-targeted [data-today-core],#quick-assign.tp-targeted [data-today-writing],#quick-assign.tp-targeted [data-other-days],#quick-assign.tp-targeted [data-create-editor],#quick-assign.tp-targeted [data-library-panel]{display:none!important}
.tp-student-grid{display:grid;gap:10px;grid-template-columns:repeat(auto-fill,minmax(min(100%,250px),1fr))}
.tp-student-grid>p,.tp-student-grid>h3{grid-column:1/-1}
.tp-student-grid .tp-locked{padding:14px;border:1px solid #b6c9ce;background:#eef3f5;border-radius:12px;color:#15394b}
.tp-student-grid button[data-plan-done]{border:0;border-radius:10px;background:#11624b;color:white;font-weight:bold;padding:10px;margin-top:7px}
.tp-student-grid .tp-complete{color:#11624b;font-weight:bold;padding:7px}
.tp-student-note{font-weight:bold;color:#174f55;margin:5px 0}
.tp-preview{width:min(780px,95vw);max-height:85vh;overflow:auto;border:2px solid #126b72;border-radius:14px;padding:16px;background:#f3faf8;color:#15394b}
.tp-preview::backdrop{background:#092e43aa}
.tp-preview .tp-card{background:white;border:1px solid #bfd6d6;border-radius:10px;margin:7px 0;padding:10px}
`;
function ensureStyles(doc=document){if(!doc.querySelector("style[data-thinkery-planner]"))doc.head.append(make("style",{"data-thinkery-planner":true,text:STYLES}))}
export async function mountThinkeryPlannerTeacher(ctx){
  const area=ctx.root.querySelector("#quick-assign");
  if(!area||!ctx.classId||area.querySelector("[data-thinkery-planner-teacher]"))return;
  ensureStyles();
  const host=make("section",{class:"tp-planner","data-thinkery-planner-teacher":true,"aria-label":"Work order and groups"});
  const status=make("p",{role:"status","aria-live":"polite"});
  const surface=make("div",{style:"display:grid;gap:9px"});
  host.append(surface,status);
  const locationNode=area.querySelector("[data-other-days]")||area.querySelector(".tb-tabs");
  locationNode.after(host);
  let current=null,busy=false,scope="all",compose=null,groupsOpen=false,apart=[],editGroup=null,lastLane="core",lastDay="";
  const active=()=>area.isConnected&&ctx.isCurrent();
  const today=()=>dateKey();
  const selectedDay=()=>area.querySelector("[data-pl-date]")?.value||today();
  const lane=()=>area.dataset.tbLane||"core";
  const legacy=()=>ctx.legacy()||[];
  const effective=(day,sc)=>current.plan.orders.find(o=>o.day===day&&o.scope===sc)||{day,scope:sc,mode:sc==="all"&&ctx.legacyOrder()?.length?"priority":"choice",ids:sc==="all"?ctx.legacyOrder()||[]:[]};
  function msg(text,error=false){status.textContent=text;status.className=error?"tp-error":""}
  async function load(room=ctx.classId,progress=false){
    if(!ctx.preview)return request("GET",room,null,progress);
    const state=previewRead(room);
    return {revision:state.revision,plan:state.plan,students:previewRoster(ctx.roster(room)),...(progress?{progress:Object.entries(state.progress).map(([id,done])=>({id,done}))}:{})};
  }
  async function change(room,record,plan,activate=false){
    if(!ctx.preview)return request(activate?"POST":"PUT",room,activate?{action:"activate",revision:record.revision}:{plan,revision:record.revision});
    const saved=previewRead(room);
    if(saved.revision!==record.revision)throw Error("Preview changed; try again.");
    const next=activate?activatePlan(saved.plan):normalizePlan(plan,record.students.map(s=>s.id),{previous:saved.plan,legacyIds:(ctx.legacy(room)||[]).map(c=>c.id)});
    const newState={...saved,plan:next,revision:saved.revision+1};previewWrite(room,newState);
    return {plan:next,revision:newState.revision,students:record.students};
  }
  async function save(transform,notice="Saved.",after){
    if(busy||!current||!active())return;
    busy=true;msg("Saving…");
    try{
      const draft=clone(current.plan);transform(draft);
      const next=await change(ctx.classId,current,draft);
      if(!active())return;
      current=next;
      if(after)await after();
      if(active()){msg(typeof notice==="function"?notice():notice);render()}
    }catch(e){
      if(active()){msg(e.message||"Could not save the plan.",true);if(e.status===409){try{current=await load();render()}catch{}}}
    }finally{busy=false}
  }
  function setOrder(mode,ids){
    const day=selectedDay();
    return save(plan=>{plan.orders=plan.orders.filter(o=>o.day!==day||o.scope!==scope);plan.orders.push({day,scope,mode,ids})},"Work order saved.");
  }
  function updateCounts(){
    for(const el of area.querySelectorAll("[data-total]")){
      const k=el.dataset.total,day=selectedDay();
      const n=current.plan.tasks.filter(t=>!t.withdrawn&&t.lane===k&&(t.day===day||day===today()&&taskActive(t))).length;
      el.textContent=String(Number(el.dataset.legacyCount||0)+n);
    }
    for(const el of area.querySelectorAll("[data-week-row] button[data-day]")){
      const day=el.dataset.day,n=current.plan.tasks.filter(t=>!t.withdrawn&&t.lane===lane()&&(t.day===day||day===today()&&taskActive(t))).length;
      const count=Number(el.dataset.legacyCount||0)+n;
      const small=el.querySelector("small");if(small)small.textContent=count;
      el.setAttribute("aria-label",formatDay(day)+", "+count+" activities");
    }
  }
  function setScope(value){
    scope=value;compose=null;
    area.classList.toggle("tp-targeted",scope!=="all");
    render();
  }
  function newGroupForm(){
    const group=editGroup?current.plan.groups.find(g=>g.id===editGroup):null;
    const name=input({placeholder:"Group name",maxlength:70,value:group?.label||"",required:true,"aria-label":"Group name"});
    const kind=select([["manual","Teacher group"],["individuals","Individuals"]],group?.kind==="individuals"?"individuals":"manual",{"aria-label":"Group type"});
    const taken=new Set(current.plan.groups.filter(g=>g.id!==group?.id).flatMap(g=>g.members));
    const checklist=make("div",{class:"tp-roster"});
    for(const student of current.students){const check=input({type:"checkbox",value:student.id});check.checked=!!group?.members.includes(student.id);check.disabled=taken.has(student.id);checklist.append(make("label",{},check,student.label+(check.disabled?" · assigned":"")))}
    const form=make("form",{class:"tp-groups"},make("strong",{},group?"Edit group":"Create a teacher group or individual assignment set"),label("Group name",name),label("Assignment type",kind),checklist,
      row(btn("Save group",()=>{const label=name.value.trim(),members=[...checklist.querySelectorAll("input:checked")].map(c=>c.value);if(!label||!members.length){msg("Name the group and select at least one student.",true);return}const id=group?.id||"g-"+uuid();save(plan=>{plan.groups=plan.groups.filter(g=>g.id!==id);plan.groups.push({id,label,kind:kind.value,members})},"Group saved.",()=>{scope=id;editGroup=null;area.classList.toggle("tp-targeted",true)})}),btn("Cancel",()=>{editGroup=null;render()})));
    form.onsubmit=e=>e.preventDefault();return form;
  }
  function randomGroupForm(){
    const available=current.students.filter(s=>!current.plan.groups.some(g=>g.members.includes(s.id)));
    const quantity=select([["size","Students per group"],["count","Number of groups"]],"size",{"aria-label":"Group sizing"});
    const number=input({type:"number",min:1,max:Math.max(1,available.length),value:3,"aria-label":"Group size or number"});
    const style=select([["random","Random"],["mixed","Mixed skill levels"],["similar","Similar skill levels"],["cluster","Skill clusters"]],"random",{"aria-label":"Skill grouping style"});
    const pairs=make("div",{class:"tp-row"});
    const people=available.map(s=>[s.id,s.label]),a=select(people,people[0]?.[0],{"aria-label":"Keep apart first student"}),b=select(people,people[1]?.[0],{"aria-label":"Keep apart second student"});
    function drawPairs(){pairs.replaceChildren(...apart.map(([a,b],i)=>btn((available.find(s=>s.id===a)?.label||"Student")+" / "+(available.find(s=>s.id===b)?.label||"Student")+" ×",()=>{apart.splice(i,1);drawPairs()})))}
    drawPairs();
    const tags=make("div",{class:"tp-roster"}),tagFields=[];
    for(const st of available){const skill=select([["","Not set"],["1","Developing"],["2","Practicing"],["3","Confident"]],"",{"aria-label":"Skill for "+st.label}),balance=select([["","Not set"],["A","A"],["B","B"],["C","C"]],"",{"aria-label":"Balance tag for "+st.label});tagFields.push({id:st.id,skill,balance});tags.append(make("div",{class:"tp-card"},make("strong",{},st.label),label("Skill",skill),label("Balance tag",balance)))}
    const details=make("details",{},make("summary",{},"Optional skill and balance tags"),make("small",{},"Temporary teacher-selected labels only. No student traits are inferred or stored."),tags);
    const group=make("div",{class:"tp-groups"},make("strong",{},"Create random groups"),make("small",{},available.length+" students not yet in a group. Recommended group size: 3."),row(label("Group sizing",quantity),label("Number",number),label("Grouping",style)),
      row(a,b,btn("Keep these students apart",()=>{if(a.value&&b.value&&a.value!==b.value&&!apart.some(p=>p.includes(a.value)&&p.includes(b.value))){apart.push([a.value,b.value]);drawPairs()}else msg("Choose two different available students.",true)})),pairs,details,
      btn("Create groups",()=>{try{
        const grouping=makeGroups(available.map(s=>s.id),{[quantity.value]:Number(number.value),apart,style:style.value,skill:Object.fromEntries(tagFields.map(t=>[t.id,t.skill.value])),balance:Object.fromEntries(tagFields.map(t=>[t.id,t.balance.value]))});
        const offset=current.plan.groups.length;
        save(plan=>grouping.forEach((members,i)=>plan.groups.push({id:"g-"+uuid(),label:"Group "+(offset+i+1),kind:"random",members})),"Groups saved.",()=>{apart=[]})
      }catch(e){msg(e.message,true)}},{disabled:available.length<2}));
    return group;
  }
  function groups(){
    const details=make("details",{open:groupsOpen},make("summary",{},"Groups & different assignments"));
    details.ontoggle=()=>groupsOpen=details.open;
    details.append(make("p",{},"A student with an active group ThinkerBOB sees that group's core assignments in place of the main assignment. Writing and optional activities may also be assigned to the whole class."));
    for(const g of current.plan.groups){
      const names=g.members.map(id=>current.students.find(s=>s.id===id)?.label).filter(Boolean);
      details.append(make("div",{class:"tp-card"},row(make("strong",{},g.label+" · "+names.length),btn("Edit group",()=>{editGroup=g.id;groupsOpen=true;render()},{title:"Edit "+g.label}),btn("Select",()=>setScope(g.id)),btn("Remove group",()=>{if(current.plan.tasks.some(t=>t.scope===g.id&&!t.withdrawn)){msg("Remove or reassign this group's activities before deleting it.",true);return}save(plan=>{plan.groups=plan.groups.filter(x=>x.id!==g.id);plan.tasks=plan.tasks.filter(t=>t.scope!==g.id);plan.orders=plan.orders.filter(o=>o.scope!==g.id)},"Group removed.",()=>{scope="all"})})),make("small",{},names.join(", "))));
    }
    details.append(newGroupForm(),randomGroupForm());return details;
  }
  function composer(){
    const task=compose?.task||null,draft=task||compose?.copyFrom||null,k=compose?.lane||lane(),date=task?.day||(draft?.day>=today()?draft.day:selectedDay()<today()?today():selectedDay()),group=draft?.scope||scope;
    const title=input({value:draft?.title||"",placeholder:"Activity title",maxlength:100,required:true,"aria-label":"Planner activity title"});
    const url=input({value:draft?.url||"",placeholder:"Paste a website link (optional)",maxlength:1500,type:"url","aria-label":"Planner activity link"});
    const notes=make("textarea",{rows:3,maxlength:1900,placeholder:"Directions for students","aria-label":"Planner directions"},draft?.directions||"");
    const day=input({type:"date",value:date,min:task?.day<today()?task.day:today(),required:true,"aria-label":"Planner assignment day"});
    const length=select([[String(ctx.classMinutes?.()||40),"Class time"],["10","10 minutes"],["20","20 minutes"],["40","40 minutes"],["0","Until removed"]],String(draft?.minutes??(k==="core"?(ctx.classMinutes?.()||40):0)),{"aria-label":"Planner activity duration"});
    const audience=select([["all","Whole class"],...current.plan.groups.map(g=>[g.id,g.label])],group,{"aria-label":"Planner audience"});
    const proof=input({type:"checkbox"});proof.checked=!!draft?.proof;
    const dayOnly=input({type:"checkbox"});dayOnly.checked=draft?.dayOnly??k!=="core";
    const copyChoices=make("details",{},make("summary",{},"Copy to other classes"));
    const targetClasses=ctx.classes?.()||[];const copyChecks=[];
    for(const c of targetClasses.filter(c=>c.id!==ctx.classId&&c.status!=="inactive")){
      const box=input({type:"checkbox",value:c.id});copyChecks.push(box);copyChoices.append(make("label",{class:"tp-check"},box,c.label));
    }
    if(!copyChecks.length)copyChoices.append(make("small",{},"No other active classes."));
    function syncCopy(){copyChoices.hidden=audience.value!=="all"||!!task}audience.onchange=syncCopy;syncCopy();
    const form=make("form",{class:"tp-composer"},row(make("strong",{},task?"Edit activity":"New "+(k==="extra"?"WhirliBOB":k==="write"?"writing prompt":"ThinkerBOB")),btn("Cancel",()=>{compose=null;render()})),label("For",audience),label(k==="write"?"Prompt title":"Activity title",title),label("Link (optional)",url),label(k==="write"?"Prompt":"Directions",notes),row(label("Assignment day",day),label("Show activity for",length)),row(make("label",{class:"tp-check"},proof," Ask for evidence"),make("label",{class:"tp-check"},dayOnly," Only on this day")),make("small",{},"Future activities are private until the teacher opens the class on the scheduled day. Group assignments use text and links; files remain whole-class whiteboards."),row(btn("Schedule for Later",()=>{if(day.value<=today())day.value=tomorrow();form.querySelector('button[type="submit"]').textContent="Schedule";day.focus()},{style:"background:#cef1d9"}),make("button",{type:"submit",class:"qa-primary"},task?"Save changes":date>today()?"Schedule":"Assign Now")),copyChoices);
    day.onchange=()=>{form.querySelector('button[type="submit"]').textContent=task?"Save changes":day.value>today()?"Schedule":"Assign Now"};
    form.onsubmit=e=>{
      e.preventDefault();if(!title.value.trim()||!validDay(day.value)||(!task&&day.value<today()))return msg("Enter an activity title and choose today or a future day.",true);
      let link;try{link=safeLink(url.value)}catch(e){return msg(e.message,true)}
      const item={id:task?.id||"tp-"+uuid(),lane:k,scope:audience.value,day:day.value,title:title.value.trim(),directions:notes.value.trim(),url:link,minutes:Number(length.value),proof:proof.checked,dayOnly:dayOnly.checked,withdrawn:false};
      let copied=0,selected=copyChecks.filter(b=>b.checked&&audience.value==="all").map(b=>b.value);
      save(plan=>{plan.tasks=plan.tasks.filter(t=>t.id!==item.id);plan.tasks.push(item)},()=>item.title+" saved."+(selected.length?" "+copied+" of "+selected.length+" other classes copied.":""),async()=>{
        compose=null;scope=audience.value;
        for(const id of selected){if(!active())break;try{const other=await load(id);const next=clone(other.plan);next.tasks.push({...item,id:"tp-"+uuid(),scope:"all"});await change(id,other,next);copied++}catch{}}
      });
    };
    return form;
  }
  function tomorrow(){const d=new Date(today()+"T12:00:00Z");d.setUTCDate(d.getUTCDate()+1);return d.toISOString().slice(0,10)}
  function previewActivity(t){
    const dialog=make("dialog",{class:"tp-preview","aria-label":"Student preview of "+t.title});
    const card=make("div",{class:"tb-student"});card.innerHTML=ctx.renderCard?.(toCard(t))||"";
    if(!card.childElementCount)card.append(make("strong",{},t.title),make("p",{},t.directions||"Follow your teacher’s directions."));
    const css=make("style",{text:ctx.previewStyles?.()||""});
    card.querySelectorAll("a,button").forEach(e=>{if(e.tagName==="A"){e.removeAttribute("href");e.setAttribute("aria-disabled","true")}else e.disabled=true});
    const back=btn("Back to teacher",()=>dialog.close());
    dialog.append(css,row(make("h3",{},"Student Preview"),back),card);dialog.onclose=()=>dialog.remove();document.body.append(dialog);dialog.showModal();
  }
  function teacherTaskCard(t,k){
    const preview=make("div");preview.innerHTML=ctx.renderCard?.(toCard(t))||"";
    const hero=preview.querySelector(".iw-art")||make("div",{},k==="write"?"Writing prompt":t.url?"Website":"Hands-on");
    hero.className="tb-hero";
    const type=hero.querySelector("span")||make("span",{},k==="write"?"Writing Prompt":t.url?"Website":"Hands-on");type.className="tb-type";if(!type.parentElement)hero.append(type);
    const audience=t.scope==="all"?"Whole Class":current.plan.groups.find(g=>g.id===t.scope)?.label||"Assigned group";
    const when=t.active?"Available now":t.day>today()?"Scheduled · teacher only":t.startedAt?"Timed activity ended":"Not released";
    const flags=make("div",{class:"tb-flags"},make("span",{},when),make("span",{},t.minutes?t.minutes+" min":t.dayOnly?"Only this day":"Highlighted until removed"),t.proof?make("span",{class:"tb-proof"},"Evidence requested"):null,make("span",{class:"tb-class"},audience));
    const body=make("div",{class:"tb-info"},make("div",{class:"tb-heading"},make("strong",{},t.title)),flags);
    if(t.directions){const p=make("p",{},t.directions),expand=btn("Show more",()=>{const open=p.classList.toggle("tb-open");expand.textContent=open?"Show less":"Show more";expand.setAttribute("aria-expanded",String(open))},{class:"tb-expand","aria-expanded":"false",hidden:true});body.append(p,expand);if(typeof ResizeObserver==="function"){const observer=new ResizeObserver(()=>{if(!p.isConnected){observer.disconnect();return}expand.hidden=!p.classList.contains("tb-open")&&p.scrollHeight<=p.clientHeight+1});observer.observe(p)}else p.classList.add("tb-open")}
    if(t.url)body.append(make("a",{class:"tb-resource",href:t.url,target:"_blank",rel:"noopener noreferrer",title:t.url},make("strong",{},"Open activity"),make("span",{},new URL(t.url).hostname.replace(/^www\./i,""))));
    const more=make("details",{},make("summary",{"aria-label":"More actions for "+t.title},"•••"),btn(t.day>today()?"Cancel schedule":"Remove",()=>save(plan=>{const task=plan.tasks.find(x=>x.id===t.id);task.withdrawn=true},"Activity removed.")));
    const actions=make("div",{class:"tb-actions"},btn("Edit",()=>{compose={task:t,lane:k};render()}),btn("Copy",()=>{compose={copyFrom:t,lane:k};render();surface.querySelector("[aria-label='Planner activity title']")?.focus()}),btn("Student Preview",()=>previewActivity(t)),more);
    return make("article",{class:"qa-tile tb-compact tp-assignment"},hero,body,actions);
  }
  function previewDialog(){
    const dialog=make("dialog",{class:"tp-preview","aria-label":"Preview student assignments"});const content=make("div"),student=select(current.students.map(s=>[s.id,s.label]),current.students[0]?.id,{"aria-label":"Preview student"});let done=[];
    const draw=()=>{
      content.replaceChildren();const v=studentView(current.plan,student.value,legacy(),done);
      content.append(make("p",{},(v.group||"Main assignment")+" · "+MODES[v.mode]+" · Simulated only"));
      for(const item of v.items){
        const card=make("div",{class:"tp-card"},make("strong",{},(item.priority?item.priority+". ":"")+item.title),make("small",{},item.complete?"✓ Complete":item.locked?"Locked until earlier work is complete":"Available now"));
        if(!item.locked&&!item.complete)card.append(btn("Mark complete",()=>{try{done=completeTask(current.plan,student.value,legacy(),done,item.id);draw()}catch(e){msg(e.message,true)}}));
        content.append(card)
      }
      content.append(make("h4",{},"WhirliBOBs"),make("p",{},v.extraLocked?"Finish unfinished core work first.":v.extras.map(t=>t.title).join(", ")||"No scheduled custom WhirliBOBs."),make("h4",{},"Writing prompts"),make("p",{},[...v.writing,...v.legacyWriting].map(t=>t.title).join(", ")||"None assigned"));
    };
    student.onchange=()=>{done=[];draw()};dialog.append(row(make("h3",{},"Preview Student Assignments"),btn("Back to teacher",()=>dialog.close())),label("Choose student",student),content);dialog.onclose=()=>dialog.remove();document.body.append(dialog);draw();dialog.showModal();
  }
  function render(){
    if(!current||!active())return;
    const day=selectedDay(),k=lane();
    if(!current.plan.groups.some(g=>g.id===scope))scope="all";
    area.classList.add("tp-ready");area.classList.toggle("tp-targeted",scope!=="all");
    updateCounts();
    const add=area.querySelector("[data-pl-add]");
    if(add&&k==="extra"){add.hidden=day<today();add.textContent="＋ Add new WhirliBOB";}
    const other=area.querySelector("[data-other-days]");other?.classList.toggle("tp-superseded",k==="extra");
    if(k==="extra")area.querySelector("[data-pl-note]").textContent=day===today()?"Numbers show daily totals":"Scheduled WhirliBOBs stay private until you open the class on that day.";
    const order=effective(day,scope),rows=teacherRows({...current.plan,orders:[...current.plan.orders.filter(o=>o.day!==day||o.scope!==scope),order]},legacy(),day,scope,k);
    surface.replaceChildren();
    const picker=select([["all","Main assignment · Whole class"],...current.plan.groups.map(g=>[g.id,g.label+" · "+g.members.length+(g.members.length===1?" student":" students")])],scope,{"aria-label":"Showing assignments for"});picker.onchange=()=>setScope(picker.value);
    surface.append(row(make("strong",{},"Showing assignments for"),picker,btn("Preview Student Assignments",previewDialog,{disabled:!current.students.length})),groups());
    if(k==="core"){
      const modes=make("div",{class:"tp-choice",role:"group","aria-label":"Choose work order"},...Object.entries(MODES).map(([mode,name])=>btn(name,()=>setOrder(mode,rows.map(c=>c.id)),{"aria-pressed":String(order.mode===mode),disabled:day<today()})));
      surface.append(make("strong",{},"Work order"),modes,make("small",{},({choice:"Students choose activities in any order.",priority:"Number the activities students should try first; they may choose another.",required:"Students mark each step complete to unlock the next.",catchup:"Finish unfinished core activities before returning to completed work or free choice."})[order.mode]));
      if(order.mode!=="choice"&&rows.length){
        for(const [i,c] of rows.entries()){
          const move=delta=>{const copy=rows.map(x=>x.id),next=i+delta;if(next<0||next>=copy.length)return;[copy[i],copy[next]]=[copy[next],copy[i]];setOrder(order.mode,copy)};
          surface.append(make("div",{class:"tp-order-row"},make("strong",{},(i+1)+". "+c.title),row(btn("↑",()=>move(-1),{"aria-label":"Move "+c.title+" up",disabled:i===0||day<today()}),btn("↓",()=>move(1),{"aria-label":"Move "+c.title+" down",disabled:i===rows.length-1||day<today()}))));
        }
      }
    }
    const tasks=rows.filter(t=>t.source==="planner");
    if(tasks.length||k==="extra"||scope!=="all"){
      surface.append(make("strong",{},(day===today()?"Today’s ":formatDay(day)+" · ")+LANES[k]+" · "+tasks.filter(t=>!t.withdrawn).length));
      if(!tasks.length)surface.append(make("p",{},"No activities assigned to this group for this date."));
      const grid=make("div",{class:"tp-assignment-grid"});
      for(const t of tasks.filter(t=>!t.withdrawn))grid.append(teacherTaskCard(t,k));
      if(grid.childElementCount)surface.append(grid);
    }
    if(compose)surface.append(composer());
    if(k==="extra"&&day===today())surface.append(make("small",{},"Student access also follows this class’s existing WhirliBOBs settings."));
    const websites=[...new Set(current.plan.tasks.filter(t=>t.url&&!t.withdrawn&&(t.day===day||day===today()&&taskActive(t))).map(t=>t.url))];
    if(websites.length){const list=make("details",{},make("summary",{},"Websites for this day · "+websites.length),make("small",{},"Review these links in your school’s website filter if needed."));for(const url of websites)list.append(make("p",{},make("a",{href:url,target:"_blank",rel:"noopener noreferrer"},url)));surface.append(list)}
    const latest=k==="write"&&[...current.plan.tasks].filter(t=>t.lane==="write"&&t.scope===scope&&!t.withdrawn&&t.day<=today()).sort((a,b)=>b.day.localeCompare(a.day)||b.createdAt-a.createdAt)[0];
    if(latest)surface.append(make("small",{},"Most recent writing prompt: "+latest.title));
    lastLane=k;lastDay=day;
  }
  area.addEventListener("click",e=>{
    const button=e.target.closest?.("[data-pl-add]");
    if(button&&current&&(lane()==="extra"||scope!=="all")){
      e.preventDefault();e.stopImmediatePropagation();compose={lane:lane()};render();surface.querySelector("[aria-label='Planner activity title']")?.focus();
    }
  },true);
  area.addEventListener("planner-refresh",()=>{if(!current)return;const day=selectedDay(),k=lane();if(day!==lastDay||k!==lastLane)compose=null;render()});
  try{
    current=await load();if(!active())return;
    if(current.plan.tasks.some(t=>!t.withdrawn&&!t.startedAt&&t.day===today()))current=await change(ctx.classId,current,current.plan,true);
    if(active()){render();msg(ctx.preview?"Fictional classroom only.":"Classroom plan saved securely.")}
  }catch(e){if(active()){surface.append(make("p",{},"Advanced planner unavailable. The existing ThinkTank controls are still available."),btn("Retry",()=>{host.remove();mountThinkeryPlannerTeacher(ctx)}));msg(e.message,true)}}
}

function toCard(activity){
  const writing=activity.lane==="write";
  return {id:writing?"quick-0-write-"+activity.id:activity.id,title:activity.title,directions:(activity.directions||"Follow your teacher’s directions.")+(activity.proof?" Add your work to the Evidence Vault when you finish.":""),resources:activity.url?[{title:activity.title,url:activity.url,mediaType:"webpage",launchMode:"external"}]:[]};
}
function activityMarkup(ctx,entry){
  if(entry.source==="legacy"){
    const card=ctx.legacy().find(c=>c.id===entry.id);
    return card?ctx.renderCard({...card,priority:entry.priority}):"";
  }
  return entry.activity?ctx.renderCard({...toCard(entry.activity),priority:entry.priority}):"";
}
function wrapMarkup(html){const host=make("div",{class:"tp-rendered-card"});host.innerHTML=html;return host}
export function mountThinkeryPlannerStudent(ctx){
  const panel=ctx.panel;if(!panel||!ctx.classId||!ctx.studentId||panel.querySelector("[data-planner-student-core]"))return;
  ensureStyles(panel.ownerDocument);
  const assigned=panel.querySelector(".iw-assigned"),choices=panel.querySelector(".iw-choices");if(!assigned)return;
  const core=make("div",{"data-planner-student-core":true,class:"tp-student-grid",hidden:true});
  const writing=make("div",{"data-planner-student-writing":true,class:"tp-student-grid",hidden:true});
  const extra=make("div",{"data-planner-student-extra":true,"data-student-side-paths":true,class:"tp-student-grid",hidden:true});
  const note=make("p",{class:"tp-student-note",role:"status","aria-live":"polite",hidden:true});
  assigned.querySelector(".tk-caption")?.after(note,core,writing);
  if(choices)choices.append(extra);
  let view=null,busy=false,last="",pending=false;
  const active=()=>panel.isConnected&&ctx.isCurrent();
  function setLegacyVisibility(managed){
    for(const node of panel.querySelectorAll("[data-quick-student],.platform-activity-directions-student")){
      if(managed){if(!node.hasAttribute("data-planner-was-hidden"))node.setAttribute("data-planner-was-hidden",String(node.hidden));node.hidden=true;node.inert=true}
      else if(node.hasAttribute("data-planner-was-hidden")){node.hidden=node.getAttribute("data-planner-was-hidden")==="true";node.inert=false;node.removeAttribute("data-planner-was-hidden")}
    }
  }
  const read=async()=>{
    if(ctx.practice)return ctx.practice.read();
    if(!ctx.preview)return request("GET",null);
    const state=previewRead(ctx.classId);
    return studentView(state.plan,ctx.studentId,ctx.legacy(),state.progress[ctx.studentId]||[]);
  };
  function render(){
    if(!active()||!view)return;
    setLegacyVisibility(view.managed);
    const empty=assigned.querySelector(".iw-empty");if(empty&&view.managed){empty.hidden=true;empty.dataset.plannerHidden="1"}else if(empty?.dataset.plannerHidden){empty.hidden=false;delete empty.dataset.plannerHidden;}
    panel.plannerView=view;panel.plannerCatchupLocked=view.extraLocked;
    if(view.managed){if(!panel.plannerOwnsDone)panel.plannerPreviousDone=panel.planDone;panel.plannerOwnsDone=true;panel.planDone={any:view.anyComplete,all:view.allComplete}}else if(panel.plannerOwnsDone){panel.planDone=panel.plannerPreviousDone;panel.plannerOwnsDone=false;}
    const signature=JSON.stringify([view,ctx.legacy().map(c=>[c.id,c.updatedAt]),ctx.extrasAllowed(),ctx.extraUnlocked?.()]);
    if(signature===last){ctx.refreshChoices?.();return}last=signature;
    note.hidden=!view.managed;core.hidden=!view.managed;core.replaceChildren();writing.replaceChildren();extra.replaceChildren();
    if(view.managed){
      if(!view.items.length)core.append(make("p",{},"No ThinkerBOBs assigned right now."));
      note.textContent=(view.group?view.group+" · ":"")+({choice:"Choose any assigned activity.",priority:"Try the numbered activities first.",required:"Finish each activity to unlock the next.",catchup:"Finish your unfinished activities first."})[view.mode];
      for(const item of view.items){
        if(item.locked){core.append(make("article",{class:"iw-card tp-locked"},make("strong",{},"🔒 "+(item.priority?"Step "+item.priority+" · ":"")+item.title),make("p",{},item.complete?"Finish your remaining work to play again.":"Complete the earlier activity to unlock this one.")));continue}
        const html=activityMarkup(ctx,item);
        const holder=html?wrapMarkup(html):make("article",{class:"iw-card tp-locked"},make("strong",{},item.title),make("p",{},"Activity details are loading."));
        if(item.complete)holder.append(make("span",{class:"tp-complete"},"✓ Complete"));
        else if(html)holder.append(btn("Mark complete",()=>finish(item.id),{"data-plan-done":item.id}));
        core.append(holder);
      }
    }
    const writingRows=[...view.writing.map(t=>({source:"planner",activity:t,id:t.id})),...(view.managed?view.legacyWriting.map(t=>({...t,source:"legacy"})):[])];
    writing.hidden=!writingRows.length;
    if(writingRows.length){writing.append(make("h3",{},"Writing Prompts"));for(const item of writingRows){const html=activityMarkup(ctx,item);if(html)writing.append(wrapMarkup(html))}}
    const showExtras=ctx.extrasAllowed()&&!view.extraLocked&&view.extras.length>0;
    extra.hidden=!showExtras;
    if(showExtras){const unlocked=ctx.extraUnlocked?.()!==false;extra.append(make("h3",{},"Teacher’s WhirliBOBs"));if(!unlocked)extra.append(make("p",{},"🔒 Finish the required work or ask your teacher to open WhirliBOBs."));else for(const t of view.extras){const holder=wrapMarkup(ctx.renderCard(toCard(t)));const a=holder.querySelector("[data-ask-activity]");if(a){const item=JSON.parse(a.dataset.askActivity);item.optional=true;a.dataset.askActivity=JSON.stringify(item)}extra.append(holder)}}
    // Keep the existing app/tool access, Looksee gate and evidence requirements in place.
    ctx.refreshChoices?.();
    if(choices&&view.extraLocked){choices.hidden=true;choices.inert=true}
    else if(choices){choices.inert=false;if(showExtras)choices.hidden=false}
    ctx.readAloud?.();
  }
  async function finish(id){
    if(busy||!active())return;busy=true;
    try{
      if(ctx.practice)view=await ctx.practice.complete(id);
      else if(ctx.preview){const state=previewRead(ctx.classId),done=completeTask(state.plan,ctx.studentId,ctx.legacy(),state.progress[ctx.studentId]||[],id);state.progress[ctx.studentId]=done;previewWrite(ctx.classId,state);view=studentView(state.plan,ctx.studentId,ctx.legacy(),done)}
      else view=await request("POST",null,{action:"complete",activityId:id});
      if(active()){last="";render()}
    }catch(e){if(active()){note.hidden=false;note.textContent=e.message||"Could not save completion. Try again."}}
    finally{busy=false}
  }
  async function refresh(){
    if(!active()||pending||busy)return;pending=true;
    try{view=await read();if(active())render()}catch{if(active()&&view?.managed){note.hidden=false;note.textContent="Could not refresh the classroom plan. Your last confirmed assignments remain shown."}}finally{pending=false}
  }
  panel.refreshPlanner=refresh;
  void refresh();
  const timer=setInterval(()=>{if(!active()){clearInterval(timer);return}if(!document.hidden)void refresh()},15000);
  return ()=>clearInterval(timer);
}

export function plannerGuidance(view){
  if(!view?.managed)return "";
  return ({choice:"Choose any assigned activity.",priority:"Try the numbered activities first.",required:"Finish each activity to unlock the next.",catchup:"Finish your unfinished activities first."})[view.mode]||"";
}
export function plannerAnswer(view,question,activities,selected){
  if(!view?.managed)return "";
  if(question==="free-choice"&&view.extraLocked)return "Finish your unfinished ThinkerBOBs before free choice.";
  if(question!=="start")return "";
  const next=view.items.find(item=>item.id===view.nextId);
  if(!next)return "Your assigned ThinkerBOBs are complete or none are available. Check your teacher’s directions.";
  if(view.mode==="choice")return "Choose any of your assigned ThinkerBOBs that you haven’t finished.";
  return (view.mode==="required"?"Your next required activity is ":view.mode==="catchup"?"Start with your unfinished activity: ":"Your teacher suggests starting with ")+next.title+".";
}

// The full Bobiscool practice window uses the same filtered assignment logic as
// the signed-in student. Every completion is simulated in memory and discarded.
export async function mountThinkeryPlannerPractice(ctx){
  if(!ctx.panel||!ctx.classId)return;
  let plan,students;
  try{
    if(ctx.preview){plan=previewRead(ctx.classId).plan;students=previewRoster(ctx.roster())}
    else {const record=await request("GET",ctx.classId);plan=record.plan;students=[]}
  }catch{return}
  if(!ctx.isCurrent())return;
  const choices=ctx.preview?students.map(s=>[s.id,s.label]):[["practice-student","Main assignment"],...plan.groups.filter(g=>g.members.length).map(g=>[g.members[0],g.label])];
  if(!choices.length)choices.push(["practice-student","Sample student"]);
  let learner=choices[0][0],done=[];
  const selector=select(choices,learner,{"aria-label":"Practice student or group"});
  const picker=make("div",{class:"tp-row"},make("strong",{},"Practice as"),selector,make("small",{},"Simulated progress only"));
  ctx.panel.querySelector(".iw-head")?.after(picker);
  const read=()=>studentView(plan,learner,ctx.legacy(),done);
  const complete=id=>{done=completeTask(plan,learner,ctx.legacy(),done,id);return read()};
  selector.onchange=()=>{learner=selector.value;done=[];ctx.panel.refreshPlanner?.()};
  const ask=ctx.panel.querySelector("[data-ask-answer-button]");if(ask)ask.disabled=false;
  ctx.panel.querySelectorAll("[data-ask-question],[data-ask-selection]").forEach(control=>control.disabled=false);
  return mountThinkeryPlannerStudent({...ctx,studentId:"practice-student",practice:{read,complete}});
}
