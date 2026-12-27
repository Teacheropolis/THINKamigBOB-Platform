import assert from "node:assert/strict";
import {DatabaseSync} from "node:sqlite";
import {onRequest} from "../functions/api/think-vote.js";
const sqlite=new DatabaseSync(":memory:");sqlite.exec("CREATE TABLE bob_looks(owner TEXT PRIMARY KEY,look TEXT NOT NULL,rev INTEGER NOT NULL)");
const db={prepare(sql){const st=sqlite.prepare(sql);return {bind(...args){return {first:async()=>st.get(...args),all:async()=>({results:st.all(...args)}),run:async()=>({meta:{changes:Number(st.run(...args).changes)}})}}}}};
const roster=[{id:"s1",name:"Avery Example",active:true},{id:"s2",name:"Kai Example",active:true},{id:"s3",name:"Sam Example",active:true}];
const platform={async fetch(req){const cookie=req.headers.get("cookie"),path=new URL(req.url).pathname,room=new URL(req.url).searchParams.get("classId");
 const teacher=/^t[12]$/.test(cookie||""),student=/^s[123]$/.test(cookie||""),outsider=cookie==="s9";if(!teacher&&!student&&!outsider)return Response.json({}, {status:401});
 if(path.endsWith("/session"))return Response.json(teacher?{teacher:{id:cookie==="t1"?"teacher":"another-teacher"}}:{student:{id:cookie,classId:outsider?"class-b":"class-a"}});
 if(path.endsWith("/roster"))return room==="class-a"&&teacher?Response.json({roster:{classId:room,students:roster}}):Response.json({},{status:403});
 if(path.endsWith("/lesson-steps"))return Response.json({studentLabel:"Student",steps:[]});return Response.json({},{status:404})}};
const env={BOB_STUDIO:db,PLATFORM_IDENTITY:platform},host="https://example.test";
async function call(who,method="GET",payload,query=who==="t1"?"?classId=class-a":""){const response=await onRequest({env,request:new Request(host+"/api/think-vote"+query,{method,headers:{cookie:who,origin:host,"content-type":"application/json"},...(payload?{body:JSON.stringify(payload)}:{})})});return {status:response.status,...await response.json()}}

const live=(who,method="GET",payload,extra="")=>call(who,method,payload,"?bobLive=1"+(who.startsWith("t")?"&classId=class-a":"")+extra);
const doc={title:"Bridge lesson",steps:[
 {id:"poll",type:"poll",prompt:"Best shape?",choices:["Flat","Folded"],seconds:100},
 {id:"cloud",type:"cloud",prompt:"Strength words",seconds:100},
 {id:"quiz",type:"quick",prompt:"Fair test?",choices:["Same paper","More paper"],correct:0,explanation:"Control the variables.",seconds:100},
 {id:"short",type:"short",prompt:"Explain your design",seconds:100}
]};
assert.equal((await live("no")).status,401);
assert.equal((await live("s1","POST",{action:"launch",document:doc,mode:"teacher"})).status,403);
assert.equal((await live("s1","GET",null,"&library=1")).status,403);
let r=await live("t1","POST",{action:"save",document:doc},"&library=1");assert.equal(r.status,200);const saved=r.document;
assert.equal((await live("t1","GET",null,"&library=1")).documents.length,1);
assert.equal((await live("t2","GET",null,"&library=1")).documents.length,0);
assert.equal((await live("t2","GET",null,"&library=1&id="+saved.id)).status,404);
assert.equal((await live("t1","POST",{action:"save",id:saved.id,rev:0,document:doc},"&library=1")).status,409);
r=await live("t1","POST",{action:"launch",document:doc,mode:"teacher"});assert.equal(r.status,200);const lessonId=r.lesson.id;
assert.equal((await live("s9")).lesson,null);assert.equal((await live("s1")).lesson.step.prompt,"Best shape?");
assert(!JSON.stringify(await live("s1")).includes("Avery Example"));
const act=(who,action,stepId,extra)=>live(who,"POST",{action,lessonId,stepId,...extra});
assert.equal((await act("s1","answer","poll",{choice:1})).status,200);
assert.equal((await act("s2","answer","poll",{choice:0})).status,200);
assert.equal((await act("s1","answer","poll",{choice:0})).status,409);
assert.equal((await act("s3","reveal","poll")).status,403);
assert.equal((await act("t1","reveal","poll")).status,400);
assert.equal((await act("t1","pause","poll")).lesson.paused,true);
assert.equal((await act("s3","answer","poll",{choice:1})).status,409);
assert.equal((await act("t1","pause","poll")).lesson.paused,false);
assert.equal((await act("t1","end","poll")).lesson.stage,"review");
assert.equal((await act("t1","reveal","poll")).lesson.canShare,true);
r=await live("s1");assert.deepEqual(r.lesson.results.counts,[1,1]);assert(!r.lesson.rows);
assert.equal((await act("t1","next","poll")).lesson.step.id,"cloud");
assert.equal((await act("s1","answer","cloud",{text:"sturdy strong"})).status,200);
assert.equal((await act("s2","answer","cloud",{text:"privateword"})).status,200);
assert.equal((await act("t1","approve","cloud",{studentId:"s1"})).status,200);
await act("t1","end","cloud");await act("t1","reveal","cloud");
r=await live("s2");assert.deepEqual(r.lesson.results.words.map(x=>x[0]),["strong","sturdy"]);assert(!JSON.stringify(r.lesson.results).includes("privateword"));
r=await live("t1","GET",null,"&view=display");assert(!r.lesson.rows);assert(!JSON.stringify(r).includes("privateword"));
await act("t1","next","cloud");r=await live("s1");assert.equal(r.lesson.step.correct,undefined);assert.equal(r.lesson.step.explanation,undefined);
assert.equal((await act("s1","answer","quiz",{choice:0})).status,200);
assert.equal((await act("t1","react","quiz",{studentId:"s1",reaction:"spot"})).status,200);
assert.equal((await live("s1")).lesson.own.reaction,"spot");assert.equal((await live("s2")).lesson.own,null);
await act("t1","end","quiz");await act("t1","reveal","quiz");assert.equal((await live("s1")).lesson.step.correct,0);
await act("t1","next","quiz");
await act("s1","answer","short",{text:"My first answer."});
await act("t1","clearWarn","short",{studentId:"s1"});assert.match((await live("s1")).lesson.own.warning,/cleared/);
assert.equal((await act("s1","answer","short",{text:"Revised response."})).status,200);
assert.equal((await act("t1","finish","short")).lesson.stage,"finished");
r=await live("t1","POST",{action:"launch",document:doc,mode:"student"});assert.equal(r.status,200);const second=r.lesson.id;
const a2=(who,action,stepId,extra)=>live(who,"POST",{action,lessonId:second,stepId,...extra});
assert.equal((await a2("s1","advance","poll")).status,400);
await a2("s1","answer","poll",{choice:0});await a2("s1","advance","poll");
assert.equal((await live("s1")).lesson.step.id,"cloud");assert.equal((await live("s2")).lesson.step.id,"poll");
assert.equal((await a2("s2","answer","quiz",{choice:0})).status,409);
assert.equal((await a2("t1","finish","poll")).lesson.stage,"finished");
assert.equal((await live("t1","POST",{action:"delete",id:saved.id,rev:saved.rev},"&library=1")).status,200);
console.log("PASS: BOB Live lesson library isolation, authentication, teacher-paced timers, response validation, moderated word clouds, anonymous class display, answer key protection, private feedback, clear/retry, student-paced independent progress and reports.");
