// Shared coaching and review model for native classroom activities.
// No automatic grades, image recognition, or external AI. Work and teacher comments
// are private; only evidence explicitly included in a submission is checked.
export const WORK_TYPES = Object.freeze({
  organizer:'Whiteboard / graphic organizer', writing:'Writing / Notebook',
  vote:'Think & Vote', stem:'STEM / hands-on activity', evidence:'Evidence Vault',
  reflection:'Looksee / reflection', activity:'ThinkTank / other activity',
});
export const DEFAULT_FEEDBACK_SETTINGS=Object.freeze({timing:'immediate',help:'guided',policy:'continue',criteria:['Answers the prompt','Uses relevant evidence','Explains the idea']});
const text=(v,n=1200)=>typeof v==='string'?v.trim().slice(0,n):'';
export const validFeedbackId=v=>typeof v==='string'&&v.length>0&&v.length<=250&&!/[\x00-\x1f]/.test(v);
export const classDay=now=>new Date(now).toLocaleDateString('en-CA',{timeZone:'America/New_York'});
export const emptyLearner=()=>({works:[],messages:[]});
export function settingsOf(v={}){
 const timing=['immediate','hour','off'].includes(v.timing)?v.timing:'immediate';
 const help=['quick','guided','step','off'].includes(v.help)?v.help:'guided';
 const policy=v.policy==='daily'?'daily':'continue';
 const criteria=Array.isArray(v.criteria)?v.criteria.slice(0,6).map(x=>text(x,100)).filter(Boolean):[];
 return {timing,help,policy,criteria:criteria.length?criteria:[...DEFAULT_FEEDBACK_SETTINGS.criteria]};
}
export function normalizeWork(v){
 if(!validFeedbackId(v?.key)||!Object.hasOwn(WORK_TYPES,v.type)||!text(v.title,100))throw Error('invalid-work');
 return {key:v.key,type:v.type,title:text(v.title,100),goal:text(v.goal,350),response:text(v.response),evidence:text(v.evidence),explanation:text(v.explanation),
  artifact:v.artifact===true,completed:v.completed===true,source:text(v.source,40)||'student',sourceRef:text(v.sourceRef,150)};
}
export function coaching(work,help='guided',extended=false){
 const seen=[],missing=[];
 if(work.response)seen.push('a written answer or notes');
 if(work.evidence)seen.push('a supporting detail');
 if(work.explanation)seen.push('an explanation');
 if(work.artifact)seen.push('a visual or linked evidence entry');
 if(work.completed)seen.push('a completion record');
 if(!work.response&&!work.artifact&&!work.completed)missing.push('Start with one answer, sketch, observation or example.');
 if(work.type==='writing'||work.type==='reflection'||work.type==='vote'||work.type==='organizer'){if(!work.explanation)missing.push('Explain how your work answers the prompt.');}
 if(work.type==='stem'||work.type==='evidence'){if(!work.evidence&&!work.artifact)missing.push('Include an observation, measurement, labeled drawing, or other evidence.');}
 const strength=seen.length?'You included '+seen.join(', ')+'.':'You are ready to start with one idea.';
 const next=missing[0]||'Compare your work with the directions and improve one specific detail.';
 const question=extended||help==='step'||help==='guided'?'What does your strongest detail show? '+(work.goal?'Check the goal: '+work.goal:'Explain why it matters.'):'';
 return {strength:help==='quick'&&!extended?'Start with one clear idea.':strength,next,question:help==='quick'&&!extended?'':question,seen,missing,limit:'BOB checks evidence presence, not accuracy, quality, or the correctness of pictures and links. Your teacher makes grading decisions.'};
}
function uuid(){return globalThis.crypto.randomUUID()}
export function recordWork(state,raw,settings,now=Date.now(),id=uuid){
 const work=normalizeWork(raw),previous=state.works.find(w=>w.key===work.key);
 // A repeated save, polling retry, or second source event does not generate new feedback.
 if(previous&&JSON.stringify(normalizeWork(previous))===JSON.stringify(work))return state;
 const submission={...work,id:id(),submittedAt:now,revision:(previous?.revision||0)+1};
 const revised=!!previous&&state.messages.some(m=>m.workId===previous.id&&m.read&&m.dueAt<=now);
 submission.revisedAfterFeedback=revised;
 // Preserve prior delivered feedback; replace only still-pending BOB jobs for this work.
 const messages=state.messages.filter(m=>!(m.source==='bob'&&m.workId===previous?.id&&m.dueAt>now));
 if(settings.timing!=='off')messages.push({id:id(),source:'bob',workId:submission.id,workKey:work.key,title:work.title,type:work.type,
  dueAt:now+(settings.timing==='hour'?3600000:0),read:false,feedback:coaching(work,'guided',true)});
 return {works:[...state.works.filter(w=>w.key!==work.key),submission],messages};
}
export function studentProjection(state,now=Date.now()){
 const messages=state.messages.filter(m=>m.dueAt<=now).sort((a,b)=>b.dueAt-a.dueAt);
 return {works:state.works,messages,pending:state.messages.filter(m=>m.dueAt>now).map(m=>({title:m.title,dueAt:m.dueAt,workKey:m.workKey})),unread:messages.filter(m=>!m.read).length};
}
export function markRead(state,id,now=Date.now()){
 if(!state.messages.some(m=>m.id===id&&m.dueAt<=now))throw Error('feedback-not-found');
 return {...state,messages:state.messages.map(m=>m.id===id?{...m,read:true}:m)};
}
export function teacherMessage(state,{workId,comment,ratings,criteria,cycle},now=Date.now(),id=uuid){
 const work=state.works.find(w=>w.id===workId);
 if(!work)throw Error('work-changed');
 const labels=criteria.slice(0,6).map(c=>text(c,100)).filter(Boolean);
 const marks=labels.map((_,i)=>ratings?.[i]===null||ratings?.[i]===''||ratings?.[i]===undefined?null:Number(ratings[i]));
 if(marks.some(v=>v!==null&&(!Number.isInteger(v)||v<0||v>3)))throw Error('invalid-rating');
 const message=text(comment,2000);if(!message&&marks.every(v=>v===null))throw Error('add-feedback');
 const full=marks.length&&marks.every(v=>v!==null);
 return {...state,messages:[...state.messages,{id:id(),source:'teacher',workId,workKey:work.key,title:work.title,type:work.type,
  comment:message,criteria:labels,ratings:marks,score:full?marks.reduce((a,b)=>a+b,0):null,maxScore:full?labels.length*3:null,
  dueAt:now,read:false,cycle}]};
}
export function rotationOf(config,states,ids,now=Date.now()){
 const day=classDay(now),settings=settingsOf(config.settings);
 const reset=config.day&&config.day!==day&&settings.policy==='daily';
 const cycle=(config.cycle||1)+(reset?1:0);
 const reviewed=ids.filter(id=>states.get(id)?.messages.some(m=>m.source==='teacher'&&m.cycle===cycle));
 const queue=(reset?[]:config.queue||[]).filter(id=>ids.includes(id)&&!reviewed.includes(id));
 return {day,cycle,reviewed,queue};
}
export function chooseThree(config,states,ids,now=Date.now(),rng=Math.random,additionalEligible=[]){
 let r=rotationOf(config,states,ids,now);
 if(r.queue.length)return r;
 if(ids.length&&r.reviewed.length===ids.length)r={...r,cycle:r.cycle+1,reviewed:[]};
 const available=ids.filter(id=>(states.get(id)?.works.length||additionalEligible.includes(id))&&!r.reviewed.includes(id));
 for(let i=available.length-1;i>0;i--){const j=Math.floor(Math.min(.999999,Math.max(0,rng()))*(i+1));[available[i],available[j]]=[available[j],available[i]]}
 return {...r,queue:available.slice(0,3)};
}
export function fromEvidence(entry,kind='evidence'){
 const reflection=kind==='captains-log', type=reflection?'reflection':entry.type==='Reflection'?'writing':'evidence';
 const id=reflection?entry.promptId+'-'+entry.savedAt:entry.id;
 if(!validFeedbackId(id))throw Error('invalid-native-work');
 return normalizeWork({key:'native:'+id,type,title:entry.activity||entry.title||entry.prompt||'Classroom evidence',
  goal:reflection?entry.prompt:'',response:reflection?entry.explanation:entry.detail||'',evidence:reflection?(entry.followUps||[]).map(x=>x.answer).filter(Boolean).join('\n'):'',
  explanation:reflection?entry.explanation:'',artifact:!reflection&&entry.type!=='Reflection'&&!!entry.type,source:'native',sourceRef:id});
}

export function teacherAnytimeNote(state,{title,comment},now=Date.now(),id=uuid){
 const message=text(comment,2000);if(!message)throw Error('add-feedback');
 return {...state,messages:[...state.messages,{id:id(),source:'teacher',workId:null,workKey:null,title:text(title,100)||'Teacher check-in',type:'activity',comment:message,criteria:[],ratings:[],score:null,maxScore:null,dueAt:now,read:false,cycle:null}]};
}
