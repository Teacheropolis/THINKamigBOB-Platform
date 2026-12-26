import assert from 'node:assert/strict';
import {test} from 'node:test';
import {FEEDBACK_WORK_TYPES,initialFeedbackRotation,chooseFeedbackStudents,completeFeedbackTurn,createFeedbackWork,buildBobWorkFeedback,submitFeedbackWork,releaseDueFeedback,feedbackUnread,readStudentFeedback,sendTeacherWorkFeedback} from '../../platform/scripts/feedback-workflow.mjs';
const day=Date.parse('2026-12-25T15:00:00Z'), roster=['a','b','c','d','e','f','g','h'];
const state=()=>({works:[],pending:[],inbox:[],rotation:initialFeedbackRotation(day)});
test('three random students, hold unfinished selection, finish full class before repeat',()=>{
 let r=initialFeedbackRotation(day),seen=[];
 for(let n=0;n<3;n++){
   r=chooseFeedbackStudents(r,roster,roster,{now:day,rng:()=>.4});
   assert.equal(r.queue.length,n===2?2:3);
   assert.deepEqual(chooseFeedbackStudents(r,roster,roster,{now:day,rng:()=>.8}).queue,r.queue);
   for(const id of [...r.queue]){assert.ok(!seen.includes(id));seen.push(id);r=completeFeedbackTurn(r,id);}
 }
 assert.equal(seen.length,8);
 assert.equal(chooseFeedbackStudents(r,roster,roster,{now:day}).cycle,2);
});
test('daily restart and continue-cycle across dates, missing work skipped but not counted',()=>{
 let r=chooseFeedbackStudents(initialFeedbackRotation(day),roster,['a','b'],{now:day});for(const id of [...r.queue])r=completeFeedbackTurn(r,id);
 const next=day+86400000;
 assert.deepEqual(chooseFeedbackStudents(r,roster,['a','b'],{now:next,policy:'continue'}).queue,[]);
 assert.equal(chooseFeedbackStudents(r,roster,['a','b'],{now:next,policy:'daily'}).queue.length,2);
});
test('BOB immediate and hour-delayed release exactly once, per-student unread and read',()=>{
 const a=createFeedbackWork({studentId:'a',type:'writing',response:'My idea',now:day}),b=createFeedbackWork({studentId:'b',type:'stem',evidence:'A drawing',now:day});
 let s=submitFeedbackWork(state(),a,'immediate',day);s=submitFeedbackWork(s,b,'hour',day);
 assert.equal(feedbackUnread(s,'a'),1);assert.equal(feedbackUnread(s,'b'),0);
 s=releaseDueFeedback(s,day+3599999);assert.equal(s.inbox.length,1);
 s=releaseDueFeedback(s,day+3600000);assert.equal(feedbackUnread(s,'b'),1);
 s=releaseDueFeedback(s,day+7200000);assert.equal(s.inbox.length,2);
 s=readStudentFeedback(s,'a',s.inbox[1].id);assert.equal(feedbackUnread(s,'b'),1);
 s=readStudentFeedback(s,'b',s.inbox[1].id);assert.equal(feedbackUnread(s,'b'),0);
});
test('revision supersedes an undelivered review and BOB never generates a grade',()=>{
 const a=createFeedbackWork({studentId:'a',response:'first',now:day}),b=createFeedbackWork({studentId:'a',response:'revised',now:day+1000});
 let s=submitFeedbackWork(state(),a,'hour',day);s=submitFeedbackWork(s,b,'hour',day+1000);
 assert.equal(s.pending.length,1);assert.equal(s.pending[0].workId,b.id);
 for(const type of FEEDBACK_WORK_TYPES){const f=buildBobWorkFeedback(createFeedbackWork({studentId:'a',type:type.id,response:'test'}),{extended:true});assert.ok(f.limit.includes('not its accuracy'));assert.equal(f.score,undefined);}
});
test('teacher may send anytime; only teacher ratings are totaled, manual review counts once',()=>{
 const work=createFeedbackWork({studentId:'c',response:'test'});let s=submitFeedbackWork(state(),work,'off',day);
 s=sendTeacherWorkFeedback(s,work,{comment:'Add a detail',ratings:[2,3,1],criteria:['Answer','Evidence','Explain']},day);
 assert.equal(s.inbox[0].score,6);assert.equal(s.inbox[0].maxScore,9);assert.equal(feedbackUnread(s,'c'),1);
 s=sendTeacherWorkFeedback(s,work,{comment:'Try again',ratings:['',2,''],criteria:['A','B','C']},day);
 assert.deepEqual(s.rotation.reviewed,['c']);assert.equal(s.inbox[1].score,null);
});
