import assert from 'node:assert/strict';
import {test} from 'node:test';
import { THINKING_TEMPLATES, UNIVERSAL_PROMPTS, organizerDirectionsChoice, approvedYouTubeId, makeThinkingBoard, TEMPLATE_CANVAS } from '../../platform/scripts/thinking-template-studio.mjs';
import { WHITEBOARD_OBJECT_TYPES, objectBounds } from '../../platform/scripts/whiteboard-objects.mjs';

test('all catalog designs are within the native minimum board and use editable supported objects',()=>{
  assert.equal(new Set(THINKING_TEMPLATES.map(t=>t.id)).size,THINKING_TEMPLATES.length);
  assert.ok(THINKING_TEMPLATES.length>=50);
  for(const t of THINKING_TEMPLATES){const board=makeThinkingBoard({templateId:t.id,includeDraft:Boolean(t.draft)});
    for(const page of board.pages){assert.ok(page.objects.length, t.id);assert.ok(Buffer.byteLength(JSON.stringify(page))<24000,t.id);assert.equal(new Set(page.objects.map(o=>o.id)).size,page.objects.length);
      for(const o of page.objects){assert.ok(WHITEBOARD_OBJECT_TYPES.includes(o.type),`${t.id}: ${o.type}`);assert.ok(!o.locked);const b=objectBounds(o);assert.ok(Number.isFinite(b.x)&&Number.isFinite(b.y)&&Number.isFinite(b.width)&&Number.isFinite(b.height),t.id);assert.ok(b.x>=0&&b.y>=0&&b.x+b.width<=TEMPLATE_CANVAS.width+1&&b.y+b.height<=TEMPLATE_CANVAS.height+1,`${t.id}: ${o.type} ${JSON.stringify(b)}`);}
    }
  }
});
test('writing acronyms, paragraph lengths, video subjects and main-idea designs are all available',()=>{
  for(const id of ['cer','race','racer','tag','oreo','sandwich','peel','pow','tree','paragraph-1','paragraph-4','paragraph-5','main-tree','main-house','main-web','main-pyramid','video-general','video-science','video-social','video-stem','video-career'])assert.ok(THINKING_TEMPLATES.some(t=>t.id===id),id);
  assert.equal(THINKING_TEMPLATES.find(t=>t.id==='paragraph-4').fields.length,4);
  assert.ok(UNIVERSAL_PROMPTS.length>=18);
});
test('Venn circles and Frayer center are native editable ellipses',()=>{
  for(const [id,n] of [['venn-2',2],['venn-3',3],['frayer',1]])assert.equal(makeThinkingBoard({templateId:id}).pages[0].objects.filter(x=>x.type==='ellipse').length,n);
});
test('video embed only accepts teacher-provided valid YouTube HTTPS URLs',()=>{
  for(const url of ['https://www.youtube.com/watch?v=abcdefghijk','https://youtu.be/abcdefghijk','https://www.youtube-nocookie.com/embed/abcdefghijk'])assert.equal(approvedYouTubeId(url),'abcdefghijk');
  for(const url of ['https://notyoutube.com/watch?v=abcdefghijk','https://youtube.com.evil.example/watch?v=abcdefghijk','http://youtube.com/watch?v=abcdefghijk','javascript:alert(1)','https://youtu.be/a','https://user@youtube.com/watch?v=abcdefghijk'])assert.equal(approvedYouTubeId(url),'');
  const board=makeThinkingBoard({templateId:'video-career',simple:true,videoUrl:'https://youtu.be/abcdefghijk'});
  assert.equal(board.pages[0].objects.filter(o=>o.type==='youtube').length,1);
  assert.throws(()=>makeThinkingBoard({templateId:'video-career',videoUrl:'https://example.com/watch?v=abcdefghijk'}),/valid HTTPS YouTube/);
});
test('editable custom headings and separate writing draft do not mutate the premade template',()=>{
  const board=makeThinkingBoard({templateId:'cer',title:'My argument',topic:'Habitats',fields:['My claim','My proof','Why it matters'],includeDraft:true});
  assert.equal(board.pages.length,2);assert.equal(board.title,'My argument');assert.ok(board.pages[0].objects.some(o=>o.text==='My proof'));assert.equal(THINKING_TEMPLATES[0].fields[1],'Evidence');
  const second=makeThinkingBoard({templateId:'cer'});assert.notEqual(board.pages[0].objects[0].id,second.pages[0].objects[0].id);
});

test('each organizer includes its own outcome goal and starting suggestion, with draft coaching',()=>{
  for(const t of THINKING_TEMPLATES){
    const board=makeThinkingBoard({templateId:t.id,includeDraft:Boolean(t.draft)});
    for(const page of board.pages){
      const guide=page.organizerCoach;
      assert.equal(guide.level,'guided',t.id);
      assert.ok(guide.goal.length>10 && guide.start.length>15 && guide.check.length>10,t.id);
      assert.equal(guide.hints.length,2,t.id);
      assert.ok(Buffer.byteLength(JSON.stringify(page))<24000,t.id);
    }
  }
  assert.notEqual(makeThinkingBoard({templateId:'cer'}).pages[0].organizerCoach.start,makeThinkingBoard({templateId:'venn-2'}).pages[0].organizerCoach.start);
  const draft=makeThinkingBoard({templateId:'cer',includeDraft:true}).pages[1].organizerCoach;
  assert.match(draft.start,/plan/);
  assert.match(makeThinkingBoard({templateId:'cer',fields:['My idea','My evidence']}).pages[0].organizerCoach.start,/My idea/);
});

test('teacher overrides, support level and video note-taking presets are preserved',()=>{
  const plan=makeThinkingBoard({templateId:'video-career',simple:true,coachLevel:'stepwise',coachGoal:'Explain one career.',coachStart:'Watch for the job name.'}).pages[0].organizerCoach;
  assert.equal(plan.level,'stepwise');assert.equal(plan.goal,'Explain one career.');assert.equal(plan.start,'Watch for the job name.');
  assert.equal(makeThinkingBoard({templateId:'blank',coachLevel:'off'}).pages[0].organizerCoach.level,'off');
});

test('directions selection reflects template, ready-to-use prompt, and teacher edits in the board and BOB goal',()=>{
  const t=THINKING_TEMPLATES.find(t=>t.id==='cer');
  const [,preset]=UNIVERSAL_PROMPTS[7];
  const custom=preset+' Use two examples.';
  assert.equal(organizerDirectionsChoice(t.prompt,t.prompt),'');
  assert.equal(organizerDirectionsChoice(t.prompt,preset),preset);
  assert.equal(organizerDirectionsChoice(t.prompt,custom),'__custom__');
  assert.equal(organizerDirectionsChoice(t.prompt,''),'__custom__');
  for(const directions of [t.prompt,preset,custom]){
    const board=makeThinkingBoard({templateId:t.id,directions});
    assert.ok(board.pages[0].objects.some(o=>o.text===directions));
    assert.equal(board.pages[0].organizerCoach.goal,directions);
  }
});

test('the teacher’s short science video share URL is accepted and becomes a native player',()=>{
  const url='https://youtu.be/nYcHi9EgUHs';
  assert.equal(approvedYouTubeId(url),'nYcHi9EgUHs');
  const page=makeThinkingBoard({templateId:'video-science',videoUrl:url}).pages[0];
  assert.equal(page.objects.find(o=>o.type==='youtube').videoId,'nYcHi9EgUHs');
  assert.ok(!makeThinkingBoard({templateId:'video-science'}).pages[0].objects.some(o=>o.type==='youtube'));
});
