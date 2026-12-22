// Local full-stack rehearsal. No external network, real accounts, or Cloudflare
// resources. Only the Google identity provider is substituted with a test verifier.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { randomBytes, createHash } from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import { createPlatformAuthWorker } from "../../platform/integrations/cloudflare/platform-auth-worker.mjs";
import { createPlatformIdentityWorker } from "../../platform/integrations/cloudflare/platform-identity-worker.mjs";
import { onRequest as pages } from "../../functions/api/[[path]].js";
import { notes } from "../../messaging/notes.mjs";

const origin = "https://pocket-staging.example.invalid";
const scope = "classes:read inbox:read";
const random = () => randomBytes(32).toString("base64url");
const hash = value => createHash("sha256").update(value).digest("base64url");
const flag = () => ({async limit(){return {success:true};}});
function sqliteAdapter(sql) {
  const wrap = (statement, values = []) => {
    const q = sql.prepare(statement);
    const args = !values.length ? [] : /\?\d+/.test(statement)
      ? [Object.fromEntries(values.map((value,index)=>[String(index+1),value]))] : values;
    return {
      bind(...next) { return wrap(statement,next); },
      first: ()=>q.get(...args),
      all: ()=>({results:q.all(...args)}),
      run: ()=>({meta:{changes:Number(q.run(...args).changes)}}),
    };
  };
  return {
    prepare: statement=>wrap(statement),
    withSession(){return this;},
    async batch(statements) {
      sql.exec("BEGIN");
      try { const result = statements.map(s=>s.run());sql.exec("COMMIT");return result; }
      catch(e){sql.exec("ROLLBACK");throw e;}
    },
  };
}

function staging() {
  const authSql = new DatabaseSync(":memory:");
  const notesSql = new DatabaseSync(":memory:");
  const migrations = new URL("../../platform/integrations/cloudflare/auth-migrations/",import.meta.url);
  for(const name of readdirSync(migrations).filter(n=>n.endsWith(".sql")).sort()) authSql.exec(readFileSync(new URL(name,migrations),"utf8"));
  // Initialize the same isolated staging schema the remote notes binding will use.
  notesSql.exec(readFileSync(new URL("../../messaging/staging-migrations/0001_bob_notes.sql",import.meta.url),"utf8"));
  const notesDb=sqliteAdapter(notesSql);
  const auth=createPlatformAuthWorker();
  const identity=createPlatformIdentityWorker({verifierFactory:()=>({async verify(credential){
    if(!["fictional-teacher-one","fictional-teacher-two"].includes(credential)) throw Error("test-identity-rejected");
    return {subject:credential,email:credential+"@example.invalid",hostedDomain:null};
  }})});
  const authEnv={
    PRODUCTION_ENABLED:"true",AUTH_DB:sqliteAdapter(authSql),
    CLASSROOM_CODE_HASH_KEY:randomBytes(32).toString("base64"),
    AUDIT_POLICY_APPROVED:"true",AUDIT_PURPOSE:"authentication-and-classroom-security",
    AUDIT_AUTHORIZED_VIEWERS:"authorized-platform-security-operators",AUDIT_RETENTION_DAYS:"30",
    AUDIT_DELETION_ENFORCEMENT:"required",POCKET_CLASS_LIST_ENABLED:"true",
    POCKET_INBOX_READ_ENABLED:"true",PLATFORM_ORIGIN:origin,BOB_NOTES:notesDb,
  };
  const identityEnv={
    PRODUCTION_ENABLED:"true",STUDENT_ACCESS_ENABLED:"true",PLATFORM_ORIGIN:origin,
    GOOGLE_SIGNIN_CLIENT_ID:"fictional-client",ALLOWED_TEACHER_EMAILS:"fictional-teacher-one@example.invalid,fictional-teacher-two@example.invalid",
    STUDENT_ENTRY_RATE_LIMIT:flag(),POCKET_ACCESS_RATE_LIMIT:flag(),
    POCKET_CLASS_LIST_ENABLED:"true",POCKET_INBOX_READ_ENABLED:"true",
    PLATFORM_AUTH:{fetch:request=>auth.fetch(request,authEnv)},
  };
  const pagesEnv={BOB_NOTES:notesDb,PLATFORM_IDENTITY:{fetch:request=>identity.fetch(request,identityEnv)}};
  async function send(path,{method="GET",cookie,bearer,data,form,requestOrigin=origin}={}) {
    const headers=new Headers({origin:requestOrigin});
    if(cookie) headers.set("cookie",cookie);
    if(bearer) headers.set("authorization","Bearer "+bearer);
    const body = form !== undefined ? new URLSearchParams(form) : data !== undefined ? JSON.stringify(data) : undefined;
    if(data!==undefined) headers.set("content-type","application/json");
    const request=new Request(origin+path,{method,headers,body});
    return path==="/api/bob-notes" ? notes({request,env:pagesEnv}) : pages({request,env:pagesEnv});
  }
  const cookieFrom = response => {
    const cookie=response.headers.get("set-cookie");
    assert.ok(cookie);return cookie.split(";")[0];
  };
  async function teacher(name) {
    const res=await send("/api/auth/v1/google",{method:"POST",cookie:"g_csrf_token=fictional-csrf",form:{credential:name,g_csrf_token:"fictional-csrf"}});
    assert.equal(res.status,303);return cookieFrom(res);
  }
  async function classroom(cookie,name,studentLabels) {
    const res=await send("/api/classrooms/v1",{method:"POST",cookie,data:{name,studentLabels,signInMethod:"code"}});
    assert.equal(res.status,201);
    return (await res.json()).classroom;
  }
  async function student(room,index=0) {
    const s=room.students[index];
    const res=await send("/api/auth/v1/student",{method:"POST",data:{classCode:room.classCode,studentId:s.studentId,studentCode:s.studentCode}});
    assert.equal(res.status,201);return cookieFrom(res);
  }
  async function studentNote(cookie,room,index,details) {
    const studentId=room.students[index].studentId;
    const res=await send("/api/bob-notes",{method:"POST",cookie,data:{
      action:"send",staff:false,classroom:room.classId,expected:studentId,viewer:studentId,...details
    }});
    assert.equal(res.status,200);return res.json();
  }
  async function connect(cookie,requestedScope=scope) {
    const verifier=random(), state=random(), challenge=hash(verifier);
    const form={challenge,state,scope:requestedScope};
    const view=await send("/api/auth/v1/pocket/authorize?"+new URLSearchParams(form),{cookie});
    assert.equal(view.status,200);
    assert.match(await view.text(),/Approve class connection/);
    const approved=await send("/api/auth/v1/pocket/authorize",{method:"POST",cookie,form});
    assert.equal(approved.status,303);
    const callback=new URL(approved.headers.get("location"));
    assert.equal(callback.searchParams.get("state"),state);
    const data={code:callback.searchParams.get("code"),verifier};
    const exchanged=await send("/api/auth/v1/pocket/exchange",{method:"POST",data});
    assert.equal(exchanged.status,200);
    const grant=await exchanged.json();
    assert.equal(grant.scope,requestedScope);
    assert.equal((await send("/api/auth/v1/pocket/exchange",{method:"POST",data})).status,401);
    return grant.accessToken;
  }
  const close=()=>{authSql.close();notesSql.close();};
  return {send,teacher,classroom,student,studentNote,connect,authEnv,identityEnv,authSql,notesSql,close};
}

test("fictional student submits a real Bobiscool note; authorized phone sees it through the actual gateway",async()=>{
  const f=staging();
  try {
    const teacher=await f.teacher("fictional-teacher-one");
    const otherTeacher=await f.teacher("fictional-teacher-two");
    const room=await f.classroom(teacher,"Grade 4 STEM",["Sam Robot","Avery Builder"]);
    const foreign=await f.classroom(otherTeacher,"Other classroom",["Quinn Gear"]);
    const s=await f.student(room), otherStudent=await f.student(foreign);
    const {id,priority}=await f.studentNote(s,room,0,{mood:"Worried",text:"I need help with my circuit.",personal:true});
    assert.equal(priority,1);
    await f.studentNote(otherStudent,foreign,0,{mood:"Sad",text:"Other class private note.",personal:true});
    const bearer=await f.connect(teacher);
    const classes=await f.send("/api/auth/v1/pocket/classes",{bearer});
    assert.deepEqual(await classes.json(),{classes:[{id:room.classId,name:"Grade 4 STEM"}]});
    const path="/api/auth/v1/pocket/inbox?classId="+room.classId;
    const r=await f.send(path,{bearer});
    assert.equal(r.status,200);assert.equal(r.headers.get("cache-control"),"no-store");
    const list=await r.json();
    assert.equal(list.items.length,1);
    assert.equal(list.items[0].id,id);
    assert.equal(list.items[0].student,"Sam R.");
    assert.equal(list.items[0].mood,"Worried");
    assert.equal(list.items[0].text,"I need help with my circuit.");
    assert.equal(list.items[0].reviewed,false);
    assert.equal(JSON.stringify(list).includes("Sam Robot"),false);
    assert.equal(JSON.stringify(list).includes(room.students[0].studentId),false);
    assert.equal((await f.send("/api/auth/v1/pocket/inbox?classId="+foreign.classId,{bearer})).status,401);
    // Native credential is never a substitute for a full browser teacher credential.
    assert.equal((await f.send("/api/classrooms/v1/roster?classId="+room.classId,{bearer})).status,401);
    assert.equal((await f.send("/api/bob-notes",{method:"POST",bearer,data:{staff:true,action:"list",details:true}})).status,401);
    // Existing website can reply. Pocket reads that same reply, without marking anything itself.
    const web=await f.send("/api/bob-notes",{method:"POST",cookie:teacher,data:{staff:true,action:"list",details:true}});
    assert.equal(web.status,200);
    const staff=await web.json();
    const reply=await f.send("/api/bob-notes",{method:"POST",cookie:teacher,data:{staff:true,viewer:staff.viewer,id,action:"reply",text:"I will be there shortly."}});
    assert.equal(reply.status,200);
    const reread=await (await f.send(path,{bearer})).json();
    assert.equal(reread.items[0].reviewed,true);
    assert.equal(reread.items[0].replies[0].text,"I will be there shortly.");
    const studentRead=await f.send("/api/bob-notes",{method:"POST",cookie:s,data:{staff:false,action:"list",classroom:room.classId,expected:room.students[0].studentId}});
    assert.equal((await studentRead.json()).items[0].replies[0].text,"I will be there shortly.");
    assert.equal((await f.send("/api/auth/v1/signout",{method:"POST",cookie:teacher})).status,200);
    assert.equal((await f.send(path,{bearer})).status,401);
  } finally { f.close(); }
});

test("student, class-only token and disabled staging features fail closed through public routing",async()=>{
  const f=staging();
  try {
    const teacher=await f.teacher("fictional-teacher-one");
    const room=await f.classroom(teacher,"Grade 5 STEM",["Inventor Example"]);
    const student=await f.student(room);
    const params=new URLSearchParams({challenge:hash(random()),state:random(),scope});
    assert.equal((await f.send("/api/auth/v1/pocket/authorize?"+params,{cookie:student})).status,401);
    const bearer=await f.connect(teacher,"classes:read");
    const path="/api/auth/v1/pocket/inbox?classId="+room.classId;
    assert.equal((await f.send(path,{bearer})).status,401);
    f.identityEnv.POCKET_INBOX_READ_ENABLED="false";
    assert.equal((await f.send(path,{bearer})).status,503);
    f.identityEnv.POCKET_CLASS_LIST_ENABLED="false";
    assert.equal((await f.send("/api/auth/v1/pocket/classes",{bearer})).status,503);
    f.identityEnv.POCKET_CLASS_LIST_ENABLED="true";
    f.authEnv.POCKET_CLASS_LIST_ENABLED="false";
    assert.equal((await f.send("/api/auth/v1/pocket/classes",{bearer})).status,503);
  } finally { f.close(); }
});

test("teacher explicitly grants reply access; Pocket reply appears in student inbox exactly once",async()=>{
  const f=staging();
  try {
    f.authEnv.POCKET_INBOX_REPLY_ENABLED="true";
    f.identityEnv.POCKET_INBOX_REPLY_ENABLED="true";
    const teacher=await f.teacher("fictional-teacher-one");
    const other=await f.teacher("fictional-teacher-two");
    const room=await f.classroom(teacher,"Grade 4 STEM",["Sam Robot"]);
    const foreign=await f.classroom(other,"Other class",["Avery Gear"]);
    const student=await f.student(room), foreignStudent=await f.student(foreign);
    const {id}=await f.studentNote(student,room,0,{mood:"Worried",text:"I cannot finish my circuit.",personal:true});
    const foreignNote=await f.studentNote(foreignStudent,foreign,0,{mood:"Happy",text:"Other classroom message"});
    const readOnly=await f.connect(teacher,scope);
    const bearer=await f.connect(teacher,scope+" inbox:reply");
    const inboxPath="/api/auth/v1/pocket/inbox?classId="+room.classId;
    assert.equal((await (await f.send(inboxPath,{bearer})).json()).readOnly,false);
    assert.equal((await (await f.send(inboxPath,{bearer:readOnly})).json()).readOnly,true);
    const approved={classId:room.classId,noteId:id,requestId:crypto.randomUUID(),text:"Thank you for telling me. I'll come check your circuit."};
    const reply=(data,token=bearer)=>f.send("/api/auth/v1/pocket/reply",{method:"POST",bearer:token,data});
    assert.equal((await reply(approved,readOnly)).status,401);
    assert.equal((await reply({...approved,classId:foreign.classId,noteId:foreignNote.id})).status,401);
    assert.equal((await reply({...approved,noteId:foreignNote.id})).status,401);
    assert.equal((await reply({...approved,text:" "})).status,400);
    assert.equal(f.notesSql.prepare("SELECT COUNT(*) AS n FROM bob_replies").get().n,0);
    const receipts=await Promise.all([reply(approved),reply(approved)]);
    for(const receipt of receipts){assert.equal(receipt.status,200);assert.equal((await receipt.json()).requestId,approved.requestId);}
    assert.equal((await reply({...approved,text:"Different reply using same request"})).status,409);
    assert.equal(f.notesSql.prepare("SELECT COUNT(*) AS n FROM bob_replies").get().n,1);
    const list=await (await f.send("/api/bob-notes",{method:"POST",cookie:student,data:{staff:false,action:"list",classroom:room.classId,expected:room.students[0].studentId}})).json();
    assert.equal(list.items[0].replies.length,1);
    assert.equal(list.items[0].replies[0].text,approved.text);
    const teacherInbox=await (await f.send(inboxPath,{bearer})).json();
    assert.equal(teacherInbox.items[0].reviewed,true);
    assert.equal(teacherInbox.items[0].replies[0].text,approved.text);
    f.authSql.prepare("UPDATE platform_student_entries SET status='inactive' WHERE student_id=?").run(room.students[0].studentId);
    assert.equal((await reply({...approved,requestId:crypto.randomUUID()})).status,401);
    assert.equal(f.notesSql.prepare("SELECT COUNT(*) AS n FROM bob_replies").get().n,1);
    assert.equal((await f.send("/api/auth/v1/signout",{method:"POST",cookie:teacher})).status,200);
    assert.equal((await reply({...approved,requestId:crypto.randomUUID()})).status,401);
  } finally { f.close(); }
});
test("reply flags must be on in both services and only dedicated staging origin is eligible",async()=>{
  const f=staging();
  try {
    const teacher=await f.teacher("fictional-teacher-one");
    const room=await f.classroom(teacher,"Grade 5 STEM",["Sam Robot"]);
    const params=new URLSearchParams({challenge:hash(random()),state:random(),scope:scope+" inbox:reply"});
    assert.equal((await f.send("/api/auth/v1/pocket/authorize?"+params,{cookie:teacher})).status,503);
    f.authEnv.POCKET_INBOX_REPLY_ENABLED="true";
    f.identityEnv.POCKET_INBOX_REPLY_ENABLED="true";
    const bearer=await f.connect(teacher,scope+" inbox:reply");
    const student=await f.student(room);
    const {id}=await f.studentNote(student,room,0,{mood:"Okay",text:"Fictional note"});
    const data={classId:room.classId,noteId:id,requestId:crypto.randomUUID(),text:"Test reply."};
    f.identityEnv.POCKET_INBOX_REPLY_ENABLED="false";
    assert.equal((await f.send("/api/auth/v1/pocket/reply",{method:"POST",bearer,data})).status,503);
    f.identityEnv.POCKET_INBOX_REPLY_ENABLED="true";
    f.authEnv.POCKET_INBOX_REPLY_ENABLED="false";
    assert.equal((await f.send("/api/auth/v1/pocket/reply",{method:"POST",bearer,data})).status,503);
    assert.equal(f.notesSql.prepare("SELECT COUNT(*) AS n FROM bob_replies").get().n,0);
  } finally { f.close(); }
});
