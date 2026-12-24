import { resolveClassroomTools } from "./classroom-tools.mjs";
import { catchUpMode, pendingCatchUp } from "./thinkery-priorities.mjs";
import { selectedSidePathActivities } from "./side-path-catalog.mjs";

// Exact origins only: a similar-looking domain is not a THINKamigBOB app.
export const CLASS_APPS = Object.freeze({
  builder: { title:"STEM Builder", url:"https://builder.thinkamigbob.com/" },
  dance: { title:"Bob’s Dance Lab", url:"https://dance.thinkamigbob.com/" },
  zap: { title:"Zap the Back", url:"https://zap.thinkamigbob.com/" },
  studio: { title:"Challenge Creator Studio", url:"https://thinkamigbob-classroom-test.pages.dev/" },
});
// Deployment-owned registry. Populate only after a dedicated school origin
// passes server-side authorization and revocation tests. Never populate from
// teacher input or from a student request. Public editions cannot be enrolled.
export const PROTECTED_SCHOOL_APP_ORIGINS = Object.freeze({});
export function permanentSchoolAppHosts(registry=PROTECTED_SCHOOL_APP_ORIGINS) {
  const publicHosts=new Set(Object.values(CLASS_APPS).map(app=>new URL(app.url).hostname));
  const protectedApps=[], pendingApps=[];
  for(const [id,app] of Object.entries(CLASS_APPS)){
    let hostname=null;
    if(Object.hasOwn(registry,id))try{
      const url=new URL(registry[id]);
      if(url.protocol==="https:"&&!url.port&&!url.username&&!url.password&&url.pathname==="/"&&!url.search&&!url.hash&&!publicHosts.has(url.hostname))hostname=url.hostname;
    }catch{}
    if(hostname)protectedApps.push({id,title:app.title,hostname});
    else pendingApps.push({id,title:app.title,hostname:new URL(app.url).hostname});
  }
  return {protectedApps,pendingApps};
}
export function websiteReminderEnabled(storage,teacherId) {
  // Teacher-scoped preference, shared across classes on this browser.
  if(!teacherId)return true;
  try{return storage.getItem("thinkamigbob.website-reminders."+teacherId)!=="off";}catch{return true;}
}
export function setWebsiteReminderEnabled(storage,teacherId,enabled) {
  if(!teacherId)return false;
  try{storage.setItem("thinkamigbob.website-reminders."+teacherId,enabled?"on":"off");return true;}catch{return false;}
}
export const APP_RULES = Object.freeze({
  inherit:"Follow class Tinkering rule",
  open:"Open when assigned or selected",
  locked:"Locked until teacher releases it",
  confirmed:"After teacher confirms required work",
  "after-catch-up":"After catch-up work is complete",
  scheduled:"During scheduled time",
});
export const CONFIRMATION_DURATION = 2 * 60 * 60 * 1000;
export function classroomDate(now, zone="UTC") {
  try {
    const parts=new Intl.DateTimeFormat("en-CA",{timeZone:zone,year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(now);
    const part=type=>parts.find(p=>p.type===type)?.value;
    return [part("year"),part("month"),part("day")].join("-");
  } catch { return new Date(now).toISOString().slice(0,10); }
}
export function appIdForUrl(value) {
  try {
    const url=new URL(value);
    if(url.username||url.password)return null;
    const protectedApp=permanentSchoolAppHosts().protectedApps.find(app=>url.origin==="https://"+app.hostname);
    return protectedApp?.id??Object.keys(CLASS_APPS).find(key=>new URL(CLASS_APPS[key].url).origin===url.origin)??null;
  } catch {return null;}
}
export function normalizeAppRules(value={}) {
  return Object.fromEntries(Object.keys(CLASS_APPS).map(id=>{
    const entry=value?.[id], mode=Object.hasOwn(APP_RULES,entry?.mode)?entry.mode:"inherit";
    return [id,{mode,...(mode==="scheduled"?{
      startsAt:Number.isSafeInteger(entry.startsAt)?entry.startsAt:0,
      endsAt:Number.isSafeInteger(entry.endsAt)?entry.endsAt:0}: {})}];
  }));
}
export function currentReleasedSteps(steps=[],now=Date.now()) {
  return steps.filter(step=>{
    const expiry=/^quick-(\d+)-/.exec(step?.id??"");
    return step?.status==="released"&&(!expiry||Number(expiry[1])===0||Number(expiry[1])>now);
  });
}
export function optionalAppsEnabled(settings,date) {
  return resolveClassroomTools(settings.classroomTools,date,{extras:Boolean(settings.tools?.length||settings.sidePaths?.length)}).extras;
}
export function studentAppDecisions({settings={},steps=[],studentId,now=Date.now(),evidenceToday=false}) {
  const date=classroomDate(now,settings.appAccessTimeZone);
  const rules=normalizeAppRules(settings.appRules), selected=settings.tools??Object.keys(CLASS_APPS);
  const assigned=new Set(currentReleasedSteps(steps,now).flatMap(step=>(step.resources??[]).map(r=>appIdForUrl(r.url))).filter(Boolean));
  const ownWork=settings.catchUpWork&&Object.hasOwn(settings.catchUpWork,studentId)?settings.catchUpWork[studentId]:settings.catchUpAssignments??{};
  const pending=pendingCatchUp(ownWork).length>0;
  const catchUpRequired=["day","first","before-choice"].includes(catchUpMode(settings.thinkeryPriority,date))&&pending;
  const expires=settings.appRequirementGrants&&Object.hasOwn(settings.appRequirementGrants,studentId)
    ?settings.appRequirementGrants[studentId]:settings.appRequirementConfirmedUntil;
  const confirmed=Number.isSafeInteger(expires)&&expires>now&&expires<=now+CONFIRMATION_DURATION;
  const extras=optionalAppsEnabled(settings,date);
  return Object.fromEntries(Object.keys(CLASS_APPS).map(id=>{
    const {mode,startsAt,endsAt}=rules[id];
    const deny=reason=>[id,{allowed:false,reason}];
    const allow=()=>[id,{allowed:true,reason:"Available"}];
    if(mode==="locked")return deny("Your teacher has locked this app.");
    if(!assigned.has(id)&&(!extras||!selected.includes(id)))return deny("This app is not assigned or selected for your class.");
    // A released, assigned activity is not free choice. Explicit app rules
    // still take precedence over a released lesson.
    if(!assigned.has(id)&&catchUpRequired)return deny("Complete required catch-up work before free choice.");
    if(mode==="confirmed"&&!confirmed)return deny("Your teacher needs to confirm your required work.");
    if(mode==="after-catch-up"&&pending)return deny("Your catch-up work is not complete yet.");
    if(mode==="scheduled"&&!(startsAt>0&&startsAt<=now&&now<endsAt))return deny("This app is outside its scheduled access time.");
    if(mode!=="inherit"||assigned.has(id))return allow();
    switch(settings.machinesStart??"anytime"){
      case "anytime":return allow();
      case "after-evidence":return evidenceToday?allow():deny("Save evidence today before opening this app.");
      case "after-thinkering":
      case "after-starred":return confirmed?allow():deny("Your teacher needs to confirm your required work.");
      default:return deny("Your teacher will open this app when it is time.");
    }
  }));
}

// The planning library is intentionally not an input to the school's allowlist.
// Only resources already shared to a real audience or actively assigned count.
export function currentClassWebsiteResources({audienceRows=[],researchLinks=[],googleAssignments=[],backupResources=[]}={}) {
  const shared=audienceRows.filter(row=>row.audienceType==="whole-class"||row.audienceIds?.length)
    .flatMap(row=>row.resources??[]);
  const google=googleAssignments.filter(assignment=>!assignment.status||assignment.status==="active");
  return [...shared,...researchLinks,...google,...backupResources].filter(resource=>resource?.url);
}

// Export hostnames, not student names, assignment IDs, query strings or
// private Google file URLs. Unknown login/CDN dependencies need teacher review.
export function websiteAccessList({settings={},steps=[],otherResources=[],now=Date.now(),date=classroomDate(now,settings.appAccessTimeZone),extras=optionalAppsEnabled(settings,date),protectedRegistry=PROTECTED_SCHOOL_APP_ORIGINS}={}) {
  const entries=new Map(), conditional=new Map();
  const host=value=>{
    try {const u=new URL(value);return ["http:","https:"].includes(u.protocol)&&!u.username&&!u.password?u.hostname:null;}catch{return null;}
  };
  const put=(map,url)=>{const domain=host(url);if(domain)map.set(domain,domain);};
  const assigned=currentReleasedSteps(steps,now).flatMap(step=>step.resources??[]).concat(otherResources);
  const rules=normalizeAppRules(settings.appRules);
  for(const r of assigned){
    const app=appIdForUrl(r?.url);
    if(app&&rules[app].mode==="locked")continue;
    const mode=app?rules[app].mode:null;
    const wait=mode==="confirmed"||mode==="after-catch-up"||mode==="scheduled"&&!(rules[app].startsAt<=now&&now<rules[app].endsAt);
    put(wait?conditional:entries,r?.url);
  }
  if(extras){
    const selected=settings.tools??Object.keys(CLASS_APPS);
    for(const id of selected){
      if(!Object.hasOwn(CLASS_APPS,id)||rules[id].mode==="locked")continue;
      const rule=rules[id];
      const freeNow=rule.mode==="open"||rule.mode==="inherit"&&(settings.machinesStart??"anytime")==="anytime"||
        rule.mode==="scheduled"&&rule.startsAt<=now&&now<rule.endsAt;
      // Required catch-up rules can differ per student. Do not advertise
      // optional app hosts as universally available while such rules apply.
      const studentPending=Object.values(settings.catchUpWork??{}).some(work=>pendingCatchUp(work).length>0);
      const catchUpBlocks=["day","first","before-choice"].includes(catchUpMode(settings.thinkeryPriority,date))&&studentPending;
      put(freeNow&&!catchUpBlocks?entries:conditional,CLASS_APPS[id].url);
    }
    const paths=selectedSidePathActivities(settings.sidePaths);
    for(const path of paths){
      const map=(settings.sidePathsStart??"anytime")==="anytime"&&!Object.values(settings.catchUpWork??{}).some(work=>pendingCatchUp(work).length>0&&["day","first","before-choice"].includes(catchUpMode(settings.thinkeryPriority,date)))?entries:conditional;
      put(map,"https://drive.google.com/");
      for(const activity of path.activities)if(activity[4])put(map,activity[4]);
    }
  }
  const {protectedApps,pendingApps}=permanentSchoolAppHosts(protectedRegistry);
  // A verified school hostname remains present even if no app is selected,
  // assigned, or currently unlocked. The app's gate decides access instead.
  for(const app of protectedApps)put(entries,"https://"+app.hostname+"/");
  for(const key of entries.keys())conditional.delete(key);
  return {current:[...entries.keys()].sort(),conditional:[...conditional.keys()].sort(),protectedApps,pendingApps};
}
