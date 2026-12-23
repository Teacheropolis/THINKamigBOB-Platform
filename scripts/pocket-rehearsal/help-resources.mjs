// Fictional activity fixtures; production will supply current assigned activities instead.
export const rehearsalActivities = Object.freeze([
  {id:"circuit",title:"Circuit challenge",directions:["Connect the battery to the bulb with two wires.","Close the switch so the path is complete.","Test: does the bulb light? Change one thing at a time."],tutorial:["Look for a complete path from one battery terminal, through the bulb, and back to the other terminal.","Connect both wires and close the switch. A gap anywhere in the path stops the bulb lighting.","Open the switch, then close it again. Notice what changes."],example:"A bulb lights when both wires are connected and the switch is closed.",reference:"Check your class circuit diagram and identify every connection."},
  {id:"pixel",title:"Pixel art practice",directions:["Choose a color from the palette.","Click individual squares to make a small original design.","Look for gaps and change a color if needed."],tutorial:["Each little square is a pixel. Select a color, then click a square to paint it.","Choose a different color and paint another square. To erase, choose the blank color.","Zoom out mentally: do the colored squares make the shape you planned?"],example:"Try a simple pattern: a row of three blue squares with a yellow square above the middle.",reference:"Check a teacher-approved picture or your own sketch before changing pixels."}
]);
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
