// Server-safe board geometry and object validation. No HTML or remote image fetches.
export const W=640,H=360,MAX_OBJECTS=35,MAX_IMAGES=6,MAX_IMAGE=85000,MAX_VIDEO=200000;
const colors=["#142b47","#146b91","#167c4d","#b02443","#d27c00","#7749b8","#ffffff","#fce6a4"];
const shapes=["rectangle","circle","triangle","diamond","star"];
const clean=(v,n)=>typeof v==="string"?v.trim().slice(0,n):"";
export const clamp=(v,a,b,d=a)=>Number.isFinite(Number(v))?Math.min(b,Math.max(a,Math.round(Number(v)))):d;
export const isImage=v=>typeof v==="string"&&v.length<=MAX_IMAGE&&/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(v);
export function safeBoardVideo(v){if(typeof v!=="string"||v.length>MAX_VIDEO)return "";if(/^data:video\/(mp4|webm);base64,[A-Za-z0-9+/=]+$/.test(v))return v;try{const u=new URL(v);return u.protocol==="https:"&&!u.username&&!u.password&&v.length<=1600?u.href:""}catch{return ""}}
export const QUICK_TOOLS=["text","bubble","label","draw","shape","image","erase","format","move","resize","undo","answers"];
export const FULL_TOOLS=[...QUICK_TOOLS,"color","duplicate","layer","rotate","highlight","line","zoom"];
export function toolSet(tools,mode="quick",version=1){
 const allowed=mode==="full"?FULL_TOOLS:QUICK_TOOLS;
 if(version===2)return allowed.filter(t=>Array.isArray(tools)&&tools.includes(t));
 const a=Array.isArray(tools)?tools:["text","draw","image"];
 return allowed.filter(t=>t==="text"||t==="bubble"||t==="label"?a.includes("text"):t==="draw"||t==="shape"||t==="highlight"||t==="line"?a.includes("draw"):t==="image"?a.includes("image"):true);
}
const types=["text","bubble","shape","label","image","video","line"];
const idOk=(v,prefix)=>typeof v==="string"&&new RegExp("^"+prefix+"[a-zA-Z0-9_-]{1,72}$").test(v);
export function normalizeObjects(input,{teacher=false,tools=["text","draw","image"],full=false,version=1}={}){
 const enabled=toolSet(tools,full?"full":"quick",version),out=[],ids=new Set();let images=0,bytes=0;
 for(const v of Array.isArray(input)?input.slice(0,MAX_OBJECTS):[]){if(!v||!types.includes(v.type)||!idOk(v.id,teacher?"t-":"s-")||ids.has(v.id))continue;
 if(v.type==="video"&&!teacher)continue;
 if(!teacher&&!enabled.includes(v.type))continue;
 const w=clamp(v.w,40,W,160),h=clamp(v.h,30,H,80),o={id:v.id,type:v.type,x:clamp(v.x,0,W-w,30),y:clamp(v.y,0,H-h,30),w,h};
 if(["text","bubble","label"].includes(o.type)){o.text=clean(v.text,380);const format=teacher||enabled.includes("format");o.bold=format&&!!v.bold;o.italic=format&&!!v.italic;o.underline=format&&!!v.underline;o.font=format?clamp(v.font,12,42,20):20;o.color=(teacher||enabled.includes("color"))&&colors.includes(v.color)?v.color:colors[0];if(o.type==="label"){o.x1=clamp(v.x1,0,W,20);o.y1=clamp(v.y1,0,H,20);o.x2=clamp(v.x2,0,W,o.x);o.y2=clamp(v.y2,0,H,o.y)}if(teacher)o.answerable=(o.type==="label"||o.type==="text"||o.type==="bubble")&&(v.answerable===true||(v.answerable===undefined&&!o.text))}
 if(o.type==="shape"){o.shape=(teacher||full?shapes:shapes.slice(0,3)).includes(v.shape)?v.shape:"rectangle";o.color=(teacher||enabled.includes("color"))&&colors.includes(v.color)?v.color:colors[0]}
 if(o.type==="line"){o.flip=!!v.flip;for(const [k,d] of [["lx1",0],["ly1",v.flip?100:0],["lx2",100],["ly2",v.flip?0:100]])o[k]=clamp(v[k],0,100,d);o.color=(teacher||enabled.includes("color"))&&colors.includes(v.color)?v.color:colors[0]}
 if(teacher||enabled.includes("rotate"))o.rotation=clamp(v.rotation,-180,180,0);
 if(o.type==="image"){if(!isImage(v.src)||images>=MAX_IMAGES||bytes+v.src.length>420000)continue;o.src=v.src;images++;bytes+=v.src.length}
 if(o.type==="video"){const src=safeBoardVideo(v.src);if(!src||out.some(x=>x.type==="video")||bytes+src.length>450000)continue;o.src=src;bytes+=src.length}
 ids.add(o.id);out.push(o)
 }
 return out
}
export function normalizeAnswers(input,template){const out={};if(!input||typeof input!=="object")return out;for(const o of template||[]){if(o.answerable&&Object.hasOwn(input,o.id)){const v=clean(input[o.id],380);if(v)out[o.id]=v}}return out}
export const usefulObjects=b=>!!(b?.objects?.some(o=>["image","shape","video","line"].includes(o.type)||o.text?.trim())||Object.values(b?.answers||{}).some(x=>typeof x==="string"&&x.trim()));
export const emptyBoard=()=>({text:"",strokes:[],image:"",video:"",objects:[],answers:{}});

export function normalizeStrokes(strokes,enabled=FULL_TOOLS){
 return (Array.isArray(strokes)?strokes:[]).slice(0,100).filter(s=>s?.kind==="highlight"?enabled.includes("highlight"):enabled.includes("draw")).map(s=>({kind:s.kind==="highlight"?"highlight":"draw",color:s.kind==="highlight"?"#fce6a4":colors.includes(s.color)?s.color:colors[0],points:(Array.isArray(s.points)?s.points:[]).slice(0,200).filter(p=>Array.isArray(p)&&p.length>=2).map(p=>[clamp(p[0],0,W,0),clamp(p[1],0,H,0)])})).filter(s=>s.points.length)
}
export function normalizeTemplate(board){
 return {...emptyBoard(),objects:normalizeObjects(board?.objects,{teacher:true,full:true}),strokes:normalizeStrokes(board?.strokes)}
}
