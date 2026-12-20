import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {studentNotePayload,defaultBobLook} from '../../platform/scripts/native-bobiscool.mjs';
const src=name=>readFileSync(new URL('../../platform/scripts/'+name,import.meta.url),'utf8');
test('student notes stay bound to the signed-in student and classroom',()=>{
  assert.deepEqual(studentNotePayload({studentId:'student',classId:'class'},'send',{expected:'wrong',classroom:'wrong',staff:true,action:'delete',text:'Hello'}),{expected:'student',classroom:'class',staff:false,action:'send',text:'Hello'});
  assert.throws(()=>studentNotePayload({},'list'),/Sign in/);
  assert.equal(defaultBobLook.body,'Original');
});
test('native student and practice homes share a local renderer, not an external castle',()=>{
  const hub=src('class-hub.mjs'),home=src('native-bobiscool.mjs'),app=src('platform-app.mjs');
  assert.match(hub,/installNativeBobiscool\(\{mount:nativeMount,practice:true/);
  assert.doesNotMatch(hub,/previewFrame|supportsSafeFrame|previewDeployment/);
  assert.match(home,/new URL\('\.\.\/bob-studio\/index\.html\?badge',location\.href\)/);
  assert.match(home,/event\.origin!==location\.origin\|\|event\.source!==frame\.contentWindow/);
  assert.match(app,/data-preview-native-bobiscool/);
  assert.doesNotMatch(app,/<iframe title="Bobiscool practice student"/);
});
