import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { BRAINERY_CARDS, STANDARDS, DEFAULT_CONFIG, validateRule, validateConfig, analyze, feedback } from "../../platform/scripts/brainery-core.mjs";
import { onRequest } from "../../functions/api/bob-brainery.js";

const rule=validateRule({id:"teacher-magnets-v1",code:"3.PS.3",type:"clue",topic:"Magnetic materials",fact:"Some metals are attracted to magnets; not all are.",misconception:"All metals are magnetic.",phrases:["all metals are magnetic","every metal sticks to a magnet"],coach:"What could happen when you test aluminum and iron?",evidence:"Compare several samples.",vocabulary:"Attract: pull toward.",example:"Iron and aluminum responded differently.",url:""});
test("36 Ohio standards and 54 starter cards; matching respects scope and avoids common correction/question patterns",()=>{
 assert.equal(STANDARDS.length,36);assert.equal(BRAINERY_CARDS.length,54);
 assert.deepEqual(["3","4","5","6"].map(grade=>STANDARDS.filter(r=>r.grade===grade).length),[9,7,7,13]);
 const cfg=DEFAULT_CONFIG();
 assert.equal(analyze("Plants get their food from the soil.",cfg).hits[0].rule.code,"5.LS.2");
 assert.equal(analyze("Air has no mass.",cfg).hits.length,2);
 assert.equal(analyze("Is it true that air has no mass?",cfg).hits.length,0);
 assert.equal(analyze("I used to think plants get their food from the soil, but now I know better.",cfg).hits.length,0);
 assert.equal(analyze("The Sun is a star.",cfg).hits.length,0);
 cfg.scope.grade="3";assert.equal(analyze("Plants get their food from the soil.",cfg).hits.length,0);
 cfg.custom=[rule];assert.equal(analyze("All metals are magnetic.",cfg).hits[0].rule.id,rule.id);
 cfg.scope.enabled=false;assert.equal(analyze("All metals are magnetic.",cfg).hits.length,0);
 assert.equal(feedback("A picture",cfg,{drawing:true}).drawingTips.length,2);
 assert.equal(feedback("A picture",cfg,{drawing:true,described:true,labelsConfirmed:true}).drawingTips.length,0);
});
test("teacher-approved reference and validation",()=>{
 const cfg=DEFAULT_CONFIG(),ref=validateRule({...rule,id:"teacher-ref-123",type:"reference",phrases:[],misconception:""});
 cfg.custom=[ref];assert.equal(analyze("All metals are magnetic.",cfg).hits.length,0);
 assert.throws(()=>validateRule({...rule,phrases:["metal"]}));
 assert.throws(()=>validateRule({...rule,url:"javascript:alert(1)"}));
 assert.throws(()=>validateConfig({...cfg,disabled:["unknown"]}));
 assert.throws(()=>validateConfig({...cfg,scope:{grade:"3",standard:"6.LS.1",enabled:true}}));
});
function fixture(){
 const sql=new DatabaseSync(":memory:");sql.exec("CREATE TABLE bob_looks(owner TEXT PRIMARY KEY, look TEXT NOT NULL, rev INTEGER NOT NULL)");
 const db={prepare(q){const st=sql.prepare(q);return {bind(...vs){return {first:async()=>st.get(...vs),run:async()=>({meta:st.run(...vs)})}}}}};
 const sessions={owner:{teacher:{id:"t1"}},other:{teacher:{id:"t2"}},student:{student:{id:"s1",classId:"class-a"}},outside:{student:{id:"s2",classId:"class-b"}},inactive:{student:{id:"s3",classId:"class-a"}}};
 const auth={fetch:async request=>{
  const name=request.headers.get("cookie"),identity=sessions[name],url=new URL(request.url);
  if(!identity)return Response.json({}, {status:401});
  if(url.pathname==="/api/auth/v1/session")return Response.json(identity);
  if(url.pathname==="/api/classrooms/v1/roster"){
   const classId=url.searchParams.get("classId"),authorized=(name==="owner"&&classId==="class-a")||(name==="other"&&classId==="class-b");
   return authorized?Response.json({roster:{classId,students:[]}}):Response.json({}, {status:403});
  }
  if(url.pathname==="/api/classrooms/v1/lesson-steps")return ["student","outside"].includes(name)?Response.json({steps:[]}):Response.json({}, {status:403});
  return Response.json({}, {status:404});
 }};
 const env={BOB_STUDIO:db,PLATFORM_IDENTITY:auth}, origin="https://example.test";
 const call=(who,method="GET",classId="",body,requestOrigin=origin)=>onRequest({request:new Request(origin+"/api/bob-brainery"+(classId?"?classId="+classId:""),{method,headers:{cookie:who,origin:requestOrigin,"content-type":"application/json"},...(body?{body:JSON.stringify(body)}:{})}),env});
 return {sql,call};
}
test("secure DB persists approved teacher knowledge, uses current class across writers, rejects unauthorized/cross-class requests and conflicting updates",async()=>{
 const {sql,call}=fixture();
 try{
  let r=await call("owner","GET","class-a");assert.equal(r.status,200);assert.equal((await r.json()).revision,0);
  const config=DEFAULT_CONFIG();config.custom=[rule];
  const body={revision:0,approved:true,config};
  assert.equal((await call("owner","PUT","class-a",{...body,approved:false})).status,400);
  assert.equal((await call("owner","PUT","class-a",body,"https://evil.test")).status,403);
  assert.equal((await call("other","PUT","class-a",body)).status,403);
  assert.equal((await call("student","PUT","class-a",body)).status,403);
  assert.equal((await call("owner","PUT","class-a",body)).status,200);
  assert.equal((await call("owner","PUT","class-a",body)).status,409);
  const teacher=await (await call("owner","GET","class-a")).json();
  const learner=await (await call("student")).json();
  assert.deepEqual(learner,teacher);assert.equal(teacher.revision,1);
  for(const type of ["Looksee","Writing Prompt","Notebook excerpt","Evidence reflection","Other writing"]){
   assert.equal(analyze("All metals are magnetic.",learner.config).hits[0].rule.id,rule.id,type);
  }
  assert.equal((await call("outside","GET","class-a")).status,403);
  assert.equal((await call("inactive")).status,403);
  assert.equal((await call("anonymous")).status,401);
  assert.equal((await call("other","GET","class-a")).status,403);
  assert.equal((await (await call("outside")).json()).config.custom.length,0);
  assert.equal(sql.prepare("SELECT COUNT(*) n FROM bob_looks").get().n,1);
  assert.ok(!sql.prepare("SELECT look FROM bob_looks").get().look.includes("studentId"));
  config.disabled=[rule.id];assert.equal((await call("owner","PUT","class-a",{revision:1,approved:true,config})).status,200);
  assert.equal(analyze("All metals are magnetic.",(await (await call("student")).json()).config).hits.length,0);
 }finally{sql.close()}
});
