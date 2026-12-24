import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const source=readFileSync(new URL('../../platform/scripts/platform-app.mjs',import.meta.url),'utf8');
const bundle=readFileSync(new URL('../../public-site/platform/scripts/platform-app.bundle.js',import.meta.url),'utf8');
const core=s=>s.slice(s.indexOf('function quickEnd(id)'),s.indexOf('function quickKey(card)'));
const fixed=new Date(2026,11,23,10,0,0);
class FakeDate extends Date {
 constructor(...args){super(...(args.length?args:[fixed.getTime()]));}
 static now(){return fixed.getTime()}
}
for(const [name,code] of [['source',source],['deployed bundle',bundle]]){
 const f=runInNewContext(core(code)+';({thinkeryDate,validThinkeryDate,thinkeryShift,scheduledQuickInfo,quickCardEnd,quickVisible})',{Date:FakeDate});
 test(name+' calendar and scheduled student visibility',()=>{
  assert.equal(f.thinkeryDate(),'2026-12-23');
  assert.equal(f.thinkeryShift('2026-12-31',1),'2027-01-01');
  assert.equal(f.validThinkeryDate('2026-02-30'),false);
  assert.equal(f.scheduledQuickInfo('quick-0-schedule-20261224-999-id'),null);
  const future={id:'quick-0-schedule-20261224-40-item',status:'draft',updatedAt:fixed.getTime()};
  assert.equal(f.scheduledQuickInfo(future.id).minutes,40);
  assert.equal(f.quickVisible(future),false);
  assert.equal(f.quickVisible({...future,status:'released',releasedAt:fixed.getTime()}),false);
  const due={id:'quick-0-schedule-20261223-40-item',status:'released',releasedAt:fixed.getTime()-10*60000};
  assert.equal(f.quickCardEnd(due),fixed.getTime()+30*60000);
  assert.equal(f.quickVisible(due),true);
  assert.equal(f.quickVisible({...due,releasedAt:fixed.getTime()-41*60000}),false);
  assert.equal(f.quickVisible({id:'quick-0-write-schedule-20261223-0-prompt',status:'released'}),true);
  assert.equal(f.quickVisible({id:'quick-0-write-schedule-20261223-0-prompt',status:'draft'}),false);
  assert.equal(f.quickVisible({id:'quick-0-legacy',status:'released'}),true);
  assert.equal(f.quickVisible({id:'quick-'+(fixed.getTime()-1)+'-legacy',status:'released'}),false);
 });
 test(name+' schedule-first UI with private drafts and existing access controls',()=>{
  const markup=code.slice(code.indexOf('function quickMarkup(className, classId)'),code.indexOf('async function quickFilePages'));
  for(const expected of ['Your Thinkerings Schedule','Today’s Thinkerings','Core Activities','data-pl-add','data-week-row','data-create-editor hidden','Schedule for Later','Assign Now','Copy to other classes','Priority Order','Writing Prompts','teacherCatchUpMarkup(classId)','appAccessTeacherMarkup(classId)'])assert.ok(markup.includes(expected),expected);
  assert.ok(markup.indexOf('data-pl-title')<markup.indexOf('data-count'));
  assert.ok(markup.indexOf('data-count')<markup.indexOf('data-create-editor hidden'));
  const mount=code.slice(code.indexOf('function mountQuick(classId, teacherId)'),code.indexOf('function watchQuickAssignments'));
  assert.match(mount,/status:"draft",createdAt:Date.now\(\)/);
  assert.match(mount,/scheduledQuickInfo\(c.id\)\?\.day===today\(\)/);
  assert.match(mount,/classroomLesson.saveStep\(/);
  assert.match(mount,/copySelected\(saved\)/);
  assert.match(mount,/replaceCorePriority\(/);
 });
}
