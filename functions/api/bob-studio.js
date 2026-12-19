const catalog = {"stars":["effect",3],"sea":["color",3],"bow":["neck",3],"berry":["color",3],"hearts":["effect",3],"crown":["head",3],"brows":["face",3],"cap":["head",3],"puffs":["head",3],"topstar":["topper",3],"bandana":["neck",3],"shades":["eyes",3],"dusk":["color",4],"gear2":["eyes",4],"beats":["effect",4],"forest":["color",4],"leaves":["effect",4],"tie":["neck",4],"wizard":["head",4],"curls":["head",4],"love":["topper",4],"winter":["neck",4],"beanie":["head",4],"aura":["color",5],"gear3":["ears",5],"scarf":["neck",5],"violet":["color",5],"comet":["effect",5],"glasses":["eyes",5],"cowboy":["head",5],"spikes":["head",5],"gem":["topper",5],"rope":["neck",5],"pilot":["eyes",5],"gear4":["eyes",6],"bolts":["effect",6],"orbit":["topper",6],"ice":["color",6],"circuits":["effect",6],"chain":["neck",6],"fedora":["head",6],"wave":["head",6],"topball":["topper",6],"bling":["neck",6]};
const metals = ['Original','Platinum','Gold','Copper','Rose gold','Titanium','Cobalt','Emerald','Amethyst'];
function valid(p) {
  const range = (n,a,b) => Number.isInteger(n) && n>=a && n<=b;
  if (!p || Object.keys(p).sort().join() !== 'attitude,body,gear,glitter,grade,mood,paused,trim' ||
    !range(p.grade,3,6) || !range(p.attitude,0,4) || !range(p.mood,-1,4) ||
    typeof p.paused !== 'boolean' || !metals.includes(p.body) || !metals.includes(p.trim) ||
    !['Off','Gold','Aqua','Rose','Violet','Lime'].includes(p.glitter) ||
    !Array.isArray(p.gear) || new Set(p.gear).size!==p.gear.length) return false;
  const used=new Set();
  for (const id of p.gear) {
    if(typeof id!=='string'||!Object.hasOwn(catalog,id))return false;
    const [slot,grade]=catalog[id];
    if(grade>p.grade || used.has(slot))return false;
    if(slot!=='effect')used.add(slot);
  }
  return true;
}
const reply=(status,data={})=>Response.json(data,{status,headers:{'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});
export async function onRequest({request,env}){
  const origin=new URL(request.url).origin;
  if(!['GET','PUT'].includes(request.method))return reply(405);
  if(request.method==='PUT' && (request.headers.get('origin')!==origin ||
      request.headers.get('content-type')!=='application/json'))return reply(403);
  try{
    const response=await env.PLATFORM_IDENTITY.fetch(new Request(origin+'/api/auth/v1/session',
      {headers:{cookie:request.headers.get('cookie')||''}}));
    if(!response.ok)return reply(response.status===401?401:503);
    const {teacher,student}=await response.json();
    if(teacher||!student?.classId||!student.id)return reply(401);
    const key=JSON.stringify([student.classId,student.id]);
    if(request.headers.get('X-Bob-Viewer')!==encodeURIComponent(key))return reply(403);
    const db=env.BOB_STUDIO;
    if(request.method==='GET'){
      const row=await db.prepare('SELECT look,rev FROM bob_looks WHERE owner=?').bind(key).first();
      return reply(200,row?{look:JSON.parse(row.look),rev:row.rev}:{look:null,rev:0});
    }
    if(Number(request.headers.get('content-length'))>2048)return reply(413);
    const raw=await request.text();
    if(raw.length>2048)return reply(413);
    const {look,rev}=JSON.parse(raw)||{};
    if(!Number.isSafeInteger(rev)||rev<0||!valid(look))return reply(400);
    const stmt=rev===0
      ?db.prepare('INSERT OR IGNORE INTO bob_looks(owner,look,rev) VALUES (?,?,1)').bind(key,JSON.stringify(look))
      :db.prepare('UPDATE bob_looks SET look=?,rev=rev+1 WHERE owner=? AND rev=?').bind(JSON.stringify(look),key,rev);
    const result=await stmt.run();
    return result.meta.changes===1?reply(200,{rev:rev+1}):reply(409);
  }catch(error){return reply(error instanceof SyntaxError?400:503)}
}
