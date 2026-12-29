import {handleBobsday} from "./bobsday-handler.js";
import {handleUnified} from "./unified-lesson-handler.js";
import {handleBobcade} from "./bobcade-handler.js";
import {handleBobLive} from "./bob-live-handler.js";
import {normalizeObjects,normalizeAnswers,usefulObjects,emptyBoard,toolSet,FULL_TOOLS,normalizeStrokes,normalizeTemplate} from "../../platform/scripts/think-vote-board-core.mjs";
import "../../platform/scripts/lifelines-core.js";
const LC=globalThis.LifelinesCore;
// Shared classroom round; existing identity service is authoritative.
const reply=(status,value)=>Response.json(value,{status,headers:{"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"}});
const fail=(status,message)=>{throw Object.assign(new Error(message),{status})};
const key=(...parts)=>JSON.stringify(["think-vote-live-v1",...parts]);
const idOk=x=>typeof x==="string"&&x.length>0&&x.length<=120;
const toolsAllowed=["text","draw","image"];
const colors=["#142b47","#146b91","#167c4d","#b02443","#d27c00","#7749b8"];
const stickers=["💡","🎯","🔍","🧠","🎨","⭐","🤝","📏"];
const clean=(v,n)=>typeof v==="string"?v.trim().slice(0,n):"";
const range=(v,min,max,def)=>Number.isFinite(Number(v))?Math.min(max,Math.max(min,Math.round(Number(v)))):def;
const blank=emptyBoard;
function image(v){return typeof v==="string"&&v.length<=180000&&/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(v)?v:""}
function video(v){if(typeof v!=="string"||v.length>245000)return "";if(/^data:video\/(mp4|webm);base64,[A-Za-z0-9+/=]+$/.test(v))return v;try{const u=new URL(v);return u.protocol==="https:"&&!u.username&&!u.password&&v.length<=1500?u.href:""}catch{return ""}}
function board(input,tools,template=[],mode="quick",version=1){const b=input||{},allowed=toolSet(tools,mode,version);return {text:allowed.includes("text")?clean(b.text,700):"",strokes:normalizeStrokes(b.strokes,allowed),image:allowed.includes("image")?image(b.image):"",video:"",objects:normalizeObjects(b.objects,{tools,full:mode==="full",version}),answers:allowed.includes("answers")?normalizeAnswers(b.answers,template):{}}}

const useful=b=>!!(b&&(b.text||b.strokes?.length||b.image||b.video||usefulObjects(b)));
const label=n=>{const p=String(n||"Student").trim().split(/\s+/);return p[0]+(p.length>1?" "+p.at(-1)[0]+".":"")};
const remaining=(s,now)=>s.paused?s.remaining:Math.max(0,s.deadline-now);
const timed=s=>s&&["work","vote"].includes(s.stage);
function transition(s){s.stage=s.stage==="work"?"review":"moderate";s.deadline=0;s.paused=false;s.remaining=0}
async function identity(request,env,path,query={}){const u=new URL(path,request.url);for(const [k,v] of Object.entries(query))u.searchParams.set(k,v);return env.PLATFORM_IDENTITY.fetch(new Request(u,{headers:{cookie:request.headers.get("cookie")||""}}))}
async function read(db,k){const r=await db.prepare("SELECT look,rev FROM bob_looks WHERE owner=?").bind(k).first();return {rev:r?.rev||0,value:r?JSON.parse(r.look):null}}
async function write(db,k,r,v,guard){const json=JSON.stringify(v);if(new TextEncoder().encode(json).length>700000)fail(413,"Use a smaller image or video.");let sql;
 if(guard){sql=r?db.prepare("UPDATE bob_looks SET look=?,rev=rev+1 WHERE owner=? AND rev=? AND EXISTS(SELECT 1 FROM bob_looks WHERE owner=? AND rev=?)").bind(json,k,r,guard.key,guard.rev):db.prepare("INSERT OR IGNORE INTO bob_looks(owner,look,rev) SELECT ?,?,1 WHERE EXISTS(SELECT 1 FROM bob_looks WHERE owner=? AND rev=?)").bind(k,json,guard.key,guard.rev)}
 else sql=r?db.prepare("UPDATE bob_looks SET look=?,rev=rev+1 WHERE owner=? AND rev=?").bind(json,k,r):db.prepare("INSERT OR IGNORE INTO bob_looks(owner,look,rev) VALUES(?,?,1)").bind(k,json);
 return (await sql.run()).meta.changes===1}
async function records(db,s,room){const out={};if(!s)return out;const keys=s.members.map(m=>key(room,s.id,m.id));for(let i=0;i<keys.length;i+=40){const part=keys.slice(i,i+40);const res=await db.prepare("SELECT owner,look,rev FROM bob_looks WHERE owner IN ("+part.map(()=>"?").join(",")+")").bind(...part).all();for(const r of res.results||[])out[JSON.parse(r.owner).at(-1)]={rev:r.rev,value:JSON.parse(r.look)}}return out}
const emptyEntry=()=>({board:blank(),submitted:false,vote:"",feedback:{},epoch:0,reaction:"",warning:""});
const entry=(s,rs,id)=>rs[id]?.value||emptyEntry();
const visible=(s,rs)=>s.members.filter(m=>!s.hidden.includes(m.alias)&&useful(entry(s,rs,m.id).board));
function cloud(s,rs,target){const w=new Map(),st=new Map();for(const m of s.members){const f=entry(s,rs,m.id).feedback[target];if(!f||s.hiddenFeedback.includes(m.alias+":"+target)||s.hidden.includes(m.alias))continue;for(const word of f.words){const t=word.toLowerCase();w.set(t,(w.get(t)||0)+1)}for(const x of f.stickers)st.set(x,(st.get(x)||0)+1)}return {words:[...w].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0])),stickers:[...st].sort((a,b)=>b[1]-a[1])}}
function project(s,rs,mode,student,roster,now){if(!s)return {round:null,serverNow:now,studentCount:roster.length};const own=s.members.find(m=>m.id===student), teacher=mode==="teacher", show=s.stage==="results", gallery=visible(s,rs);
 const round={id:s.id,stage:s.stage,prompt:s.prompt,criteria:s.criteria,tools:s.tools.filter(t=>(s.toolsVersion===2?FULL_TOOLS:toolsAllowed).includes(t)),toolsVersion:s.toolsVersion||1,media:s.media,boardMode:s.boardMode==="full"?"full":"quick",template:s.template||[],templateStrokes:s.templateStrokes||[],deadline:s.deadline,paused:s.paused,remaining:s.remaining,serverNow:now,total:s.members.length,submitted:s.members.filter(m=>entry(s,rs,m.id).submitted||(s.stage!=="work"&&useful(entry(s,rs,m.id).board))).length,voted:s.members.filter(m=>entry(s,rs,m.id).vote).length};
 if(teacher&&["work","review","moderate"].includes(s.stage)){round.gallery=s.members.filter(m=>roster.some(r=>r.id===m.id)).map(m=>({alias:m.alias,board:entry(s,rs,m.id).board,label:roster.find(r=>r.id===m.id)?.label||"Student",submitted:entry(s,rs,m.id).submitted,started:useful(entry(s,rs,m.id).board),hidden:s.hidden.includes(m.alias),reaction:entry(s,rs,m.id).reaction||"",warning:entry(s,rs,m.id).warning||""}));if(s.stage==="moderate")round.moderation=s.members.flatMap(m=>Object.entries(entry(s,rs,m.id).feedback).map(([target,f])=>({reviewer:m.alias,target,...f,hidden:s.hiddenFeedback.includes(m.alias+":"+target)})))}
 if(own){const e=entry(s,rs,own.id);round.own={alias:own.alias,board:e.board,submitted:e.submitted,vote:e.vote,feedback:e.feedback,epoch:e.epoch||0,reaction:e.reaction||"",warning:e.warning||""}}
 if((s.stage==="vote"&&mode==="student")||show){const cards=gallery.map(m=>({alias:m.alias,board:entry(s,rs,m.id).board,own:m.id===student,...(show?{...cloud(s,rs,m.alias),votes:s.members.filter(v=>!s.hidden.includes(v.alias)&&entry(s,rs,v.id).vote===m.alias).length}:{})}));if(show){cards.sort((a,b)=>b.votes-a.votes||a.alias.localeCompare(b.alias));round.winners=cards.filter(x=>x.votes>0).slice(0,3).map(x=>x.alias);round.results=cards}else round.gallery=cards}
 return {round,serverNow:now,studentCount:roster.length}}
// Preserve existing individual Lifeline / Brain Boost ledger rows. The only
// shared roster record contains authenticated active IDs, never private support levels.
const lifeKey=(room,id)=>key(room,"lifelines",id);
const lifeRosterKey=room=>key(room,"lifeline-roster-v2");
async function lifeRoster(db,room,roster,mode,student){
 const k=lifeRosterKey(room);
 if(mode==="teacher"){
  const ids=roster.map(x=>x.id).sort();
  for(let attempt=0;attempt<4;attempt++){const current=await read(db,k);if(JSON.stringify(current.value?.ids)===JSON.stringify(ids))return ids;if(await write(db,k,current.rev,{ids}))return ids}
  fail(409,"Class roster is updating. Try again.");
 }
 const ids=(await read(db,k)).value?.ids;
 // If no teacher has synced the current roster yet, never guess the class denominator.
 return Array.isArray(ids)&&ids.length?[...new Set([...ids,student].filter(Boolean))]:[];
}
async function lifeLoad(db,room,ids,now){
 const unique=[...new Set(ids.filter(Boolean))],all=Object.create(null),revs=Object.create(null);
 for(let i=0;i<unique.length;i+=40){const batch=unique.slice(i,i+40),ks=batch.map(id=>lifeKey(room,id)),rows=(await db.prepare("SELECT owner,look,rev FROM bob_looks WHERE owner IN ("+ks.map(()=>"?").join(",")+")").bind(...ks).all()).results||[],map=new Map(rows.map(r=>[JSON.parse(r.owner).at(-1),r]));for(const id of batch){const r=map.get(id);const v=LC.person(r?JSON.parse(r.look):null,now);all[id]=v;revs[id]={rev:r?.rev||0,prior:JSON.stringify(v)}}}
 return {all,revs};
}
async function lifePersist(db,room,all,revs){let conflict=false;for(const [id,v] of Object.entries(all)){const r=revs[id]||{rev:0,prior:""};if(JSON.stringify(v)===r.prior)continue;if(!await write(db,lifeKey(room,id),r.rev,v))conflict=true}return !conflict}
async function lifeProjection(db,room,mode,student,roster,now){
 if(mode==="display")return {lifelines:null};
 if(mode==="student"){const v=LC.person((await read(db,lifeKey(room,student))).value,now);return {lifelines:LC.view(v)}}
 const ids=await lifeRoster(db,room,roster,mode,student);
 for(let n=0;n<4;n++){const {all,revs}=await lifeLoad(db,room,ids,now);LC.reconcile(all,ids,now);if(await lifePersist(db,room,all,revs)){const view=LC.project(all,ids,now,roster,null);return {lifelines:view.students,lifelineClass:{classSize:view.classSize,threshold:view.threshold,groups:view.groups,unread:view.unread}}}}
 fail(409,"Lifelines changed. Try again.")
}
async function lifeAction({db,room,mode,student,roster,now,input}){
 const ids=await lifeRoster(db,room,roster,mode,student),readIds=[...ids,...(student?[student]:[])];
 // Every individual update is CAS-guarded; retries recompute grouping and refunds.
 // Refund markers are per thread, so concurrent requests cannot double-credit.
 const command={...input,requestId:typeof input.requestId==="string"&&input.requestId.length<=80?input.requestId:crypto.randomUUID()};
 for(let n=0;n<6;n++){const {all,revs}=await lifeLoad(db,room,readIds,now);LC.action(all,ids,now,mode,student,command,()=>crypto.randomUUID(),true);if(await lifePersist(db,room,all,revs)){await lifeReconcile(db,room,mode,student,roster,now);return}}
 fail(409,"The Lifeline changed. Try again.")
}
async function lifeReconcile(db,room,mode,student,roster,now){const ids=await lifeRoster(db,room,roster,mode,student);if(!ids.length)return;for(let n=0;n<6;n++){const {all,revs}=await lifeLoad(db,room,ids,now);LC.reconcile(all,ids,now);if(await lifePersist(db,room,all,revs))return}}
// Each editable template is an independent row owned by the authenticated teacher.
const libraryPrefix=teacherId=>JSON.stringify(["think-vote-template-v1",teacherId]).slice(0,-1)+",";
const libraryKey=(teacherId,id)=>libraryPrefix(teacherId)+JSON.stringify(id)+"]";
const templateIdOk=id=>typeof id==="string"&&/^[a-zA-Z0-9_-]{1,80}$/.test(id);
async function templateLibrary(request,db,teacher,student,url,now){
 if(!teacher?.id||student)fail(403,"Only teachers can open their whiteboard library.");
 const prefix=libraryPrefix(teacher.id);
 if(request.method==="GET"){
  const id=url.searchParams.get("id");
  if(id){if(!templateIdOk(id))fail(400,"Invalid template.");const r=await read(db,libraryKey(teacher.id,id));if(!r.value)fail(404,"Template not found.");return reply(200,{template:{...r.value,rev:r.rev}})}
  const rows=(await db.prepare("SELECT json_extract(look,'$.id') AS id,json_extract(look,'$.name') AS name,json_extract(look,'$.updated') AS updated,rev FROM bob_looks WHERE substr(owner,1,?)=? ORDER BY updated DESC LIMIT 30").bind(prefix.length,prefix).all()).results||[];
  return reply(200,{templates:rows});
 }
 const raw=await request.text();if(new TextEncoder().encode(raw).length>750000)fail(413,"Use smaller media.");let v;try{v=JSON.parse(raw)}catch{fail(400,"Invalid request.")}
 if(v.action==="deleteTemplate"){if(!templateIdOk(v.id))fail(400,"Invalid template.");const k=libraryKey(teacher.id,v.id),r=await read(db,k);if(!r.value)fail(404,"Template not found.");if(v.rev!==r.rev)fail(409,"This template changed. Reopen it first.");const result=await db.prepare("DELETE FROM bob_looks WHERE owner=? AND rev=?").bind(k,r.rev).run();if(result.meta.changes!==1)fail(409,"Template changed.");return reply(200,{deleted:true})}
 if(v.action!=="saveTemplate")fail(400,"Invalid library action.");
 const name=clean(v.name,90),board=normalizeTemplate(v.board);if(!name||(!board.objects.length&&!board.strokes.length))fail(400,"Name your template and add something to it.");
 if(v.id&&!templateIdOk(v.id))fail(400,"Invalid template.");const id=v.id||crypto.randomUUID(),k=libraryKey(teacher.id,id),r=await read(db,k);
 if(v.id&&(!r.value||r.rev!==v.rev))fail(r.value?409:404,"Reopen this template before updating it.");
 if(!v.id){const count=await db.prepare("SELECT count(*) AS n FROM bob_looks WHERE substr(owner,1,?)=?").bind(prefix.length,prefix).first();if(count.n>=30)fail(400,"You can store up to 30 templates. Export or delete one first.")}
 const template={id,name,board,updated:now};if(!await write(db,k,r.rev,template))fail(409,"Template changed. Try again.");return reply(200,{template:{...template,rev:r.rev+1}})
}
async function refresh(db,k,current,now){for(let n=0;n<3;n++){const s=current.value;if(!timed(s)||s.paused||remaining(s,now)>0)return current;transition(s);if(await write(db,k,current.rev,s))return {rev:current.rev+1,value:s};current=await read(db,k)}fail(409,"The round changed. Try again.")}
export async function onRequest({request,env}){
 if(!["GET","POST"].includes(request.method))return reply(405,{error:"Method not allowed."});
 if(request.method==="POST"&&(request.headers.get("origin")!==new URL(request.url).origin||!/^application\/json(?:\s*;|$)/i.test(request.headers.get("content-type")||"")))return reply(403,{error:"Same-origin JSON required."});
 try{
  if(!env.BOB_STUDIO||!env.PLATFORM_IDENTITY)fail(503,"Think & Vote is not available.");
  const auth=await identity(request,env,"/api/auth/v1/session");if(!auth.ok)fail(auth.status===401?401:503,"Sign in to your classroom first.");
  const {teacher,student}=await auth.json(),url=new URL(request.url),requested=url.searchParams.get("classId"),db=env.BOB_STUDIO,now=Date.now();let room,mode,roster=[];
  if(url.searchParams.get("templates")==="1")return await templateLibrary(request,db,teacher,student,url,now);
  if(teacher?.id&&!student){room=requested;if(!idOk(room))fail(400,"Select a class first.");const r=await identity(request,env,"/api/classrooms/v1/roster",{classId:room});if(!r.ok)fail(403,"This classroom is not authorized.");const {roster:rr}=await r.json();if(rr?.classId!==room||!Array.isArray(rr.students))fail(403,"This classroom is not authorized.");roster=rr.students.filter(x=>x.active&&idOk(x.id)).map(x=>({id:x.id,label:label(x.name)}));mode=url.searchParams.get("view")==="display"?"display":"teacher"}
  else if(student?.id&&idOk(student.classId)&&!teacher){room=student.classId;if(requested&&requested!==room)fail(403,"This classroom is not authorized.");const r=await identity(request,env,"/api/classrooms/v1/lesson-steps");if(!r.ok)fail(403,"Active student required.");const d=await r.json();if(!d.studentLabel||!Array.isArray(d.steps))fail(403,"Active student required.");mode="student"}
  else fail(401,"Sign in to your classroom first.");
  if(url.searchParams.get("bobsday")==="1")return await handleBobsday({request,db,room,mode,read,write,reply,fail});
  if(url.searchParams.get("unifiedLesson")==="1")return await handleUnified({request,db,url,room,mode,teacher,roster,now,read,write,reply,fail});
  if(url.searchParams.get("bobcade")==="1")return await handleBobcade({request,db,url,room,mode,teacher,student,roster,now,read,write,reply,fail,awardBoost:(id,requestId)=>lifeAction({db,room,mode,student:student?.id,roster,now,input:{action:"awardBoost",studentId:id,requestId}})});
  if(url.searchParams.get("bobLive")==="1")return await handleBobLive({request,db,url,room,mode,teacher,student,roster,now,read,write,reply,fail});
  if(request.method==="GET"&&url.searchParams.get("lifelinesStatus")==="1"){if(mode!=="teacher")fail(403,"Teacher only.");const v=await lifeProjection(db,room,mode,null,roster,now);return reply(200,{unread:v.lifelineClass.unread,open:v.lifelines.reduce((n,x)=>n+x.threads.filter(t=>t.open).length,0),classSize:v.lifelineClass.classSize})}
  const active=key(room,"active"),current=await refresh(db,active,await read(db,active),now);let s=current.value;
  if(request.method==="GET"&&url.searchParams.get("status")==="1"&&mode==="student")return reply(200,{round:s&&s.members.some(m=>m.id===student.id)?{id:s.id,stage:s.stage}:null,serverNow:now});
  let rs=await records(db,s,room);
  const response=async (round=s,recs=rs)=>reply(200,{...project(round,recs,mode,student?.id,roster,now),...await lifeProjection(db,room,mode,student?.id,roster,now)});
  if(request.method==="GET"){if(mode==="student"&&s&&!s.members.some(m=>m.id===student.id))return response(null,{});return response()}
  if(mode==="display")fail(403,"Display is read only.");
  const raw=await request.text();if(new TextEncoder().encode(raw).length>750000)fail(413,"Choose smaller media.");let input;try{input=JSON.parse(raw)}catch{fail(400,"Invalid request.")}
  if(LC.ACTIONS.includes(input.action)){await lifeAction({db,room,mode,student:student?.id,roster,now,input});return response()}
  if(input.action==="launch"){if(mode!=="teacher")fail(403,"Only teachers launch rounds.");if(s&&s.stage!=="results")fail(409,"Finish the current round first.");if(roster.length===0||roster.length>120)fail(400,"Choose a class with 1–120 active students.");const prompt=clean(input.prompt,500),criteria=clean(input.criteria,240),boardMode=input.boardMode==="full"?"full":"quick",toolsVersion=input.toolsVersion===2?2:1,tools=toolsVersion===2?toolSet(input.tools,boardMode,2):[...new Set(Array.isArray(input.tools)?input.tools.filter(x=>toolsAllowed.includes(x)):[])];if(!prompt||!criteria||!tools.length)fail(400,"Include a prompt, success criteria and at least one tool.");
   const members=roster.map(m=>({id:m.id,alias:crypto.randomUUID()})).sort((a,b)=>a.alias.localeCompare(b.alias)).map((m,i)=>({...m,alias:"Work "+String(i+1).padStart(2,"0")}));
   s={id:crypto.randomUUID(),stage:"work",prompt,criteria,tools,toolsVersion,boardMode,template:normalizeObjects(input.template,{teacher:true,full:true}),templateStrokes:normalizeStrokes(input.templateStrokes),media:{image:image(input.media?.image),video:video(input.media?.video)},members,hidden:[],hiddenFeedback:[],deadline:now+range(input.workMinutes,1,40,5)*60000,remaining:0,paused:false,voteMinutes:range(input.voteMinutes,1,20,3)};
   if(!await write(db,active,current.rev,s))fail(409,"Another teacher changed this round.");return response(s,{})}
  if(!s||s.id!==input.roundId)fail(409,"This round has changed.");
  if(mode==="teacher"){
   if(["react","clearWarn"].includes(input.action)){if(!["work","review","moderate"].includes(s.stage))fail(403,"Feedback is not available in this phase.");const member=s.members.find(x=>x.alias===input.alias);if(!member||!roster.some(x=>x.id===member.id))fail(403,"Student not in this class.");const old=rs[member.id]||{rev:0,value:emptyEntry()},e=old.value;
    if(input.action==="clearWarn"){if(!["work","review"].includes(s.stage))fail(403,"Boards can only be cleared before voting.");e.board=blank();e.submitted=false;e.epoch=(e.epoch||0)+1;e.warning="😠 Your teacher cleared this whiteboard because the content was not appropriate. Please make a fresh, respectful board.";e.reaction="clear"}
    else{if(!["like","question","spot"].includes(input.reaction))fail(400,"Choose a feedback reaction.");e.reaction=input.reaction}
    if(!await write(db,key(room,s.id,member.id),old.rev,e,{key:active,rev:current.rev}))fail(409,"Student work changed. Try again.");rs[member.id]={rev:old.rev+1,value:e};return response()}
   if(input.action==="adjust"&&timed(s)){const ms=range(input.seconds,-600,600,0)*1000,next=Math.max(0,Math.min(2400000,remaining(s,now)+ms));if(!next)transition(s);else if(s.paused)s.remaining=next;else s.deadline=now+next}
   else if(input.action==="pause"&&timed(s)){if(s.paused){s.deadline=now+s.remaining;s.paused=false;s.remaining=0}else{s.remaining=remaining(s,now);s.paused=true}}
   else if(input.action==="end"&&timed(s))transition(s);
   else if(input.action==="hide"&&["review","moderate"].includes(s.stage)&&s.members.some(m=>m.alias===input.alias)){s.hidden=s.hidden.includes(input.alias)?s.hidden.filter(x=>x!==input.alias):[...s.hidden,input.alias]}
   else if(input.action==="voteStart"&&s.stage==="review"){if(visible(s,rs).length<2)fail(400,"At least two visible boards are needed for voting.");s.stage="vote";s.deadline=now+s.voteMinutes*60000;s.paused=false}
   else if(input.action==="skipVote"&&s.stage==="review"){s.stage="moderate"}
   else if(input.action==="hideFeedback"&&s.stage==="moderate"){const m=s.members.find(x=>x.alias===input.reviewer);if(!m||!entry(s,rs,m.id).feedback[input.target])fail(400,"Feedback not found.");const k=input.reviewer+":"+input.target;s.hiddenFeedback=s.hiddenFeedback.includes(k)?s.hiddenFeedback.filter(x=>x!==k):[...s.hiddenFeedback,k]}
   else if(input.action==="reveal"&&s.stage==="moderate"){s.stage="results"}
   else fail(403,"That action is not available in this phase.");
   if(!await write(db,active,current.rev,s))fail(409,"The round changed. Try again.");return response()
  }
  const m=s.members.find(x=>x.id===student.id);if(!m)fail(403,"You are not in this round.");const old=rs[student.id]||{rev:0,value:emptyEntry()},e=old.value;
  if((input.action==="save"||input.action==="submit")&&s.stage==="work"){if(e.submitted)fail(409,"Your board is already submitted.");if((e.epoch||0)!==Number(input.epoch||0))fail(409,"Your teacher cleared this whiteboard. Refresh before making changes.");e.board=board(input.board,s.tools,s.template||[],s.boardMode,s.toolsVersion||1);if(input.action==="submit"){if(!useful(e.board))fail(400,"Add something to your whiteboard first.");e.submitted=true}}
  else if(input.action==="ackWarning"){e.warning=""}
  else if(["vote","feedback"].includes(input.action)&&s.stage==="vote"){const target=visible(s,rs).find(x=>x.alias===input.target);if(!target||target.id===student.id)fail(403,"Choose a classmate’s visible work.");
   if(input.action==="vote")e.vote=target.alias;
   else{const raw=clean(input.words,100),words=raw.match(/[\p{L}\p{N}]+(?:['’\-][\p{L}\p{N}]+)*/gu)||[],chosen=[...new Set(Array.isArray(input.stickers)?input.stickers.filter(x=>stickers.includes(x)):[])].slice(0,3);if(words.length>3||words.some(w=>w.length>24)||(!words.length&&!chosen.length))fail(400,"Use 1–3 kind words or up to 3 stickers.");e.feedback[target.alias]={words,stickers:chosen}}}
  else fail(403,"This phase has ended.");
  if(!await write(db,key(room,s.id,student.id),old.rev,e,{key:active,rev:current.rev}))fail(409,"The round changed. Try again.");rs[student.id]={rev:old.rev+1,value:e};return response();
 }catch(e){return reply(e.status||503,{error:e.status?e.message:"Think & Vote is temporarily unavailable."})}
}


