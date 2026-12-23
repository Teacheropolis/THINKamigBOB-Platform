import {readHelpPolicy} from "./help-policy.mjs";
import {validHelpAttempts,triedSummary} from "../platform/scripts/bob-help-strategies.mjs";
const moods = ["", "Excited", "Happy", "Okay", "Worried", "Sad", "Angry"];
const hour = 3600000;
export function classify(mood, text, urgent, personal) {
  const words = text.toLowerCase().normalize("NFKC").replace(/[.! ]+$/, "");
  if (urgent || /\b(urgent|asap|emergency|unsafe|danger\w*|scared|hurt\w*|blood|hit|hitting|afraid|bull\w*|kill\w*|die|dying|suicid\w*|threat\w*|abuse\w*|touch\w*|panic\w*|help (?:me )?now|not safe|don.t feel safe|right now)\b/i.test(words)) return [2, ""];
  if (personal || ["Sad","Angry","Worried"].includes(mood)) return [1, ""];
  if (/^(thank you|thanks|thank you so much|thanks bob|thank you bob)$/.test(words))
    return [0,"You’re welcome! Thanks for being such a bright spark. 💡"];
  if (/^(i did it|it worked|i finished|i made it|my project worked)$/.test(words))
    return [0,"You did it! Watt a bright idea! 💡 What helped it work?"];
  if (/^(hi|hello|hi bob|hello bob|good morning)$/.test(words))
    return [0,"Hi, inventor! I’m geared up for another day of discoveries. ⚙️"];
  if (!text && mood === "Okay") return [0,"Thanks for checking in. One little step at a time is a great way to build something big."];
  if (!text && mood) return [0,"Thanks for checking in! Your energy is positively electric. ⚡ Keep wondering!"];
  return [1,""];
}
const json=(body,status=200)=>Response.json(body,{status,headers:{"cache-control":"private, no-store","x-content-type-options":"nosniff"}});
export async function notes({request,env},now=Date.now()) {
  const url=new URL(request.url);
  if(request.method!=="POST" || request.headers.get("origin")!==url.origin || request.headers.get("content-type")!=="application/json")return json({},403);
  const raw=await request.text();
  if(raw.length>3000)return json({},413);
  let input;
  try{input=JSON.parse(raw)}catch{return json({},400)}
  if(!input || typeof input!=="object")return json({},400);
  const identity=async path=>{
    const res=await env.PLATFORM_IDENTITY.fetch(new Request(url.origin+path,{headers:{cookie:request.headers.get("cookie")||""}}));
    if(!res.ok)throw Error("identity unavailable");
    return res.json();
  };
  const {student,teacher}=await identity("/api/auth/v1/session");
  const staff=!!teacher?.id;
  if(staff!==!!input.staff || (!staff && (!student?.id||!student.classId)))return json({},401);
  const db=env.BOB_NOTES||env.BOB_STUDIO;
  if(!db)return json({setup:true},503);
  if(!env.BOB_NOTES){
    const table=await db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='bob_replies'").first();
    if(!table)await db.batch((`CREATE TABLE IF NOT EXISTS bob_notes (
 id TEXT PRIMARY KEY, classroom TEXT NOT NULL, student TEXT NOT NULL, created INTEGER NOT NULL,
 mood TEXT NOT NULL, note TEXT NOT NULL, priority INTEGER NOT NULL, automatic TEXT NOT NULL,
 reviewed INTEGER DEFAULT 0, seen INTEGER DEFAULT 0
);
CREATE INDEX IF NOT EXISTS bob_class ON bob_notes(classroom,created);
CREATE INDEX IF NOT EXISTS bob_student ON bob_notes(student,created);
CREATE TABLE IF NOT EXISTS bob_replies (
 id TEXT PRIMARY KEY, parent TEXT NOT NULL REFERENCES bob_notes(id), sent INTEGER NOT NULL,
 teacher TEXT NOT NULL, answer TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS bob_thread ON bob_replies(parent,sent);
`).split(';').map(q=>q.trim()).filter(Boolean).map(q=>db.prepare(q)));
  }
  if(!staff&&(input.classroom!==student.classId||input.expected!==student.id))return json({},409);
  const viewer=staff?teacher.id:student.id;
  if(input.action!=="list" && input.viewer!==viewer)return json({},409);
  const query=(sql,...args)=>db.prepare(sql).bind(...args);
  const text=typeof input.text==="string"?input.text.trim():"";
  if(text.length>400)return json({},400);
  if(!staff && (input.action==="send"||input.action==="help")){
    if(input.action==="help"){
      const urgent=input.urgent===true, attempts=input.attempts;
      // Search is revalidated at request time, not trusted from the browser.
      let searchAllowed=false;
      if(Array.isArray(attempts)&&attempts.includes("search")){
        const policy=await readHelpPolicy(env.BOB_STUDIO,student.classId);
        searchAllowed=policy.engines.length>0;
      }
      if(!text||!validHelpAttempts(attempts,urgent,{searchAllowed}))return json({error:"try-three-first"},400);
      const title=typeof input.activity==="string"?input.activity.trim().slice(0,90):"Activity";
      const message=["Help with "+(title||"Activity")+" — "+text.slice(0,180),triedSummary(attempts,urgent)].filter(Boolean).join("\n\n");
      const id=crypto.randomUUID(),priority=classify("",text,urgent,true)[0];
      const res=await query(`INSERT INTO bob_notes(id,classroom,student,created,mood,note,priority,automatic)
        SELECT ?,?,?,?,?,?,?,? WHERE (SELECT count(*) FROM bob_notes WHERE student=? AND created>?) < 12`,
        id,student.classId,viewer,now,"",message.slice(0,400),priority,"",viewer,now-60000).run();
      return res.meta.changes?json({id,priority}):json({},429);
    }
    const mood=input.mood||"";
    if(!moods.includes(mood)||(!mood&&!text))return json({},400);
    const [priority,automatic]=classify(mood,text,input.urgent,input.personal);
    const id=crypto.randomUUID();
    const result=await query(`INSERT INTO bob_notes(id,classroom,student,created,mood,note,priority,automatic)
      SELECT ?,?,?,?,?,?,?,? WHERE (SELECT count(*) FROM bob_notes WHERE student=? AND created>?) < 12`,
      id,student.classId,viewer,now,mood,text,priority,automatic,viewer,now-60000).run();
    return result.meta.changes?json({id,priority}):json({},429);
  }
  const classes=staff?(await identity("/api/classrooms/v1")).classrooms.filter(c=>!c.status||c.status==="active"):[];
  if(staff&&!classes.length)return json({viewer,items:[],unread:0,urgent:0,personal:0});
  const scope=staff?'classroom IN ('+classes.map(()=>'?').join(',')+')':'student=? AND classroom=?';
  const args=staff?classes.map(c=>c.id):[viewer,student.classId];
  if(staff && ["reply","review"].includes(input.action)){
    const found=await query('SELECT id FROM bob_notes WHERE id=? AND '+scope,input.id,...args).first();
    if(!found)return json({},403);
    const review=query("UPDATE bob_notes SET reviewed=1 WHERE id=?",input.id);
    if(input.action==="reply"){
      if(!text)return json({},400);
      await db.batch([query("INSERT INTO bob_replies VALUES(?,?,?,?,?)",crypto.randomUUID(),input.id,now,viewer,text),review]);
    }else await review.run();
    return json({ok:true});
  }
  if(!staff&&input.action==="seen"){
    if(!Number.isSafeInteger(input.until)||input.until>now)return json({},400);
    await query('UPDATE bob_notes SET seen=max(seen,?) WHERE '+scope,input.until,...args).run();
    return json({ok:true});
  }
  if(input.action!=="list")return json({},403);
  const {results}=await query(`SELECT n.*, r.answer,r.sent FROM bob_notes n LEFT JOIN bob_replies r ON n.id=r.parent
    WHERE ${scope} ORDER BY n.created DESC,n.id,r.sent`,...args).all();
  const threads=new Map();
  for(const n of results){
    if(!threads.has(n.id)){
      const replies=[];
      if(n.automatic && now>=n.created+hour && (!n.sent||n.sent>n.created+hour))
        replies.push({bob:true,text:n.automatic,at:n.created+hour});
      threads.set(n.id,{id:n.id,at:n.created,mood:n.mood,text:n.note,replies,
        ...(staff?{student:n.student,classroom:n.classroom,reviewed:!!n.reviewed,priority:n.priority}:{seen:n.seen})});
    }
    if(n.answer)threads.get(n.id).replies.push({text:n.answer,at:n.sent});
  }
  const items=[...threads.values()];
  if(staff){
    const labels=new Map();
    if(input.details)for(const c of classes.filter(c=>items.some(i=>i.classroom===c.id))){
      const {roster}=await identity('/api/classrooms/v1/roster?classId='+encodeURIComponent(c.id));
      for(const s of roster.students){
        const [first,...rest]=String(s.name||"Student").trim().split(/\s+/);
        const name=rest.length?first+" "+rest.at(-1).charAt(0).toUpperCase()+".":first;
        labels.set(s.id,[name,s.bobName].filter(Boolean).join(" · "));
      }
    }
    for(const i of items){
      i.label=(labels.get(i.student)||"Student")+" · "+classes.find(c=>c.id===i.classroom).name;
      delete i.student;
    }
    items.sort((a,b)=>b.at-a.at||String(a.id).localeCompare(String(b.id)));
    if(!input.details)return json({viewer,unread:items.filter(i=>!i.reviewed).length,urgent:items.filter(i=>!i.reviewed&&i.priority===2).length,personal:items.filter(i=>!i.reviewed&&i.priority===1).length});
  }
  return json({viewer,items,now});
}
