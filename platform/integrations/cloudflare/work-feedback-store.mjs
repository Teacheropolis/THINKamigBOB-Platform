import {emptyLearner,settingsOf,recordWork,studentProjection,rotationOf,chooseThree,markRead,teacherMessage,teacherAnytimeNote} from '../../scripts/work-feedback-core.mjs';
// Reuse the existing private, revisioned D1 JSON row store, with a distinct namespace.
// One row per learner and one class settings row; no roster names, images or credentials stored.
const key=(room,student)=>JSON.stringify(['work-feedback-v1',room,student||'settings']);
const MAX_BYTES=700000;
export async function readRow(db,k,fallback){
 const row=await db.prepare('SELECT look,rev FROM bob_looks WHERE owner=?').bind(k).first();
 return {rev:row?.rev||0,value:row?JSON.parse(row.look):fallback};
}
async function mutate(db,k,fallback,fn){
 for(let attempt=0;attempt<5;attempt++){
  const {rev,value}=await readRow(db,k,fallback),next=fn(value);
  if(next===value||JSON.stringify(next)===JSON.stringify(value))return value;
  const json=JSON.stringify(next);
  if(new TextEncoder().encode(json).length>MAX_BYTES)throw Object.assign(Error('feedback-storage-full'),{status:507});
  const stmt=rev?db.prepare('UPDATE bob_looks SET look=?,rev=rev+1 WHERE owner=? AND rev=?').bind(json,k,rev):
    db.prepare('INSERT OR IGNORE INTO bob_looks(owner,look,rev) VALUES (?,?,1)').bind(k,json);
  if((await stmt.run()).meta?.changes===1)return next;
 }
 throw Object.assign(Error('feedback-changed-retry'),{status:409});
}
export async function configFor(db,room){return (await readRow(db,key(room),{settings:settingsOf(),day:null,cycle:1,queue:[]})).value}
export async function learnerFor(db,room,id){return (await readRow(db,key(room,id),emptyLearner())).value}
export async function recordSubmittedWork(db,room,id,work,now=Date.now()){
 const config=await configFor(db,room),settings=settingsOf(config.settings);
 return mutate(db,key(room,id),emptyLearner(),state=>recordWork(state,work,settings,now));
}
export async function recordLearnerWorkBatch(db,room,id,works,now=Date.now()){
 const config=await configFor(db,room),settings=settingsOf(config.settings);
 return mutate(db,key(room,id),emptyLearner(),state=>works.reduce((s,w)=>recordWork(s,w,settings,Number.isFinite(w.nativeAt)?Math.min(now,w.nativeAt):now),state));
}
export async function readLearners(db,room,ids){
 const result=new Map(ids.map(id=>[id,emptyLearner()]));
 for(let offset=0;offset<ids.length;offset+=40){
  const batch=ids.slice(offset,offset+40),keys=batch.map(id=>key(room,id));
  const rows=await db.prepare('SELECT owner,look FROM bob_looks WHERE owner IN ('+keys.map(()=>'?').join(',')+')').bind(...keys).all();
  for(const row of rows.results||[]){const id=JSON.parse(row.owner)[2];if(result.has(id))result.set(id,JSON.parse(row.look))}
 }
 return result;
}
export async function teacherView(db,room,roster,now){
 const ids=roster.map(s=>s.id),states=await readLearners(db,room,ids),config=await configFor(db,room);
 return {settings:settingsOf(config.settings),rotation:rotationOf(config,states,ids,now),students:roster.map(s=>({
  ...s,works:states.get(s.id).works.map(w=>({id:w.id,key:w.key,title:w.title,type:w.type,submittedAt:w.submittedAt,revision:w.revision,revisedAfterFeedback:w.revisedAfterFeedback})),
  unread:studentProjection(states.get(s.id),now).unread
 }))};
}
export async function saveSettings(db,room,input){
 return mutate(db,key(room),{settings:settingsOf(),cycle:1,queue:[]},c=>({...c,settings:settingsOf(input)}));
}
export async function selectThree(db,room,ids,now,additionalEligible=[]){
 const states=await readLearners(db,room,ids);
 return mutate(db,key(room),{settings:settingsOf(),cycle:1,queue:[]},c=>{const r=chooseThree(c,states,ids,now,Math.random,additionalEligible);return {...c,day:r.day,cycle:r.cycle,queue:r.queue}});
}
export async function deliverTeacher(db,room,id,input,ids,now){
 // Initialize rollover before assigning a cycle to this completed review.
 const states=await readLearners(db,room,ids);
 const config=await mutate(db,key(room),{settings:settingsOf(),cycle:1,queue:[]},c=>{const r=rotationOf(c,states,ids,now);return {...c,day:r.day,cycle:r.cycle,queue:r.queue}});
 return mutate(db,key(room,id),emptyLearner(),s=>teacherMessage(s,{...input,criteria:settingsOf(config.settings).criteria,cycle:config.cycle},now));
}
export async function readFeedback(db,room,id,message,now){return mutate(db,key(room,id),emptyLearner(),s=>markRead(s,message,now))}

// The Lifeline balance is the existing class-scoped BrainBoost ledger. Award only
// after a teacher verifies a changed revision made after a learner read feedback.
// Keep the idempotency marker in that same CAS-protected row as the balance.
const boostKey=(room,id)=>JSON.stringify(['think-vote-live-v1',room,'lifelines',id]);
export async function boostFor(db,room,id){const {value}=await readRow(db,boostKey(room,id),{});return {balance:Number.isSafeInteger(value.balance)?value.balance:0,awards:Array.isArray(value.feedbackAwards)?value.feedbackAwards:[]}}
export async function awardRevision(db,room,id,workId){
 const state=await learnerFor(db,room,id),w=state.works.find(w=>w.id===workId);
 if(!w?.revisedAfterFeedback)throw Object.assign(Error('revision-not-eligible'),{status:400});
 return mutate(db,boostKey(room,id),{},row=>{
  const awards=Array.isArray(row.feedbackAwards)?row.feedbackAwards:[];
  if(awards.includes(workId))return row;
  return {...row,balance:(Number.isSafeInteger(row.balance)?row.balance:0)+1,feedbackAwards:[...awards,workId]};
 });
}

export async function deliverAnytimeNote(db,room,id,input,now){return mutate(db,key(room,id),emptyLearner(),s=>teacherAnytimeNote(s,input,now))}
