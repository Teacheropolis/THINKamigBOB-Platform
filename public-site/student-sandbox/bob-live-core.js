/* BOB Live! shared lesson rules. No student identities or answer keys in student projections. */
(function(g){"use strict";
const TYPES={present:"Present",poll:"Poll & Predict",cloud:"Word Cloud",quick:"Quick Check",short:"Short Answer",thinkvote:"Think & Vote",bobcade:"BOBcade",video:"Interactive video"};
const interactive=new Set(["poll","quick","cloud","short","video"]);
const clean=(v,n)=>typeof v==="string"?v.trim().slice(0,n):"";
const integer=(v,a,b,d)=>Number.isFinite(Number(v))?Math.max(a,Math.min(b,Math.round(Number(v)))):d;
const idOk=x=>typeof x==="string"&&/^[a-zA-Z0-9_-]{1,100}$/.test(x);
const image=x=>typeof x==="string"&&x.length<=160000&&/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(x)?x:"";
function video(x){try{const u=new URL(x);return u.protocol==="https:"&&!u.username&&!u.password&&/\.(mp4|webm)$/i.test(u.pathname)&&u.href.length<=1800?u.href:""}catch{return ""}}
const error=(message,status=400)=>{throw Object.assign(Error(message),{status})};
function step(v,i){
 const type=Object.hasOwn(TYPES,v?.type)?v.type:"present",prompt=clean(v?.prompt,650);
 if(!prompt)error("Add a prompt to step "+(i+1)+".");
 const choices=["poll","quick"].includes(type)?(Array.isArray(v.choices)?v.choices.map(x=>clean(x,120)).filter(Boolean).slice(0,6):[]):[];
 if(["poll","quick"].includes(type)&&new Set(choices).size!==choices.length)error("Each choice in step "+(i+1)+" must be different.");
 if(["poll","quick"].includes(type)&&choices.length<2)error("Add at least two choices to step "+(i+1)+".");
 const correct=type==="quick"?integer(v.correct,0,choices.length-1,0):null;
 const clip=type==="video"?video(v.video):"";
 if(type==="video"&&!clip)error("Step "+(i+1)+" needs a direct HTTPS MP4 or WebM link.");
 return {id:idOk(v.id)?v.id:"step-"+(i+1),type,prompt,body:clean(v.body,900),choices,correct,explanation:type==="quick"?clean(v.explanation,500):"",seconds:integer(v.seconds,0,2400,120),image:image(v.image),video:clip,criteria:clean(v.criteria,240)||"Clear thinking and evidence.",read:v.read!==false}
}
function lesson(v){if(!Array.isArray(v?.steps)||!v.steps.length||v.steps.length>24)error("Create 1–24 lesson steps.");const title=clean(v.title,100);if(!title)error("Give your lesson a title.");const steps=v.steps.map(step);if(new Set(steps.map(s=>s.id)).size!==steps.length)error("Step IDs must be unique.");const out={title,steps};if(JSON.stringify(out).length>580000)error("This lesson has too many large pictures. Use smaller images.");return out}
function demo(){return lesson({title:"Paper bridge investigation",steps:[
 {id:"intro",type:"present",prompt:"What makes a paper bridge strong?",body:"A bridge must carry weight across a gap. Look at the deck, supports and shape. Today we will predict, test and explain."},
 {id:"predict",type:"poll",prompt:"Which shape do you predict will support the most weight?",choices:["Flat paper","Folded accordion","Paper rolled into tubes"],seconds:60},
 {id:"words",type:"cloud",prompt:"What words describe a strong bridge?",seconds:60},
 {id:"check",type:"quick",prompt:"Which test is the fairest?",choices:["Use the same paper and same gap","Use more paper for one bridge","Change the gap and paper together"],correct:0,explanation:"Keep the paper and gap the same so you can compare the bridge shapes fairly.",seconds:90},
 {id:"show",type:"thinkvote",prompt:"Sketch a strong bridge and show where the weight pushes down.",criteria:"Clear design, labeled supports, and a science-based explanation.",seconds:180},
 {id:"reflect",type:"short",prompt:"What did you learn? Explain one improvement to your design.",body:"Use evidence from your test.",seconds:180}
]})}
const modes={teacher:"Teacher directed",student:"Student directed",hybrid:"Hybrid",display:"Class display"};
const selfPaced=s=>s.mode==="student"||s.mode==="hybrid"&&s.released===true;
const studentIndex=(s,r)=>Math.min(s.lesson.steps.length-1,r.handoff!==undefined?r.index:Math.max(r.index,s.floor||0));
function launch(doc,mode,people,now,id){const l=lesson(doc);if(!Object.hasOwn(modes,mode))error("Choose a lesson delivery mode.");const members=[...new Set(people.map(p=>p.id).filter(idOk))];if(!members.length||members.length>120)error("Choose a class with 1–120 active students.");return {id,lesson:l,mode,members,index:0,floor:0,handoff:0,released:false,stage:"open",revealed:[],deadline:(mode==="teacher"||mode==="hybrid")&&interactive.has(l.steps[0].type)&&l.steps[0].seconds?now+l.steps[0].seconds*1000:0,paused:false,remaining:0,started:now}}
const empty=()=>({index:0,answers:{},complete:false});
function openStep(s,index,now){s.index=index;s.stage="open";s.paused=false;s.remaining=0;const x=s.lesson.steps[index];s.deadline=!selfPaced(s)&&s.mode!=="display"&&interactive.has(x.type)&&x.seconds?now+x.seconds*1000:0}
function tick(s,now){if(s?.stage==="open"&&!s.paused&&s.deadline&&now>=s.deadline){s.stage="review";s.deadline=0;return true}return false}
function teacher(s,input,now){if(!s||s.stage==="finished")error("No active lesson.",409);const x=s.lesson.steps[s.index];switch(input.action){
 case "setMode":{if(!["teacher","student","hybrid"].includes(input.mode))error("Choose a teaching mode.");const was=selfPaced(s);s.mode=input.mode;s.released=s.mode==="hybrid"&&input.released===true;const independent=selfPaced(s);if(independent&&!was){s.floor=Math.max(s.floor||0,s.index);s.handoff=(s.handoff||0)+1}if(independent){s.deadline=0;s.paused=false;s.remaining=0;s.stage="open"}else if(was){openStep(s,s.index,now)}break;}
 case "next":if(s.index+1===s.lesson.steps.length){if(selfPaced(s))error("Use End lesson when everyone is ready.");s.stage="finished";s.deadline=0;s.paused=false}else openStep(s,s.index+1,now);break;
 case "back":if(s.index===0)error("This is the first step.");openStep(s,s.index-1,now);break;
 case "end":s.stage="review";s.deadline=0;s.paused=false;s.remaining=0;break;
 case "finish":s.stage="finished";s.deadline=0;s.paused=false;break;
 case "pause":if(s.stage!=="open"||selfPaced(s)||s.mode==="display"||(!s.deadline&&!s.paused))error("No active timer.");if(s.paused){s.deadline=now+s.remaining;s.paused=false;s.remaining=0}else{s.remaining=Math.max(0,s.deadline-now);s.deadline=0;s.paused=true}break;
 case "adjust":if(s.stage!=="open"||selfPaced(s)||s.mode==="display"||!interactive.has(x.type))error("No activity timer.");{const n=Math.max(0,Math.min(2400000,(s.paused?s.remaining:s.deadline?Math.max(0,s.deadline-now):0)+integer(input.seconds,-600,600,0)*1000));if(n===0){s.stage="review";s.deadline=0;s.paused=false;s.remaining=0}else if(s.paused)s.remaining=n;else s.deadline=now+n}break;
 case "reveal":if(!interactive.has(x.type)||s.stage!=="review"||selfPaced(s))error("End the activity before sharing results.");if(!s.revealed.includes(x.id))s.revealed.push(x.id);break;
 default:error("Unknown teacher action.");}return s}
function answer(step,input){if(["poll","quick"].includes(step.type)){if(!Number.isInteger(input.choice)||input.choice<0||input.choice>=step.choices.length)error("Choose an answer.");return {choice:input.choice}}
 if(step.type==="cloud"){const words=clean(input.text,120).split(/[,\s]+/).filter(Boolean);if(!words.length||words.length>3||words.some(x=>x.length>24))error("Enter 1–3 individual words.");return {text:[...new Set(words.map(w=>w.toLowerCase()))].join(" ")}}
 if(["short","video"].includes(step.type)){const text=clean(input.text,1000);if(!text)error("Write or dictate your answer first.");return {text}}
 error("This step does not collect written responses.")}
function student(s,record,input,now){
 if(!s||s.stage==="finished"||s.mode==="display")error("The lesson is not accepting responses.",403);
 const independent=selfPaced(s);const i=independent?studentIndex(s,record):s.index,x=s.lesson.steps[i];if(!x||input.stepId!==x.id||record.complete)error("The activity changed.",409);
 const old=record.answers[x.id];if(independent){record.index=i;record.handoff=s.handoff}
 if(input.action==="answer"){if(!independent&&(s.stage!=="open"||s.paused))error("The activity is paused or closed.",409);if(old?.submitted)error("You already turned in this answer.",409);record.answers[x.id]={...answer(x,input),submitted:true,at:now,hidden:false,approved:false,reaction:"",warning:""}}
 else if(input.action==="advance"){if(!independent)error("Your teacher controls the lesson.",403);if(interactive.has(x.type)&&!old?.submitted)error("Turn in your answer first.");if(record.index>=s.lesson.steps.length-1)record.complete=true;else record.index++}
 else if(input.action==="backStudent"){if(!independent||record.index===0)error("Cannot go back.",403);record.index--}
 else error("Unknown student action.",403);return record}
function moderate(s,r,input){const x=s.lesson.steps[s.index],a=r.answers[x.id];if(!a?.submitted)error("No response to review.");if(input.action==="react"){if(!["like","question","spot"].includes(input.reaction))error("Choose a reaction.");a.reaction=input.reaction}
 else if(input.action==="hide"){a.hidden=!a.hidden;if(a.hidden)a.approved=false}
 else if(input.action==="approve"){if(!["short","video","cloud"].includes(x.type))error("This response does not need approval.");a.approved=!a.approved;a.hidden=false}
 else if(input.action==="clearWarn"){if(s.stage!=="open"&&s.stage!=="review")error("Activity closed.");r.answers[x.id]={submitted:false,hidden:true,warning:"Your teacher cleared this response. Please try respectful classroom work.",reaction:""}}
 else error("Unknown moderation action.");return r}
function aggregate(step,rows,showFreeText=false){const valid=rows.filter(a=>a?.submitted&&!a.hidden),counts=step.choices.map((_,i)=>valid.filter(a=>a.choice===i).length),words=new Map(),responses=[];if(showFreeText){for(const a of valid.filter(a=>a.approved)){if(step.type==="cloud")for(const w of a.text.split(" "))words.set(w,(words.get(w)||0)+1);else if(["short","video"].includes(step.type)&&a.text)responses.push(a.text)}}return {counts,words:[...words].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0])).slice(0,80),responses:[...new Set(responses)].slice(0,30),submitted:rows.filter(a=>a?.submitted).length}}
function projection(s,records,mode,id,roster,now){if(!s||mode==="student"&&!s.members.includes(id))return {lesson:null,serverNow:now};
 const isTeacher=mode==="teacher",rec=records[id]||empty(),i=mode==="student"&&selfPaced(s)?studentIndex(s,rec):s.index,x=s.lesson.steps[i],revealed=s.revealed.includes(x.id)&&s.stage!=="open",own=mode==="student"?rec.answers[x.id]||null:null,step={id:x.id,type:x.type,prompt:x.prompt,body:x.body,choices:x.choices,image:x.image,video:x.video,criteria:x.criteria,read:x.read,seconds:x.seconds};
 if(isTeacher||revealed||(selfPaced(s)&&own?.submitted)){step.correct=x.correct;step.explanation=x.explanation}
 const active={id:s.id,title:s.lesson.title,mode:s.mode,selfPaced:selfPaced(s),released:!!s.released,groupStep:i===s.index,index:i,total:s.lesson.steps.length,stage:s.stage,paused:s.paused,remaining:s.remaining,deadline:selfPaced(s)?0:s.deadline,step,own,complete:mode==="student"?rec.complete:false,canShare:revealed,memberCount:s.members.length};
 if(isTeacher){active.steps=s.lesson.steps.map(y=>({id:y.id,type:y.type,prompt:y.prompt}));active.rows=s.members.filter(k=>roster.some(p=>p.id===k)).map(k=>({id:k,label:roster.find(p=>p.id===k).label,index:studentIndex(s,records[k]||empty()),complete:!!records[k]?.complete,answer:records[k]?.answers[x.id]||null}));active.results=aggregate(x,active.rows.map(r=>r.answer),true);active.report=s.lesson.steps.map(y=>({id:y.id,prompt:y.prompt,type:y.type,submitted:active.rows.filter(r=>records[r.id]?.answers[y.id]?.submitted).length,correct:y.type==="quick"?active.rows.filter(r=>records[r.id]?.answers[y.id]?.choice===y.correct).length:null}));}
 else if(revealed)active.results=aggregate(x,s.members.map(k=>records[k]?.answers[x.id]),true);
 return {lesson:active,serverNow:now}}
g.BobLiveCore={TYPES,modes,selfPaced,interactive,lesson,demo,launch,empty,tick,teacher,student,moderate,projection,idOk,error};
})(typeof window!=="undefined"?window:globalThis);
