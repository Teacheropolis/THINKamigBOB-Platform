// Shared feedback data model. No external AI, network evaluation, or automatic grade.
// Classes/roles must be supplied by the real platform service in production.
export const FEEDBACK_WORK_TYPES=Object.freeze([
  {id:'organizer',label:'Whiteboard / organizer',goal:'Explain what you learned using words, evidence and a labeled drawing if requested.',required:['response','evidence','explanation']},
  {id:'writing',label:'Written work / Notebook',goal:'Answer the prompt and support your thinking with a relevant detail.',required:['response','evidence','explanation']},
  {id:'vote',label:'Think & Vote',goal:'Show an accurate answer to the prompt and explain your thinking.',required:['response','explanation']},
  {id:'stem',label:'STEM activity / Evidence Vault',goal:'Explain what you made or tested, include evidence, and describe what you learned.',required:['response','evidence','explanation','artifact']},
]);
const fbFieldLabels={response:'Answer or main idea',evidence:'Supporting evidence',explanation:'Explanation',artifact:'Picture / screenshot / other evidence'};
const fbClean=(v,max=2000)=>typeof v==='string'?v.trim().slice(0,max):'';
export const feedbackClassDay=(now)=>new Date(now).toLocaleDateString('en-CA',{timeZone:'America/New_York'});
const fbId=()=>globalThis.crypto?.randomUUID?.()||'fb-'+Date.now()+'-'+Math.random().toString(36).slice(2);
const fbType=(id)=>FEEDBACK_WORK_TYPES.find(t=>t.id===id)||FEEDBACK_WORK_TYPES[0];
export function feedbackObservation(work){
  const requirements=fbType(work.type).required, present=[],missing=[];
  for(const key of requirements){const value=key==='artifact'?Boolean(work.artifact):Boolean(fbClean(work[key]));(value?present:missing).push(fbFieldLabels[key]);}
  return {present,missing,complete:missing.length===0};
}
export function buildBobWorkFeedback(work,{extended=false}={}){
  const check=feedbackObservation(work), strength=check.present.length?'You included '+check.present.join(', ').toLowerCase()+'.':'You opened the task and can start with one idea.';
  const next=check.missing.length?'Add '+check.missing[0].toLowerCase()+'. Use your own words, drawings or labels.':'Read your response against the goal. Choose one detail and explain how it supports your answer.';
  const prompt=fbType(work.type).goal;
  return {strength,next,question:extended?'Does each part of your work help someone understand the goal? '+prompt:'Which part would you like to improve?',observations:check,limit:'BOB checked which required evidence was included, not its accuracy or quality. Your teacher can review the meaning and grade it.'};
}
export function initialFeedbackRotation(now=Date.now()){
  return {day:feedbackClassDay(now),cycle:1,reviewed:[],queue:[]};
}
export function rolloverFeedbackRotation(rotation,studentIds,now,policy='continue'){
  const day=feedbackClassDay(now), members=new Set(studentIds);
  const clean={day,cycle:rotation?.cycle||1,reviewed:[...new Set(rotation?.reviewed||[])].filter(id=>members.has(id)),queue:[...new Set(rotation?.queue||[])].filter(id=>members.has(id))};
  if(rotation?.day&&rotation.day!==day&&policy==='daily')return {day,cycle:clean.cycle+1,reviewed:[],queue:[]};
  return clean;
}
export function chooseFeedbackStudents(rotation,studentIds,eligibleIds,{now=Date.now(),policy='continue',count=3,rng=Math.random}={}){
  let r=rolloverFeedbackRotation(rotation,studentIds,now,policy);
  // Pending selections stay reserved; don't reroll them. No learner gets a second
  // turn before every active member has had a completed review.
  if(r.queue.length)return r;
  if(studentIds.length&&studentIds.every(id=>r.reviewed.includes(id)))r={...r,cycle:r.cycle+1,reviewed:[]};
  const eligible=new Set(eligibleIds),available=[...new Set(studentIds)].filter(id=>eligible.has(id)&&!r.reviewed.includes(id));
  for(let i=available.length-1;i>0;i--){const j=Math.floor(Math.max(0,Math.min(.999999,rng()))*(i+1));[available[i],available[j]]=[available[j],available[i]];}
  return {...r,queue:available.slice(0,Math.max(0,Math.min(3,count)))};
}
export function completeFeedbackTurn(rotation,studentId){
  return {...rotation,reviewed:[...new Set([...rotation.reviewed,studentId])],queue:rotation.queue.filter(id=>id!==studentId)};
}
export function createFeedbackWork({studentId,type='organizer',response='',evidence='',explanation='',artifact=false,now=Date.now()}={}){
  return {id:fbId(),studentId,type:fbType(type).id,response:fbClean(response),evidence:fbClean(evidence),explanation:fbClean(explanation),artifact:Boolean(artifact),submittedAt:now};
}
export function scheduleBobReview(work,timing,now=Date.now()){
  if(timing==='off')return null;
  return {id:'bob-'+work.id,studentId:work.studentId,workId:work.id,dueAt:now+(timing==='hour'?3600000:0),source:'bob',feedback:buildBobWorkFeedback(work,{extended:true}),read:false};
}
export function releaseDueFeedback(state,now=Date.now()){
  const existing=new Set(state.inbox.map(f=>f.id)),ready=state.pending.filter(f=>f.dueAt<=now&&!existing.has(f.id));
  return {...state,pending:state.pending.filter(f=>f.dueAt>now&&!existing.has(f.id)),inbox:[...state.inbox,...ready.map(f=>({...f,deliveredAt:now}))]};
}
export function submitFeedbackWork(state,work,timing,now=Date.now()){
  const job=scheduleBobReview(work,timing,now);
  // Replace the pending review of an older revision of this same activity.
  const old=state.works.find(w=>w.studentId===work.studentId&&w.type===work.type);
  return releaseDueFeedback({...state,works:[...state.works.filter(w=>w.id!==old?.id),work],pending:[...state.pending.filter(f=>f.workId!==old?.id),...(job?[job]:[])]},now);
}
export function feedbackUnread(state,studentId){return state.inbox.filter(f=>f.studentId===studentId&&!f.read).length;}
export function readStudentFeedback(state,studentId,id){
  return {...state,inbox:state.inbox.map(f=>f.studentId===studentId&&f.id===id?{...f,read:true}:f)};
}
export function sendTeacherWorkFeedback(state,work,{comment,ratings=[],criteria=[]},now=Date.now()){
  const text=fbClean(comment,2000),marks=ratings.map(v=>v===''||v===null||v===undefined?null:Number(v));
  if(marks.some(v=>v!==null&&(!Number.isInteger(v)||v<0||v>3)))throw new Error('Choose a rating from 0 to 3.');
  const rated=marks.length>0&&marks.every(v=>v!==null);
  if(!text&&!marks.some(v=>v!==null))throw new Error('Add a comment or a rubric rating before sending.');
  const entry={id:fbId(),source:'teacher',studentId:work.studentId,workId:work.id,deliveredAt:now,read:false,comment:text,ratings:marks,criteria:criteria.map(x=>fbClean(x,100)),score:rated?marks.reduce((a,b)=>a+b,0):null,maxScore:rated?marks.length*3:null};
  return {...state,inbox:[...state.inbox,entry],rotation:completeFeedbackTurn(state.rotation,work.studentId)};
}
