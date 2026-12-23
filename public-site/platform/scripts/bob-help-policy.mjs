// Shared teacher-facing and server-side policy. Search is opt-in per class.
export const searchEngines=Object.freeze({
  google:{name:"Google",url:"https://www.google.com/",description:"School-managed SafeSearch",min:0,max:12},
  kiddle:{name:"Kiddle",url:"https://www.kiddle.co/",description:"Kindergarten–grade 3",min:0,max:3},
  kidzsearch:{name:"KidzSearch",url:"https://www.kidzsearch.com/",description:"Grade 3 and up",min:3,max:12}
});
export const defaultSearchPolicy=Object.freeze({grade:4,engines:Object.freeze([])});
export function eligibleEngines(grade){
  if(!Number.isInteger(grade)||grade<0||grade>12)return [];
  return Object.keys(searchEngines).filter(id=>grade>=searchEngines[id].min&&grade<=searchEngines[id].max);
}
export function validateSearchPolicy(value){
  if(!value||!Number.isInteger(value.grade)||value.grade<0||value.grade>12||!Array.isArray(value.engines))return null;
  const eligible=eligibleEngines(value.grade);
  if(value.engines.length>eligible.length||new Set(value.engines).size!==value.engines.length||value.engines.some(id=>typeof id!=="string"||!eligible.includes(id)))return null;
  return {grade:value.grade,engines:eligible.filter(id=>value.engines.includes(id))};
}
export function studentSearchEngines(policy){
  return validateSearchPolicy(policy)?.engines.map(id=>({id,...searchEngines[id]}))||[];
}
