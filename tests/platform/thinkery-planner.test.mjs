import test from "node:test";
import assert from "node:assert/strict";
import {DatabaseSync} from "node:sqlite";
import {readFileSync} from "node:fs";
import {dateKey,emptyPlan,normalizePlan,activatePlan,taskActive,studentView,completeTask,teacherRows,makeGroups,safeLink} from "../../platform/scripts/thinkery-planner-core.mjs";
import {plannerGuidance,plannerAnswer} from "../../platform/scripts/thinkery-planner-live.mjs";
import {onRequest} from "../../functions/api/thinkery-planner.js";
const now=Date.parse("2026-12-23T15:00:00-05:00"), day=dateKey(now),nextDay="2026-12-24";
const task=(id,options={})=>({id:"tp-"+id,lane:"core",scope:"all",day,title:id,directions:"Use your observations.",url:"https://example.test/"+id,minutes:0,proof:false,dayOnly:false,withdrawn:false,...options});
const legacy=[{id:"quick-0-main",status:"released",title:"Main activity"}];
const group={id:"g1",label:"Blue group",kind:"manual",members:["s1","s2"]};
const planInput=(d=day)=>({groups:[group],tasks:[task("first",{scope:"g1",day:d}),task("second",{scope:"g1",day:d}),task("extra",{lane:"extra",scope:"g1",day:d}),task("writing",{lane:"write",scope:"g1",day:d}),task("future",{lane:"extra",day:nextDay,dayOnly:true})],orders:[{day:d,scope:"g1",mode:"required",ids:["tp-first","tp-second"]}]});
test("Eastern calendar, scheduled release, expiry, safety and validation",()=>{
 assert.equal(dateKey(Date.parse("2026-12-24T02:00:00Z")),day);
 const p=normalizePlan(planInput(),["s1","s2","s3"],{now});
 assert.equal(taskActive(p.tasks.at(-1),now),false);
 const released=activatePlan(p,now+86400000);
 assert.equal(taskActive(released.tasks.at(-1),now+86400000),true);
 assert.equal(taskActive(released.tasks.at(-1),now+172800000),false);
 assert.equal(teacherRows(p,legacy,nextDay,"all","extra",now).length,1);
 assert.throws(()=>safeLink("javascript:alert(1)"));
 assert.throws(()=>normalizePlan({...p,groups:[...p.groups,{...group,id:"g2"}]},["s1","s2","s3"],{now}));
 assert.throws(()=>normalizePlan({...p,tasks:[task("bad",{url:"https://someone:password@test.com/"})]},["s1","s2","s3"],{now}));
});
test("group assignment, required gates, separate students and Ask Bob guidance",()=>{
 const p=normalizePlan(planInput(),["s1","s2","s3"],{now});
 const v=studentView(p,"s1",legacy,[],now);
 assert.equal(v.group,"Blue group");
 assert.equal(v.items[0].locked,false);assert.equal(v.items[1].locked,true);
 assert.equal(v.items[1].activity,undefined);assert.equal(v.nextId,"tp-first");
 assert.match(plannerGuidance(v),/unlock/);assert.match(plannerAnswer(v,"start",[],""),/first/);
 assert.throws(()=>completeTask(p,"s1",legacy,[],"tp-second",now));
 let done=completeTask(p,"s1",legacy,[],"tp-first",now);
 assert.equal(studentView(p,"s1",legacy,done,now).items[1].activity.url,"https://example.test/second");
 assert.equal(studentView(p,"s2",legacy,[],now).items[1].locked,true);
 const outsider=studentView(p,"s3",legacy,[],now);
 assert.equal(outsider.items[0].id,"quick-0-main");assert.equal(outsider.extras.length,0);assert.equal(outsider.writing.length,0);
 assert.ok(!JSON.stringify(outsider).includes("https://example.test/second"));
 assert.throws(()=>completeTask(p,"s3",legacy,[],"tp-first",now));
 assert.equal(studentView(p,"s1",legacy,completeTask(p,"s1",legacy,done,"tp-second",now),now).allComplete,true);
 for(const mode of ["choice","priority","catchup"]){
   const plan={...p,orders:[{day,scope:"g1",mode,ids:["tp-first","tp-second"]}]};
   const view=studentView(plan,"s1",legacy,[],now);
   assert.equal(view.items[1].locked,false);
   assert.equal(view.extraLocked,mode==="catchup");
 }
});
test("group generation obeys size and keep-apart rules",()=>{
 const ids=["s1","s2","s3","s4","s5","s6","s7"];
 const groups=makeGroups(ids,{size:3,apart:[["s1","s2"],["s3","s4"]]});
 assert.equal(groups.length,3);assert.deepEqual(groups.flat().sort(),ids);
 assert.ok(groups.every(g=>g.length>=2&&g.length<=3&&!g.includes("s1")||g.length>=2&&g.length<=3&&!g.includes("s2")));
 assert.ok(groups.every(g=>!(g.includes("s3")&&g.includes("s4"))));
});
function fixture(){
 const sql=new DatabaseSync(":memory:");sql.exec("CREATE TABLE bob_looks(owner TEXT PRIMARY KEY,look TEXT NOT NULL,rev INTEGER NOT NULL)");
 const db={prepare(q){const st=sql.prepare(q);return {bind(...v){return {first:async()=>st.get(...v),run:async()=>({meta:st.run(...v)})}}}}};
 const roster=[{id:"s1",name:"Ada Example",active:true,identifier:"secret"},{"id":"s2",name:"Bo Example",active:true},{id:"s3",name:"Cal Example",active:true}];
 const sessions={owner:{teacher:{id:"t1"}},other:{teacher:{id:"t2"}},s1:{student:{id:"s1",classId:"a"}},s2:{student:{id:"s2",classId:"a"}},s3:{student:{id:"s3",classId:"a"}},outside:{student:{id:"s4",classId:"b"}},inactive:{student:{id:"s5",classId:"a"}}};
 const auth={fetch:async request=>{
   const who=request.headers.get("cookie"),session=sessions[who],url=new URL(request.url),room=url.searchParams.get("classId");if(!session)return Response.json({}, {status:401});
   if(url.pathname==="/api/auth/v1/session")return Response.json(session);
   if(url.pathname==="/api/classrooms/v1/roster")return (who==="owner"&&room==="a"||who==="other"&&room==="b")?Response.json({roster:{classId:room,students:roster}}):Response.json({}, {status:403});
   if(url.pathname==="/api/classrooms/v1/lesson-steps")return who==="inactive"?Response.json({steps:legacy,studentLabel:null}):Response.json({steps:legacy,studentLabel:session.student?"Student":null});
   return Response.json({}, {status:404})
 }};
 const env={BOB_STUDIO:db,PLATFORM_IDENTITY:auth},origin="https://test.example";
 const call=(who,method="GET",classId="",body,requestOrigin=origin)=>onRequest({request:new Request(origin+"/api/thinkery-planner"+(classId?"?classId="+classId:""),{method,headers:{cookie:who,origin:requestOrigin,"content-type":"application/json"},...(body?{body:JSON.stringify(body)}:{})}),env});
 return {sql,call};
}
test("authenticated planner persists class and per-student data, enforces private group and order, rejects cross-class and stale writes",async()=>{
 const {sql,call}=fixture();try{
 const initial=await (await call("owner","GET","a")).json();assert.equal(initial.revision,0);assert.equal(initial.students[0].label,"Ada E.");assert.ok(!JSON.stringify(initial).includes("secret"));
 const date=dateKey(),p=planInput(date);p.tasks.at(-1).day="2099-12-24";
 const body={revision:0,plan:p};
 assert.equal((await call("other","PUT","a",body)).status,403);
 assert.equal((await call("s1","PUT","a",body)).status,403);
 assert.equal((await call("owner","PUT","a",body,"https://evil.example")).status,403);
 assert.equal((await call("owner","PUT","a",body)).status,200);
 assert.equal((await call("owner","PUT","a",body)).status,409);
 assert.equal((await call("s1","GET","b")).status,403);assert.equal((await call("inactive")).status,403);assert.equal((await call("anonymous")).status,401);
 const first=await (await call("s1")).json();assert.equal(first.items[1].locked,true);
 assert.ok(!JSON.stringify(first).includes("https://example.test/second"));assert.ok(!JSON.stringify(first).includes("future"));
 assert.equal((await call("s1","POST","",{action:"complete",activityId:"tp-second"})).status,403);
 assert.equal((await call("s3","POST","",{action:"complete",activityId:"tp-first"})).status,403);
 const next=await (await call("s1","POST","",{action:"complete",activityId:"tp-first"})).json();assert.equal(next.items[1].locked,false);
 assert.equal((await (await call("s1")).json()).items[0].complete,true);
 assert.equal((await (await call("s2")).json()).items[0].complete,false);
 const out=await (await call("s3")).json();assert.equal(out.items[0].id,"quick-0-main");assert.ok(!JSON.stringify(out).includes("Blue group"));
 const other=await (await call("outside")).json();assert.equal(other.managed,false);
 assert.equal(sql.prepare("SELECT count(*) n FROM bob_looks").get().n,2);
 }finally{sql.close()}
});
test("source and published bundle mount both teacher and student, calendar updates and guidance",()=>{
 for(const file of ["../../platform/scripts/platform-app.mjs","../../public-site/platform/scripts/platform-app.bundle.js"]){
  const s=readFileSync(new URL(file,import.meta.url),"utf8");
  for(const needle of ["mountThinkeryPlannerTeacher({","mountThinkeryPlannerStudent({","planner-refresh","plannerGuidance(","plannerAnswer(","dataset.legacyCount"])assert.ok(s.includes(needle),file+" "+needle);
 }
});
