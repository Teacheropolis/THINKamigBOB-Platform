import {normalize,normalizeExtras,visible,sharedKeys} from "../../platform/scripts/bobsday.mjs";
// Authentication and class membership have already been verified by think-vote.
export async function handleBobsday({request,db,room,mode,read,write,reply,fail}){
 const key=JSON.stringify(["bobsday-class-v1",room]),current=await read(db,key);
 if(request.method==="GET"){
   const settings=current.value||{};
   if(mode==="teacher")return reply(200,{rev:current.rev,settings});
   const audience=mode==="display"?"display":"students",b=normalize(settings.bobsday);
   return reply(200,{settings:{...(visible(b,audience)?{bobsday:b}:{}),...(mode==="student"?{bobsdayExtras:normalizeExtras(settings.bobsdayExtras)}:{})}});
 }
 if(mode!=="teacher")fail(403,"Teacher only.");
 let input;try{const raw=await request.text();if(raw.length>16000)throw Error();input=JSON.parse(raw)}catch{fail(400,"Invalid BOBsday settings.")}
 if(input.rev!==current.rev)fail(409,"Settings changed. Refresh and try again.");
 const settings={...current.value};
 if(Object.hasOwn(input,"bobsday"))settings.bobsday=normalize(input.bobsday);
 if(Object.hasOwn(input,"bobsdayExtras"))settings.bobsdayExtras=normalizeExtras(input.bobsdayExtras);
 if(!await write(db,key,current.rev,settings))fail(409,"Settings changed. Refresh and try again.");
 return reply(200,{rev:current.rev+1,settings});
}
