/* Lifelines classroom rules. Same pure logic on live server and fictional rehearsal. */
(function(g){"use strict";
 const LEVELS=[
 [1,"Intensive individualized support","May need continuous adult/aide assistance, individualized access, adaptive materials or alternate communication."],
 [2,"Substantial support","Frequent individualized prompts, modeling, small steps and access supports."],
 [3,"Regular scaffolding","Occasional prompts, check-ins and structured practice."],
 [4,"Mostly independent","Grade-level work with occasional coaching."],
 [5,"Advanced / enrichment","Ready for extension, independent challenges or greater depth."]];
 const FREE_KINDS=["technology","accessibility","safety"], KINDS=["coaching",...FREE_KINDS];
 const QUICK_REPLIES=["I'm coming to help.","Try asking a classmate first.","Check BOB’s directions, then tell me what is still unclear.","Please bring your group together.","I’ll explain this to the class."];
 const ACTIONS=["lifelineStart","lifelineJoin","lifelineReply","lifelineTeacherReply","lifelineClose","lifelineRead","lifelineWaive","lifelineGroupReply","lifelineMerge","lifelineSupport","lifelineTeacherStart","awardBoost"];
 const text=(v,max=350)=>typeof v==="string"?v.trim().slice(0,max):"";
 const fail=(status,message)=>{throw Object.assign(new Error(message),{status})};
 function day(now){return new Intl.DateTimeFormat("en-CA",{timeZone:"America/New_York",year:"numeric",month:"2-digit",day:"2-digit"}).format(now)}
 function week(now){const parts=new Intl.DateTimeFormat("en-US",{timeZone:"America/New_York",year:"numeric",month:"numeric",day:"numeric"}).formatToParts(now),get=k=>Number(parts.find(p=>p.type===k).value),d=new Date(Date.UTC(get("year"),get("month")-1,get("day")));d.setUTCDate(d.getUTCDate()-((d.getUTCDay()+6)%7));return d.toISOString().slice(0,10)}
 function profile(v){const level=Number(v?.level);return {level:Number.isInteger(level)&&level>=1&&level<=5?level:null,allowance:v?.allowance==="unlimited"?"unlimited":Number.isInteger(v?.allowance)&&v.allowance>=0&&v.allowance<=20?v.allowance:3,freeCoaching:v?.freeCoaching===true}}
 function person(v,now){const w=week(now),base=v||{};return {week:w,used:base.week===w?Math.max(0,Number(base.used)||0):0,balance:Number.isSafeInteger(base.balance)?base.balance:0,profile:profile(base.profile),threads:(Array.isArray(base.threads)?base.threads:[]).slice(-24).map(t=>({...t,kind:KINDS.includes(t.kind)?t.kind:t.kind==="teacher"?"teacher":"coaching",charged:typeof t.charged==="boolean"?t.charged:!t.kind,week:t.week||base.week||w,unread:typeof t.unread==="boolean"?t.unread:!!(t.open&&t.messages?.at(-1)?.from==="student")})),seen:Array.isArray(base.seen)?base.seen.slice(-100):[]}}
 const remaining=v=>v.profile.allowance==="unlimited"?null:Math.max(0,v.profile.allowance-v.used);
 const norm=v=>text(v,350).normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}\s]/gu," ").replace(/\s+/g," ").trim();
 // Conservative local matching within the same activity and school day. Teacher can link
 // different phrasings; no external AI, and sensitive requests never enter groups.
 const stop=new Set("i we me us our my the a an do does did should could would please to of on in this that it is are be".split(" "));
 function similar(a,b){if(a===b)return true;const ax=a.split(" "),bx=b.split(" "),neg=x=>x.some(t=>["not","no","never","cannot","cant","dont","doesnt"].includes(t)),intent=x=>x.find(t=>["how","why","where","what","when","which","who","can"].includes(t))||"";if(neg(ax)!==neg(bx)||intent(ax)!==intent(bx))return false;const A=new Set(ax.filter(t=>!stop.has(t))),B=new Set(bx.filter(t=>!stop.has(t))),shared=[...A].filter(t=>B.has(t)).length;return shared>=3&&shared/new Set([...A,...B]).size>=.8}
 const threshold=n=>n>=2?Math.max(2,Math.ceil(n*.45)):0;
 const groups=(all,ids,now)=>{
  const date=day(now),rows=[];for(const id of ids){for(const t of all[id]?.threads||[]){if(t.kind==="coaching"&&t.day===date&&t.questionKey&&t.activityKey)rows.push({studentId:id,thread:t})}}
  rows.sort((a,b)=>(a.thread.created||0)-(b.thread.created||0)||a.thread.id.localeCompare(b.thread.id));
  const sets=[];const match=(a,b)=>a.thread.activityKey===b.thread.activityKey&&(similar(a.thread.questionKey,b.thread.questionKey)||(a.thread.teamId&&a.thread.teamId===b.thread.teamId)||(a.thread.linkedKey&&a.thread.linkedKey===b.thread.linkedKey));
  for(const row of rows){const hits=sets.filter(s=>s.some(r=>match(r,row)));if(!hits.length)sets.push([row]);else{const merged=[...hits.flat(),row];for(const hit of hits)sets.splice(sets.indexOf(hit),1);sets.push(merged)}}
  return sets.map(rows=>{const r=rows.sort((a,b)=>(a.thread.created||0)-(b.thread.created||0)||a.thread.id.localeCompare(b.thread.id))[0],count=new Set(rows.map(x=>x.studentId)).size;return {id:r.thread.id,activity:r.thread.activity||"Class work",question:r.thread.question||"Shared question",rows,count,open:rows.filter(x=>x.thread.open).length,classWide:threshold(ids.length)>0&&count>=threshold(ids.length)}})
 };
 function refund(v,t){if(!t.charged||t.refunded)return false;t.refunded=true;v.balance++;if(t.week===v.week)v.used=Math.max(0,v.used-1);return true}
 function reconcile(all,ids,now){for(const group of groups(all,ids,now)){if(group.classWide)for(const row of group.rows){const v=all[row.studentId];refund(v,row.thread);row.thread.classWide=true}}}
 function view(v,teacher=false){const p=v.profile;const threads=v.threads.map(t=>{const {questionKey,activityKey,linkedKey,teamId,day,groupReplySeen,...rest}=t;if(!teacher)delete rest.question;return rest});return {week:v.week,used:v.used,remaining:remaining(v),allowance:p.allowance,freeCoaching:p.freeCoaching,balance:v.balance,threads,unread:v.threads.filter(t=>t.unread).length,...(teacher?{profile:p}:{})}}
 function project(all,ids,now,roster,studentId){if(studentId)return view(all[studentId]||person(null,now));const list=roster.map(p=>({id:p.id,label:p.label,...view(all[p.id]||person(null,now),true)}));return {students:list,threshold:threshold(ids.length),classSize:ids.length,unread:list.reduce((n,p)=>n+p.unread,0),groups:groups(all,ids,now).map(x=>({id:x.id,activity:x.activity,question:x.question,count:x.count,open:x.open,classWide:x.classWide,students:[...new Set(x.rows.map(r=>r.studentId))],refunded:x.rows.filter(r=>r.thread.refunded).length}))}}
 function action(all,ids,now,mode,studentId,input,makeId=()=>g.crypto.randomUUID(),deferReconcile=false){
  const teacher=mode==="teacher",act=input.action,mark=input.requestId&&text(input.requestId,80),target=teacher?input.studentId:studentId;
  const get=id=>all[id]||(all[id]=person(null,now)),seen=v=>mark&&v.seen.includes(mark),remember=v=>{if(mark&&!v.seen.includes(mark))v.seen=[...v.seen,mark].slice(-100)};
  const requireTarget=()=>{if(!target||(teacher&&!ids.includes(target)))fail(403,"Student not in this class.");return get(target)};
  const newThread=(v,props,message,from="student")=>{const t={id:makeId(),open:true,created:now,day:day(now),week:v.week,unread:from==="student",messages:[{from,text:message,at:now}],...props};v.threads.push(t);if(v.threads.length>24){const old=v.threads.findIndex(x=>!x.open);v.threads.splice(old<0?0:old,1)}return t};
  const reply=(v,t,message,from)=>{if(!t||!t.open)fail(409,"This Lifeline is closed.");if(!message)fail(400,"Write a reply first.");t.messages.push({from,text:message,at:now});t.messages=t.messages.slice(-30);t.unread=from==="student";remember(v)};
  if(!teacher&&!["lifelineStart","lifelineJoin","lifelineReply"].includes(act))fail(403,"Only your teacher can do that.");
  if(act==="lifelineGroupReply"||act==="lifelineMerge"){
   if(!teacher)fail(403,"Teacher only.");
   const list=groups(all,ids,now);
   if(act==="lifelineGroupReply"){const group=list.find(x=>x.id===input.groupId);if(!group)fail(404,"Question group not found.");const message=text(input.text);if(!message)fail(400,"Write a reply first.");const rows=group.rows.filter(r=>r.thread.open);for(const r of rows){const v=get(r.studentId);if(mark&&r.thread.groupReplySeen?.includes(mark))continue;r.thread.messages.push({from:"teacher",text:message,at:now});r.thread.messages=r.thread.messages.slice(-30);r.thread.unread=false;if(mark)r.thread.groupReplySeen=[...(r.thread.groupReplySeen||[]),mark].slice(-30)}}
   else{const anchors=Array.isArray(input.groupIds)?input.groupIds:[],chosen=list.filter(x=>x.rows.some(r=>anchors.includes(r.thread.id)));if(chosen.length===1&&anchors.length>=2&&anchors.every(id=>chosen[0].rows.some(r=>r.thread.id===id)))return;if(chosen.length<2)fail(400,"Choose at least two question groups.");if(new Set(chosen.flatMap(x=>x.rows.map(r=>r.thread.activityKey))).size!==1)fail(400,"Only combine questions about the same activity.");const linked=chosen[0].rows[0].thread.linkedKey||makeId();for(const gr of chosen)for(const r of gr.rows)r.thread.linkedKey=linked}
   if(!deferReconcile)reconcile(all,ids,now);return
  }
  const v=requireTarget();if(seen(v))return;
  if(act==="lifelineSupport"){if(!teacher)fail(403,"Teacher only.");const p=profile(input.profile);if(input.profile?.level!=null&&p.level===null)fail(400,"Choose a support level from 1–5.");v.profile=p}
  else if(act==="awardBoost"){if(!teacher)fail(403,"Teacher only.");v.balance++}
  else if(act==="lifelineTeacherStart"){if(!teacher)fail(403,"Teacher only.");const message=text(input.text);if(!message)fail(400,"Write a message first.");newThread(v,{kind:"teacher",charged:false},message,"teacher")}
  else if(act==="lifelineStart"){
   const message=text(input.text),kind=KINDS.includes(input.kind)?input.kind:"coaching";if(!message)fail(400,"Tell your teacher what you need help with.");
   if(kind!=="coaching"){const prior=v.threads.find(t=>t.open&&t.kind===kind);if(prior)reply(v,prior,message,"student");else newThread(v,{kind,charged:false},message);}
   else{
    const activity=text(input.activity,100)||"Class work",question=message,activityKey=norm(activity),questionKey=norm(question);
    if(!questionKey)fail(400,"Write your question.");
    const prior=v.threads.find(t=>t.open&&t.day===day(now)&&t.kind==="coaching"&&t.activityKey===activityKey&&t.questionKey===questionKey);
    if(prior){reply(v,prior,message,"student");remember(v);return}
    const existing=groups(all,ids,now).find(gr=>gr.rows.some(r=>r.thread.activityKey===activityKey&&similar(r.thread.questionKey,questionKey))),common=existing&&threshold(ids.length)>0&&new Set([...existing.rows.map(r=>r.studentId),target]).size>=threshold(ids.length);
    const charge=!common&&!v.profile.freeCoaching;
    if(charge&&remaining(v)===0)fail(403,"You've used your coaching Lifelines. Join a team, or ask for free accessibility, technology or safety help.");
    if(charge){v.used++;v.balance--}
    const team=input.team===true,teamId=team?makeId():undefined,teamCode=team?teamId.replace(/-/g,"").slice(0,10).toUpperCase():undefined;
    const tried=text(input.tried,160);newThread(v,{kind,charged:charge,classWide:!!common,activity,question,activityKey,questionKey,tried,teamId,teamCode},message);
   }
  }else if(act==="lifelineJoin"){
   const code=text(input.code,16).replace(/\s/g,"").toUpperCase();if(!code)fail(400,"Enter your teammate’s code.");
   const row=ids.flatMap(id=>(all[id]?.threads||[]).map(thread=>({id,thread}))).find(r=>r.thread.open&&r.thread.day===day(now)&&r.thread.teamCode===code&&r.thread.teamId);
   if(!row)fail(404,"Team code not found. Ask your teammate or teacher.");
   if(v.threads.some(t=>t.teamId===row.thread.teamId))fail(409,"You already joined this team's Lifeline.");
   const t=row.thread;newThread(v,{kind:"coaching",charged:false,activity:t.activity,activityKey:t.activityKey,question:t.question,questionKey:t.questionKey,teamId:t.teamId,teamCode:code,linkedKey:t.linkedKey},"I joined my classmate’s team question.");
  }else{
   const t=v.threads.find(x=>x.id===input.threadId);if(!t)fail(404,"Lifeline not found.");
   if(act==="lifelineClose"&&teacher){t.open=false;t.unread=false}
   else if(act==="lifelineRead"&&teacher)t.unread=false;
   else if(act==="lifelineWaive"&&teacher){if(!refund(v,t))fail(409,"No point is owed for this Lifeline.");t.waived=true}
   else if(act==="lifelineReply"&&!teacher||act==="lifelineTeacherReply"&&teacher)reply(v,t,text(input.text),teacher?"teacher":"student");
   else fail(403,"That action is not available.");
  }
  remember(v);if(!deferReconcile)reconcile(all,ids,now)
 }
 g.LifelinesCore={ACTIONS,LEVELS,QUICK_REPLIES,FREE_KINDS,day,week,profile,person,remaining,threshold,similar,groups,reconcile,project,view,action};
 if(typeof module!=="undefined")module.exports=g.LifelinesCore;
})(typeof window!=="undefined"?window:globalThis);
