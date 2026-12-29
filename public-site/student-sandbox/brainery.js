(() => {
  "use strict";
  const standardsUrl="https://education.ohio.gov/getattachment/Topics/Learning-in-Ohio/Science/Assessments-in-Science/SciFinalStandardsMC060719.pdf.aspx?lang=en-US";
  const mosartUrl="https://waps.cfa.harvard.edu/mosart/misconceptions.php";
  const sources={
    probe:{name:"Ohio science standards · original diagnostic probe",url:standardsUrl},
    mosart:{name:"Harvard-Smithsonian MOSART misconception resource",url:mosartUrl},
    mosartForce:{name:"MOSART · force and motion",url:mosartUrl},
    mosartSeasons:{name:"MOSART · Earth and space; research review of seasons misconceptions",url:mosartUrl,extra:"https://www.mdpi.com/2227-7102/14/5/497"},
    bscsEnergy:{name:"BSCS/AAAS Project 2061 · sound and energy",url:"https://assess.bscs.org/science/items/2//RG069003"},
    bscsWeather:{name:"BSCS/AAAS Project 2061 · weathering",url:"https://assess.bscs.org/science/items/1//WE026004"},
    bscsSound:{name:"BSCS/AAAS Project 2061 · propagation of sound",url:"https://assess.bscs.org/science/items/2//RG024003",extra:mosartUrl},
    bscsKinetic:{name:"BSCS/AAAS Project 2061 · energy",url:"https://assess.bscs.org/science/topics/2/NG/349"},
    practice:{name:"Original science and engineering practice coaching",url:"https://www.nationalacademies.org/read/26215/chapter/7"}
  };
  const standards=window.BRAINERY_CONTENT;
  const add=(id,code,misconception,phrases,coach,evidence,source="mosart")=>({...standards.find(x=>x.code===code), id,misconception,phrases:phrases.split(";"),coach,evidence,source,kind:source==="probe"?"probe":"research"});
  const extra=[
    add("3.PS.2-vanish","3.PS.2","Gas contains no water after evaporation.","evaporated water is not water;water vapor is not water;water disappears when it evaporates","What substance forms droplets on a cool lid after water evaporates?","Collect condensation and compare with the original water."),
    add("3.LS.1-skill","3.LS.1","A learned behavior is inherited automatically.","a dog inherits training;animals inherit learned behaviors;children inherit what their parents learn","How can you distinguish a learned behavior from a trait present before practice?","Compare an inherited feature with a skill learned through practice."),
    add("3.LS.3-winter","3.LS.3","Plants always die in winter and return as new organisms.","all plants die in winter;plants die every winter and come back;trees are dead in winter","How could you tell whether a tree is alive while it has no leaves?","Follow buds on the same tree across seasons."),
    add("4.ESS.2-rock","4.ESS.2","Weathering happens only over very long times.","weathering only happens over millions of years;weathering cannot happen quickly","Can a rock break during a single freezing event? What about repeated small changes?","Compare photos of newly broken rock and gradual weathering.","bscsWeather"),
    add("4.PS.1-mass","4.PS.1","A substance loses its mass when it melts or changes shape.","mass is lost when ice melts;melting destroys mass;breaking matter makes it weigh less","What would a balance show before and after ice melts in a closed container?","Weigh a sealed container before and after melting."),
    add("4.PS.2-circuit","4.PS.2","A lamp works without a complete circuit.","a circuit does not need to be closed;an open circuit lights a bulb;one wire is enough to light the bulb","Can you trace a complete path from one battery terminal through the bulb and back?","Test a low-voltage classroom circuit open and closed."),
    add("5.ESS.3-sun","5.ESS.3","The Sun moves around Earth to create day and night.","day and night happen because the sun orbits earth;day and night are caused by the sun orbiting earth;the sun goes around the earth once a day","How can a stationary lamp and turning globe make one location move from light to dark?","Mark a location on the globe, then rotate it."),
    add("5.PS.2-light","5.PS.2","Eyes send out light to see objects.","eyes send out light;light comes out of our eyes;we see because our eyes emit light","What happens when an object is in a completely dark room?","Trace a path from a lamp to an object and then to the eye."),
    add("5.LS.1-decomp","5.LS.1","Decomposers create energy or are not connected to living organisms.","decomposers make energy from nothing;decomposers are not living;decomposers are not part of food webs","Where do decomposers get materials and energy? What happens to nutrients?","Add decomposers to a food web and label matter and energy pathways.","probe"),
    add("6.ESS.3-melt","6.ESS.3","Metamorphic rock must melt to change.","metamorphic rocks form when rocks melt;metamorphic rock is cooled lava;metamorphic rock must melt","What can heat and pressure change in a rock without it melting?","Compare rock formation diagrams and identify which pathway involves melting.","probe"),
    add("6.PS.2-cold","6.PS.2","Cold is a material that enters an object.","cold is a substance;cold flows into objects;cold particles enter the object","What happens to energy and particle motion as an object cools?","Measure how temperatures change when a warm object is near a cooler one."),
    add("6.LS.1-size","6.LS.1","Larger organisms necessarily have much larger cells.","larger animals always have larger cells;elephants have much bigger cells than mice;large organisms have bigger cells","Could larger organisms have more cells rather than much bigger cells?","Compare images of similar cell types from different-sized organisms.")
  ];
  const practiceRows=[
    ["fair-test","Fair test","Change one factor at a time when investigating its effect, and keep relevant conditions comparable.","i changed everything at once;we changed all the variables;we changed two things at once","How could you tell which change caused the result?","Try one change and keep other conditions comparable."],
    ["repeats","Repeat trials","Repeating measurements helps reveal variability and strengthens the evidence.","one trial proves it;one test proves it;we only need one trial","Would you get the same result again?","Repeat the trial and compare the results."],
    ["evidence","Evidence and reasoning","Scientific claims need relevant observations, measurements or data and reasoning that links them.","i do not need evidence;we don't need evidence;my opinion is proof","What did you measure or observe that supports your claim?","Record a result and explain how it supports your idea."],
    ["models","Models","Models represent useful features of a system but are not exact copies of reality.","a model is exactly like the real thing;models are always exact","What does your model show well, and what does it leave out?","Label one strength and one limitation of the model."],
    ["design","Engineering design","A design should be tested against criteria and constraints; revision uses observations from tests.","the first design is always the best;we do not need to test our design;no need to test our design","What is one criterion you can test before deciding the design works?","Record a result, revise, then test again."],
    ["data","Data integrity","Unexpected results are evidence to investigate, not discard solely because they disagree with a prediction.","we deleted the data because it was wrong;we removed results that did not fit;we threw away data that did not agree","What could the unexpected result tell you?","Record all trials and investigate possible measurement issues."]
  ].map(([key,topic,fact,phrases,coach,evidence])=>({id:"STEM-"+key,code:"STEM practice",grade:"all",strand:"STEM",topic,fact,misconception:"A practice that may weaken the investigation or design.",phrases:phrases.split(";"),coach,evidence,source:"practice",kind:"probe"}));
  const built=[...standards,...extra,...practiceRows];
  const storageKey="bobiscool.brainery.content.v1";
  let storageOK=true, store={custom:[],disabled:[],scopes:{}};
  try{const saved=JSON.parse(window.localStorage.getItem(storageKey)||"null");if(saved&&Array.isArray(saved.custom)&&Array.isArray(saved.disabled))store={...store,...saved};}catch{storageOK=false}
  const save=()=>{try{window.localStorage.setItem(storageKey,JSON.stringify(store));storageOK=true}catch{storageOK=false}};
  const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const normalize=t=>String(t||"").toLowerCase().replace(/[’‘]/g,"'").replace(/\bcan't\b/g,"cannot").replace(/\bwon't\b/g,"will not").replace(/\bdon't\b/g,"do not").replace(/\bdoesn't\b/g,"does not").replace(/\b(is|are|was|were|could|should|would|did|has|have|had)n't\b/g,"$1 not").replace(/[^\p{L}\p{N}]+/gu," ").trim();
  const scope=key=>store.scopes[key]||{grade:"all",standard:"all",enabled:true};
  const all=()=>[...built,...store.custom];
  const sourceOf=r=>r.kind==="teacher"?{name:"Teacher-approved addition · not independently verified",url:r.url||""}:sources[r.source]||sources.probe;
  const rulesFor=(key,override)=>{const s=override||scope(key);return s.enabled===false?[]:all().filter(r=>!store.disabled.includes(r.id)&&(r.grade==="all"||s.grade==="all"||r.grade===s.grade)&&(s.standard==="all"||r.code===s.standard||r.strand==="STEM"))};
  function matchRule(text,r){
    // Literal whole-word clues; skip questions and sentences with correction or hypothetical framing.
    for(const sentence of String(text).split(/(?<=[.!?;])\s*|\n+/)){
      if(!sentence.trim()||/\?\s*$/.test(sentence)||/\b(?:used to think|thought|previously believed|i was wrong|not true|false claim|misconception|incorrect|but now|however|instead|if|whether|some people (?:think|believe)|my friend (?:said|thinks)|is it true|is it correct|is wrong|aren't true|isn't true|not correct|not always|do not think|does not mean|not that)\b/i.test(sentence))continue;
      if(/["“”]/.test(sentence))continue;
      const n=normalize(sentence);
      for(const p of r.phrases){
        const needle=normalize(p), pos=(" "+n+" ").indexOf(" "+needle+" ");
        if(!needle||pos<0)continue;
        const prefix=n.slice(0,pos).trim();
        if(/\b(?:not|never|deny|disagree|mistake|wrong|false|whether|if|believe that it is false that)\b(?:\s+\w+){0,5}\s*$/i.test(prefix))continue;
        if(/\b(?:is false|is wrong|is not true|is incorrect|but actually|but really|but it does|but it is|but they do)\b/i.test(n))continue;
        return {phrase:p,sentence:sentence.trim()};
      }
    }
    return null;
  }
  function analyze(text,key,override){
    if(!String(text||"").trim())return {empty:true,hits:[],enabled:scope(key).enabled};
    const s=override||scope(key);
    const hits=[];
    for(const r of rulesFor(key,override)){
      const m=matchRule(text,r);if(m&&!hits.some(x=>x.rule.code===r.code&&x.phrase===m.phrase))hits.push({rule:r,...m});
    }
    return {hits,enabled:s.enabled!==false};
  }
  function student(text,key){
    const a=analyze(text,key);
    if(!a.enabled||a.empty)return "";
    if(!a.hits.length)return '<div class="brain-student"><strong>🧠 BOB’s Brainery</strong><p>I didn’t spot a familiar science-thinking clue. BOB only checks science ideas he knows. If you’re unsure, ask your teacher or check your class resources. What evidence supports your explanation?</p></div>';
    return '<div class="brain-student"><strong>🧠 BOB’s Brainery · Let’s think again</strong><p>I noticed an idea we could explore. You can revise or keep your response and discuss it with your teacher.</p>'+a.hits.slice(0,3).map(x=>'<div class="brain-coach"><b>'+esc(x.rule.topic)+'</b><p>'+esc(x.rule.coach)+'</p><details><summary>Try investigating</summary>'+esc(x.rule.evidence)+'</details></div>').join("")+'</div>';
  }
  const sourceLink=r=>{let src=sourceOf(r);return src.url&&/^https:\/\//.test(src.url)?'<a href="'+esc(src.url)+'" target="_blank" rel="noopener">'+esc(src.name)+'</a>'+(src.extra?' · <a href="'+esc(src.extra)+'" target="_blank" rel="noopener">Related research</a>':''):esc(src.name)};
  function review(text,key){
    const a=analyze(text,key);if(a.empty||!a.enabled)return "";
    return '<details class="brain-review"><summary>BOB’s Brainery · '+(a.hits.length?a.hits.length+' possible content clue'+(a.hits.length===1?'':'s'):'No matching clues')+'</summary><p>Pattern matches are formative suggestions only. Read the full response before judging understanding.</p>'+a.hits.map(x=>'<article><b>'+esc(x.rule.code+' · '+x.rule.topic)+'</b><p>Matched clue: “'+esc(x.phrase)+'”</p><p><strong>Scientific idea:</strong> '+esc(x.rule.fact)+'</p><p><strong>Ask:</strong> '+esc(x.rule.coach)+'</p><small>'+sourceLink(x.rule)+'</small><button type="button" data-teach-brain="'+esc(x.rule.code)+'">Teach BOB about this idea</button></article>').join("")+'<button type="button" data-teach-brain="">Teach BOB a new clue</button></details>';
  }
  const strandLabels={ESS:"Earth & space science",PS:"Physical science",LS:"Life science",STEM:"Science & engineering practices"};
  function init({classKey,canTeach,onChange}){
    const d=document.createElement("dialog");d.className="brain-dialog";d.setAttribute("aria-label","BOB’s Brainery");document.body.append(d);
    let grade="all",strand="all",search="",mode="library",editId="",prefillCode="",testText="",testResult="",stateMessage="";
    const gradeOpts=(selected,allOption=true)=> (allOption?'<option value="all">All grades</option>':'')+["3","4","5","6"].map(g=>'<option value="'+g+'" '+(selected===g?"selected":"")+'>Grade '+g+'</option>').join("");
    const standardOpts=(sel,gradeFilter="all")=>'<option value="all">All standards</option>'+standards.filter(r=>gradeFilter==="all"||r.grade===gradeFilter).map(r=>'<option value="'+esc(r.code)+'" '+(r.code===sel?"selected":"")+'>'+esc(r.code+" · "+r.topic)+'</option>').join("");
    const sampleTexts=["Plants get their food from the soil.","Air has no mass.","The Sun is a star, and it looks brighter because it is closer than other stars.","I used to think plants get their food from the soil, but now I know they make sugars using sunlight.","We changed two things at once."];
    const card=r=>'<details class="brain-card"><summary><span>'+esc(r.code)+' · '+esc(r.topic)+'</span><small>'+esc(r.kind==="research"?"Research-documented":r.kind==="teacher"?"Teacher-approved":"Diagnostic probe")+(store.disabled.includes(r.id)?" · Off":"")+'</small></summary><div><p><b>Science idea</b> '+esc(r.fact)+'</p><p><b>Possible misconception</b> '+esc(r.misconception)+'</p><p><b>Matching phrases</b> '+r.phrases.map(esc).join(" • ")+'</p><p><b>BOB asks</b> '+esc(r.coach)+'</p><p><b>Investigate</b> '+esc(r.evidence)+'</p><small>'+sourceLink(r)+'</small><div class="brain-actions"><button data-brain-toggle="'+esc(r.id)+'">'+(store.disabled.includes(r.id)?"Enable":"Disable")+' clue</button>'+(r.kind==="teacher"?'<button data-brain-edit="'+esc(r.id)+'">Edit</button><button data-brain-remove="'+esc(r.id)+'">Delete</button>':'<button data-brain-adapt="'+esc(r.code)+'">Teach BOB another clue</button>')+'</div></div></details>';
    function library(){
      const rows=all().filter(r=>(grade==="all"||r.grade===grade||r.grade==="all")&&(strand==="all"||r.strand===strand)&&(!search||normalize([r.code,r.topic,r.fact,r.misconception,r.coach,...r.phrases].join(" ")).includes(normalize(search))));
      return '<div class="brain-filter"><label>Grade<select data-brain-grade>'+gradeOpts(grade)+'</select></label><label>Science area<select data-brain-strand><option value="all">All areas</option>'+Object.entries(strandLabels).map(([k,v])=>'<option value="'+k+'" '+(strand===k?"selected":"")+'>'+v+'</option>').join("")+'</select></label><label>Find a concept<input data-brain-search placeholder="Try energy, cells, or soil" value="'+esc(search)+'"></label></div><div data-brain-results><p>'+rows.length+' knowledge cards</p>'+rows.map(card).join("")+'</div>';
    }
    function teach(){
      const r=store.custom.find(x=>x.id===editId), code=r?.code||prefillCode||"", allOpts='<option value="" disabled '+(!code?"selected":"")+'>Choose a standard</option>'+standards.map(s=>'<option value="'+esc(s.code)+'" '+(s.code===code?"selected":"")+'>'+esc(s.code+" · "+s.topic)+'</option>').join("")+'<option value="STEM practice" '+(code==="STEM practice"?"selected":"")+'>STEM practice · all grades</option>';
      const f=(name,label,val,placeholder,rows=2)=>'<label>'+label+'<textarea required name="'+name+'" rows="'+rows+'" maxlength="'+(name==="phrases"?1000:700)+'" placeholder="'+esc(placeholder)+'">'+esc(val||"")+'</textarea></label>';
      return '<p>Add general science knowledge or a misconception without student names, work samples or other personal information. BOB uses specific phrases you approve, not an AI model.</p><form data-brain-teach><label>Ohio standard or STEM practice<select name="code" required>'+allOpts+'</select></label><label>Topic<input required name="topic" maxlength="90" value="'+esc(r?.topic||"")+'" placeholder="e.g. Magnetic materials"></label>'+f("fact","Accurate science idea",r?.fact,"What should students understand?")+f("misconception","Possible misconception",r?.misconception,"Describe the thinking that needs checking.")+f("phrases","Specific clues · one phrase per line",r?.phrases?.join("\n"),"all metals are magnetic\nevery metal sticks to a magnet",3)+f("coach","BOB’s guiding question",r?.coach,"How could you test different metals?")+f("evidence","Investigation or evidence suggestion",r?.evidence,"Compare how several different metals respond to a magnet.")+'<label>Optional source link<input name="url" type="url" maxlength="500" value="'+esc(r?.url||"")+'" placeholder="https://"></label><div class="brain-testbox"><label>Test with a fictional sentence<textarea name="sample" rows="2" placeholder="Write a sample statement to test the clue."></textarea></label><button type="button" data-brain-preview-rule>Test new clue</button><output data-brain-rule-test role="status"></output></div><label class="brain-check"><input type="checkbox" name="approve" required> I checked the science, reviewed the wording, and approve this generic rule for student coaching.</label><div class="brain-actions"><button class="brain-primary" type="submit">'+(r?"Save approved changes":"Approve & teach BOB")+'</button><button type="button" data-brain-tab="library">Cancel</button></div><output data-brain-form-status role="status"></output></form>';
    }
    const test=()=>'<p>Use fictional or anonymized writing. The tester uses the selected class’s current scope and enabled clues.</p><div class="brain-actions">'+sampleTexts.map((s,i)=>'<button data-brain-sample="'+i+'">'+["Plant food","Air and mass","Accurate idea","Revised thinking","Fair test"][i]+'</button>').join("")+'</div><label>Sample writing<textarea data-brain-test-text rows="5" maxlength="5000">'+esc(testText)+'</textarea></label><button class="brain-primary" data-brain-run>Check science thinking</button><div data-brain-test-result>'+testResult+'</div>';
    function render(){
      const s=scope(classKey());
      d.innerHTML='<header class="brain-header"><div><small>TEACHER TOOLS</small><h2>BOB’s Brainery</h2><p>Ohio science · Grades 3–6 · '+standards.length+' standards · '+all().length+' coaching cards</p></div><button data-brain-close>Close</button></header><div class="brain-inner"><section class="brain-scope"><div><strong>Student science coaching</strong><small>Applies to this practice class’s writing and evidence.</small></div><label class="brain-check"><input type="checkbox" data-brain-enabled '+(s.enabled?"checked":"")+'> Enabled</label><label>Class grade<select data-brain-scope-grade>'+gradeOpts(s.grade)+'</select></label><label>Current focus<select data-brain-scope-standard>'+standardOpts(s.standard,s.grade)+'</select></label></section><nav class="brain-tabs"><button data-brain-tab="library" aria-pressed="'+(mode==="library")+'">Knowledge library</button><button data-brain-tab="teach" aria-pressed="'+(mode==="teach")+'">Teach BOB</button><button data-brain-tab="test" aria-pressed="'+(mode==="test")+'">Test feedback</button></nav><p data-brain-message role="status">'+esc(stateMessage||(!storageOK?"Browser storage is unavailable. Changes are temporary.":""))+'</p>'+(mode==="library"?library():mode==="teach"?teach():test())+'<footer><b>Research and scope</b><p><a href="'+standardsUrl+'" target="_blank" rel="noopener">Ohio’s adopted science standards and model curriculum</a> · <a href="'+mosartUrl+'" target="_blank" rel="noopener">MOSART misconceptions</a> · <a href="https://assess.bscs.org/science/pages/about" target="_blank" rel="noopener">BSCS/AAAS science assessment research</a></p><p>Original questions and paraphrased science concepts. Research-documented cards correspond to published misconception resources; diagnostic probes are proposed checks, not claims about frequency. STEM practice cards are not additional numbered Ohio content standards. BOB spots literal wording, not meaning or correctness. Teachers make final judgments. No student writing is sent to an AI service; teacher-approved generic rules persist in this browser only.</p></footer></div>';
    }
    function open(code){
      if(!canTeach())return;
      stateMessage="";
      if(code!==undefined){mode="teach";editId="";prefillCode=code}else mode="library";
      render();if(!d.open)d.showModal();
    }
    function scopeChange(s){store.scopes[classKey()]=s;save();stateMessage=storageOK?"Class coaching settings saved.":"Settings saved for this session only.";onChange?.();render()}
    function readForm(f){
      const fd=new FormData(f),code=String(fd.get("code")),base=standards.find(s=>s.code===code);
      return {id:editId||"teacher-"+crypto.randomUUID(),code,grade:base?.grade||"all",strand:base?.strand||"STEM",topic:String(fd.get("topic")).trim(),fact:String(fd.get("fact")).trim(),misconception:String(fd.get("misconception")).trim(),phrases:String(fd.get("phrases")).split("\n").map(s=>s.trim()).filter(Boolean),coach:String(fd.get("coach")).trim(),evidence:String(fd.get("evidence")).trim(),url:String(fd.get("url")).trim(),kind:"teacher"};
    }
    function validate(r){if(!r.code||(!standards.some(x=>x.code===r.code)&&r.code!=="STEM practice"))throw Error("Select the relevant Ohio standard or STEM practice.");if(![r.topic,r.fact,r.misconception,r.coach,r.evidence].every(Boolean)||!r.phrases.length)throw Error("Fill in the accurate idea, clue, guiding question and investigation.");if(r.phrases.some(x=>normalize(x).split(" ").length<3))throw Error("Use specific phrases of at least three words, not isolated keywords.");if(r.url&&!/^https:\/\//.test(r.url))throw Error("Use a secure https:// source link.");}
    d.addEventListener("click",e=>{
      const b=e.target.closest("button");if(!b)return;const a=b.dataset;
      if(a.brainClose!==undefined){d.close();return}
      if(a.brainTab){mode=a.brainTab;stateMessage="";editId="";prefillCode="";render();return}
      if(a.brainToggle){const i=a.brainToggle;store.disabled=store.disabled.includes(i)?store.disabled.filter(x=>x!==i):[...store.disabled,i];save();stateMessage="Clue setting saved.";onChange?.();render();return}
      if(a.brainEdit||a.brainAdapt){editId=a.brainEdit||"";prefillCode=a.brainAdapt||"";mode="teach";stateMessage="";render();return}
      if(a.brainRemove){if(!confirm("Delete this teacher-created knowledge card?"))return;store.custom=store.custom.filter(r=>r.id!==a.brainRemove);store.disabled=store.disabled.filter(x=>x!==a.brainRemove);save();stateMessage="Teacher-created card deleted.";onChange?.();render();return}
      if(a.brainSample!==undefined){testText=sampleTexts[Number(a.brainSample)];d.querySelector("[data-brain-test-text]").value=testText;d.querySelector("[data-brain-run]").click();return}
      if(a.brainRun!==undefined){testText=d.querySelector("[data-brain-test-text]").value;testResult=student(testText,classKey())+review(testText,classKey())||"<p>Enter sample writing and enable class coaching to test.</p>";d.querySelector("[data-brain-test-result]").innerHTML=testResult;return}
      if(a.teachBrain!==undefined){open(a.teachBrain);return}
      if(a.brainPreviewRule!==undefined){const f=b.closest("form"),out=f.querySelector("[data-brain-rule-test]");try{const r=readForm(f);validate(r);const match=matchRule(f.elements.sample.value,r);out.textContent=match?'Possible clue: “'+match.phrase+'” · BOB asks: '+r.coach:"No matching clue. Try the exact phrase or add another variant."}catch(err){out.textContent=err.message}}
    });
    d.addEventListener("input",e=>{if(e.target.matches("[data-brain-search]")){search=e.target.value;const t=document.createElement("div");t.innerHTML=library();d.querySelector("[data-brain-results]").innerHTML=t.querySelector("[data-brain-results]").innerHTML}});
    d.addEventListener("change",e=>{const a=e.target.dataset,s={...scope(classKey())};if(a.brainEnabled!==undefined){s.enabled=e.target.checked;scopeChange(s)}if(a.brainScopeGrade!==undefined){s.grade=e.target.value;s.standard="all";scopeChange(s)}if(a.brainScopeStandard!==undefined){s.standard=e.target.value;scopeChange(s)}if(a.brainGrade!==undefined){grade=e.target.value;render()}if(a.brainStrand!==undefined){strand=e.target.value;render()}});
    d.addEventListener("submit",e=>{if(!e.target.matches("[data-brain-teach]"))return;e.preventDefault();const f=e.target;try{const r=readForm(f);validate(r);if(!f.elements.approve.checked)throw Error("Approve the rule before saving.");store.custom=[...store.custom.filter(x=>x.id!==r.id),r];save();stateMessage=storageOK?"BOB learned your approved clue. It is available to this class when its scope matches.":"BOB learned your clue for this session; browser storage is unavailable.";mode="library";editId="";prefillCode="";grade="all";strand="all";search=r.topic;onChange?.();render()}catch(err){f.querySelector("[data-brain-form-status]").textContent=err.message}});
    return {open,close:()=>d.close()};
  }
  window.Brainery={analyze,student,review,init,scope,all,standards,matchRule,arcadeCards:key=>rulesFor(key)};
})();
