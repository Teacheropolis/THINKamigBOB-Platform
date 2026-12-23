// One revisioned record per class in the same D1 storage as Bob's grade settings.
// Only the classroom roster service decides who may manage a class.
const apps = new Set(['builder','dance','zap','studio']);
const minute = 60000;
const reply = (status,data={}) => Response.json(data,{status,headers:{'Cache-Control':'private, no-store'}});
export async function onRequest({request,env}) {
  const url=new URL(request.url), room=url.searchParams.get('classId');
  const write=request.method==='POST';
  if(!write && request.method!=='GET')return reply(405);
  if(!room||room.length>160)return reply(400);
  if(write&&(request.headers.get('origin')!==url.origin||request.headers.get('content-type')!=='application/json'))return reply(403);
  try {
    const identity=path=>env.PLATFORM_IDENTITY.fetch(new Request(url.origin+path,{headers:{cookie:request.headers.get('cookie')||''}}));
    const session=await identity('/api/auth/v1/session');
    if(!session.ok)return reply(401);
    const {student,teacher}=await session.json();
    let roster;
    if(teacher?.id&&!student){
      const res=await identity('/api/classrooms/v1/roster?classId='+encodeURIComponent(room));
      if(!res.ok)return reply(403);
      const data=await res.json();
      if(data.roster?.classId!==room)return reply(403);
      roster=data.roster.students.filter(s=>s.active).map(({id,name})=>({id,name}));
    }else if(teacher||!student?.id||student.classId!==room||request.headers.get('X-Bob-Viewer')!==encodeURIComponent(JSON.stringify([room,student.id])))return reply(403);
    const db=env.BOB_STUDIO, owner=JSON.stringify(['thinkery-time',room,'v1']);
    const row=await db.prepare('SELECT look,rev FROM bob_looks WHERE owner=?').bind(owner).first();
    const rev=row?.rev||0, now=Date.now();
    const state=row?JSON.parse(row.look):{modes:{},entries:[]};
    const active=new Set(roster?.map(s=>s.id));
    state.entries=state.entries.filter(e=>e.until>now&&(!roster||active.has(e.id)));
    if(write){
      const raw=await request.text();
      if(raw.length>32000)return reply(413);
      const {action,app,mode,ids,minutes,reason,token,revision}=JSON.parse(raw)||{};
      if(!apps.has(app))return reply(400);
      if(roster){
        if(revision!==rev)return reply(409);
        if(action==='set'&&['rule','ask','soon'].includes(mode)){
          state.modes[app]=mode;
          if(mode!=='ask')state.entries=state.entries.filter(e=>e.app!==app);
        }else if(action==='decline'){
          const e=state.entries.find(e=>e.token===token&&e.app===app&&e.status==='waiting');
          if(!e)return reply(409);
          e.status='later';e.until=now+5*minute;
        }else if(action==='grant'){
          if(state.modes[app]!=='ask'||![5,10,15,20].includes(minutes)||!Array.isArray(ids)||!ids.length||
            ids.length>active.size||!ids.every(id=>active.delete(id)))return reply(400);
          const selected=new Set(ids);
          // A group reward never shortens a timer already running.
          for(const e of state.entries)if(e.status==='playing')selected.delete(e.id);
          if(!selected.size)return reply(409);
          state.entries=state.entries.filter(e=>!selected.has(e.id));
          const until=now+minutes*minute;
          for(const id of selected)state.entries.push({id,app,minutes,until,status:'playing',token:crypto.randomUUID()});
        }else return reply(400);
      }else{
        if(action!=='ask'||state.modes[app]!=='ask'||!['Brain break','Reward'].includes(reason))return reply(403);
        if(state.entries.some(e=>e.id===student.id))return reply(429);
        state.entries.push({id:student.id,app,reason,status:'waiting',until:now+15*minute,token:crypto.randomUUID()});
      }
      const json=JSON.stringify(state);
      const result=await (rev===0?db.prepare('INSERT OR IGNORE INTO bob_looks(owner,look,rev) VALUES (?,?,1)').bind(owner,json)
        :db.prepare('UPDATE bob_looks SET look=?,rev=rev+1 WHERE owner=? AND rev=?').bind(json,owner,rev)).run();
      if(result.meta.changes!==1)return reply(409);
    }
    return reply(200,roster?{...state,roster,now,revision:rev+Number(write)}:
      {modes:state.modes,entry:state.entries.find(e=>e.id===student.id)||null,now});
  }catch(error){return reply(error instanceof SyntaxError?400:503)}
}
