// Shared by the teacher UI, student UI, and authenticated Pages API.
import { BRAINERY_CARDS } from "./brainery-content.mjs";
export { BRAINERY_CARDS };
export const STANDARDS = BRAINERY_CARDS.filter(r=>r.id===r.code);
export const SOURCE_LINKS = Object.freeze({
  probe:["Ohio adopted science standards and model curriculum","https://education.ohio.gov/getattachment/Topics/Learning-in-Ohio/Science/Assessments-in-Science/SciFinalStandardsMC060719.pdf.aspx?lang=en-US"],
  mosart:["Harvard-Smithsonian MOSART misconception resource","https://waps.cfa.harvard.edu/mosart/misconceptions.php"],
  mosartForce:["MOSART · force and motion","https://waps.cfa.harvard.edu/mosart/misconceptions.php"],
  mosartSeasons:["MOSART · Earth and space","https://waps.cfa.harvard.edu/mosart/misconceptions.php"],
  bscsEnergy:["BSCS/AAAS · sound and energy","https://assess.bscs.org/science/items/2//RG069003"],
  bscsWeather:["BSCS/AAAS · weathering","https://assess.bscs.org/science/items/1//WE026004"],
  bscsSound:["BSCS/AAAS · sound","https://assess.bscs.org/science/items/2//RG024003"],
  bscsKinetic:["BSCS/AAAS · energy","https://assess.bscs.org/science/topics/2/NG/349"],
  practice:["Original science and engineering practice coaching","https://www.nationalacademies.org/read/26215/chapter/7"]
});
export const MAX_CUSTOM=150;
const codes=new Map(STANDARDS.map(r=>[r.code,r]));
const knownIds=new Set(BRAINERY_CARDS.map(r=>r.id));
export const DEFAULT_CONFIG=()=>({scope:{enabled:true,grade:"all",standard:"all"},custom:[],disabled:[]});
export const normalize=t=>String(t||"").toLowerCase().replace(/[’‘]/g,"'").replace(/\bcan't\b/g,"cannot").replace(/\bwon't\b/g,"will not").replace(/\bdon't\b/g,"do not").replace(/\bdoesn't\b/g,"does not").replace(/\b(is|are|was|were|could|should|would|did|has|have|had)n't\b/g,"$1 not").replace(/[^\p{L}\p{N}]+/gu," ").trim();
const clean=(s,max,required=true)=>{
  if(typeof s!=="string"||s.length>max||required&&!s.trim())throw Error("Invalid or incomplete knowledge field.");
  return s.trim();
};
export function validateRule(input){
  if(!input||typeof input!=="object"||!/^[a-zA-Z0-9_-]{8,90}$/.test(input.id)||knownIds.has(input.id))throw Error("Invalid rule identifier.");
  const base=codes.get(input.code);
  if(!base&&input.code!=="STEM practice"&&input.code!=="Other learning")throw Error("Select a learning area.");
  const kind=input.type==="reference"?"reference":"clue";
  const phrases=Array.isArray(input.phrases)?input.phrases.map(p=>clean(p,220)):null;
  if(!phrases||phrases.length>16||(kind==="clue"&&!phrases.length)||phrases.some(p=>normalize(p).split(" ").filter(Boolean).length<3))throw Error("Use specific phrases of three or more words (up to 16).");
  const vocabulary=clean(input.vocabulary??"",300,false),example=clean(input.example??"",500,false),url=clean(input.url??"",500,false);
  if(url){let u;try{u=new URL(url)}catch{}if(u?.protocol!=="https:"||u.username||u.password)throw Error("Use a secure HTTPS source link.")}
  return {id:input.id,code:input.code,grade:base?.grade||"all",strand:base?.strand||(input.code==="Other learning"?"OTHER":"STEM"),topic:clean(input.topic,100),fact:clean(input.fact,700),
    misconception:clean(input.misconception??"",600,kind==="clue"),phrases:[...new Set(phrases)],coach:clean(input.coach,500),evidence:clean(input.evidence??"",600,false),vocabulary,example,url,type:kind,kind:"teacher"};
}
export function validateConfig(input){
  if(!input||!Array.isArray(input.custom)||input.custom.length>MAX_CUSTOM||!Array.isArray(input.disabled)||!input.scope)throw Error("Invalid library configuration.");
  const {grade,standard,enabled}=input.scope;
  if(!["all","3","4","5","6"].includes(grade)||typeof enabled!=="boolean"||standard!=="all"&&(!codes.has(standard)||grade!=="all"&&codes.get(standard).grade!==grade))throw Error("Invalid class focus.");
  const custom=input.custom.map(validateRule),ids=new Set(custom.map(v=>v.id));
  if(ids.size!==custom.length)throw Error("Duplicate knowledge card.");
  if(input.disabled.some(id=>typeof id!=="string"||!knownIds.has(id)&&!ids.has(id)))throw Error("Unknown disabled card.");
  return {scope:{enabled,grade,standard},custom,disabled:[...new Set(input.disabled)]};
}
export const allCards=config=>[...BRAINERY_CARDS,...config.custom];
export function activeCards(config){
  const {scope,disabled}=config;if(!scope.enabled)return [];
  return allCards(config).filter(r=>!disabled.includes(r.id)&&(r.grade==="all"||scope.grade==="all"||r.grade===scope.grade)&&(r.strand==="STEM"||r.strand==="OTHER"||scope.standard==="all"||r.code===scope.standard));
}
function sentences(text){return String(text||"").split(/(?<=[.!?;])\s*|\n+/)}
export function matchRule(text,rule){
  if(rule.type==="reference")return null;
  for(const sentence of sentences(text)){
    if(!sentence.trim()||/\?\s*$/.test(sentence)||/["“”]/.test(sentence))continue;
    if(/\b(?:used to think|thought|previously believed|i was wrong|not true|false claim|misconception|incorrect|but now|however|instead|if|whether|some people (?:think|believe)|my friend (?:said|thinks)|is it true|is it correct|is wrong|not correct|not always|do not think|does not mean|not that)\b/i.test(sentence))continue;
    const n=normalize(sentence);
    for(const phrase of rule.phrases){
      const needle=normalize(phrase),pos=(" "+n+" ").indexOf(" "+needle+" ");
      if(!needle||pos<0)continue;
      if(/\b(?:not|never|deny|disagree|mistake|wrong|false|whether|if)\b(?:\s+\w+){0,5}\s*$/i.test(n.slice(0,pos).trim()))continue;
      if(/\b(?:is false|is wrong|is not true|is incorrect|but actually|but really|but it does|but it is|but they do)\b/i.test(n))continue;
      return {phrase,sentence:sentence.trim()};
    }
  }
  return null;
}
export function analyze(text,config){
  const hits=[];
  for(const rule of activeCards(config)){
    const match=matchRule(text,rule);
    if(match&&!hits.some(h=>h.rule.code===rule.code&&h.phrase===match.phrase))hits.push({rule,...match});
  }
  return {enabled:config.scope.enabled,hits};
}
// Only generic, explicitly approved knowledge is saved by the API. No response text is part of this schema.
export function feedback(text,config,{drawing=false,described=false,labelsConfirmed=false}={}){
  const result=analyze(text,config);
  return {...result,drawingTips:drawing?[...(!described?["Explain what your drawing shows. Try: My drawing shows…"]:[]),...(!labelsConfirmed?["Check that important parts have labels. What does each part do?"]:[])]:[]};
}
