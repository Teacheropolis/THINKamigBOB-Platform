// Mac-only fictional rehearsal. Never bind a network interface, never deploy,
// and never import this runner from a platform Worker.
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { staging } from "./fixture.mjs";
import { createHelpQueue } from "./help-queue.mjs";
import { rehearsalActivities, defaultSearchPolicy, validateSearchPolicy, studentSearchEngines } from "./help-resources.mjs";
let searchPolicy={grade:defaultSearchPolicy.grade,engines:[]};

const PORT=8793;
const hosts=new Set([`localhost:${PORT}`,`127.0.0.1:${PORT}`]);
const localOrigins=new Set([...hosts].map(h=>"http://"+h));
const fixture=staging();
fixture.authEnv.POCKET_INBOX_REPLY_ENABLED="true";
fixture.identityEnv.POCKET_INBOX_REPLY_ENABLED="true";
const teacher=await fixture.teacher("fictional-teacher-one");
const students=[
  {name:"Inventor Bob",label:"Sam R.",mood:"Worried",text:"My circuit stopped working."},
  {name:"Gear Bob",label:"Avery B.",mood:"Okay",text:"I need help connecting my circuit."},
  {name:"Spark Bob",label:"Quinn G.",mood:"Happy",text:"I finished my challenge!"}
];
const room=await fixture.classroom(teacher,"Grade 4 · STEM rehearsal",["Sam Robot","Avery Builder","Quinn Gear"],students.map(s=>s.name));
const queue=createHelpQueue({students,classId:room.classId,className:room.name});
const cookies=await Promise.all(students.map((_,index)=>fixture.student(room,index)));
for(let i=0;i<students.length;i++) {
  const s=students[i];
  await fixture.studentNote(cookies[i],room,i,{mood:s.mood,text:s.text,personal:i<2,urgent:i===0});
}
// Preserve the three original help requests for practice and add a separate
// fictional demo conversation showing an unread teacher reply.
const example=await fixture.studentNote(cookies[0],room,0,{mood:"Happy",text:"Practice: I fixed one part of my circuit!",personal:true,urgent:false});
const demoToken=await fixture.connect(teacher,"classes:read inbox:read inbox:reply");
const exampleReply=await fixture.send("/api/auth/v1/pocket/reply",{method:"POST",bearer:demoToken,data:{
  classId:room.classId,noteId:example.id,requestId:crypto.randomUUID(),text:"Practice example: Great persistence! Show me what you changed."
}});
if(!exampleReply.ok)throw Error("Unable to seed fictional reply example");
await fixture.send("/api/auth/v1/pocket/signout",{method:"POST",bearer:demoToken});
const page=await readFile(new URL("./student.html",import.meta.url));
const js=await readFile(new URL("./student.js",import.meta.url));
const scaffoldJS=await readFile(new URL("./help-scaffold.mjs",import.meta.url));
const resourceJS=await readFile(new URL("./help-resources.mjs",import.meta.url));
const teacherPage=await readFile(new URL("./teacher.html",import.meta.url));
const teacherJS=await readFile(new URL("./teacher.js",import.meta.url));
const inboxJS=await readFile(new URL("../../platform/scripts/student-reply-inbox.mjs",import.meta.url));
const common={"cache-control":"no-store","x-content-type-options":"nosniff","referrer-policy":"no-referrer","x-frame-options":"DENY",
  "content-security-policy":"default-src 'none'; style-src 'unsafe-inline'; script-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'"};
function out(res,status,value,type="application/json; charset=utf-8") {
  res.writeHead(status,{...common,"content-type":type});
  res.end(type.startsWith("application/json")?JSON.stringify(value):value);
}
async function body(req) {
  let total=0;const chunks=[];
  for await(const chunk of req){total+=chunk.length;if(total>4096)throw Error("invalid-body");chunks.push(chunk)}
  return JSON.parse(Buffer.concat(chunks).toString("utf8"));
}
function indexOf(value) {
  const i=Number(value);
  return typeof value!=="boolean" && value!==null && value!=="" && Number.isInteger(i)&&i>=0&&i<students.length?i:-1;
}
const server=createServer(async(req,res)=>{
  try {
    if(req.socket.remoteAddress!=="127.0.0.1" || !hosts.has(req.headers.host)) return out(res,403,{error:"loopback-only"});
    const url=new URL(req.url,"http://"+req.headers.host);
    if(!hosts.has(url.host)) return out(res,403,{error:"loopback-only"});
    if(req.method==="GET"&&url.pathname==="/") return out(res,200,page,"text/html; charset=utf-8");
    if(req.method==="GET"&&url.pathname==="/teacher") return out(res,200,teacherPage,"text/html; charset=utf-8");
    if(req.method==="GET"&&url.pathname==="/teacher.js") return out(res,200,teacherJS,"application/javascript; charset=utf-8");
    if(req.method==="GET"&&url.pathname==="/help-resources.mjs") return out(res,200,resourceJS,"application/javascript; charset=utf-8");
    if(req.method==="GET"&&url.pathname==="/rehearsal/search/go") {
      const engine=studentSearchEngines(searchPolicy).find(e=>e.id===url.searchParams.get("engine"));
      if(!engine)return out(res,403,"Your teacher has not enabled this search engine. Close this tab and return to help.","text/plain; charset=utf-8");
      res.writeHead(302,{...common,location:engine.url});return res.end();
    }
    if(req.method==="GET"&&url.pathname==="/help-scaffold.mjs") return out(res,200,scaffoldJS,"application/javascript; charset=utf-8");
    if(req.method==="GET"&&url.pathname==="/student.js") return out(res,200,js,"application/javascript; charset=utf-8");
    if(req.method==="GET"&&url.pathname==="/student-reply-inbox.mjs") return out(res,200,inboxJS,"application/javascript; charset=utf-8");
    if(req.headers.origin && !localOrigins.has(req.headers.origin)) return out(res,403,{error:"local-origin-only"});
    // The custom header prevents cross-site HTML forms from triggering these APIs.
    if(req.headers["x-pocket-rehearsal"]!=="1") return out(res,403,{error:"rehearsal-client-required"});
    if(req.method==="GET"&&url.pathname==="/rehearsal/students") return out(res,200,{students:students.map(({name,label},index)=>({index,name,label})),className:room.name});
    if(req.method==="POST"&&url.pathname==="/rehearsal/connect") {
      // Explicit simulator button authorizes a fictional teacher; it does NOT
      // authenticate a real teacher or bypass any deployed authorization route.
      const input=await body(req);
      if(input?.confirmFictional!=="yes") return out(res,400,{error:"confirm-fictional-classroom"});
      const grant=await fixture.connectGrant(teacher,"classes:read inbox:read inbox:reply");
      return out(res,200,grant);
    }
    if(req.method==="GET"&&url.pathname==="/rehearsal/student/help-context")return out(res,200,{activities:rehearsalActivities,grade:searchPolicy.grade,searchEngines:studentSearchEngines(searchPolicy)});
    if(url.pathname==="/rehearsal/help/queue"||url.pathname==="/rehearsal/help/action"||url.pathname==="/rehearsal/help/settings"){
      const auth=/^Bearer ([A-Za-z0-9_-]{43})$/.exec(req.headers.authorization||"");
      if(!auth)return out(res,401,{error:"authorization-required"});
      const grant=await fixture.send("/api/auth/v1/pocket/classes",{bearer:auth[1]});
      if(!grant.ok||!(await grant.json()).classes?.some(c=>c.id===room.classId))return out(res,403,{error:"class-not-authorized"});
      if(url.pathname.endsWith("/settings")){
        if(req.method==="GET")return out(res,200,searchPolicy);
        if(req.method==="POST"){
          if(!localOrigins.has(req.headers.origin))return out(res,403,{error:"local-origin-only"});
          const next=validateSearchPolicy(await body(req));if(!next)return out(res,400,{error:"invalid-grade-or-search-policy"});
          searchPolicy=next;return out(res,200,searchPolicy);
        }
        return out(res,405,{error:"method"});
      }
      if(url.pathname.endsWith("/queue")&&req.method==="GET")return out(res,200,queue.snapshot());
      if(url.pathname.endsWith("/action")&&req.method==="POST")return out(res,200,queue.apply(await body(req)));
      return out(res,405,{error:"method"});
    }
    if(url.pathname==="/rehearsal/student/help"&&req.method==="GET"){
      const i=indexOf(url.searchParams.get("student"));
      return i<0?out(res,400,{error:"choose-student"}):out(res,200,queue.studentView(i));
    }
    if(url.pathname==="/rehearsal/student/help"&&req.method==="POST"){
      if(!localOrigins.has(req.headers.origin))return out(res,403,{error:"local-origin-only"});
      const input=await body(req),i=indexOf(input?.student),result=queue.add(i,input?.text,input?.priority,input?.topic??"",input?.attempts??[],{searchAllowed:searchPolicy.engines.length>0});
      return out(res,result.error?409:200,result);
    }
    if(url.pathname.startsWith("/api/auth/v1/pocket/")) {
      const route=url.pathname.split("/").pop();
      if(!["classes","inbox","reply","signout"].includes(route))return out(res,404,{error:"not-found"});
      const method=req.method;
      if((["classes","inbox"].includes(route)&&method!=="GET")||(["reply","signout"].includes(route)&&method!=="POST"))return out(res,405,{error:"method"});
      const auth=/^Bearer ([A-Za-z0-9_-]{43})$/.exec(req.headers.authorization||"");
      if(!auth)return out(res,401,{error:"authorization-required"});
      const data=route==="reply"?await body(req):undefined;
      const result=await fixture.send(url.pathname+url.search,{method,bearer:auth[1],data});
      return out(res,result.status,await result.json());
    }
    if(url.pathname==="/rehearsal/student/inbox"&&req.method==="GET"){
      const i=indexOf(url.searchParams.get("student"));
      if(i<0)return out(res,400,{error:"choose-student"});
      const s=room.students[i];
      const result=await fixture.send("/api/bob-notes",{method:"POST",cookie:cookies[i],data:{staff:false,action:"list",classroom:room.classId,expected:s.studentId}});
      return out(res,result.status,await result.json());
    }
    if(url.pathname==="/rehearsal/student/read"&&req.method==="POST"){
      if(!localOrigins.has(req.headers.origin))return out(res,403,{error:"local-origin-only"});
      const input=await body(req),i=indexOf(input?.student);
      if(i<0||typeof input?.id!=="string"||!Number.isSafeInteger(input?.until))return out(res,400,{error:"invalid-reply"});
      const s=room.students[i];
      const result=await fixture.send("/api/bob-notes",{method:"POST",cookie:cookies[i],data:{staff:false,action:"seen",classroom:room.classId,expected:s.studentId,viewer:s.studentId,id:input.id,until:input.until}});
      return out(res,result.status,await result.json());
    }
    if(url.pathname==="/rehearsal/student/send"&&req.method==="POST"){
      if(!localOrigins.has(req.headers.origin))return out(res,403,{error:"local-origin-only"});
      const input=await body(req),i=indexOf(input?.student),text=typeof input?.text==="string"?input.text.trim():"";
      const mood=typeof input?.mood==="string"?input.mood:"";
      if(i<0||text.length>400||(!text&&!mood)||!["","Excited","Happy","Okay","Worried","Sad","Angry"].includes(mood))return out(res,400,{error:"invalid-fictional-note"});
      const s=room.students[i];
      const result=await fixture.send("/api/bob-notes",{method:"POST",cookie:cookies[i],data:{staff:false,action:"send",classroom:room.classId,expected:s.studentId,viewer:s.studentId,mood,text,personal:input.personal===true,urgent:input.urgent===true}});
      return out(res,result.status,await result.json());
    }
    return out(res,404,{error:"not-found"});
  } catch { if(!res.headersSent)out(res,503,{error:"rehearsal-unavailable"});else res.end(); }
});
server.listen(PORT,"127.0.0.1",()=>console.log(`Teacher Pocket fictional classroom: http://127.0.0.1:${PORT}/\nLoopback only. No school accounts or cloud services. Closing the server clears all data.`));
server.on("error",error=>{console.error("Cannot start local rehearsal:",error.code);fixture.close();process.exitCode=1});
for(const signal of ["SIGINT","SIGTERM"]) process.on(signal,()=>server.close(()=>{fixture.close();process.exit(0)}));
