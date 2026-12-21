import test from "node:test";
import assert from "node:assert/strict";
import { activityPlan, askBobAnswer, catchUpMode } from "../../platform/scripts/thinkery-priorities.mjs";
const date="2026-12-21";
const activities=[{id:"bridge",title:"Bridge Challenge",directions:"Build a bridge."},{id:"rocket",title:"Pixel Art Rocket"},{id:"dance",title:"Dance Lab",optional:true}];
const make=(mode, assignments={},order="teacher-order",catchUpDate=date)=>activityPlan({priority:{order,catchUpMode:mode,catchUpDate},date,assignments,activities,lessonOrder:["rocket","bridge"],starred:["bridge"]});
test("dated catch-up day and mandatory makeup block optional activities only while pending",()=>{
  let plan=make("day",{bridge:"pending"});
  assert.equal(plan.choiceLocked,true);
  assert.match(askBobAnswer("start",plan,activities),/Bridge Challenge/);
  assert.match(askBobAnswer("free-choice",plan,activities),/teacher mark it complete/);
  plan=make("day",{bridge:"complete"});
  assert.equal(plan.choiceLocked,false);
  assert.match(askBobAnswer("start",plan,activities),/Pixel Art Rocket/);
  assert.equal(catchUpMode({catchUpMode:"day",catchUpDate:"2026-12-20"},date),"off");
});
test("teacher ordering, starred activities, optional and unavailable work",()=>{
  assert.equal(make("off",{}).first[0].id,"rocket");
  assert.equal(make("off",{},"must-do").first[0].id,"bridge");
  assert.equal(make("optional",{bridge:"pending"}).choiceLocked,false);
  assert.equal(make("before-choice",{bridge:"pending"}).first[0].id,"rocket");
  assert.equal(make("before-choice",{bridge:"pending"}).choiceLocked,true);
  const missing=make("first",{missing:"pending"});
  assert.equal(missing.choiceLocked,true);
  assert.match(askBobAnswer("start",missing,activities),/unavailable/);
  assert.match(askBobAnswer("directions",make("off"),activities,"bridge"),/Build a bridge/);
  assert.match(askBobAnswer("directions",make("off"),activities,"other"),/Choose an available/);
});
