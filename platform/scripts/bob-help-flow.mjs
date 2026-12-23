import {availableHelpSources,helpSources,helpKinds,validHelpAttempts} from "./bob-help-strategies.mjs";
// Draft lives with the active assignment, never in persistent device storage.
export function helpDraft(active){return active.helpDraft??={kind:"step",text:"",attempts:[],chosen:null,urgent:false};}
export function resourceChoices(active,source){
  const matcher={tutorial:/tutorial|how to|walkthrough|guide/i,example:/example|sample/i,reference:/reference|guide|help/i}[source];
  return (active.helpResources||[]).filter(r=>matcher?.test(r.title));
}
export function createHelpFlow({host,active,studio,valid,send,returnActivity,signal}){
  const doc=host.ownerDocument,draft=helpDraft(active);
  let engines=[],loaded=false,busy=false,disposed=false,notice="",stage="question";
  const q=(sel)=>host.querySelector(sel);
  const validNow=()=>!disposed&&valid();
  const elem=(tag,text,attrs={})=>{const node=doc.createElement(tag);if(text)node.textContent=text;for(const [k,v] of Object.entries(attrs))node.setAttribute(k,v);return node;};
  const button=(text,action,style="")=>{const b=elem("button",text,{type:"button",class:style});b.onclick=()=>{if(validNow())action()};return b;};
  const changeStage=(next)=>{stage=next;notice="";render()};
  const policyURL=()=>"/api/bob-help?classId="+encodeURIComponent(studio?.dataset.room||"");
  async function loadPolicy(){
    if(!studio?.dataset.room)return;
    try{
      const res=await fetch(policyURL(),{cache:"no-store",signal});
      if(!res.ok)throw Error();
      const data=await res.json();if(!validNow())return;
      engines=Array.isArray(data.engines)?data.engines.filter(e=>["google","kiddle","kidzsearch"].includes(e.id)):[];
      loaded=true;
    }catch{engines=[];loaded=false;}
    const policyChanged=!engines.length&&draft.attempts.includes("search");
    if(policyChanged){
      draft.attempts=draft.attempts.filter(id=>id!=="search");
      notice="Online search is no longer available. Choose a different strategy.";
    }
    if(validNow()&&stage==="strategy"&&draft.chosen==="search"&&!engines.length){draft.chosen=null;stage="question";}
    if(validNow())render();
  }
  function render(){
    if(!validNow())return;
    const count=draft.attempts.length;
    host.replaceChildren();
    host.append(elem("h2",draft.urgent?"Get help now":"Ask 3 Before Me"),elem("p",active.title,{class:"help-activity"}));
    if(notice)host.append(elem("p",notice,{role:"status",class:"help-notice"}));
    if(!draft.urgent&&stage!=="sent"){
      const progress=elem("div",null,{class:"help-progress","aria-label":count+" of 3 strategies tried"});
      for(let i=0;i<3;i++)progress.append(elem("span",i<count?"✓":"☆",{class:i<count?"done":""}));
      progress.append(elem("strong",count+" of 3 tried"));host.append(progress);
      if(count)host.append(elem("small",draft.attempts.map(id=>helpSources[id].short).join(" · ")));
    }
    if(stage==="strategy"&&draft.chosen&&!draft.urgent){
      const source=draft.chosen;
      host.append(elem("h3",helpSources[source].icon+" "+helpSources[source].label),elem("p",helpSources[source].tip));
      if(source==="directions"){
        host.append(elem("p",active.directions,{class:"help-resource"}));
      }
      for(const resource of resourceChoices(active,source)){
        host.append(elem("a","Open "+resource.title,{href:resource.url,target:"_blank",rel:"noopener noreferrer",class:"help-link"}));
      }
      if(source==="search")for(const e of engines){
        host.append(elem("a","Open "+e.name,{href:policyURL()+"&engine="+encodeURIComponent(e.id),target:"_blank",rel:"noopener noreferrer",class:"help-link"}));
      }
      host.append(button("I tried it — still stuck",()=>{
        if(source==="search"&&!engines.length){notice="Choose another strategy.";render();return;}
        if(!draft.attempts.includes(source)&&draft.attempts.length<3)draft.attempts.push(source);
        draft.chosen=null;changeStage("question");
      },"help-primary"),button("I figured it out!",()=>{
        draft.text="";draft.attempts=[];draft.chosen=null;draft.urgent=false;changeStage("done");
      },"help-solved"),button("Change my mind — choose another strategy",()=>{draft.chosen=null;changeStage("question")},"help-secondary"));
    }else if(stage==="done"||stage==="sent"){
      if(stage==="done")host.append(elem("p","Nice work! Return to your activity."));
      host.append(button("Return to activity",returnActivity,"help-solved"),button("Ask a new question",()=>changeStage("question"),"help-secondary"));
    }else{
      if(draft.urgent)host.append(elem("p","If you are unsafe or need an adult right now, tell an adult nearby. You do not need to try three strategies first.",{class:"help-urgent-notice"}));
      const label=elem("label",draft.urgent?"What do you need help with?":"What are you stuck on?");
      if(!draft.urgent){
        const select=elem("select",null,{"aria-label":"Type of help"});
        for(const [id,k] of Object.entries(helpKinds)){const op=elem("option",k.label,{value:id});op.selected=draft.kind===id;select.append(op);}
        select.onchange=()=>{draft.kind=select.value;render()};label.append(select);
      }
      const text=elem("textarea",null,{rows:"2",maxlength:"180",placeholder:"Tell your teacher what you need."});
      text.value=draft.text;text.oninput=()=>{draft.text=text.value;const b=q(".help-submit");if(b)b.disabled=busy||(!draft.urgent&&!draft.text.trim())};
      label.append(text);host.append(label);
      if(!draft.urgent&&count<3){
        const unavailable=[];
        if(!active.directions?.trim())unavailable.push("directions");
        if(!resourceChoices(active,"tutorial").length)unavailable.push("tutorial");
        if(!resourceChoices(active,"example").length)unavailable.push("example");
        host.append(elem("p","Choose a strategy to try:"));
        for(const id of availableHelpSources(draft.kind,draft.attempts,{searchAllowed:engines.length>0,unavailable})){
          host.append(button(helpSources[id].icon+" "+helpSources[id].label,()=>{draft.chosen=id;changeStage("strategy")},"help-choice"));
        }
        if(!loaded||!engines.length)host.append(elem("small","Online search is not enabled for this class."));
      }
      if(draft.urgent||count===3){
        const submit=button(busy?"Sending…":draft.urgent?"Send urgent request":"Ask my teacher",async()=>{
          if(busy)return;
          const urgent=draft.urgent,attempts=urgent?[]:[...draft.attempts],text=draft.text.trim()||(urgent?"I need an adult now.":"");
          if(!text||!validHelpAttempts(attempts,urgent,{searchAllowed:engines.length>0}))return;
          busy=true;render();
          try{await send({text,activity:active.title,attempts,urgent});if(!validNow())return;
            draft.text="";draft.attempts=[];draft.chosen=null;draft.urgent=false;notice="Sent to your teacher. Check Messages for a reply.";stage="sent";
          }catch{notice="Could not confirm delivery. Check Messages before trying again. Search settings may have changed.";}
          finally{busy=false;render();}
        },"help-primary help-submit");
        submit.disabled=busy||(!draft.urgent&&!draft.text.trim());host.append(submit);
      }
      if(draft.urgent)host.append(button("Back to regular help",()=>{draft.urgent=false;render()},"help-secondary"));
      else host.append(button("I need help now — safety or personal",()=>{draft.urgent=true;changeStage("question")},"help-urgent"));
    }
    if(stage!=="done"&&stage!=="sent")host.append(button("Return to activity",returnActivity,"help-secondary"));
  }
  return {
    open(){if(draft.chosen&&!draft.urgent)stage="strategy";render();void loadPolicy();},
    dispose(){disposed=true;}
  };
}
