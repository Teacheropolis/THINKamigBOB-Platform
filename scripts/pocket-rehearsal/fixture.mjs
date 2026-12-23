// Isolated in-memory fixture for local tests and the loopback-only Mac rehearsal.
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

export function staging() {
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
  async function classroom(cookie,name,studentLabels,bobNames) {
    const res=await send("/api/classrooms/v1",{method:"POST",cookie,data:{name,studentLabels,bobNames,signInMethod:"code"}});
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
  async function connectGrant(cookie,requestedScope=scope) {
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
    return grant;
  }
  async function connect(cookie,requestedScope=scope) { return (await connectGrant(cookie,requestedScope)).accessToken; }
  const close=()=>{authSql.close();notesSql.close();};
  return {send,teacher,classroom,student,studentNote,connect,connectGrant,authEnv,identityEnv,authSql,notesSql,close};
}
