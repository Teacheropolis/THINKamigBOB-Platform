import "../../platform/scripts/bob-live-core.js";
import "../../platform/scripts/bobcade-core.js";
import "../../platform/scripts/unified-lesson-core.js";
import {emptyPlan,dateKey,pruneRoster} from "../../platform/scripts/thinkery-planner-core.mjs";
const C=globalThis.UnifiedLessonCore;
export async function handleUnified({request,db,url,room,mode,teacher,roster,now,read,write,reply,fail}){
 const planKey=JSON.stringify(["thinkery-planner-v1",room,"plan"]),libraryKey=JSON.stringify(["unified-lesson-v1",teacher?.id||"","library"]),library=url.searchParams.get("library")==="1";
 if(mode==="display"||library&&mode!=="teacher"||request.method!=="GET"&&mode!=="teacher")fail(403,"Teacher only.");
 const current=await read(db,library?libraryKey:planKey);
 if(request.method==="GET"){if(library)return reply(200,{rev:current.rev,documents:current.value?.documents||[]});return reply(200,{rev:mode==="teacher"?current.rev:undefined,release:mode==="teacher"?current.value?.unified||null:C.publicRelease(current.value?.unified)})}
 let input;try{const raw=await request.text();if(raw.length>200000)throw Error();input=JSON.parse(raw)}catch{fail(400,"Invalid lesson request.")}
 if(input.rev!==current.rev)fail(409,"The lesson or class plan changed. Refresh and try again.");
 let next;
 try{if(library){const docs=current.value?.documents||[];
   if(input.action==="delete"){if(!docs.some(x=>x.id===input.id))fail(404,"Draft not found.");next={documents:docs.filter(x=>x.id!==input.id)}}
   else{if(input.action!=="save")fail(400,"Invalid draft action.");const doc=C.normalize(input.doc);if(!doc.title)fail(400,"Name your lesson.");if(input.id&&!docs.some(x=>x.id===input.id))fail(404,"Draft not found.");if(!input.id&&docs.length>=20)fail(400,"Save up to 20 unified drafts.");const id=input.id||crypto.randomUUID();next={documents:[{id,updated:now,doc},...docs.filter(x=>x.id!==id)]}} 
   if(JSON.stringify(next).length>620000)fail(413,"Your lesson library is full. Delete an old draft.");
 }else{if(input.action!=="release")fail(400,"Invalid release action.");const active=(await read(db,JSON.stringify(["bob-live-v1",room,"active"]))).value;if(active&&active.stage!=="finished")fail(409,"Finish the active BOB Live lesson before releasing another.");const plan=pruneRoster(current.value||emptyPlan(),roster.map(x=>x.id)),id=crypto.randomUUID(),day=dateKey(now),r=C.release(input.doc,id,day,now),old=new Set(plan.unified?.tasks||[]),tasks=[...plan.tasks.map(t=>old.has(t.id)?{...t,withdrawn:true}:t),...C.tasks(r.doc,id,day,now)];
   if(tasks.length>350)fail(400,"Your planner is full. Remove old assignments first.");next={...plan,tasks,unified:r};if(JSON.stringify(next).length>540000)fail(413,"Your planner is full. Remove old assignments first.");
 }}catch(e){fail(e.status||400,e.message||"Invalid lesson.")}
 if(!await write(db,library?libraryKey:planKey,current.rev,next))fail(409,"The lesson changed. Refresh and try again.");
 return reply(200,library?{rev:current.rev+1,documents:next.documents}:{rev:current.rev+1,release:next.unified});
}
