// Shared planning rules used on the server and in the fictional rehearsal.
export const MODES=Object.freeze({choice:"Student Choice",priority:"Priority Order",required:"Required Order",catchup:"Catch-Up Day"});
export const LANES=Object.freeze({core:"ThinkerBOBs",extra:"WhirliBOBs",write:"Writing Prompts"});
export const emptyPlan=()=>({groups:[],tasks:[],orders:[]});
export const idOk=x=>typeof x==="string"&&/^[A-Za-z0-9_-]{1,100}$/.test(x)&&!["__proto__","constructor","prototype"].includes(x);
export function dateKey(now=Date.now()){
  const parts=new Intl.DateTimeFormat("en-US",{timeZone:"America/New_York",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(now);
  return ["year","month","day"].map(k=>parts.find(p=>p.type===k).value).join("-");
}
export function validDay(day){
  if(typeof day!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(day))return false;
  const d=new Date(day+"T12:00:00Z");
  return Number.isFinite(+d)&&d.toISOString().slice(0,10)===day;
}
const assert=(ok,msg="invalid-plan")=>{if(!ok)throw Error(msg)};
const text=(x,max)=>{assert(typeof x==="string"&&x.trim().length<=max);return x.trim()};
const list=(v,max)=>{assert(Array.isArray(v)&&v.length<=max);return v};
export function safeLink(v){
  const value=text(v||"",1500);if(!value)return "";
  let url;try{url=new URL(value)}catch{throw Error("Use a complete HTTPS link.")};
  assert(url.protocol==="https:"&&!url.username&&!url.password,"Use a complete HTTPS link without a username or password.");
  return url.href;
}
const unique=v=>[...new Set(v)];
export function normalizePlan(input,activeIds,{legacyIds=[],previous=emptyPlan(),now=Date.now()}={}){
  assert(input&&typeof input==="object");
  const students=new Set(activeIds),assigned=new Set(),gids=new Set(["all"]);
  const groups=list(input.groups,60).map(group=>{
    assert(group&&idOk(group.id)&&!gids.has(group.id),"invalid-group");gids.add(group.id);
    const label=text(group.label,70);assert(label,"group-name-required");
    const members=unique(list(group.members,100));
    for(const id of members){assert(students.has(id)&&!assigned.has(id),"Group members must be active and belong to only one group.");assigned.add(id)}
    assert(["manual","individuals","random"].includes(group.kind),"invalid-group-type");
    return {id:group.id,label,kind:group.kind,members};
  });
  const taskIds=new Set(),old=new Map(previous.tasks.map(t=>[t.id,t]));
  const tasks=list(input.tasks,350).map(task=>{
    assert(task&&idOk(task.id)&&task.id.startsWith("tp-")&&!taskIds.has(task.id),"invalid-task-id");taskIds.add(task.id);
    assert(Object.hasOwn(LANES,task.lane)&&gids.has(task.scope)&&validDay(task.day),"invalid-task");
    const title=text(task.title,100),directions=text(task.directions||"",1900),url=safeLink(task.url);
    assert(title,"activity-title-required");assert(Number.isInteger(task.minutes)&&task.minutes>=0&&task.minutes<=240,"invalid-duration");
    assert(typeof task.proof==="boolean"&&typeof task.dayOnly==="boolean"&&typeof task.withdrawn==="boolean","invalid-options");
    const before=old.get(task.id),sameDay=before?.day===task.day;
    // A browser cannot set a future or forged activation timestamp. It is assigned by the service.
    const startedAt=task.withdrawn?(before?.startedAt??null):sameDay&&before?.startedAt?before.startedAt:task.day===dateKey(now)?now:null;
    return {id:task.id,lane:task.lane,scope:task.scope,day:task.day,title,directions,url,minutes:task.minutes,proof:task.proof,dayOnly:task.dayOnly,withdrawn:task.withdrawn,startedAt,createdAt:before?.createdAt||now};
  });
  const allowed=new Set([...taskIds,...legacyIds]),seen=new Set();
  const orders=list(input.orders,350).map(order=>{
    assert(order&&validDay(order.day)&&gids.has(order.scope)&&Object.hasOwn(MODES,order.mode),"invalid-work-order");
    const key=order.day+"|"+order.scope;assert(!seen.has(key),"duplicate-work-order");seen.add(key);
    return {day:order.day,scope:order.scope,mode:order.mode,ids:unique(list(order.ids,450)).filter(id=>allowed.has(id))};
  });
  return {groups,tasks,orders,...(previous.unified?{unified:previous.unified}:{})};
}
export function pruneRoster(plan,ids){
  const set=new Set(ids);
  return {...plan,groups:plan.groups.map(g=>({...g,members:g.members.filter(id=>set.has(id))}))};
}
export function activatePlan(plan,now=Date.now()){
  const day=dateKey(now);
  return {...plan,tasks:plan.tasks.map(t=>!t.withdrawn&&!t.startedAt&&t.day===day?{...t,startedAt:now}:t)};
}
export function taskActive(task,now=Date.now()){
  const day=dateKey(now);
  return !task.withdrawn&&!!task.startedAt&&task.startedAt<=now&&task.day<=day&&(!task.dayOnly||task.day===day)&&(!task.minutes||task.startedAt+task.minutes*60000>now);
}
export function legacyActive(card,now=Date.now()){
  if(!card||card.status!=="released"||!idOk(card.id)||card.id.startsWith("backup-assignment-"))return false;
  const scheduled=/^quick-0-(write-)?schedule-(\d{4})(\d{2})(\d{2})-(\d{1,3})-/.exec(card.id);
  if(scheduled){
    const day=scheduled[2]+"-"+scheduled[3]+"-"+scheduled[4],minutes=Number(scheduled[5]),start=Number(card.releasedAt||card.updatedAt);
    return validDay(day)&&day<=dateKey(now)&&(!minutes||start>0&&start+minutes*60000>now);
  }
  const end=/^quick-(\d+)-/.exec(card.id);
  return !end||Number(end[1])===0||Number(end[1])>now;
}
export const orderFor=(plan,day,scope)=>plan.orders.find(o=>o.day===day&&o.scope===scope)||{day,scope,mode:"choice",ids:[]};
export function sortRows(rows,ids){
  const positions=new Map(ids.map((id,i)=>[id,i]));
  return [...rows].sort((a,b)=>(positions.get(a.id)??Infinity)-(positions.get(b.id)??Infinity));
}
export function teacherRows(plan,legacy,day,scope,lane,now=Date.now()){
  const list=plan.tasks.filter(t=>!t.withdrawn&&t.scope===scope&&t.lane===lane&&(t.day===day||day===dateKey(now)&&taskActive(t,now))).map(t=>({...t,source:"planner",active:taskActive(t,now)}));
  if(lane!=="extra"&&scope==="all"&&day===dateKey(now)){
    list.unshift(...legacy.filter(c=>legacyActive(c,now)&&(lane==="write")===String(c.id).startsWith("quick-0-write-")).map(c=>({id:c.id,title:c.title,source:"legacy",active:true})));
  }
  return sortRows(list,orderFor(plan,day,scope).ids);
}
function completionSet(progress){return new Set((progress||[]).filter(idOk))}
export function studentView(plan,studentId,legacy,progress,now=Date.now()){
  const day=dateKey(now),done=completionSet(progress);
  const active=plan.tasks.filter(t=>taskActive(t,now));
  const group=plan.groups.find(g=>g.members.includes(studentId));
  // A distinct group assignment replaces the main core assignment, as in the approved design.
  const selected=group&&active.some(t=>t.scope===group.id&&t.lane==="core")?group.id:"all";
  const options=orderFor(plan,day,selected);
  const legacyCore=selected==="all"?legacy.filter(c=>legacyActive(c,now)&&!String(c.id).startsWith("quick-0-write-")).map(c=>({id:c.id,title:c.title,source:"legacy"})):[];
  let rows=sortRows([...legacyCore,...active.filter(t=>t.lane==="core"&&t.scope===selected).map(t=>({...t,source:"planner"}))],options.ids);
  const pending=rows.filter(c=>!done.has(c.id));
  if(options.mode==="catchup")rows=[...pending,...rows.filter(c=>done.has(c.id))];
  const first=pending[0]?.id;
  const managed=options.mode!=="choice"||plan.orders.some(o=>o.day===day&&o.scope===selected)||selected!=="all"||rows.some(c=>c.source==="planner");
  const items=rows.map((c,index)=>{
    const complete=done.has(c.id);
    const locked=options.mode==="required"&&!complete&&!!first&&c.id!==first||options.mode==="catchup"&&complete&&pending.length>0;
    const base={id:c.id,title:c.title,source:c.source,complete,locked,priority:options.mode==="choice"?null:index+1};
    // No task content or link is sent for a locked planner task.
    if(c.source==="planner"&&!locked)base.activity=publicTask(c);
    return base;
  });
  const allowed=t=>t.scope==="all"||t.scope===group?.id;
  const extraLocked=options.mode==="catchup"&&pending.length>0;
  const extras=extraLocked?[]:active.filter(t=>t.lane==="extra"&&allowed(t)).map(publicTask);
  const writing=active.filter(t=>t.lane==="write"&&allowed(t)).map(publicTask);
  const legacyWriting=legacy.filter(c=>legacyActive(c,now)&&String(c.id).startsWith("quick-0-write-")).map(c=>({id:c.id,title:c.title}));
  return {day,managed,hasPlanner:managed||extras.length>0||writing.length>0||extraLocked,mode:options.mode,group: selected==="all"?null:group.label,items,extras,writing,legacyWriting,extraLocked,anyComplete:rows.some(t=>done.has(t.id)),allComplete:rows.length>0&&!pending.length,nextId:first||null};
}
function publicTask(t){
  return {id:t.id,title:t.title,directions:t.directions,url:t.url,proof:t.proof,lane:t.lane,minutes:t.minutes,startedAt:t.startedAt};
}
export function completeTask(plan,studentId,legacy,progress,id,now=Date.now()){
  assert(idOk(id),"invalid-activity");
  const current=studentView(plan,studentId,legacy,progress,now);
  const item=current.items.find(c=>c.id===id);
  assert(item&&!item.locked,"This activity is not available to you yet.");
  return unique([...progress.filter(idOk),id]).slice(-1000);
}
// Group creation uses teacher-chosen, temporary skill/balance tags; no demographic inference.
export function makeGroups(roster,{count,size,apart=[],style="random",skill={},balance={},random=Math.random}={}){
  const ids=unique(roster);
  assert(ids.length>=2&&ids.length<=100,"Choose at least two active students.");
  const n=count||Math.ceil(ids.length/(size||3));assert(Number.isInteger(n)&&n>=1&&n<=ids.length,"Choose a valid number of groups.");
  const max=Math.ceil(ids.length/n),small=Math.floor(ids.length/n),sizes=Array.from({length:n},(_,i)=>i<ids.length%n?max:small);
  const conflicts=new Map(ids.map(id=>[id,new Set()]));
  for(const [a,b] of apart){assert(conflicts.has(a)&&conflicts.has(b)&&a!==b,"Choose two different available students.");conflicts.get(a).add(b);conflicts.get(b).add(a)}
  const tag=(map,id)=>String(map[id]||"");
  const penalty=rows=>{
    let p=0;
    for(const group of rows){
      const skills=group.map(id=>tag(skill,id)).filter(Boolean),distinct=new Set(skills).size;
      if(style==="similar"||style==="cluster")p+=distinct>0?(distinct-1)*4:0;
      if(style==="mixed")p+=skills.length-distinct;
      const counts=new Map();for(const id of group){const t=tag(balance,id);if(t)counts.set(t,(counts.get(t)||0)+1)}
      if(counts.size)p+=Math.max(...counts.values())-Math.min(...counts.values())+(group.length>1&&counts.size===1?2:0);
    }return p;
  };
  let best=null,bestScore=Infinity;
  for(let trial=0;trial<250;trial++){
    const order=ids.map(id=>({id,r:random()})).sort((a,b)=>conflicts.get(b.id).size-conflicts.get(a.id).size||a.r-b.r).map(x=>x.id);
    const result=sizes.map(()=>[]);let ok=true;
    for(const id of order){
      const candidates=result.map((g,i)=>({i,g,rank:random()+penalty([[...g,id]])*.6})).filter(({i,g})=>g.length<sizes[i]&&!g.some(other=>conflicts.get(id).has(other))).sort((a,b)=>a.rank-b.rank);
      if(!candidates.length){ok=false;break}result[candidates[0].i].push(id);
    }
    if(ok){const score=penalty(result);if(score<bestScore){best=result.map(g=>[...g]);bestScore=score}if(score===0)break}
  }
  assert(best,"No grouping satisfies the keep-apart constraints. Change the size or pair rules.");
  return best;
}

