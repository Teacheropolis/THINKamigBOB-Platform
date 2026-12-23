// Fictional Mac rehearsal only. A single authoritative queue for the three screens.
// No school data, credentials, or deployment routes are used.
import { randomUUID } from "node:crypto";
import { validHelpAttempts, triedSummary } from "./help-scaffold.mjs";
const appleTime = () => Date.now()/1000 - 978307200;
const quickReplies = new Set(["Yes!", "No. Try something else.", "Great work!", "Keep trying."]);
const normalized = value => value.toLowerCase().replace(/[^\p{L}\p{N}]+/gu," ").trim();
export function createHelpQueue({students, classId, className}) {
  const session=randomUUID(), requests=[], line=[], receipts=new Set();
  let revision=0;
  const open = r => r.status !== "resolved";
  const slotIndex = id => line.findIndex(s=>s.requestIDs.includes(id));
  const slotFor = id => line[slotIndex(id)];
  const order = () => requests.filter(open).sort((a,b)=>{
    const ai=slotIndex(a.id),bi=slotIndex(b.id);
    if(ai!==bi) return (ai<0?Infinity:ai)-(bi<0?Infinity:bi);
    if(ai>=0) return line[ai].requestIDs.indexOf(a.id)-line[ai].requestIDs.indexOf(b.id);
    return Number(b.priority)-Number(a.priority)||a.sequence-b.sequence;
  });
  const suggestions=()=>{
    const groups=new Map();
    for(const r of order()){
      const s=slotFor(r.id);
      if(r.status==="helping"||(s&&s.scope!=="individual"))continue;
      const key=normalized(r.topic||r.text);
      if(!key)continue;
      const entries=groups.get(key)||[];
      if(entries.some(x=>x.student===r.student))continue;
      entries.push(r);groups.set(key,entries);
    }
    return [...groups].filter(([,rs])=>rs.length>=2).map(([id,rs])=>({id,topic:rs[0].topic||rs[0].text,requestIDs:rs.map(r=>r.id),smallGroupRequestIDs:rs.map(r=>r.id)}))
      .sort((a,b)=>b.requestIDs.length-a.requestIDs.length||a.id.localeCompare(b.id));
  };
  function snapshot(){
    return {session,revision,updatedAt:appleTime(),classID:classId,className,rehearsal:true,
      requests:order().map(r=>({id:r.id,student:students[r.student].name,studentDisplayName:students[r.student].label,
        helpMessage:[r.text,triedSummary(r.attempts,r.priority)].filter(Boolean).join("\n\n"),priority:r.priority,status:r.status,...(slotIndex(r.id)>0?{queuePosition:slotIndex(r.id)}:{})})),
      availability:line.length?"Helping":"Available",roaming:true,timer:{duration:600,remaining:600,finished:false},
      helpSessions:line.map(s=>({...s,requestIDs:[...s.requestIDs]})),topicSuggestions:suggestions()};
  }
  function studentView(student){
    return {items:requests.filter(r=>r.student===student).slice(-20).reverse().map(r=>({
      id:r.id,text:r.text,topic:r.topic,priority:r.priority,status:r.status,attempts:[...r.attempts],
      position:slotIndex(r.id)>0?slotIndex(r.id):null,scope:slotFor(r.id)?.scope||null,
      reply:r.reply||null,message:studentMessage(r)
    }))};
  }
  function studentMessage(r){
    const slot=slotFor(r.id),pos=slotIndex(r.id);
    switch(r.status){
      case "waiting":return "Your teacher received your request. You're waiting for help.";
      case "replied":return "Your teacher replied. Your help request is still open.";
      case "queued":return pos===1?"Your teacher is helping someone else. You're next in line.":`Your teacher is helping others. You're #${pos} in line.`;
      case "onTheWay":return slot?.scope==="smallGroup"?"Your teacher is coming to help your small group.":slot?.scope==="wholeClass"?"Your teacher is ready to review this with the class.":"I'm coming!";
      case "helping":return slot?.scope==="smallGroup"?"Your teacher is helping your group now.":"Your teacher is helping now.";
      case "resolved":return "Your teacher marked this request resolved. Need more help? Send a new request.";
    }
  }
  function add(student,text,priority=false,topic="",attempts=[],options={}){
    if(!Number.isInteger(student)||!students[student]||typeof text!=="string"||!text.trim()||text.trim().length>400||typeof topic!=="string"||topic.length>120)return {error:"invalid-request"};
    if(!validHelpAttempts(attempts,priority,options))return {error:"try-three-first"};
    if(requests.some(r=>r.student===student&&open(r)))return {error:"already-open"};
    if(requests.length>=500)return {error:"rehearsal-full"};
    const item={id:randomUUID(),student,text:text.trim(),priority:priority===true,topic:topic.trim(),attempts:[...attempts],status:"waiting",sequence:requests.length};
    requests.push(item);revision++;return {id:item.id};
  }
  function mark(slot,status){for(const id of slot.requestIDs){const r=requests.find(x=>x.id===id);if(r&&open(r))r.status=status;}}
  function advance(){if(line[0]&&line[0].requestIDs.some(id=>requests.find(r=>r.id===id)?.status==="queued"))mark(line[0],"onTheWay");}
  function apply(command){
    const answer=(accepted,message)=>({accepted,message,snapshot:snapshot()});
    if(!command||typeof command.session!=="string"||command.session.toLowerCase()!==session||command.classID!==classId||typeof command.id!=="string"||!/^\w{8}-\w{4}-\w{4}-\w{4}-\w{12}$/.test(command.id))return answer(false,"Class changed. Reconnect to the rehearsal.");
    const key=command.id.toLowerCase();
    if(receipts.has(key))return answer(true,"Already applied.");
    if(command.revision!==revision)return answer(false,"Queue changed. Review the latest requests and try again.");
    const r=requests.find(r=>r.id===command.requestID&&open(r));
    let message="";
    switch(command.kind){
      case "coming":
        if(!r||!["waiting","replied"].includes(r.status))return answer(false,"This request is already in line or closed.");
        line.push({id:r.id,scope:"individual",requestIDs:[r.id]});
        r.status=line.length===1?"onTheWay":"queued";
        message=line.length===1?"On your way · student notified.":"Added to your help line · student notified.";
        break;
      case "startHelping": {
        const slot=line[0];
        if(!slot||slot.id!==command.requestID||!slot.requestIDs.some(id=>requests.find(x=>x.id===id)?.status==="onTheWay"))return answer(false,"Finish the current help session first.");
        mark(slot,"helping");message="Helping now.";break;
      }
      case "resolve": {
        if(!r)return answer(false,"This request is no longer open.");
        const i=slotIndex(r.id);r.status="resolved";
        if(i>=0){line[i].requestIDs=line[i].requestIDs.filter(id=>id!==r.id);if(!line[i].requestIDs.length)line.splice(i,1);}
        advance();message="Request resolved.";break;
      }
      case "quickReply":
        if(!r||!quickReplies.has(command.value))return answer(false,"Choose a valid quick reply for an open request.");
        r.reply=command.value;if(r.status==="waiting")r.status="replied";message="Reply sent.";break;
      case "groupHelp":
      case "classHelp": {
        const s=suggestions().find(s=>s.id===command.requestID),whole=command.kind==="classHelp";
        if(!s||(whole&&s.requestIDs.length<6))return answer(false,"Matching help requests changed.");
        const ids=whole?s.requestIDs:s.smallGroupRequestIDs.slice(0,5),positions=line.map((slot,i)=>slot.requestIDs.some(id=>ids.includes(id))?i:-1).filter(i=>i>=0);
        if(positions.some(i=>line[i].scope!=="individual"))return answer(false,"Finish the existing group first.");
        const first=positions[0]??line.length;
        for(let i=positions.length-1;i>=0;i--)line.splice(positions[i],1);
        const rank=Math.min(first,line.length),slot={id:randomUUID(),scope:whole?"wholeClass":"smallGroup",topic:s.topic,requestIDs:ids};
        line.splice(rank,0,slot);mark(slot,rank===0?"onTheWay":"queued");message="Group added · students notified.";break;
      }
      case "finishSession": {
        const slot=line[0];
        if(!slot||slot.id!==command.requestID||slot.scope==="individual"||!slot.requestIDs.some(id=>requests.find(r=>r.id===id)?.status==="helping"))return answer(false,"Start the group before finishing.");
        mark(slot,"resolved");line.shift();advance();message="Help session resolved.";break;
      }
      default:return answer(false,"This feature is separate from the connected help rehearsal.");
    }
    revision++;receipts.add(key);
    return answer(true,message);
  }
  return {add,snapshot,studentView,apply};
}
