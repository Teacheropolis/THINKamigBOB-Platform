import { DEFAULT_CONFIG, validateConfig } from "../../platform/scripts/brainery-core.mjs";

const reply=(status,value={})=>Response.json(value,{status,headers:{"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"}});
const MAX_BYTES=420000;
const stringId=value=>typeof value==="string"&&value.length>0&&value.length<=100;
const keyOf=classId=>JSON.stringify(["bob-brainery-v1",classId,"approved-knowledge"]);

async function identity(request,env,path,query){
  const url=new URL(path,request.url);
  if(query)for(const [k,v] of Object.entries(query))url.searchParams.set(k,v);
  return env.PLATFORM_IDENTITY.fetch(new Request(url,{headers:{cookie:request.headers.get("cookie")||""}}));
}
export async function onRequest({request,env}){
  if(!["GET","PUT"].includes(request.method))return reply(405,{error:"method-not-allowed"});
  if(request.method==="PUT"&&(request.headers.get("origin")!==new URL(request.url).origin||!/^application\/json(?:\s*;|$)/i.test(request.headers.get("content-type")||"")))return reply(403,{error:"same-origin-json-required"});
  try{
    if(!env.BOB_STUDIO||!env.PLATFORM_IDENTITY)return reply(503,{error:"secure-library-unavailable"});
    const auth=await identity(request,env,"/api/auth/v1/session");
    if(!auth.ok)return reply(auth.status===401?401:503,{error:"sign-in-required"});
    const {teacher,student}=await auth.json(),classParam=new URL(request.url).searchParams.get("classId");
    let classId;
    if(teacher?.id&&!student){
      if(!stringId(classParam))return reply(400,{error:"class-required"});
      // Never trust a browser role or class identifier. Existing roster route checks teacher ownership.
      const roster=await identity(request,env,"/api/classrooms/v1/roster",{classId:classParam});
      if(!roster.ok)return reply(roster.status===401?401:403,{error:"class-not-authorized"});
      if((await roster.json()).roster?.classId!==classParam)return reply(403,{error:"class-not-authorized"});
      classId=classParam;
    }else if(student?.id&&stringId(student.classId)&&!teacher){
      if(request.method!=="GET"||classParam!==null&&classParam!==student.classId)return reply(403,{error:"student-read-only"});
      // Existing lesson-steps route confirms active student membership; no identity or roster returned to client here.
      const membership=await identity(request,env,"/api/classrooms/v1/lesson-steps");
      if(!membership.ok)return reply(membership.status===401?401:403,{error:"class-not-authorized"});
      classId=student.classId;
    }else return reply(401,{error:"sign-in-required"});
    const db=env.BOB_STUDIO,key=keyOf(classId);
    // Existing, versioned D1 JSON row store used by Bob Studio. Dedicated namespace, no schema migration.
    // Store only general approved knowledge (never a student's draft, assessment, identity or work).
    const row=await db.prepare("SELECT look, rev FROM bob_looks WHERE owner=?").bind(key).first();
    const current=row?validateConfig(JSON.parse(row.look)):DEFAULT_CONFIG();
    const revision=row?.rev||0;
    if(request.method==="GET")return reply(200,{revision,config:current});
    const len=Number(request.headers.get("content-length")||0);
    if(len>MAX_BYTES)return reply(413,{error:"library-too-large"});
    const raw=await request.text();
    if(new TextEncoder().encode(raw).length>MAX_BYTES)return reply(413,{error:"library-too-large"});
    let body,config;
    try{body=JSON.parse(raw);if(body?.approved!==true||!Number.isSafeInteger(body.revision)||body.revision<0)throw Error();config=validateConfig(body.config)}
    catch{return reply(400,{error:"review-and-approve-valid-knowledge"})}
    if(body.revision!==revision)return reply(409,{error:"library-changed"});
    const data=JSON.stringify(config);
    const statement=revision===0?db.prepare("INSERT OR IGNORE INTO bob_looks(owner,look,rev) VALUES (?,?,1)").bind(key,data)
      :db.prepare("UPDATE bob_looks SET look=?,rev=rev+1 WHERE owner=? AND rev=?").bind(data,key,revision);
    if((await statement.run()).meta.changes!==1)return reply(409,{error:"library-changed"});
    return reply(200,{revision:revision+1,config});
  }catch{return reply(503,{error:"secure-library-unavailable"})}
}
