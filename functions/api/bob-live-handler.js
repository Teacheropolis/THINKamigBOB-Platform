import "../../platform/scripts/bob-live-core.js";
const C=globalThis.BobLiveCore;
// The caller authenticates the existing teacher/student session, validates the
// classroom roster and enforces same-origin JSON before dispatching here.
const key=(...a)=>JSON.stringify(["bob-live-v1",...a]);
const teacherKey=(id,lesson)=>key("library",id,lesson);
const libraryPrefix=id=>JSON.stringify(["bob-live-v1","library",id]).slice(0,-1)+",";
export async function handleBobLive({request,db,url,room,mode,teacher,student,roster,now,read,write,reply,fail}){
 const id=student?.id,active=key(room,"active"),recordKey=(s,k)=>key(room,s.id,k);
 const library=url.searchParams.get("library")==="1";
 const getInput=async()=>{const raw=await request.text();if(new TextEncoder().encode(raw).length>650000)fail(413,"Use smaller media.");try{return JSON.parse(raw)}catch{fail(400,"Invalid JSON.")}};
 if(library){
  if(mode!=="teacher"||!teacher?.id)fail(403,"Teacher library only.");
  if(request.method==="GET"){const wanted=url.searchParams.get("id");if(wanted){if(!C.idOk(wanted))fail(400,"Invalid lesson.");const r=await read(db,teacherKey(teacher.id,wanted));if(!r.value)fail(404,"Lesson not found.");return reply(200,{document:{...r.value,rev:r.rev}})}
   const prefix=libraryPrefix(teacher.id),rows=(await db.prepare("SELECT json_extract(look,'$.id') AS id,json_extract(look,'$.title') AS title,json_extract(look,'$.updated') AS updated,rev FROM bob_looks WHERE substr(owner,1,?)=? ORDER BY updated DESC LIMIT 40").bind(prefix.length,prefix).all()).results||[];return reply(200,{documents:rows})}
  const input=await getInput();
  if(input.action==="delete"){if(!C.idOk(input.id))fail(400,"Invalid lesson.");const k=teacherKey(teacher.id,input.id),r=await read(db,k);if(!r.value||r.rev!==input.rev)fail(409,"Reopen this lesson before deleting.");const out=await db.prepare("DELETE FROM bob_looks WHERE owner=? AND rev=?").bind(k,r.rev).run();if(out.meta.changes!==1)fail(409,"Lesson changed.");return reply(200,{deleted:true})}
  if(input.action!=="save")fail(400,"Unknown library action.");const l=C.lesson(input.document);if(input.id&&!C.idOk(input.id))fail(400,"Invalid lesson.");const docId=input.id||crypto.randomUUID(),k=teacherKey(teacher.id,docId),r=await read(db,k);
  if(input.id&&(!r.value||r.rev!==input.rev))fail(409,"Reopen the lesson before saving.");if(!input.id){const prefix=libraryPrefix(teacher.id),n=await db.prepare("SELECT count(*) AS n FROM bob_looks WHERE substr(owner,1,?)=?").bind(prefix.length,prefix).first();if(n.n>=40)fail(400,"You can save up to 40 lessons. Delete one first.")}
  const doc={...l,id:docId,updated:now};if(!await write(db,k,r.rev,doc))fail(409,"Lesson changed. Try again.");return reply(200,{document:{...doc,rev:r.rev+1}})
 }
 let current=await read(db,active),s=current.value;
 for(let n=0;n<4;n++){if(!C.tick(s,now))break;if(await write(db,active,current.rev,s)){current={value:s,rev:current.rev+1};break}current=await read(db,active);s=current.value;if(n===3)fail(409,"Lesson changed. Try again.")}
 async function records(){const out=Object.create(null);if(!s)return out;const keys=(mode==="student"&&!s.revealed.includes(s.lesson.steps[s.index].id)?s.members.filter(k=>k===id):s.members).map(k=>recordKey(s,k));for(let i=0;i<keys.length;i+=40){const batch=keys.slice(i,i+40);const res=await db.prepare("SELECT owner,look FROM bob_looks WHERE owner IN ("+batch.map(()=>"?").join(",")+")").bind(...batch).all();for(const row of res.results||[])out[JSON.parse(row.owner).at(-1)]=JSON.parse(row.look)}return out}
 async function projection(){return reply(200,C.projection(s,await records(),mode,id,roster,now))}
 if(request.method==="GET"){if(url.searchParams.get("status")==="1"&&mode==="student")return reply(200,{lesson:s&&s.members.includes(id)&&s.stage!=="finished"&&s.mode!=="display"?{id:s.id,stage:s.stage,index:s.index}:null});return projection()}
 if(mode==="display")fail(403,"Display is read only.");
 const input=await getInput();
 if(input.action==="launch"){
  if(mode!=="teacher")fail(403,"Only teachers can launch lessons.");if(s&&s.stage!=="finished")fail(409,"Finish the current lesson first.");s=C.launch(input.document,input.mode,roster,now,crypto.randomUUID());if(!await write(db,active,current.rev,s))fail(409,"Another teacher changed this lesson.");return projection()
 }
 if(!s||input.lessonId!==s.id)fail(409,"The active lesson changed.");
 if(mode==="teacher"){
  if(["react","hide","approve","clearWarn"].includes(input.action)){const target=input.studentId;if(!s.members.includes(target)||!roster.some(p=>p.id===target))fail(403,"Student is not in your roster.");if(input.stepId!==s.lesson.steps[s.index].id)fail(409,"The activity changed.");const k=recordKey(s,target),r=await read(db,k),v=C.moderate(s,r.value||C.empty(),input);if(!await write(db,k,r.rev,v,{key:active,rev:current.rev}))fail(409,"Response changed. Try again.");return projection()}
  if(input.stepId!==s.lesson.steps[s.index].id)fail(409,"The activity changed.");C.teacher(s,input,now);if(!await write(db,active,current.rev,s))fail(409,"Lesson changed. Try again.");return projection()
 }
 if(!s.members.includes(id))fail(403,"Student is not part of this lesson.");
 const k=recordKey(s,id),r=await read(db,k),v=C.student(s,r.value||C.empty(),input,now);if(!await write(db,k,r.rev,v,{key:active,rev:current.rev}))fail(409,"Response changed. Try again.");return projection()
}
