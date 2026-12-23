import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import { createHash, randomBytes } from "node:crypto";
import { handleTeacherPocketAccess, POCKET_INTERNAL_PREFIX, cleanupTeacherPocketAccess } from "../../platform/integrations/cloudflare/teacher-pocket-access.mjs";

const hash = v => createHash("sha256").update(v).digest("base64url");
const random = () => randomBytes(32).toString("base64url");
const origin = "https://school.test";
const clock = 1_000_000_000;
function fixture() {
  const sql = new DatabaseSync(":memory:");
  for (const migration of ["0001_platform_auth.sql", "0002_identity_entry.sql", "0007_classroom_roster_settings.sql", "0021_teacher_pocket_class_access.sql", "0022_teacher_pocket_inbox_scope.sql","0023_teacher_pocket_reply_permission.sql"]) {
    sql.exec(readFileSync(new URL("../../platform/integrations/cloudflare/auth-migrations/" + migration, import.meta.url), "utf8"));
  }
  const token = random();
  sql.prepare("INSERT INTO platform_sessions VALUES(?,?,?,?,?,?,?)").run(hash(token), "teacher", "t1", null, clock - 1, clock + 60*60_000, null);
  for (const [id, name, owner, status, member] of [
    ["c1","STEM 4","t1","active","active"],
    ["c2","Other teacher","t2","active","active"],
    ["c3","Inactive class","t1","inactive","active"],
    ["c4","Inactive membership","t1","active","inactive"],
  ]) {
    sql.prepare("INSERT INTO platform_class_entry(class_id,class_name,class_code_hash,status,created_at,updated_at) VALUES(?,?,?,?,?,?)").run(id,name,id,status,clock,clock);
    sql.prepare("INSERT INTO platform_class_teachers VALUES(?,?,?,?,?)").run(owner,id,member,clock,clock);
  }
  sql.prepare("INSERT INTO platform_student_entries(student_id,class_id,display_label,student_code_hash,status,created_at,updated_at,bob_name) VALUES(?,?,?,?,?,?,?,?)").run("student-secret","c1","Private Name","secret","active",clock,clock,"Inventor Bob");
  const db = { prepare(statement) { const q=sql.prepare(statement); return {bind(...args) {return {
    run: async()=>({meta:{changes:q.run(...args).changes}}),
    first:async()=>q.get(...args),
    all:async()=>({results:q.all(...args)})};
  }};} };
  const env = {POCKET_CLASS_LIST_ENABLED:"true",PLATFORM_ORIGIN:origin,AUTH_DB:db};
  const call = (route, {method="GET",body,headers={},session={role:"teacher",id:"t1"},platformToken=token,now=clock}={}) =>
    handleTeacherPocketAccess(new Request("https://internal.test"+POCKET_INTERNAL_PREFIX+route,{method,body,headers}),{env,session,platformToken,now});
  async function authorize(verifier=random(),state=random(),scope="classes:read") {
    const response=await call("authorize",{method:"POST",headers:{origin},body:new URLSearchParams({challenge:hash(verifier),state,scope})});
    assert.equal(response.status,303);
    const callback=new URL(response.headers.get("location"));
    assert.equal(callback.protocol,"org.teacheropolis.thinkamigbob.pocket:");
    assert.equal(callback.searchParams.get("state"),state);
    return {code:callback.searchParams.get("code"),verifier};
  }
  const exchange=(proof,now=clock)=>call("exchange",{method:"POST",body:JSON.stringify(proof),now});
  async function grant(scope="classes:read") {
    const res=await exchange(await authorize(random(),random(),scope));
    assert.equal(res.status,200);
    return res.json();
  }
  return {env,token,sql,call,authorize,exchange,grant,db};
}
test("feature must be explicitly enabled on a HTTPS environment",async()=>{
  const f=fixture();f.env.POCKET_CLASS_LIST_ENABLED="false";
  assert.equal((await f.call("authorize")).status,503);
});
test("consent requires teacher session, valid proof and exact origin",async()=>{
  const f=fixture();
  const params=new URLSearchParams({challenge:hash(random()),state:random()});
  assert.equal((await f.call("authorize?"+params,{session:{role:"student",id:"s"}})).status,401);
  assert.equal((await f.call("authorize?"+params,{session:null})).status,401);
  const form=await f.call("authorize?"+params);
  assert.equal(form.status,200);
  assert.match(await form.text(),/Approve class connection/);
  assert.equal(f.sql.prepare("SELECT count(*) AS n FROM teacher_pocket_access").get().n,0);
  assert.equal((await f.call("authorize",{method:"POST",headers:{origin:"https://other.test"},body:params})).status,403);
  assert.equal((await f.call("authorize",{method:"POST",headers:{origin},body:new URLSearchParams({challenge:"<script>",state:random()})})).status,400);
});
test("proof-bound exchange is single-use; tokens are not stored in plaintext",async()=>{
  const f=fixture(), proof=await f.authorize();
  assert.equal((await f.exchange({...proof,verifier:random()})).status,401);
  const responses=await Promise.all([f.exchange(proof),f.exchange(proof)]);
  assert.deepEqual(responses.map(r=>r.status).sort(),[200,401]);
  const grant=await responses.find(r=>r.ok).json();
  assert.equal(grant.scope,"classes:read");
  assert.equal(grant.expiresAt,clock+15*60_000);
  const row=f.sql.prepare("SELECT * FROM teacher_pocket_access").get();
  assert.equal(row.access_hash,hash(grant.accessToken));assert.equal(row.code_hash,hash(proof.code));
  assert.ok(!JSON.stringify(row).includes(grant.accessToken));
});
test("class list isolates membership and omits student identities",async()=>{
  const f=fixture(), {accessToken}=await f.grant();
  assert.equal((await f.call("classes")).status,401);
  assert.equal((await f.call("classes",{headers:{authorization:"Bearer "+f.token}})).status,401);
  const headers={authorization:"Bearer "+accessToken};
  const response=await f.call("classes?teacherId=t2&classId=c2",{headers});
  assert.equal(response.status,200);
  assert.equal(response.headers.get("cache-control"),"no-store");
  assert.deepEqual(await response.json(),{classes:[{id:"c1",name:"STEM 4"}]});
  f.sql.prepare("UPDATE platform_class_teachers SET status='inactive' WHERE class_id='c1'").run();
  assert.deepEqual(await (await f.call("classes",{headers})).json(),{classes:[]});
  assert.equal((await f.call("messages",{headers})).status,404);
});
test("expiry, web signout, and mobile signout invalidate access",async()=>{
  const f=fixture();
  const proof=await f.authorize();
  assert.equal((await f.exchange(proof,clock+120_000)).status,401);
  const g=await f.grant(), headers={authorization:"Bearer "+g.accessToken};
  assert.equal((await f.call("classes",{headers,now:g.expiresAt})).status,401);
  const other=await f.grant();
  assert.equal((await f.call("signout",{method:"POST",headers})).status,200);
  assert.equal((await f.call("classes",{headers})).status,401);
  f.sql.prepare("UPDATE platform_sessions SET revoked_at=? WHERE session_hash=?").run(clock,hash(f.token));
  assert.equal((await f.call("classes",{headers:{authorization:"Bearer "+other.accessToken}})).status,401);
});
test("revocation before exchange and wrong browser identity prevent authorization",async()=>{
  const f=fixture(), proof=await f.authorize();
  f.sql.prepare("UPDATE platform_sessions SET revoked_at=? WHERE session_hash=?").run(clock,hash(f.token));
  assert.equal((await f.exchange(proof)).status,401);
  const params=new URLSearchParams({challenge:hash(random()),state:random()});
  assert.equal((await f.call("authorize",{method:"POST",headers:{origin},body:params})).status,401);
});

const inboxScope = "classes:read inbox:read";
function inboxFixture() {
  const f = fixture();
  const notes = new DatabaseSync(":memory:");
  // Same existing schema as Bobiscool's messaging/notes.mjs.
  notes.exec(`CREATE TABLE bob_notes (id TEXT PRIMARY KEY, classroom TEXT NOT NULL, student TEXT NOT NULL,
    created INTEGER NOT NULL, mood TEXT NOT NULL, note TEXT NOT NULL, priority INTEGER NOT NULL,
    automatic TEXT NOT NULL, reviewed INTEGER DEFAULT 0, seen INTEGER DEFAULT 0);
    CREATE TABLE bob_replies (id TEXT PRIMARY KEY, parent TEXT NOT NULL, sent INTEGER NOT NULL, teacher TEXT NOT NULL, answer TEXT NOT NULL);`);
  const add = notes.prepare("INSERT INTO bob_notes VALUES(?,?,?,?,?,?,?,?,?,?)");
  add.run("priority","c1","student-secret",clock-500,"Worried","My circuit stopped working.",2,"",0,0);
  add.run("routine","c1","student-secret",clock-4_000_000,"Happy","I did it!",0,"You did it!",0,0);
  add.run("foreign","c2","student-secret",clock-100,"Sad","Other class private text",2,"",0,0);
  add.run("removed","c1","removed-student",clock-100,"Sad","Archived student private text",2,"",0,0);
  const reply=notes.prepare("INSERT INTO bob_replies VALUES(?,?,?,?,?)");
  reply.run("late","routine",clock-100,"t1","Excellent progress.");
  for(let i=0;i<5;i++) reply.run("r"+i,"priority",clock-50+i,"t1","Reply "+i);
  f.env.BOB_NOTES = {prepare(statement) {
    const q=notes.prepare(statement);
    return {bind(...args){return {all:async()=>({results:q.all(...args)})}}};
  }};
  f.env.POCKET_INBOX_READ_ENABLED = "true";
  return {...f,notes};
}
test("inbox requires explicit new consent and an isolated notes binding",async()=>{
  const f=inboxFixture();
  const grant=await f.grant(), headers={authorization:"Bearer "+grant.accessToken};
  assert.equal((await f.call("inbox?classId=c1",{headers})).status,401);
  const params=new URLSearchParams({challenge:hash(random()),state:random(),scope:inboxScope});
  const consent=await f.call("authorize?"+params);
  assert.match(await consent.text(),/private Bobiscool messages and check-ins/);
  f.env.POCKET_INBOX_READ_ENABLED="false";
  assert.equal((await f.call("authorize?"+params)).status,503);
  assert.equal((await f.call("inbox?classId=c1",{headers})).status,503);
  f.env.POCKET_INBOX_READ_ENABLED="true";delete f.env.BOB_NOTES;
  assert.equal((await f.call("authorize?"+params)).status,503);
});
test("inbox has one class scope, active roster only, short display label, and never marks notes as reviewed",async()=>{
  const f=inboxFixture(), grant=await f.grant(inboxScope);
  assert.equal(grant.scope,inboxScope);
  const headers={authorization:"Bearer "+grant.accessToken};
  const response=await f.call("inbox?classId=c1",{headers});
  assert.equal(response.status,200);
  assert.equal(response.headers.get("cache-control"),"no-store");
  const data=await response.json();
  assert.equal(data.readOnly,true);
  assert.equal(data.classId,"c1");
  assert.deepEqual(data.items.map(n=>n.id),["priority","routine"]);
  assert.equal(data.items[0].student,"Private N.");
  assert.equal(data.items[0].bobName,"Inventor Bob");
  assert.deepEqual(data.items[0].replies.map(r=>r.text),["Reply 2","Reply 3","Reply 4"]);
  assert.deepEqual(data.items[1].replies.map(r=>r.source),["Bob (automatic)","Teacher"]);
  const serialized=JSON.stringify(data);
  for(const forbidden of ["student-secret","Private Name","Other class private text","Archived student private text","teacherId","studentId"])
    assert.ok(!serialized.includes(forbidden),forbidden);
  assert.equal((await f.call("inbox?classId=c2",{headers})).status,401);
  assert.equal((await f.call("inbox?classId=c3",{headers})).status,401);
  assert.equal((await f.call("inbox?classId=c1&classId=c2",{headers})).status,400);
  assert.equal((await f.call("inbox?classId=c1",{headers,method:"POST",body:'{"action":"review"}'})).status,404);
  assert.equal(f.notes.prepare("SELECT reviewed FROM bob_notes WHERE id='priority'").get().reviewed,0);
});
test("newest student messages stay first regardless of priority or review state, with separate older urgent filter",async()=>{
  const f=inboxFixture(), grant=await f.grant(inboxScope), headers={authorization:"Bearer "+grant.accessToken};
  const add=f.notes.prepare("INSERT INTO bob_notes VALUES(?,?,?,?,?,?,?,?,?,?)");
  add.run("new-reviewed","c1","student-secret",clock-50,"Happy","A newer reviewed message",0,"",1,0);
  add.run("new-unreviewed","c1","student-secret",clock-100,"Sad","A newer personal message",1,"",0,0);
  const inbox=async(suffix="")=>(await (await f.call("inbox?classId=c1"+suffix,{headers})).json()).items;
  assert.deepEqual((await inbox()).map(n=>n.id),["new-reviewed","new-unreviewed","priority","routine"]);
  // All messages really retrieves recent messages; not a sorted selection
  // of previously prioritized notes. The older urgent note stays accessible.
  for(let i=0;i<20;i++) add.run("later-"+i,"c1","student-secret",clock+i,"Okay","Later message "+i,0,"",0,0);
  const latest=await inbox();
  assert.equal(latest.length,20);
  assert.deepEqual(latest.map(n=>n.id),Array.from({length:20},(_,i)=>"later-"+(19-i)));
  assert.deepEqual((await inbox("&priorityOnly=1")).map(n=>n.id),["priority"]);
  assert.equal((await f.call("inbox?classId=c2&priorityOnly=1",{headers})).status,401);
  assert.equal((await f.call("inbox?classId=c1&priorityOnly=1&priorityOnly=1",{headers})).status,400);
  f.notes.prepare("UPDATE bob_notes SET reviewed=1 WHERE id='priority'").run();
  assert.deepEqual(await inbox("&priorityOnly=1"),[]);
});

test("inbox checks student removal, class membership and parent revocation on every refresh",async()=>{
  const f=inboxFixture(), grant=await f.grant(inboxScope), headers={authorization:"Bearer "+grant.accessToken};
  f.sql.prepare("UPDATE platform_student_entries SET status='inactive'").run();
  assert.deepEqual((await (await f.call("inbox?classId=c1",{headers})).json()).items,[]);
  f.sql.prepare("UPDATE platform_class_teachers SET status='inactive' WHERE class_id='c1'").run();
  assert.equal((await f.call("inbox?classId=c1",{headers})).status,401);
  f.sql.prepare("UPDATE platform_class_teachers SET status='active' WHERE class_id='c1'").run();
  f.sql.prepare("UPDATE platform_sessions SET revoked_at=? WHERE session_hash=?").run(clock,hash(f.token));
  assert.equal((await f.call("inbox?classId=c1",{headers})).status,401);
});
test("revocation during the cross-database read withholds the result",async()=>{
  const f=inboxFixture(), grant=await f.grant(inboxScope), headers={authorization:"Bearer "+grant.accessToken};
  const original=f.env.BOB_NOTES;
  f.env.BOB_NOTES={prepare(statement){const q=original.prepare(statement);return {bind(...args){const p=q.bind(...args);return {all:async()=>{
    const result=await p.all();
    f.sql.prepare("UPDATE platform_sessions SET revoked_at=? WHERE session_hash=?").run(clock,hash(f.token));
    return result;
  }}}}}};
  assert.equal((await f.call("inbox?classId=c1",{headers})).status,401);
});

test("cleanup deletes expired unused codes and consumed grants only",async()=>{
  const f=fixture();
  await f.authorize();
  await f.grant();
  assert.equal(await cleanupTeacherPocketAccess(f.db,clock+120_000),1);
  assert.equal(f.sql.prepare("SELECT COUNT(*) AS n FROM teacher_pocket_access").get().n,1);
  assert.equal(await cleanupTeacherPocketAccess(f.db,clock+15*60_000),1);
  assert.equal(f.sql.prepare("SELECT COUNT(*) AS n FROM teacher_pocket_access").get().n,0);
});
