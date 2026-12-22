import test from 'node:test';
import assert from 'node:assert/strict';
import { unreadTeacherReplies, prioritizeReplyThreads } from '../../platform/scripts/student-reply-inbox.mjs';
import { staging } from '../../scripts/pocket-rehearsal/fixture.mjs';

test('unread human replies are first, automatic replies are not counted, read threads stay in original order',()=>{
  const old={id:'old',seen:0,replies:[{at:100,text:'Teacher'}]};
  const recent={id:'recent',seen:0,replies:[]};
  const auto={id:'auto',seen:0,replies:[{at:300,bob:true,text:'Bob'}]};
  const read={id:'read',seen:200,replies:[{at:200,text:'Teacher'}]};
  assert.deepEqual(unreadTeacherReplies(auto),[]);
  assert.deepEqual(unreadTeacherReplies(read),[]);
  assert.equal(unreadTeacherReplies(old).length,1);
  assert.deepEqual(prioritizeReplyThreads([recent,auto,read,old]).map(item=>item.id),['old','recent','auto','read']);
  old.seen=100;
  assert.deepEqual(unreadTeacherReplies(old),[]);
  old.replies.push({at:101,text:'Another teacher reply'});
  assert.deepEqual(unreadTeacherReplies(old).map(r=>r.text),['Another teacher reply']);
});

test('student acknowledges only the chosen conversation and cannot mark another student’s message',async()=>{
  const f=staging();
  try {
    f.authEnv.POCKET_INBOX_REPLY_ENABLED='true';
    f.identityEnv.POCKET_INBOX_REPLY_ENABLED='true';
    const teacher=await f.teacher('fictional-teacher-one');
    const room=await f.classroom(teacher,'Practice',['Sam Robot','Avery Gear']);
    const sam=await f.student(room,0),avery=await f.student(room,1);
    const a=await f.studentNote(sam,room,0,{mood:'Worried',text:'First',personal:true});
    const b=await f.studentNote(sam,room,0,{mood:'Okay',text:'Second',personal:true});
    const other=await f.studentNote(avery,room,1,{mood:'Okay',text:'Other student',personal:true});
    const bearer=await f.connect(teacher,'classes:read inbox:read inbox:reply');
    const reply=async id=>assert.equal((await f.send('/api/auth/v1/pocket/reply',{method:'POST',bearer,data:{classId:room.classId,noteId:id,requestId:crypto.randomUUID(),text:'Practice reply'}})).status,200);
    await reply(a.id);await reply(b.id);await reply(other.id);
    const sid=room.students[0].studentId;
    const call=(action,data={})=>f.send('/api/bob-notes',{method:'POST',cookie:sam,data:{staff:false,action,classroom:room.classId,expected:sid,viewer:sid,...data}});
    const first=(await (await call('list')).json()).items;
    assert.equal(first.flatMap(unreadTeacherReplies).length,2);
    const until=first.find(item=>item.id===a.id).replies[0].at;
    assert.equal((await call('seen',{id:other.id,until})).status,403);
    assert.equal((await call('seen',{id:a.id,until,viewer:room.students[1].studentId})).status,409);
    assert.equal((await call('seen',{id:a.id,until})).status,200);
    const second=(await (await call('list')).json()).items;
    assert.equal(unreadTeacherReplies(second.find(item=>item.id===a.id)).length,0);
    assert.equal(unreadTeacherReplies(second.find(item=>item.id===b.id)).length,1);
    // Reading the old reply does not mark a later teacher reply as seen.
    await reply(a.id);
    const third=(await (await call('list')).json()).items;
    assert.equal(unreadTeacherReplies(third.find(item=>item.id===a.id)).length,1);
    assert.equal(f.notesSql.prepare('SELECT seen FROM bob_notes WHERE id=?').get(other.id).seen,0);
  }finally{f.close()}
});
