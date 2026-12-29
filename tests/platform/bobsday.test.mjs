import assert from "node:assert/strict";
import test from "node:test";
import * as B from "../../platform/scripts/bobsday.mjs";
import {readFileSync} from "node:fs";
test("BOBsday resolves real recurring holidays and original discoveries on all 366 leap-year days",()=>{
  assert.equal(B.dayFor("2027-06-04").title,"National Donut Day");
  assert.equal(B.dayFor("2028-06-02").title,"National Donut Day");
  assert.equal(B.dayFor("2027-01-25").title,"National Bubble Wrap Day");
  assert.equal(B.dayFor("2027-03-14").title,"Pi Day");
  for(let date=new Date(2028,0,1);date.getFullYear()===2028;date.setDate(date.getDate()+1)){
    const item=B.dayFor(B.localDate(date));
    for(const k of ["title","fact","think","make","write","supplies"])assert(item[k]);
  }
  assert.equal(B.validDate("2027-02-29"),false);
  assert.equal(B.validDate("2028-02-29"),true);
});
test("per-class visibility and selected cards, optional assignment, private preview and older-grade extensions",()=>{
 const v={enabled:true,present:"students",date:"2027-06-04",components:["make"],grade:"5–6"};
 assert.equal(B.content(v,"display"),"");
 assert.match(B.content(v,"students"),/six equal pretend donuts/);
 assert.doesNotMatch(B.content(v,"students"),/Did You Know/);
 assert.match(B.content(v,"students"),/fair way to compare/);
 assert.equal(B.content({...v,enabled:false},"students"),"");
 assert.equal(B.content({...v,present:"private"},"students"),"");
 assert.match(B.content({...v,present:"both"},"display"),/Make It/);
 assert.match(B.assignment(v).directions,/six equal pretend donuts/);
 assert.equal(B.normalizeExtras([{date:v.date,grade:v.grade},{date:v.date,grade:v.grade},{date:"2027-02-29",grade:v.grade}]).length,1);
 assert.equal(B.extraItems([{date:v.date,grade:v.grade}])[0].title,"BOBsday: National Donut Day");
 const app=readFileSync(new URL("../../platform/scripts/platform-app.mjs",import.meta.url),"utf8");
 assert.match(app,/\/api\/think-vote\?bobsday=1/);
 assert.match(app,/bobsdayStudentMarkup\(state.classId,"students"\)/);
 assert.match(app,/bobsdayStudentMarkup\(classRecord\?\.id,"display"\)/);
 assert.match(app,/bobsdayExtrasMarkup\(classId\)/);
});
test("teacher directed and hybrid reveal only the current selected card; student directed releases all",()=>{
 const date="2027-06-04",s={enabled:true,present:"both",date,components:["celebrate","fact","make"],teachingMode:"teacher"};
 assert.deepEqual(B.sharedKeys(s,"students",date),["celebrate"]);assert.deepEqual(B.sharedKeys(s,"display",date),["celebrate"]);
 const next=B.paceAction(s,"next",date);assert.deepEqual(B.sharedKeys(next,"students",date),["fact"]);
 assert(!B.spoken(next,date).includes("Make It"));
 const h={...next,teachingMode:"hybrid"},release=B.paceAction(h,"release",date);assert.deepEqual(B.sharedKeys(release,"students",date),s.components);
 assert.deepEqual(B.sharedKeys(B.paceAction(release,"regroup",date),"students",date),["fact"]);
 assert.deepEqual(B.sharedKeys({...release,date:""},"students","2027-06-05"),["celebrate"]);
 assert.deepEqual(B.sharedKeys({...s,teachingMode:"student"},"students",date),s.components);
 assert.equal(B.content({...release,present:"private"},"students",date),"");
});
