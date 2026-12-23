// Use the existing revisioned Bob settings storage, with an independent
// namespace. No native rehearsal endpoints, new binding or student records.
import {defaultSearchPolicy, validateSearchPolicy,studentSearchEngines} from "../platform/scripts/bob-help-policy.mjs";
const key = classId=>JSON.stringify(["bob-help-search",classId,"v1"]);
export async function readHelpPolicy(db,classId){
  if(!db||!classId)throw Error("settings unavailable");
  const row=await db.prepare("SELECT look,rev FROM bob_looks WHERE owner=?").bind(key(classId)).first();
  const policy=row?validateSearchPolicy(JSON.parse(row.look)):null;
  if(row&&!policy)throw Error("invalid stored policy");
  return {...(policy||defaultSearchPolicy),rev:row?.rev||0};
}
export async function saveHelpPolicy(db,classId,value,rev){
  const policy=validateSearchPolicy(value);
  if(!policy||!Number.isSafeInteger(rev)||rev<0)return null;
  const data=JSON.stringify(policy);
  const result=await (rev===0?db.prepare("INSERT OR IGNORE INTO bob_looks(owner,look,rev) VALUES (?,?,1)").bind(key(classId),data):
    db.prepare("UPDATE bob_looks SET look=?,rev=rev+1 WHERE owner=? AND rev=?").bind(data,key(classId),rev)).run();
  return result.meta.changes===1?{...policy,rev:rev+1}:false;
}
export function allowedSearch(policy){return studentSearchEngines(policy).map(({id,name,description})=>({id,name,description}));}
