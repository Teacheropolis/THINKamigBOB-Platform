import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { createHelpQueue } from "../../scripts/pocket-rehearsal/help-queue.mjs";
const students=[{name:"Inventor Bob",label:"Sam R."},{name:"Gear Bob",label:"Avery B."},{name:"Spark Bob",label:"Quinn G."}];
import { availableHelpSources, validHelpAttempts, helpKinds } from "../../scripts/pocket-rehearsal/help-scaffold.mjs";
const tried=["directions","tutorial","peer"];
const fresh=()=>createHelpQueue({students,classId:"test-class",className:"STEM rehearsal"});
const command=(q,kind,requestID,value)=>{const s=q.snapshot();return {id:randomUUID().toUpperCase(),session:s.session.toUpperCase(),revision:s.revision,classID:s.classID,kind,requestID,value}};
test("student submits a help request; teacher commits to coming, helps, resolves; both snapshots and student view reflect the shared state",()=>{
  const q=fresh(), a=q.add(0,"Circuit stopped.",true,"Circuits").id;
  assert.equal(q.snapshot().requests[0].studentDisplayName,"Sam R.");
  assert.equal(q.studentView(0).items[0].status,"waiting");
  assert.deepEqual(q.studentView(1).items,[]);
  const coming=command(q,"coming",a);
  assert.equal(q.apply(coming).accepted,true);
  assert.equal(q.studentView(0).items[0].message,"I'm coming!");
  assert.equal(q.snapshot().requests[0].status,"onTheWay");
  const rev=q.snapshot().revision;
  assert.equal(q.apply(coming).accepted,true);assert.equal(q.snapshot().revision,rev);
  assert.equal(q.apply(command(q,"startHelping",a)).accepted,true);
  assert.equal(q.studentView(0).items[0].status,"helping");
  assert.equal(q.apply(command(q,"resolve",a)).accepted,true);
  assert.equal(q.studentView(0).items[0].status,"resolved");
  assert.equal(q.snapshot().requests.length,0);
  assert.ok(q.add(0,"Another challenge",false,"",tried).id);
});
test("FIFO promise respected even with a later priority request; student sees position without other identities",()=>{
  const q=fresh(), a=q.add(0,"First",false,"",tried).id,b=q.add(1,"Urgent",true).id,c=q.add(2,"Third",false,"",tried).id;
  q.apply(command(q,"coming",a));q.apply(command(q,"coming",b));q.apply(command(q,"coming",c));
  assert.deepEqual(q.snapshot().requests.map(r=>r.status),["onTheWay","queued","queued"]);
  assert.equal(q.studentView(1).items[0].position,1);
  assert.equal(q.studentView(2).items[0].position,2);
  assert.ok(!JSON.stringify(q.studentView(1)).includes("Sam"));
  assert.equal(q.apply(command(q,"startHelping",b)).accepted,false);
  q.apply(command(q,"resolve",a));
  assert.equal(q.studentView(1).items[0].status,"onTheWay");
  assert.equal(q.studentView(2).items[0].position,1);
});
test("invalid, stale, wrong-session and duplicate requests don't mutate the queue",()=>{
  const q=fresh(),a=q.add(0,"First",false,"",tried).id,stale=command(q,"coming",a);
  assert.equal(q.add(0,"Again",false,"",tried).error,"already-open");
  assert.equal(q.add(-1,"Bad").error,"invalid-request");
  q.add(1,"Second",false,"",tried);const rev=q.snapshot().revision;
  assert.equal(q.apply(stale).accepted,false);
  assert.equal(q.apply({...command(q,"coming",a),session:randomUUID()}).accepted,false);
  assert.equal(q.apply({...command(q,"coming",a),classID:"other"}).accepted,false);
  assert.equal(q.apply(command(q,"resolve","unknown")).accepted,false);
  assert.equal(q.snapshot().revision,rev);
});
test("similar help grouping and quick replies update only associated request views",()=>{
  const q=fresh(),a=q.add(0,"Battery?",false,"Circuit",tried).id,b=q.add(1,"Wire?",false,"Circuit",tried).id;
  q.add(2,"Other project",false,"Other",tried);
  assert.equal(q.apply(command(q,"quickReply",a,"Yes!")).accepted,true);
  assert.equal(q.studentView(0).items[0].reply,"Yes!");
  assert.equal(q.studentView(1).items[0].reply,null);
  const suggestion=q.snapshot().topicSuggestions[0];assert.equal(suggestion.requestIDs.length,2);
  assert.equal(q.apply(command(q,"groupHelp",suggestion.id)).accepted,true);
  assert.equal(q.studentView(0).items[0].scope,"smallGroup");
  assert.equal(q.studentView(1).items[0].scope,"smallGroup");
  assert.equal(q.studentView(2).items[0].status,"waiting");
  const group=q.snapshot().helpSessions[0];
  assert.equal(q.apply(command(q,"startHelping",group.id)).accepted,true);
  assert.equal(q.apply(command(q,"finishSession",group.id)).accepted,true);
  assert.equal(q.studentView(0).items[0].status,"resolved");
  assert.equal(q.studentView(1).items[0].status,"resolved");
  assert.equal(q.snapshot().requests.length,1);
});

test("try three distinct recognized sources before a normal help request; original question and attempt summary are retained",()=>{
  const q=fresh();
  for(const attempts of [[],["directions"],["directions","tutorial"],["directions","directions","peer"],["directions","tutorial","unknown"],"directions",[...tried,"expert"]]) {
    assert.equal(q.add(0,"I am stuck",false,"Circuit",attempts).error,"try-three-first");
  }
  assert.equal(q.snapshot().revision,0);assert.deepEqual(q.snapshot().requests,[]);
  assert.ok(q.add(0,"I am stuck",false,"Circuit",tried).id);
  assert.equal(q.studentView(0).items[0].text,"I am stuck");
  assert.deepEqual(q.studentView(0).items[0].attempts,tried);
  assert.equal(q.snapshot().requests[0].helpMessage,"I am stuck\n\nTried: Directions · Tutorial · Classmate");
  assert.deepEqual(q.studentView(1).items,[]);
});
test("urgent safety or personal help can bypass the scaffold and is marked for the teacher",()=>{
  const q=fresh();assert.ok(q.add(0,"I need an adult now",true,"",[]).id);
  assert.equal(q.snapshot().requests[0].priority,true);
  assert.match(q.snapshot().requests[0].helpMessage,/Urgent — skipped Try 3/);
  assert.equal(validHelpAttempts(["unknown"],true),false);
  assert.equal(q.add(1,"Not urgent","true", "",[]).error,"try-three-first");
});
test("recommendations vary by help type and already tried options are excluded",()=>{
  assert.equal(availableHelpSources("app")[0],"tutorial");
  assert.equal(availableHelpSources("start")[0],"directions");
  assert.equal(availableHelpSources("project")[0],"example");
  for(const kind of Object.keys(helpKinds)){
    const options=availableHelpSources(kind,tried);
    assert.ok(options.length >= 3);assert.ok(options.every(option=>!tried.includes(option)));
    assert.equal(new Set(options).size,options.length);
  }
});

import { eligibleEngines, validateSearchPolicy, studentSearchEngines, rehearsalActivities } from "../../scripts/pocket-rehearsal/help-resources.mjs";
test("search is disabled by default and grade three overlaps; invalid grade or engine rejected",()=>{
  assert.deepEqual(eligibleEngines(0),["google","kiddle"]);
  assert.deepEqual(eligibleEngines(3),["google","kiddle","kidzsearch"]);
  assert.deepEqual(eligibleEngines(4),["google","kidzsearch"]);
  assert.equal(validateSearchPolicy({grade:2,engines:["kidzsearch"]}),null);
  assert.equal(validateSearchPolicy({grade:4,engines:["kiddle"]}),null);
  assert.equal(validateSearchPolicy({grade:3,engines:["bogus"]}),null);
  assert.equal(validateSearchPolicy({grade:3,engines:["google","google"]}),null);
  assert.deepEqual(studentSearchEngines({grade:4,engines:[]}),[]);
  assert.equal(studentSearchEngines({grade:3,engines:["kiddle"]})[0].url,"https://www.kiddle.co/");
});
test("online search cannot count toward three unless teacher enabled an eligible engine",()=>{
  const q=fresh(),sources=["directions","peer","search"];
  assert.equal(q.add(0,"Question",false,"Circuit",sources).error,"try-three-first");
  assert.ok(!availableHelpSources("app").includes("search"));
  assert.ok(availableHelpSources("app",[],{searchAllowed:true}).includes("search"));
  assert.ok(q.add(0,"Question",false,"Circuit",sources,{searchAllowed:true}).id);
  assert.match(q.snapshot().requests[0].helpMessage,/Online search/);
});
test("each rehearsal activity has its own directions, tutorial and example",()=>{
  assert.equal(new Set(rehearsalActivities.map(a=>a.id)).size,rehearsalActivities.length);
  for(const a of rehearsalActivities){assert.ok(a.directions.length>=3);assert.ok(a.tutorial.length>=3);assert.ok(a.example);}
  assert.notDeepEqual(rehearsalActivities[0].directions,rehearsalActivities[1].directions);
});
