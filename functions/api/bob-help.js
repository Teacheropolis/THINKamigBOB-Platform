// Real sessions and classroom membership only. No impersonation, cookies or
// queries are forwarded to external search providers.
import {readHelpPolicy,saveHelpPolicy,allowedSearch} from "../../messaging/help-policy.mjs";
import {searchEngines} from "../../platform/scripts/bob-help-policy.mjs";
const headers={"cache-control":"private, no-store","x-content-type-options":"nosniff","referrer-policy":"no-referrer"};
const reply=(status,data={})=>Response.json(data,{status,headers});
export async function onRequest({request,env}){
  const url=new URL(request.url),method=request.method,room=url.searchParams.get("classId");
  if(!["GET","POST"].includes(method))return reply(405);
  if(method==="POST"&&(request.headers.get("origin")!==url.origin||request.headers.get("content-type")!=="application/json"))return reply(403);
  try{
    const identity=p=>env.PLATFORM_IDENTITY.fetch(new Request(url.origin+p,{headers:{cookie:request.headers.get("cookie")||""}}));
    const session=await identity("/api/auth/v1/session");
    if(!session.ok)return reply(session.status===401?401:503);
    const {teacher,student}=await session.json(),db=env.BOB_STUDIO;
    if(teacher?.id&&!student){
      if(!room||room.length>160||url.searchParams.has("engine"))return reply(400);
      const result=await identity("/api/classrooms/v1/roster?classId="+encodeURIComponent(room));
      if(!result.ok)return reply(403);
      const {roster}=await result.json();
      if(roster?.classId!==room)return reply(403);
      if(method==="GET")return reply(200,await readHelpPolicy(db,room));
      const raw=await request.text();if(raw.length>1400)return reply(413);
      const input=JSON.parse(raw),saved=await saveHelpPolicy(db,room,input,input?.rev);
      return saved===null?reply(400):saved===false?reply(409):reply(200,saved);
    }
    if(teacher||!student?.id||!student.classId||method!=="GET")return reply(403);
    if(room!==student.classId)return reply(403);
    const policy=await readHelpPolicy(db,student.classId),engines=allowedSearch(policy);
    if(url.searchParams.has("engine")){
      // Recheck permission even when the URL is bookmarked or settings changed.
      const engine=url.searchParams.get("engine");
      if(url.searchParams.getAll("engine").length!==1||!engines.some(e=>e.id===engine))return reply(403,{error:"search-not-enabled"});
      return new Response(null,{status:302,headers:{...headers,location:searchEngines[engine].url}});
    }
    return reply(200,{grade:policy.grade,engines});
  }catch(error){return reply(error instanceof SyntaxError?400:503);}
}
