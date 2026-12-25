import {validFeedbackId,WORK_TYPES,settingsOf,normalizeWork,coaching,studentProjection,fromEvidence} from '../../platform/scripts/work-feedback-core.mjs';
import {configFor,learnerFor,recordSubmittedWork,recordLearnerWorkBatch,teacherView,saveSettings,selectThree,deliverTeacher,readFeedback,awardRevision,boostFor,deliverAnytimeNote} from '../../platform/integrations/cloudflare/work-feedback-store.mjs';
const reply=(status,value={})=>Response.json(value,{status,headers:{'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});
const fail=(status,message)=>{throw Object.assign(Error(message),{status})};
const clean=(v,n)=>typeof v==='string'?v.trim().slice(0,n):'';
const workspace='/api/classrooms/v1/mission-workspace';
async function identity(request,env,path,query={}){
 const url=new URL(path,request.url);for(const [k,v] of Object.entries(query))if(v!==undefined)url.searchParams.set(k,v);
 return env.PLATFORM_IDENTITY.fetch(new Request(url,{headers:{cookie:request.headers.get('cookie')||''}}));
}
async function authorized(request,env){
 const auth=await identity(request,env,'/api/auth/v1/session');if(!auth.ok)fail(auth.status===401?401:503,'sign-in-required');
 const {teacher,student}=await auth.json(),room=new URL(request.url).searchParams.get('classId');
 if(teacher?.id&&!student){
  if(!validFeedbackId(room))fail(400,'class-required');
  const result=await identity(request,env,'/api/classrooms/v1/roster',{classId:room});
  if(!result.ok)fail(403,'class-not-authorized');
  const {roster}=await result.json();if(roster?.classId!==room||!Array.isArray(roster.students))fail(403,'class-not-authorized');
  return {role:'teacher',viewer:teacher.id,room,roster:roster.students.filter(s=>s.active&&validFeedbackId(s.id)).map(s=>({id:s.id,label:clean(s.name,100).split(/\s+/).map((x,i,a)=>i===0?x:i===a.length-1?x[0]+'.':'').filter(Boolean).join(' ')||'Student'}))};
 }
 if(student?.id&&!teacher&&validFeedbackId(student.classId)){
  if(room&&room!==student.classId)fail(403,'class-not-authorized');
  const member=await identity(request,env,'/api/classrooms/v1/lesson-steps');if(!member.ok)fail(403,'active-student-required');
  return {role:'student',viewer:student.id,room:student.classId};
 }
 fail(401,'sign-in-required');
}
async function nativeStudentSync(request,env,room,viewer,now){
 const works=[];let cursor={};
 // Six bounded pages of two records, restricted to the current class; former class
 // evidence stays in its original scope and is never copied into another teacher's class.
 for(let n=0;n<6;n++){
  const r=await identity(request,env,workspace,{kind:'evidence',...cursor});
  if(!r.ok)break;const data=await r.json();
  for(const e of data.entries||[])if(e.classId===room&&e.savedAt>=now-7*86400000){try{works.push({...fromEvidence(e),nativeAt:e.savedAt})}catch{}}
  if(!data.next||!data.entries?.length||data.entries.at(-1).savedAt<now-7*86400000)break;cursor=data.next;
 }
 const r=await identity(request,env,workspace,{since:now-7*86400000});
 if(r.ok){const data=await r.json();for(const e of data.logs||[]){const savedAt=Date.parse(e.submittedAt);if(Number.isFinite(savedAt)){try{works.push({...fromEvidence({...e,savedAt},'captains-log'),nativeAt:savedAt})}catch{}}}}
 if(works.length)await recordLearnerWorkBatch(env.BOB_STUDIO,room,viewer,works,now);
}
async function nativeTeacherList(request,env,room,roster){
 const ids=new Set(roster.map(s=>s.id));
 const results=await Promise.all(['evidence','captains-log'].map(async kind=>{
  const r=await identity(request,env,workspace,{classId:room,kind});if(!r.ok)return [];
  return ((await r.json()).work||[]).filter(w=>ids.has(w.studentId)).map(w=>({id:w.id,studentId:w.studentId,title:clean(w.title||w.activity,100),kind:w.kind,savedAt:w.savedAt}));
 }));
 return results.flat().sort((a,b)=>b.savedAt-a.savedAt);
}
export async function onRequest({request,env}){
 if(!['GET','POST'].includes(request.method))return reply(405,{error:'method-not-allowed'});
 if(request.method==='POST'&&(request.headers.get('origin')!==new URL(request.url).origin||!/^application\/json(?:\s*;|$)/i.test(request.headers.get('content-type')||'')))return reply(403,{error:'same-origin-json-required'});
 try{
  if(!env.BOB_STUDIO||!env.PLATFORM_IDENTITY)fail(503,'feedback-service-unavailable');
  const ctx=await authorized(request,env),{room,viewer,role,roster}=ctx,db=env.BOB_STUDIO,now=Date.now(),url=new URL(request.url);
  const expected=url.searchParams.get('expected');if(expected!==viewer)fail(409,'sign-in-changed');
  const student=async()=>({viewer,room,settings:settingsOf((await configFor(db,room)).settings),...studentProjection(await learnerFor(db,room,viewer),now),boost:await boostFor(db,room,viewer)});
  const teacher=async()=>({viewer,room,...await teacherView(db,room,roster,now)});
  const target=id=>{if(!roster?.some(s=>s.id===id))fail(403,'student-not-in-class');return id};
  if(request.method==='GET'){
   if(role==='student')return reply(200,await student());
   if(url.searchParams.has('studentId')){
    const id=target(url.searchParams.get('studentId'));
    return reply(200,{viewer,room,studentId:id,...await learnerFor(db,room,id),boost:await boostFor(db,room,id)});
   }
   return reply(200,{...await teacher(),native:await nativeTeacherList(request,env,room,roster)});
  }
  const raw=await request.text();if(new TextEncoder().encode(raw).length>16000)fail(413,'request-too-large');
  let input;try{input=JSON.parse(raw)}catch{fail(400,'invalid-request')}
  if(role==='student'){
   if(input.action==='sync-native'){await nativeStudentSync(request,env,room,viewer,now);return reply(200,await student())}
   if(input.action==='help'){const settings=settingsOf((await configFor(db,room)).settings);return reply(200,{help:settings.help==='off'?null:coaching(normalizeWork(input.work),settings.help)})}
   if(input.action==='submit'){
    // Student-initiated work is explicitly identified as self-reported. It cannot
    // overwrite an authenticated native, Think & Vote, or ThinkTank source record.
    if(typeof input.work?.key!=='string'||!input.work.key.startsWith('student:'))fail(400,'invalid-student-work');
    await recordSubmittedWork(db,room,viewer,{...input.work,source:'student',sourceRef:'',completed:false},now);
    return reply(200,await student());
   }
   if(input.action==='submit-organizer'){
    if(!validFeedbackId(input.assignmentId))fail(400,'invalid-assignment');
    const first=await identity(request,env,workspace,{kind:'whiteboard-page',assignmentId:input.assignmentId,pageIndex:0});
    if(!first.ok)fail(404,'whiteboard-not-available');
    const head=await first.json(),pageCount=Math.max(1,Math.min(20,Number(head.pageCount)||1));
    const pages=[head];for(let n=1;n<pageCount;n++){const r=await identity(request,env,workspace,{kind:'whiteboard-page',assignmentId:input.assignmentId,pageIndex:n});if(!r.ok)fail(409,'save-whiteboard-first');pages.push(await r.json())}
    const saved=pages.filter(p=>p.revision>0);
    if(!saved.length)fail(400,'save-whiteboard-first');
    await recordSubmittedWork(db,room,viewer,{key:'whiteboard:'+input.assignmentId,type:'organizer',title:clean(input.title,100)||'Graphic organizer',
      evidence:'Saved board pages: '+saved.map(p=>pages.indexOf(p)+1+' (revision '+p.revision+')').join(', '),explanation:clean(input.explanation,1200),
      artifact:true,source:'whiteboard',sourceRef:input.assignmentId},now);
    return reply(200,await student());
   }
   if(input.action==='read'){await readFeedback(db,room,viewer,input.id,now);return reply(200,await student())}
   fail(403,'student-action-not-allowed');
  }
  const ids=roster.map(s=>s.id);
  if(input.action==='settings'){await saveSettings(db,room,input.settings);return reply(200,await teacher())}
  if(input.action==='choose'){const native=await nativeTeacherList(request,env,room,roster);await selectThree(db,room,ids,now,native.map(w=>w.studentId));return reply(200,{...await teacher(),native})}
  if(input.action==='send'){const id=target(input.studentId);await deliverTeacher(db,room,id,input,ids,now);return reply(200,await teacher())}
  if(input.action==='send-anytime'){const id=target(input.studentId);await deliverAnytimeNote(db,room,id,input,now);return reply(200,await teacher())}
  if(input.action==='award-revision'){const id=target(input.studentId);await awardRevision(db,room,id,input.workId);return reply(200,{viewer,room,boost:await boostFor(db,room,id)})}
  if(input.action==='import-native'){
   const id=target(input.studentId);if(!validFeedbackId(input.id))fail(400,'invalid-entry');
   const r=await identity(request,env,workspace,{classId:room,studentId:id,entryId:input.id});
   if(!r.ok)fail(404,'work-not-found');
   const {entry}=await r.json();if(!entry||!['evidence','captains-log'].includes(entry.kind))fail(400,'invalid-entry');
   await recordLearnerWorkBatch(db,room,id,[{...fromEvidence({...entry,id:input.id},entry.kind),nativeAt:entry.savedAt}],now);
   return reply(200,await teacher());
  }
  fail(400,'invalid-action');
 }catch(e){return reply(e.status||(/^(invalid-|add-feedback|work-changed|feedback-not-found)/.test(e.message)?400:503),{error:e.status||/^(invalid-|add-feedback|work-changed|feedback-not-found)/.test(e.message)?e.message:'feedback-service-unavailable'})}
}
