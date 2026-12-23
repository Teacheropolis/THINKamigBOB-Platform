import test from "node:test";
import assert from "node:assert/strict";
import {DatabaseSync} from "node:sqlite";
import {onRequest as help} from "../../functions/api/bob-help.js";
import {onRequest as notes} from "../../functions/api/bob-notes.js";
import {eligibleEngines,validateSearchPolicy} from "../../platform/scripts/bob-help-policy.mjs";
import {availableHelpSources,validHelpAttempts} from "../../platform/scripts/bob-help-strategies.mjs";
import {helpDraft,resourceChoices} from "../../platform/scripts/bob-help-flow.mjs";
const origin="https://classroom.test";
function fixture(){
  const db=new DatabaseSync(":memory:");
  db.exec("CREATE TABLE bob_looks(owner TEXT PRIMARY KEY,look TEXT NOT NULL,rev INTEGER NOT NULL)");
  const teacherRooms={teacher1:"one",teacher2:"two"},studentRooms={sam:"one",avery:"one",other:"two"};
  const wrap=sql=>({bind(...args){return {first:async()=>db.prepare(sql).get(...args),all:async()=>({results:db.prepare(sql).all(...args)}),run:async()=>({meta:db.prepare(sql).run(...args)}),sql,args}},
    sql,args:[],first:async()=>db.prepare(sql).get(),run:async()=>({meta:db.prepare(sql).run()})});
  const env={BOB_STUDIO:{prepare:wrap,batch:async statements=>{for(const s of statements)db.prepare(s.sql).run(...s.args);}},PLATFORM_IDENTITY:{fetch:async r=>{
    const who=r.headers.get("cookie"),url=new URL(r.url);
    if(url.pathname==="/api/auth/v1/session"){
      if(teacherRooms[who])return Response.json({teacher:{id:who}});
      if(studentRooms[who])return Response.json({student:{id:who,classId:studentRooms[who]}});
      return new Response(null,{status:401});
    }
    if(url.pathname==="/api/classrooms/v1")return teacherRooms[who]?Response.json({classrooms:[{id:teacherRooms[who],name:"STEM",status:"active"}]}):new Response(null,{status:403});
    const room=url.searchParams.get("classId");
    return teacherRooms[who]===room?Response.json({roster:{classId:room,students:[{id:"sam",name:"Sam Robot",bobName:"Inventor Bob",active:true}]}}):new Response(null,{status:403});
  }}};
  const call=(who,path,data,foreign=false)=>{const request=new Request(origin+path,{method:data?"POST":"GET",headers:{cookie:who,origin:foreign?"https://foreign.example":origin,"content-type":"application/json"},...(data?{body:JSON.stringify(data)}:{})});return (path.startsWith("/api/bob-help")?help:notes)({request,env})};
  return {db,call};
}
const get=(room="one",engine="")=>"/api/bob-help?classId="+room+(engine?"&engine="+engine:"");
test("real class-scoped settings: default off, save, grade overlap, persistence, revocation, cross-class/role denied",async()=>{
  const {call}=fixture();
  let res=await call("teacher1",get());assert.equal(res.status,200);assert.deepEqual(await res.json(),{grade:4,engines:[],rev:0});
  assert.equal((await call("teacher2",get())).status,403);
  assert.equal((await call("sam",get("two"))).status,403);
  assert.equal((await call("sam",get(),{grade:3,engines:["google"],rev:0})).status,403);
  assert.equal((await call("teacher1",get(),{grade:4,engines:["kiddle"],rev:0})).status,400);
  assert.equal((await call("teacher1",get(),{grade:3,engines:["kiddle","kidzsearch"],rev:0},true)).status,403);
  res=await call("teacher1",get(),{grade:3,engines:["kiddle","kidzsearch"],rev:0});assert.equal(res.status,200);assert.equal((await res.json()).rev,1);
  assert.equal((await call("teacher1",get(),{grade:3,engines:[],rev:0})).status,409);
  const student=await (await call("sam",get())).json();assert.deepEqual(student.engines.map(e=>e.id),["kiddle","kidzsearch"]);assert.ok(!("rev" in student));
  assert.deepEqual((await (await call("other",get("two"))).json()).engines,[]);
  res=await call("sam",get("one","kiddle"));assert.equal(res.status,302);assert.equal(res.headers.get("location"),"https://www.kiddle.co/");assert.equal(res.headers.get("referrer-policy"),"no-referrer");
  assert.equal((await call("sam",get("one","google"))).status,403);
  assert.equal((await call("sam",get("one","https://unapproved.example"))).status,403);
  assert.equal((await call("teacher1",get(),{grade:3,engines:[],rev:1})).status,200);
  assert.equal((await call("sam",get("one","kiddle"))).status,403);
  assert.equal((await call("",get())).status,401);
});
test("academic requests use the authenticated real inbox, guard three distinct sources, and bypass for urgent concerns",async()=>{
  const {call}=fixture();
  const path="/api/bob-notes",base={action:"help",viewer:"sam",expected:"sam",classroom:"one",staff:false,activity:"Build a circuit",text:"Where does the wire go?"};
  assert.equal((await call("sam",path,{...base,attempts:["directions"]})).status,400);
  assert.equal((await call("sam",path,{...base,attempts:["directions","peer","peer"]})).status,400);
  assert.equal((await call("sam",path,{...base,attempts:["directions","peer","search"]})).status,400);
  assert.equal((await call("sam",path,{...base,attempts:["directions","peer","retry"],classroom:"two"})).status,409);
  assert.equal((await call("sam",path,{...base,attempts:["directions","peer","retry"]})).status,200);
  assert.equal((await call("sam",path,{...base,text:"Need an adult",attempts:[],urgent:true})).status,200);
  const inbox=await (await call("teacher1",path,{staff:true,action:"list",details:true})).json();
  assert.equal(inbox.items.length,2);assert.ok(inbox.items.every(i=>i.label.includes("Sam R. · Inventor Bob")));
  const regular=inbox.items.find(i=>i.priority===1),urgent=inbox.items.find(i=>i.priority===2);
  assert.match(regular.text,/Build a circuit/);assert.match(regular.text,/Tried: Directions · Classmate · Tried another way/);
  assert.match(urgent.text,/Urgent — skipped Try 3/);
  assert.equal((await (await call("teacher2",path,{staff:true,action:"list",details:true})).json()).items.length,0);
  assert.equal((await (await call("avery",path,{staff:false,action:"list",classroom:"one",expected:"avery"})).json()).items.length,0);
  await call("teacher1",get(),{grade:3,engines:["kiddle"],rev:0});
  assert.equal((await call("sam",path,{...base,attempts:["directions","peer","search"]})).status,200);
});
test("student draft survives panel reopen; resources are provided by actual assigned card, not demo fixtures",()=>{
  const active={directions:"Build the bridge.",helpResources:[{title:"Bridge tutorial",url:"https://school.example/tutorial"},{title:"Bridge example",url:"https://school.example/example"}]};
  const draft=helpDraft(active);draft.attempts.push("directions");draft.text="Which piece?";draft.chosen="tutorial";
  assert.equal(helpDraft(active),draft);assert.equal(helpDraft(active).attempts.length,1);
  assert.deepEqual(resourceChoices(active,"tutorial"),[active.helpResources[0]]);
  assert.deepEqual(resourceChoices(active,"example"),[active.helpResources[1]]);
  assert.deepEqual(eligibleEngines(3),["google","kiddle","kidzsearch"]);
  assert.equal(validateSearchPolicy({grade:4,engines:["kiddle"]}),null);
  assert.ok(availableHelpSources("app",["directions"],{unavailable:["tutorial","example"]}).includes("retry"));
  assert.equal(validHelpAttempts(["peer","expert","retry"]),true);
});
