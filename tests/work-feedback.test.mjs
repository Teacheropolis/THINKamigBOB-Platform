import {test} from 'node:test';
import assert from 'node:assert/strict';
import {emptyLearner,settingsOf,recordWork,studentProjection,markRead,teacherMessage,rotationOf,chooseThree,coaching,fromEvidence} from '../platform/scripts/work-feedback-core.mjs';
import {recordSubmittedWork,recordLearnerWorkBatch,teacherView,selectThree,deliverTeacher,readFeedback,awardRevision,boostFor,saveSettings} from '../platform/integrations/cloudflare/work-feedback-store.mjs';
import {onRequest} from '../functions/api/work-feedback.js';
const noon=Date.parse('2026-12-25T17:00:00Z');
let serial=0;const uid=()=>String(++serial);
const work=(key='student:a',response='my answer')=>({key,title:'Science activity',type:'writing',response,goal:'Explain the change'});
const prefs=settingsOf({timing:'hour'});
test('one-hour feedback is stored server-side, hidden before due, readable once due, and never graded',()=>{
 const a=recordWork(emptyLearner(),work(),prefs,noon,uid);
 assert.equal(a.messages[0].dueAt,noon+3600000);
 assert.equal(studentProjection(a,noon+3599999).unread,0);
 assert.equal(studentProjection(a,noon+3600000).unread,1);
 assert.equal(recordWork(a,work(),prefs,noon+60,uid),a);
 assert.throws(()=>markRead(a,a.messages[0].id,noon),/not-found/);
 const read=markRead(a,a.messages[0].id,noon+3600000);
 assert.equal(studentProjection(read,noon+3600000).unread,0);
 assert.equal('score' in read.messages[0],false);
 const revised=recordWork(read,work('student:a','improved explanation'),prefs,noon+3601000,uid);
 assert.equal(revised.works[0].revisedAfterFeedback,true);
 assert.equal(revised.messages.length,2);
});
test('separate activities are not overwritten; pending older work is superseded; teacher-only still permits on-demand coaching',()=>{
 let st=recordWork(emptyLearner(),work(),prefs,noon,uid);
 st=recordWork(st,work('student:b'),prefs,noon+1,uid);
 st=recordWork(st,work('student:a','revision'),prefs,noon+2,uid);
 assert.equal(st.works.length,2);assert.equal(st.messages.length,2);
 const off=recordWork(emptyLearner(),work(),settingsOf({timing:'off'}),noon,uid);
 assert.equal(off.messages.length,0);assert.ok(coaching(off.works[0]).next);
});
test('three-student fair rotation, unfinished queue, manual review, carry-over and daily reset',()=>{
 const ids=['a','b','c','d','e','f','g'],states=new Map(ids.map(id=>[id,recordWork(emptyLearner(),work(id),settingsOf(),noon,uid)]));
 let config={settings:settingsOf(),cycle:1,day:null,queue:[]};let chosen=chooseThree(config,states,ids,noon,()=>.2);
 assert.equal(chosen.queue.length,3);config={...config,...chosen};
 assert.deepEqual(chooseThree(config,states,ids,noon,()=>.8).queue,chosen.queue);
 for(const id of chosen.queue){const s=states.get(id);states.set(id,teacherMessage(s,{workId:s.works[0].id,comment:'Good beginning',criteria:['Evidence'],ratings:[2],cycle:1},noon,uid))}
 const next=chooseThree(config,states,ids,noon,()=>.8);assert.equal(next.queue.length,3);assert.ok(next.queue.every(id=>!chosen.queue.includes(id)));
 assert.equal(rotationOf(config,states,ids,noon+86400000).reviewed.length,3);
 assert.equal(rotationOf({...config,settings:settingsOf({policy:'daily'})},states,ids,noon+86400000).reviewed.length,0);
});
test('native evidence records do not claim visual accuracy and reflection adapters have stable IDs',()=>{
 const entry=fromEvidence({id:'p1',type:'Photo',activity:'Bridge',savedAt:noon});assert.equal(entry.artifact,true);assert.equal(entry.response,'');
 assert.match(coaching(entry).limit,/not accuracy/);
 const raw={id:'teacher-only-id',promptId:'p',prompt:'Explain',explanation:'I tried twice',savedAt:noon};
 assert.equal(fromEvidence(raw,'captains-log').key,fromEvidence({...raw,id:undefined},'captains-log').key);
});
class D1{
 rows=new Map();
 prepare(sql){return {bind:(...p)=>({
  first:async()=>this.rows.get(p[0])??null,
  all:async()=>({results:p.filter(x=>this.rows.has(x)).map(owner=>({owner,...this.rows.get(owner)}))}),
  run:async()=>{if(sql.startsWith('INSERT OR IGNORE')){if(this.rows.has(p[0]))return {meta:{changes:0}};this.rows.set(p[0],{look:p[1],rev:1});return {meta:{changes:1}}}
   if(sql.startsWith('UPDATE bob_looks')){const row=this.rows.get(p[1]);if(row?.rev!==p[2])return {meta:{changes:0}};this.rows.set(p[1],{look:p[0],rev:p[2]+1});return {meta:{changes:1}}}
   throw Error('unexpected SQL')},
 })}}
}
test('durable learner scoping, teacher rating and rotation, teacher-approved revision award is idempotent and shares Lifeline ledger',async()=>{
 const db=new D1(),room='class',roster=[{id:'a',label:'A'},{id:'b',label:'B'}];
 await saveSettings(db,room,settingsOf({timing:'immediate',criteria:['Evidence','Reasoning']}));
 await recordSubmittedWork(db,room,'a',work(),noon);
 const a=(await teacherView(db,room,roster,noon)).students[0].works[0];assert.ok(a);
 await selectThree(db,room,['a','b'],noon);
 assert.deepEqual((await teacherView(db,room,roster,noon)).rotation.queue,['a']);
 const s=await deliverTeacher(db,room,'a',{workId:a.id,comment:'Add one detail',ratings:[2,3]},['a','b'],noon);
 assert.equal(s.messages.at(-1).score,5);assert.equal(s.messages.at(-1).maxScore,6);
 assert.equal((await teacherView(db,room,roster,noon)).rotation.reviewed.length,1);
 assert.equal((await teacherView(db,'outside',roster,noon)).students[0].works.length,0);
 await readFeedback(db,room,'a',s.messages.at(-1).id,noon);
 const rev=await recordSubmittedWork(db,room,'a',work('student:a','I revised my answer'),noon+1000);
 const id=rev.works[0].id;await awardRevision(db,room,'a',id);await awardRevision(db,room,'a',id);
 assert.equal((await boostFor(db,room,'a')).balance,1);assert.equal((await boostFor(db,room,'b')).balance,0);
});
test('native sync is idempotent and honors original submission time',async()=>{
 const db=new D1();await saveSettings(db,'r',prefs);
 let v=await recordLearnerWorkBatch(db,'r','a',[{...work('native:one'),nativeAt:noon}],noon+60000);
 assert.equal(v.messages[0].dueAt,noon+3600000);
 v=await recordLearnerWorkBatch(db,'r','a',[{...work('native:one'),nativeAt:noon}],noon+60000);
 assert.equal(v.messages.length,1);
});
function envFor(role='student',id='a',db=new D1()){
 const json=v=>Response.json(v);
 return {BOB_STUDIO:db,PLATFORM_IDENTITY:{fetch:async req=>{
  const u=new URL(req.url);
  if(u.pathname.endsWith('/session'))return json(role==='teacher'?{teacher:{id:'t'}}:{student:{id,classId:'room'}});
  if(u.pathname.endsWith('/roster'))return u.searchParams.get('classId')==='room'?json({roster:{classId:'room',students:[{id:'a',name:'A Sample',active:true},{id:'b',name:'B Sample',active:true}]}}):new Response(null,{status:403});
  if(u.pathname.endsWith('/lesson-steps'))return json({steps:[],studentLabel:'A'});
  if(u.pathname.endsWith('/mission-workspace')){
   if(u.searchParams.get('kind')==='whiteboard-page')return json({page:{},pageCount:1,revision:1});
   if(role==='student'&&u.searchParams.get('kind')==='evidence')return json({entries:[{id:'native-entry',classId:'room',savedAt:Date.now(),type:'Reflection',title:'My writing',detail:'my notes'},{id:'other',classId:'outside',savedAt:Date.now(),title:'hidden'}]});
   return json({work:[],logs:[]});
  }
  return new Response(null,{status:404});
 }}};
}
async function api(env,viewer='a',room='room',action=null,input={},extra='',origin='https://platform.example'){
 const url='https://platform.example/api/work-feedback?classId='+room+'&expected='+viewer+extra;
 const response=await onRequest({request:new Request(url,action?{method:'POST',headers:{origin,'Content-Type':'application/json'},body:JSON.stringify({action,...input})}:{}),env});
 return {status:response.status,data:await response.json()};
}
test('API enforces session, class, same origin, teacher-only send/award, no student impersonation, native source and organizer imports',async()=>{
 const db=new D1(),student=envFor('student','a',db),other=envFor('student','b',db),teacher=envFor('teacher','t',db);
 assert.equal((await api(student,'b')).status,409);assert.equal((await api(student,'a','outside')).status,403);
 assert.equal((await api(student,'a','room','send',{studentId:'b'})).status,403);
 assert.equal((await api(student,'a','room','award-revision',{studentId:'a'})).status,403);
 assert.equal((await api(student,'a','room','submit',{work:work()},'','https://outside.example')).status,403);
 assert.equal((await api(student,'a','room','submit',{work:work('native:forged')})).status,400);
 const submitted=await api(student,'a','room','submit',{work:work()});assert.equal(submitted.status,200);assert.equal(submitted.data.unread,1);
 assert.equal((await api(other,'b')).data.works.length,0);
 assert.equal((await api(teacher,'t','outside')).status,403);
 const view=await api(teacher,'t');assert.equal(view.data.students[0].works.length,1);
 const synced=await api(student,'a','room','sync-native');assert.ok(synced.data.works.some(w=>w.key==='native:native-entry'));assert.ok(!synced.data.works.some(w=>w.key==='native:other'));
 const board=await api(student,'a','room','submit-organizer',{assignmentId:'board',title:'Board'});assert.ok(board.data.works.some(w=>w.key==='whiteboard:board'));
 assert.equal((await api(teacher,'t','room','send',{studentId:'outside',workId:'none'})).status,403);
});
