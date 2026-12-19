import {notes} from "../../messaging/notes.mjs";
export async function onRequest(context){
  try{return await notes(context)}
  catch{return Response.json({error:"unavailable"},{status:503,headers:{"cache-control":"no-store"}})}
}
