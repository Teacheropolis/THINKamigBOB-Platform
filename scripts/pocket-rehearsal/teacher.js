import { searchEngines, eligibleEngines } from "/help-resources.mjs";
const el=id=>document.getElementById(id);
let token="",selected=new Set();
async function api(path,method="GET",data){
  const headers={"X-Pocket-Rehearsal":"1"};if(token)headers.Authorization="Bearer "+token;if(data)headers["Content-Type"]="application/json";
  const response=await fetch(path,{method,headers,...(data?{body:JSON.stringify(data)}:{})});if(!response.ok)throw Error(response.status===401||response.status===403?"Connect the fictional teacher again.":"Could not save or load settings.");return response.json();
}
for(let grade=0;grade<=12;grade++){const option=document.createElement("option");option.value=grade;option.textContent=grade===0?"Kindergarten":"Grade "+grade;el("grade").append(option)}
function render(){
  const allowed=eligibleEngines(Number(el("grade").value));selected=new Set([...selected].filter(id=>allowed.includes(id)));const content=el("engines");content.replaceChildren();
  for(const [id,engine] of Object.entries(searchEngines)){
    const label=document.createElement("label");label.className="engine"+(allowed.includes(id)?"":" unavailable");const check=document.createElement("input");check.type="checkbox";check.checked=selected.has(id);check.disabled=!allowed.includes(id);check.addEventListener("change",()=>{if(check.checked)selected.add(id);else selected.delete(id)});
    const text=document.createElement("span"),name=document.createElement("b"),desc=document.createElement("small");name.textContent=engine.name;desc.textContent=engine.description+(check.disabled?" · Not available for this grade":"");text.append(name,desc);label.append(check,text);content.append(label);
  }
}
el("connect").addEventListener("click",async()=>{el("connect").disabled=true;try{token=(await api("/rehearsal/connect","POST",{confirmFictional:"yes"})).accessToken;const p=await api("/rehearsal/help/settings");el("grade").value=p.grade;selected=new Set(p.engines);render();el("settings").hidden=false;el("status").textContent="Connected to the fictional class."}catch(e){el("status").textContent=e.message}finally{el("connect").disabled=false}});
el("grade").addEventListener("change",render);
el("settings").addEventListener("submit",async e=>{e.preventDefault();el("save").disabled=true;try{const p=await api("/rehearsal/help/settings","POST",{grade:Number(el("grade").value),engines:[...selected]});selected=new Set(p.engines);render();el("status").textContent=p.engines.length?"Saved. Students can use: "+p.engines.map(id=>searchEngines[id].name).join(", ")+".":"Saved. Online search is off."}catch(e){el("status").textContent=e.message}finally{el("save").disabled=false}});
