// A single student-owned view. No third-party page or student IDs are embedded.
export function bobToolbox({host, root, active, valid, timer, art, practice, capture, stage, navigate, onClose}) {
  const win = host.ownerDocument.defaultView;
  const shadow = host.attachShadow({mode:"open"});
  shadow.innerHTML = `<style>
    :host{display:block;color:#173751;font:600 15px/1.45 system-ui;text-align:left;overflow-wrap:anywhere}
    *{box-sizing:border-box} [hidden]{display:none!important}
    main{background:#fff6df;border:2px solid #b88744;border-radius:14px;overflow:hidden}
    header,nav,footer{display:flex;align-items:center;gap:6px;flex-wrap:wrap;padding:7px}
    header{background:linear-gradient(#214964,#102f45);color:#ffe19d;justify-content:space-between}
    b{font:bold 19px Georgia} time{color:#fff4d8;text-align:center;font:750 21px system-ui;font-variant-numeric:tabular-nums}
    nav{background:#18475b;padding-top:2px}
    button{flex:auto;min-height:40px;border-radius:10px;border:1px solid #855728;
      padding:7px 9px;font:750 14px system-ui;cursor:pointer;color:#122e44;
      background:linear-gradient(#ffedae,#e3b564);box-shadow:inset 0 1px #ffffff99,0 2px #825221}
    header button{flex:none} button:hover{filter:brightness(1.08)}
    button:focus-visible,textarea:focus-visible{outline:3px solid #29bffc;outline-offset:1px}
    button:disabled{opacity:.65;cursor:wait}
    section{padding:10px} h2,p{margin:0 0 7px} h2{font:bold 19px Georgia}
    textarea{width:100%;font:16px system-ui;border-radius:8px;padding:8px}
    footer button,section button{background:#21645e;color:white;border-color:#16493f;box-shadow:none}
    footer button:nth-child(2){background:#53547d}
    article{border-top:1px solid #c7a669;padding:7px 0;white-space:pre-wrap}
    #picture{display:block;width:100%;max-height:43vh;object-fit:contain;background:white}
    [role=status]:not(:empty){padding:8px;background:#fff1be}
    #phase{display:block;font:700 10px system-ui;text-transform:uppercase;color:#a9d7cb;max-width:132px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
    #messages{position:relative}
    #badge{position:absolute;right:-4px;top:-7px;background:#a33e35;color:white;border:1px solid #f9e1b5;border-radius:16px;min-width:20px;padding:2px;font-size:11px}
    #home{background:#28516c}
    #notes .choice{display:block;width:100%;text-align:left;background:#fffdf5;color:#25465a;border-color:#a98b59;margin-bottom:6px}
    #instructions,#reply{white-space:pre-line}
    header{display:grid;grid-template-columns:clamp(90px,32%,120px) minmax(0,1fr) auto;align-items:center;gap:6px;padding:3px 9px 3px 3px}
    #coach{display:grid;place-items:center;min-width:0;width:100%;padding:0;overflow:hidden;background:transparent;box-shadow:none;border:0}
    #coach:focus-visible{outline-offset:-3px}
    #bob{display:block;width:100%;height:auto;aspect-ratio:600/582;object-fit:contain;background:transparent;filter:drop-shadow(0 2px 2px #061a2c)}
    #heading{display:grid;justify-items:center;gap:2px;min-width:0;text-align:center}
    #heading b{font-size:19px;color:#ffdf91}
    #phase,time{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    #more{white-space:nowrap}
    #guide button{display:block;text-align:left;width:100%;margin-bottom:6px}
    #reply:not(:empty){background:#fff0c5;border-left:4px solid #b37b2d;padding:9px}
    @media(max-width:355px){nav button,#more{padding-inline:4px}time{font-size:17px}}
    @media(max-width:260px){header{grid-template-columns:82px minmax(0,1fr)}#coach{grid-row:span 2}#more{min-height:32px}}
    @media(prefers-reduced-motion:no-preference){
      #bob.arrive{animation:walkIn 1.1s ease-out both}
      @keyframes walkIn{from{transform:translateX(-64%)}to{transform:translateX(0)}}
    }
  </style>
  <main aria-label="BOB toolbox">
    <header><button id="coach" aria-label="Ask BOB" title="Ask BOB" aria-expanded="false"><img id="bob" alt=""></button><div id="heading"><b>BOB</b><small id="phase"></small><time></time></div><button id="more" aria-expanded="false">More ▾</button></header>
    <nav><button id="snap">📷 Evidence</button><button id="help">Help</button><button id="messages">Messages<span id="badge" hidden></span></button></nav>
    <div role="status"></div>
    <div id="tools" hidden>
      <section id="guide" hidden>
        <h2>Ask BOB</h2>
        <p id="reply" role="status"></p>
        <button id="listen">🔊 Read my directions</button>
        <button id="goal">🎯 Remind me of my goal</button>
        <button id="three">💡 Ask 3 Before Me</button>
        <button id="proof">📷 What evidence do I need?</button>
        <button id="return">🏠 Take me back to The Thinkery</button>
      </section>
      <section id="directions"><h2></h2><p id="instructions"></p></section>
      <section id="notes" hidden>
        <button class="choice" id="understand">I don’t understand the directions.</button>
        <button class="choice" id="project">I need help with my project.</button>
        <button class="choice" id="saving">I’m having trouble saving.</button>
        <label>Ask your teacher<textarea maxlength="260" rows="2" placeholder="What do you need help with?"></textarea></label>
        <button id="send">Send to teacher</button> <button id="refresh">Refresh</button>
        <div id="threads"></div>
      </section>
      <section id="preview" hidden><h2>Is this your work?</h2><img id="picture" alt="Screenshot preview">
        <button id="keep">Review in Vault</button> <button id="retry">Try again</button> <button id="cancel">Cancel</button>
      </section>
      <footer><button id="steps">Directions</button><button id="book">Notebook</button><button id="home">The Thinkery</button></footer>
    </div>
  </main>`;
  const q = selector => shadow.querySelector(selector);
  const button = (id,fn) => q("#"+id).onclick = () => { if (alive()) fn(); };
  const life = new AbortController();
  const alive = () => !life.signal.aborted && valid();
  const tell = text => q("[role=status]").textContent = text;
  const floating = win !== window;
  let file, url, pending, revision=0;
  const bob=q("#bob");
  let mode="", pose="", cue="", unread=0, speaking, entering=!!art;
  const speech=win.speechSynthesis;
  function updatePose(){
    if(!art||entering)return;
    const next=pending||mode==="preview"?"photo":
      mode==="notes"?"ask":cue==="tidy"?cue:unread?"mail":cue||"idle";
    if(next!==pose){pose=next;bob.src=art+"#"+next;}
  }
  function arrive(){
    if(!entering)return;
    entering=false;
    bob.classList.remove("arrive");
    updatePose();
  }
  if(art){
    bob.onerror=()=>{bob.onerror=null;entering=false;bob.src=new URL("./assets/images/whiteboard-bob.webp",document.baseURI).href;};
    if(win.matchMedia?.("(prefers-reduced-motion: reduce)").matches)arrive();
    else{
      bob.onload=()=>{bob.onload=null;bob.classList.add("arrive");};
      bob.addEventListener("animationend",arrive,{once:true});
      bob.src=art+"&enter="+Date.now();
    }
  }
  function stopVoice(){
    if(speaking){speaking=null;speech?.cancel();}
    q("#listen").textContent="🔊 Read my directions";
  }
  function panel(name) {
    if(name!=="guide")stopVoice();
    mode=name;updatePose();
    q("#coach").setAttribute("aria-expanded",String(name==="guide"));
    q("#tools").hidden = !name;
    q("#more").textContent = name ? "Less ▴" : "More ▾";
    q("#more").setAttribute("aria-expanded",String(!!name));
    for (const id of ["directions","notes","preview","guide"]) q("#"+id).hidden = name !== id;
    if (floating) {
      try { win.resizeTo(Math.max(368,win.outerWidth), name ? 535 : 232); } catch {}
    }
  }
  q("h2").textContent = active.title;
  q("#instructions").textContent = active.directions || "Open The Thinkery for your class assignment.";
  const reply=text=>q("#reply").textContent=text;
  button("coach",()=>{tell("");panel(mode==="guide"?"":"guide");});
  button("return",()=>navigate("inventors-workshop"));
  button("listen",()=>{
    if(speaking){stopVoice();return;}
    const text=q("#instructions").textContent;
    reply(text);
    if(!speech||!win.SpeechSynthesisUtterance){reply(text+"\nAudio is unavailable on this device.");return;}
    const utterance=new win.SpeechSynthesisUtterance(text);
    const voices=speech.getVoices().filter(v=>/^en[-_]US/i.test(v.lang));
    utterance.voice=voices[3]||voices[0]||null;
    utterance.lang="en-US";utterance.rate=.92;
    utterance.onend=utterance.onerror=()=>{if(speaking===utterance)stopVoice();};
    speaking=utterance;q("#listen").textContent="Stop reading";
    speech.speak(utterance);
  });
  button("goal",()=>{
    stopVoice();
    const goals=root.querySelector(".platform-student-goal:not([hidden]) .op-card, [data-screen='mission-briefing'] .op-card");
    const items=Array.from(goals?.querySelectorAll("li")||[],li=>li.textContent.trim()).filter(Boolean);
    reply(items.join("\n")||goals?.querySelector("p")?.textContent.trim()||"Your activity is "+active.title+". "+q("#instructions").textContent);
  });
  button("three",()=>{
    stopVoice();
    reply("1. Check the directions. Which step are you on?\n2. Ask a classmate, “How did you try this step?”\n3. Ask another classmate, “What could I try next?”\nStill stuck? Choose Help. For safety or something private, ask your teacher right away.");
  });
  button("proof",()=>{
    stopVoice();
    const requested=(active.directions||"").split(/(?<=[.!?])\s+/).filter(line=>/evidence|screen ?shot|photo|video|record|turn in|submit|upload/i.test(line));
    reply(requested.join(" ")||(active.proof?"Your teacher requested evidence. Show the part you worked on.":"No specific evidence is listed here. Check your assignment before turning anything in.")+"\nFor a screenshot, select Evidence and share only your project tab.");
  });
  button("more",()=>panel(q("#tools").hidden ? file ? "preview" : "directions" : ""));
  button("steps",()=>panel("directions"));
  button("home",()=>navigate("inventors-workshop"));
  button("book",()=>navigate("captains-log"));
  function tick(){
    const value=timer();
    q("time").textContent=value.replace(/^Class timer: /,"");
    q("#phase").textContent=!value?"":value.startsWith("Thinkery")?"":root.querySelector("[data-student-pomodoro-phase]")?.textContent||"Class timer";
    const phase=q("#phase").textContent;
    const parts=value.match(/(?:^|[^\d:])(\d{1,2}):(\d{2})$/);
    const remaining=parts?Number(parts[1])*60+Number(parts[2]):Infinity;
    cue=/clean[ -]?up|tidy|put away/i.test(phase)?"tidy":remaining>0&&remaining<=300?"point":"";
    updatePose();
  }
  tick();
  const clock=win.setInterval(tick,1000);
  function clearImage(){
    if(url) URL.revokeObjectURL(url);
    file=url=null;
    q("#picture").removeAttribute("src");
    q("#snap").textContent="📷 Evidence";
  }
  async function snap(){
    if(pending)return;
    if(file){panel("preview");return;}
    tell("Choose your project’s Chrome tab and click Share.");
    pending=new AbortController();updatePose();
    q("#snap").disabled=true;
    try{
      const image=await capture({page:win.document,media:win.navigator.mediaDevices,signal:pending.signal});
      if(!alive())return;
      file=image;
      url=URL.createObjectURL(image);
      q("#picture").src=url;
      q("#snap").textContent="📷 Review";
      tell("Sharing stopped. Save only your own work.");
      panel("preview");
    }catch(error){
      if(alive())tell(error.message==="vault"?"Finish your Looksee or Vault draft first.":"No picture taken. Choose a Chrome tab or paste a screenshot in the activity player.");
    }finally{pending=null;updatePose();q("#snap").disabled=false;}
  }
  button("snap",snap);
  button("retry",()=>{clearImage();panel("");snap();});
  button("cancel",()=>{clearImage();tell("");panel("");});
  button("keep",()=>{if(file&&!stage(file))tell("Finish your Looksee or Vault draft first.");});
  const studio=root.querySelector("student-bob-studio");
  const samples=[];
  async function notes(action,text,until){
    if(practice){
      if(action==="send")samples.unshift({text,replies:[]});
      return {items:samples};
    }
    const {room,student}=studio?.dataset||{};
    if(!room||!student||JSON.stringify([room,student])!==active.key||!alive())throw Error();
    const response=await fetch("/api/bob-notes",{method:"POST",cache:"no-store",signal:life.signal,
      headers:{"Content-Type":"application/json"},
      body:JSON.stringify({action,text,until,viewer:student,expected:student,classroom:room,staff:false})});
    if(!response.ok)throw Error();
    const data=await response.json();
    if(!alive()||(action==="list"&&data.viewer!==student))throw Error();
    return data;
  }
  function badge(count){
    unread=count;updatePose();
    q("#badge").hidden=!count;
    q("#badge").textContent=count>9?"9+":String(count);
  }
  async function checkReplies(){
    if(!studio||!alive())return;
    const request=revision;
    try{
      const data=await notes("list");
      if(request===revision)badge(data.items.reduce((n,item)=>n+item.replies.filter(r=>r.at>(item.seen||0)).length,0));
    }catch{ /* Keep the current count while offline. */ }
  }
  const polling=win.setInterval(checkReplies,45000);
  checkReplies();
  async function read(){
    const request=++revision;
    try{
      const data=await notes("list");
      if(request!==revision)return;
      const list=q("#threads");
      list.replaceChildren();
      if(!data.items.length)list.textContent="No messages yet.";
      for(const item of data.items){
        const row=document.createElement("article");
        row.textContent=["You · "+(item.text||item.mood),...item.replies.map(r=>(r.bob?"BOB":"Teacher")+" · "+r.text)].join("\n");
        list.append(row);
      }
      if(!q("#tools").hidden&&!q("#notes").hidden&&Number.isSafeInteger(data.now)){
        badge(0);
        if(data.items.some(item=>item.replies.some(r=>r.at>(item.seen||0))))notes("seen",undefined,data.now).catch(()=>{});
      }
    }catch{if(alive())tell("Messages unavailable. Try again or ask your teacher in person.");}
  }
  button("messages",()=>{panel("notes");tell("");read();});
  button("refresh",()=>{tell("");read();});
  for(const id of ["understand","project","saving"])button(id,()=>{
    const field=q("textarea");
    if(!field.disabled){field.value=q("#"+id).textContent;field.focus();}
  });
  button("help",()=>{panel("notes");tell("Describe where you’re stuck, then select Send.");q("textarea").focus();});
  button("send",async()=>{
    const field=q("textarea");
    const text=field.value.trim();
    if(!text){tell("Write a question first.");field.focus();return;}
    field.disabled=q("#send").disabled=true;
    try{
      await notes("send","Help with "+active.title.slice(0,100)+" — "+text);
      field.value="";tell(practice?"Practice only. Nothing was sent.":"Sent to your teacher.");read();
    }catch{if(alive())tell("Couldn’t confirm delivery. Check Messages before sending again.");}
    finally{field.disabled=q("#send").disabled=false;}
  });
  function dispose(){
    if(life.signal.aborted)return;
    stopVoice();life.abort();pending?.abort();clearImage();win.clearInterval(clock);win.clearInterval(polling);
    host.remove();onClose();
    if(floating&&!win.closed)win.close();
  }
  win.addEventListener("pagehide",dispose,{once:true,signal:life.signal});
  return dispose;
}
