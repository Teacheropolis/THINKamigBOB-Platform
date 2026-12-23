import test from 'node:test';
import assert from 'node:assert/strict';
import {suggestedCapture} from '../../platform/scripts/step-capture.mjs';
import {activityProp} from '../../platform/scripts/thinkery-guide.mjs';

test('Step capture recommends media from activity directions',()=>{
  assert.equal(suggestedCapture('Build a bridge'),'Photo');
  assert.equal(suggestedCapture('Take a picture of the tower',true),'Photo');
  for(const task of ['Show several parts','Show how it moves','Explain aloud','Show the movement','Give a speech']){
    assert.equal(suggestedCapture(task),'Video');
  }
  assert.equal(suggestedCapture('Draw in the editor',true),'Screenshot');
  assert.equal(suggestedCapture('Take a screenshot of the video'),'Screenshot');
});
test('Walking Bob brings the matching tool',()=>{
  assert.equal(activityProp('Bridge Challenge','Test the paper bridge'),'test');
  assert.equal(activityProp('Model your bridge','Take a screenshot'),'hat');
  assert.equal(activityProp('Sketch an idea'),'sketch');
  assert.equal(activityProp('Measure your tower'),'plan');
  assert.equal(activityProp('Photograph your work'),'capture');
});
