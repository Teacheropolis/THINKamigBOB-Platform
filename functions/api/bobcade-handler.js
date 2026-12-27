import "../../platform/scripts/bobcade-core.js";
import {activeCards,DEFAULT_CONFIG,validateConfig} from "../../platform/scripts/brainery-core.mjs";
const C=globalThis.BobcadeCore;
const key=(...a)=>JSON.stringify(["bobcade-v1",...a]);
const libPrefix=id=>JSON.stringify(["bobcade-v1","banks",id]).slice(0,-1)+",";
const bankKey=(teacher,id)=>key("banks",teacher,id);
const validId=id=>typeof id==="string"&&/^[a-zA-Z0-9_-]{1,100}$/.test(id);
export async function handleBobcade({request,db,url,room,mode,teacher,student,roster,now,read,write,reply,fail,awardBoost}){
 const studentId=student?.id,active=key(room,"active"),studentKey=id=>key(room,"player",id);
 async function input(){const raw=await request.text();if(new TextEncoder().encode(raw).length>200000)fail(413,"Question bank is too large.");let o;try{o=JSON.parse(raw)}catch{fail(400,"Invalid request.");}if(!o||typeof o!=="object")fail(400,"Invalid request.");return o}
 if(url.searchParams.get("roster")==="1"){if(mode!=="teacher"||!teacher?.id||request.method!=="GET")fail(403,"Teacher roster only.");return reply(200,{roster:roster.map(({id,label})=>({id,label}))})}
 if(url.searchParams.get("banks")==="1"){
  if(mode!=="teacher"||!teacher?.id)fail(403,"Teacher question bank only.");
  if(request.method==="GET"){const wanted=url.searchParams.get("id");if(wanted){if(!validId(wanted))fail(400,"Invalid bank.");const r=await read(db,bankKey(teacher.id,wanted));if(!r.value)fail(404,"Question bank not found.");return reply(200,{bank:{...r.value,rev:r.rev}})}
   const prefix=libPrefix(teacher.id),banks=(await db.prepare("SELECT json_extract(look,'$.id') AS id,json_extract(look,'$.title') AS title,json_extract(look,'$.updated') AS updated,rev FROM bob_looks WHERE substr(owner,1,?)=? ORDER BY updated DESC LIMIT 40").bind(prefix.length,prefix).all()).results||[];return reply(200,{banks})}
  const v=await input();if(v.action==="deleteBank"){if(!validId(v.id))fail(400,"Invalid bank.");const k=bankKey(teacher.id,v.id),r=await read(db,k);if(!r.value||r.rev!==v.rev)fail(409,"Reopen your bank first.");const out=await db.prepare("DELETE FROM bob_looks WHERE owner=? AND rev=?").bind(k,r.rev).run();if(out.meta.changes!==1)fail(409,"Question bank changed.");return reply(200,{deleted:true})}
  if(v.action!=="saveBank")fail(400,"Unknown bank action.");if(v.id&&!validId(v.id))fail(400,"Invalid bank.");const normalized=C.bank(v.bank),id=v.id||crypto.randomUUID(),k=bankKey(teacher.id,id),r=await read(db,k);if(v.id&&(!r.value||r.rev!==v.rev))fail(409,"Reopen your bank before saving.");if(!v.id){const prefix=libPrefix(teacher.id),n=await db.prepare("SELECT count(*) AS n FROM bob_looks WHERE substr(owner,1,?)=?").bind(prefix.length,prefix).first();if(n.n>=40)fail(400,"Save up to 40 question banks. Delete one first.")}
  const doc={...normalized,id,updated:now};if(!await write(db,k,r.rev,doc))fail(409,"Question bank changed. Try again.");return reply(200,{bank:{...doc,rev:r.rev+1}})
 }
 let current=await read(db,active),s=current.value;for(let i=0;i<4;i++){if(!C.tick(s,now))break;if(await write(db,active,current.rev,s)){current={rev:current.rev+1,value:s};break}current=await read(db,active);s=current.value;if(i===3)fail(409,"The round changed. Try again.")}
 async function records(){const all=Object.create(null);if(!s)return all;const keys=s.members.map(studentKey);for(let i=0;i<keys.length;i+=40){const part=keys.slice(i,i+40),rs=await db.prepare("SELECT owner,look FROM bob_looks WHERE owner IN ("+part.map(()=>"?").join(",")+")").bind(...part).all();for(const row of rs.results||[])all[JSON.parse(row.owner).at(-1)]=JSON.parse(row.look)}return all}
 const project=async()=>{const v=C.project(s,await records(),mode,studentId,roster,now);if(mode==="student"&&v.round?.game==="alchemy"){try{const row=await read(db,JSON.stringify(["bob-brainery-v1",room,"approved-knowledge"]));const config=row.value?validateConfig(row.value):DEFAULT_CONFIG();v.round.knowledge=C.braineryCards(v.round.own.collection||[],activeCards(config))}catch{v.round.knowledge=[]}}return reply(200,v)};
 if(request.method==="GET"){if(url.searchParams.get("status")==="1"&&mode==="student")return reply(200,{round:s&&s.members.includes(studentId)&&s.stage!=="results"?{id:s.id,game:s.game,stage:s.stage}:null,serverNow:now});return project()}
 if(mode==="display")fail(403,"Display is read only.");const v=await input();
 if(v.action==="launch"){if(mode!=="teacher")fail(403,"Only teachers can launch games.");if(s&&s.stage!=="results")fail(409,"Finish the current game first.");s=C.launch(v,roster,now,crypto.randomUUID());if(!await write(db,active,current.rev,s))fail(409,"Another teacher changed the round.");return project()}
 if(!s||v.roundId!==s.id)fail(409,"The active game changed.");
 const all=await records();
 if(mode==="teacher"){
  if(["approve","hide","clearWarn","award"].includes(v.action)){
   const id=v.studentId;if(!s.members.includes(id)||!roster.some(x=>x.id===id))fail(403,"Student is not in the class.");const k=studentKey(id),old=await read(db,k),p=C.profile(old.value),r=C.progress(p,s);
   if(v.action==="award"){if(r.rewarded)return project();if(!C.stats(s,r).complete)fail(400,"Award a completion Brain Boost after this student masters the question bank.");if(!awardBoost)fail(503,"Brain Boost ledger unavailable.");await awardBoost(id,"bobcade:"+s.id);C.forRound(p,s).rewarded=true}
   else C.teacherReview(s,p,v);
   if(!await write(db,k,old.rev,p,{key:active,rev:current.rev}))fail(409,"Student work changed. Try again.");return project()
  }
  if(v.action==="reopen"){if(s.stage!=="review")fail(409,"Only reopen the sandbox review stage.");s.stage="play";s.deadline=now+120000;s.paused=false;s.remaining=0}
  else C.command(s,v,C.gallery(s,all).length>0,now);
  if(!await write(db,active,current.rev,s))fail(409,"Game changed. Try again.");return project()
 }
 if(!s.members.includes(studentId))fail(403,"This game is not assigned to you.");
 const k=studentKey(studentId),old=await read(db,k),p=C.profile(old.value);all[studentId]=p;C.studentAction(s,p,all,studentId,v,now);
 if(!await write(db,k,old.rev,p,{key:active,rev:current.rev}))fail(409,"Game changed. Try again.");return project()
}
