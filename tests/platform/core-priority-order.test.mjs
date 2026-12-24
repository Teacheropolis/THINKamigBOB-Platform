import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {corePriorityOrder,replaceCorePriority,moveCorePriority} from "../../platform/scripts/core-priority-order.mjs";
const cards=[{id:"a"},{id:"b"},{id:"c"}];
test("priority order preserves unranked cards, choice clears only the active core cards",()=>{
  assert.deepEqual(corePriorityOrder(cards,["c","other","a"]).map(c=>c.id),["c","a","b"]);
  assert.deepEqual(replaceCorePriority(["other","a","b"],cards,[]),["other"]);
  assert.deepEqual(replaceCorePriority(["other"],cards,["b","a","c","unknown","b"]),["b","a","c","other"]);
});
test("moving a card adjusts its rank and preserves other lessons",()=>{
  assert.deepEqual(moveCorePriority(["a","b","c","other"],cards,"c",0),["c","a","b","other"]);
  assert.deepEqual(moveCorePriority(["b"],cards,"unknown",0),["b"]);
});
test("approved headings, visible order and existing saved workspace field are wired",()=>{
  const src=readFileSync(new URL("../../platform/scripts/platform-app.mjs",import.meta.url),"utf8");
  for(const title of ["Your Thinkerings Schedule","Your Tinkerings Schedule","Your Writing Schedule","Core Activities","Enrichment Activities","Priority Order"])assert.ok(src.includes(title),title);
  assert.ok(src.includes("data-core-choice"));
  assert.ok(src.includes("saveMissionSettings(classId,{lessonOrder:next})"));
  assert.ok(src.includes("priority:priorityNumber(classId,card.id)"));
});
