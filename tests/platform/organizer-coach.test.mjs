import {test} from 'node:test';
import assert from 'node:assert/strict';
import {buildOrganizerCoach,sanitizeOrganizerCoach,coachResponse} from '../../platform/scripts/organizer-coach.mjs';
test('coaching levels restrict student requests, always leave their answers to the student',()=>{
  const brief=buildOrganizerCoach({templateId:'cer',level:'brief',directions:'Explain your claim.'});
  assert.equal(coachResponse(brief,'hint').text,brief.start);
  assert.equal(coachResponse(brief,'step',2).text,brief.start);
  assert.equal(coachResponse(brief,'check').text,brief.check);
  const guided=buildOrganizerCoach({templateId:'cer',level:'guided',directions:'Explain your claim.'});
  assert.equal(coachResponse(guided,'hint').text,guided.hints[0]);
  const detailed=buildOrganizerCoach({templateId:'cer',level:'stepwise',directions:'Explain your claim.'});
  assert.equal(coachResponse(detailed,'step',2).text,detailed.hints[1]);
  assert.equal(coachResponse(detailed,'step',99).text,detailed.check);
  assert.equal(coachResponse({...detailed,level:'off'},'start'),null);
});
test('metadata validator rejects invalid plans, bounds text and strips arbitrary fields',()=>{
  assert.equal(sanitizeOrganizerCoach({level:'hack',goal:'x',start:'y'}),null);
  assert.equal(sanitizeOrganizerCoach({level:'brief',goal:'x'}),null);
  const cleaned=sanitizeOrganizerCoach({level:'guided',goal:'x'.repeat(600),start:'begin',hints:['a','b','c',42],check:'check',untrusted:'drop'});
  assert.equal(cleaned.goal.length,280);assert.deepEqual(cleaned.hints,['a','b']);assert.equal(cleaned.untrusted,undefined);
});

import {classroomWhiteboardAssignments} from '../../platform/integrations/cloudflare/classroom-whiteboard-assignments.mjs';

test('teacher coach plan survives assignment, save and reload; student cannot override it',async()=>{
  let assignment,saved;
  const db={prepare(sql){return {bind(...values){return {
    async run(){
      if(sql.includes('INSERT INTO platform_whiteboard_assignments'))assignment={title:values[2],pages_json:values[3],status:'active',id:values[0]};
      else if(sql.includes('INSERT INTO platform_whiteboard_student_pages'))saved={page_json:values[3],revision:1,savedAt:values[4]};
      else throw Error(sql);
      return {meta:{changes:1}};
    },
    async first(){
      if(sql.includes('FROM platform_whiteboard_assignments'))return assignment;
      if(sql.includes('FROM platform_whiteboard_student_pages'))return saved;
      throw Error(sql);
    }
  };}};}};
  const teacher={role:'teacher',id:'teacher'},student={role:'student',id:'student'};
  const plan=buildOrganizerCoach({templateId:'cer',level:'stepwise',directions:'Explain the science idea.'});
  const board={title:'CER',objects:[],organizerCoach:plan};
  const invoke=(session,method,input,query)=>classroomWhiteboardAssignments({db,session,classId:'class',method,input,query:new URLSearchParams(query||{}),now:1});
  const result=await invoke(teacher,'POST',{kind:'whiteboard-assignments',title:'CER',pages:[board]});
  const id=result.assignment.id;
  const get=()=>invoke(student,'GET',null,{kind:'whiteboard-page',assignmentId:id,pageIndex:'0'});
  assert.deepEqual((await get()).page.organizerCoach,plan);
  await invoke(student,'POST',{kind:'whiteboard-page',assignmentId:id,pageIndex:0,revision:0,page:{title:'Student work',objects:[],organizerCoach:{...plan,level:'off'}}});
  assert.equal(JSON.parse(saved.page_json).organizerCoach,undefined);
  assert.deepEqual((await get()).page.organizerCoach,plan);
  assert.equal((await get()).page.title,'Student work');
});
