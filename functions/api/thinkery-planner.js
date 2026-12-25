import {recordSubmittedWork} from '../../platform/integrations/cloudflare/work-feedback-store.mjs';
import {emptyPlan,idOk,normalizePlan,pruneRoster,activatePlan,studentView,completeTask} from "../../platform/scripts/thinkery-planner-core.mjs";
const reply=(status,value={})=>Response.json(value,{status,headers:{"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"}});
const classKey=classId=>JSON.stringify(["thinkery-planner-v1",classId,"plan"]);
const progressKey=(classId,studentId)=>JSON.stringify(["thinkery-planner-v1",classId,"progress",studentId]);
const classIdOk=x=>typeof x==="string"&&x.length>0&&x.length<=120;
const maxBytes=550000;
const labelOf=name=>{const parts=String(name||"Student").trim().split(/\s+/);return parts[0]+(parts.length>1?" "+parts.at(-1)[0]+".":"")};
async function identity(request,env,path,query={}){
  const url=new URL(path,request.url);for(const [k,v] of Object.entries(query))url.searchParams.set(k,v);
  return env.PLATFORM_IDENTITY.fetch(new Request(url,{headers:{cookie:request.headers.get("cookie")||""}}));
}
async function read(db,key,fallback){
  const row=await db.prepare("SELECT look, rev FROM bob_looks WHERE owner=?").bind(key).first();
  return {revision:row?.rev||0,value:row?JSON.parse(row.look):fallback};
}
async function write(db,key,revision,value){
  const json=JSON.stringify(value);
  if(new TextEncoder().encode(json).length>maxBytes)throw Error("Planner is full. Remove old assignments before adding more.");
  const sql=revision===0?db.prepare("INSERT OR IGNORE INTO bob_looks(owner,look,rev) VALUES (?,?,1)").bind(key,json):
    db.prepare("UPDATE bob_looks SET look=?,rev=rev+1 WHERE owner=? AND rev=?").bind(json,key,revision);
  return (await sql.run()).meta.changes===1;
}
async function body(request){
  if(Number(request.headers.get("content-length"))>maxBytes)throw Error("Request is too large.");
  const raw=await request.text();if(new TextEncoder().encode(raw).length>maxBytes)throw Error("Request is too large.");
  return JSON.parse(raw);
}
export async function onRequest({request,env}){
  if(!["GET","PUT","POST"].includes(request.method))return reply(405,{error:"method-not-allowed"});
  if(request.method!=="GET"&&(request.headers.get("origin")!==new URL(request.url).origin||!/^application\/json(?:\s*;|$)/i.test(request.headers.get("content-type")||"")))return reply(403,{error:"same-origin-json-required"});
  try{
    if(!env.BOB_STUDIO||!env.PLATFORM_IDENTITY)return reply(503,{error:"secure-planner-unavailable"});
    const auth=await identity(request,env,"/api/auth/v1/session");
    if(!auth.ok)return reply(auth.status===401?401:503,{error:"sign-in-required"});
    const {teacher,student}=await auth.json(),url=new URL(request.url),room=url.searchParams.get("classId"),db=env.BOB_STUDIO,now=Date.now();
    if(teacher?.id&&!student){
      if(!classIdOk(room))return reply(400,{error:"class-required"});
      // The existing identity service is the authority for class access and active students.
      const rosterResult=await identity(request,env,"/api/classrooms/v1/roster",{classId:room});
      if(!rosterResult.ok)return reply(rosterResult.status===401?401:403,{error:"class-not-authorized"});
      const {roster}=await rosterResult.json();
      if(roster?.classId!==room||!Array.isArray(roster.students))return reply(403,{error:"class-not-authorized"});
      const students=roster.students.filter(s=>s.active&&idOk(s.id)).map(s=>({id:s.id,label:labelOf(s.name)}));
      const ids=students.map(s=>s.id),key=classKey(room),current=await read(db,key,emptyPlan()),plan=pruneRoster(current.value,ids);
      // Do not store or expose roster credentials, recovery data, or full names.
      if(request.method==="GET"){
        const value={revision:current.revision,plan,students};
        if(url.searchParams.get("progress")==="1"){
          const completed=await Promise.all(students.map(async st=>({id:st.id,done:(await read(db,progressKey(room,st.id),[])).value})));
          value.progress=completed;
        }
        return reply(200,value);
      }
      let input;try{input=await body(request)}catch{return reply(400,{error:"invalid-request"})}
      if(!Number.isSafeInteger(input.revision)||input.revision!==current.revision)return reply(409,{error:"planner-changed"});
      let next;
      if(request.method==="POST"){
        if(input.action!=="activate")return reply(400,{error:"invalid-action"});
        next=activatePlan(plan,now);
        if(JSON.stringify(next)===JSON.stringify(plan))return reply(200,{revision:current.revision,plan,students});
      }else{
        const steps=await identity(request,env,"/api/classrooms/v1/lesson-steps",{classId:room});
        if(!steps.ok)return reply(503,{error:"class-activities-unavailable"});
        const data=await steps.json();
        try{next=normalizePlan(input.plan,ids,{legacyIds:(data.steps||[]).map(c=>c.id),previous:plan,now})}
        catch(e){return reply(400,{error:e.message||"invalid-plan"})}
      }
      try{if(!await write(db,key,current.revision,next))return reply(409,{error:"planner-changed"})}
      catch(e){if(e.message.startsWith("Planner is full"))return reply(413,{error:e.message});throw e}
      return reply(200,{revision:current.revision+1,plan:next,students});
    }
    if(student?.id&&classIdOk(student.classId)&&!teacher){
      if(request.method==="PUT"||(room!==null&&room!==student.classId))return reply(403,{error:"student-class-assignment-only"});
      const member=await identity(request,env,"/api/classrooms/v1/lesson-steps");
      if(!member.ok)return reply(member.status===401?401:403,{error:"class-not-authorized"});
      const data=await member.json();
      if(!data.studentLabel||!Array.isArray(data.steps))return reply(403,{error:"active-student-required"});
      const plan=(await read(db,classKey(student.classId),emptyPlan())).value,key=progressKey(student.classId,student.id);
      const current=await read(db,key,[]);
      if(request.method==="GET")return reply(200,studentView(plan,student.id,data.steps,current.value,now));
      let input,next;
      try{input=await body(request);if(input.action!=="complete")throw Error("invalid-action");next=completeTask(plan,student.id,data.steps,current.value,input.activityId,now)}
      catch(e){return reply(403,{error:e.message||"activity-not-available"})}
      if(JSON.stringify(next)!==JSON.stringify(current.value)&&!await write(db,key,current.revision,next))return reply(409,{error:"progress-changed"});
      const view=studentView(plan,student.id,data.steps,next,now);
      const task=view.items.find(t=>t.id===input.activityId);
      if(task?.complete)try{await recordSubmittedWork(db,student.classId,student.id,{key:'thinktank:'+task.id,type:'activity',title:task.title,goal:task.activity?.directions||'',completed:true,source:'thinktank',sourceRef:task.id},now)}catch{/* Completion remains saved even when optional feedback is unavailable. */}
      return reply(200,view);
    }
    return reply(401,{error:"sign-in-required"});
  }catch{return reply(503,{error:"secure-planner-unavailable"})}
}
