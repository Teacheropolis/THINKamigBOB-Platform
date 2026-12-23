import {searchEngines,eligibleEngines} from "./bob-help-policy.mjs";
class BobHelpSettings extends HTMLElement {
  connectedCallback(){
    const classId=this.dataset.classId;
    if(!classId||this.shadowRoot)return;
    const root=this.attachShadow({mode:"open"});
    root.innerHTML=`<style>
      :host{display:block;margin:0 0 14px;color:#132a37;font:16px system-ui}
      button,select{font:inherit;padding:10px 13px;border-radius:9px}
      button{background:#13756c;color:white;border:0;cursor:pointer;font-weight:750}
      button:disabled{opacity:.5}
      .open{width:100%;text-align:left;background:#fff9ed;color:#123549;border:2px solid #b78b46}
      dialog{box-sizing:border-box;width:min(94vw,690px);max-height:86vh;overflow:auto;background:#fffaf0;color:#132a37;border:2px solid #b78b46;border-radius:16px;padding:24px}
      dialog::backdrop{background:#061b2cbb}
      h2{margin:0 0 8px;color:#102b40} select{width:100%;margin:8px 0;color:#132a37;background:white;border:1px solid #9c8967}
      .engine{display:flex;align-items:flex-start;gap:12px;padding:14px;background:white;border:1px solid #cdbb98;border-radius:10px;margin:10px 0}
      input{width:21px;height:21px;accent-color:#13756c}.engine b,.engine small{display:block}
      small{margin-top:4px;color:#455861}.unavailable{background:#e9e5dc}.actions{display:flex;gap:10px;flex-wrap:wrap}
      fieldset{border:0;padding:0;margin:16px 0}legend{font-weight:750}
      [role=status]{font-weight:700;color:#125d44}
      [hidden]{display:none!important}
    </style><button type="button" class="open">🌐 Student search settings</button>
      <dialog aria-label="Student search settings"><h2>Student search settings</h2>
      <p>Choose which search sites students can use during Bob’s Try 3 Before Me.</p>
      <p role="status" aria-live="polite"></p>
      <form hidden>
        <label><b>Class grade</b><select name="grade"></select></label>
        <fieldset><legend>Allow students to search using:</legend><div class="engines"></div></fieldset>
        <p><small>Search is off until you enable it. In grade 3, either Kiddle or KidzSearch is available. Google requires school-managed SafeSearch and district approval. Search filters are not a guarantee; maintain your school’s allowed-site list.</small></p>
        <div class="actions"><button type="submit">Save search settings</button><button type="button" class="cancel">Close</button></div>
      </form><button type="button" class="close">Close</button></dialog>`;
    const q=s=>root.querySelector(s),dialog=q("dialog"),form=q("form"),grade=q("select"),save=q('[type=submit]'),status=q('[role=status]');
    const life=new AbortController();this.cancelLoad=()=>life.abort();let rev=0, selected=new Set(), generation=0;
    const endpoint="/api/bob-help?classId="+encodeURIComponent(classId);
    const api=async(data)=>{
      const response=await fetch(endpoint,{signal:life.signal,cache:"no-store",...(data?{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(data)}:{})});
      if(!response.ok)throw Error(response.status===409?"Settings changed in another window. Close and reopen to load them.":"Settings unavailable. Check your teacher sign-in.");
      return response.json();
    };
    for(let n=0;n<=12;n++){const option=document.createElement("option");option.value=n;option.textContent=n===0?"Kindergarten":"Grade "+n;grade.append(option);}
    const render=()=>{
      const allowed=eligibleEngines(Number(grade.value));
      selected=new Set([...selected].filter(id=>allowed.includes(id)));
      q(".engines").replaceChildren();
      for(const [id,engine] of Object.entries(searchEngines)){
        const label=document.createElement("label"),check=document.createElement("input"),words=document.createElement("span"),name=document.createElement("b"),detail=document.createElement("small");
        check.type="checkbox";check.checked=selected.has(id);check.disabled=!allowed.includes(id);
        label.className="engine"+(check.disabled?" unavailable":"");name.textContent=engine.name;detail.textContent=engine.description+(check.disabled?" · Not available for this grade":"");
        check.onchange=()=>check.checked?selected.add(id):selected.delete(id);
        words.append(name,detail);label.append(check,words);q(".engines").append(label);
      }
    };
    q(".open").onclick=async()=>{
      const token=++generation;form.hidden=true;q(".close").hidden=false;status.textContent="Loading settings…";dialog.showModal();
      try{const policy=await api();if(token!==generation||!dialog.open)return;
        rev=policy.rev;grade.value=policy.grade;selected=new Set(policy.engines);render();status.textContent="";form.hidden=false;q(".close").hidden=true;
      }catch(e){if(token===generation&&dialog.open)status.textContent=e.message}
    };
    grade.onchange=render;
    form.onsubmit=async e=>{
      e.preventDefault();save.disabled=true;
      try{const next=await api({grade:Number(grade.value),engines:[...selected],rev});if(!dialog.open)return;
        rev=next.rev;selected=new Set(next.engines);render();status.textContent=next.engines.length?"Saved. Students can use: "+next.engines.map(id=>searchEngines[id].name).join(", ")+".":"Saved. Online search is off.";
      }catch(e){if(dialog.open)status.textContent=e.message}finally{save.disabled=false;}
    };
    q(".cancel").onclick=q(".close").onclick=()=>dialog.close();
    dialog.onclose=()=>{generation++;form.hidden=true};
  }
  disconnectedCallback(){this.cancelLoad?.();}
}
if(!customElements.get("bob-help-settings"))customElements.define("bob-help-settings",BobHelpSettings);
