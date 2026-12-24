import {messageTargets,destinations,shortcut} from './message-actions.mjs';
import {programTutorial} from "./program-tutorials.mjs";
import {createHelpFlow} from "./bob-help-flow.mjs";
// A single student-owned view. No third-party page or student IDs are embedded.
export function bobToolbox({host, root, active, valid, timer, art, practice, capture, stage, navigate, returnActivity, onClose, helpOnly=false}) {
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
    nav{display:grid;grid-template-columns:1.48fr .94fr .65fr 1.19fr;gap:5px}
    nav button{font-size:14px;padding-inline:2px;min-width:0}
    #snap,#keep{background:linear-gradient(#a5ffab,#53ef73);color:#062d19;border-color:#11623c;box-shadow:0 2px #075128}
    #snap{font-size:13px;line-height:1.15;padding-block:3px}
    #snap[data-source]::after{content:attr(data-source);display:block;font-size:11px;line-height:1.2;margin-top:2px;color:#13432b}
    #keep{display:block;width:100%;margin:8px 0;font-size:16px}
    #retry,#cancel{width:calc(50% - 4px)}
    #tutorial{background:linear-gradient(#a6e2d5,#67b4ae);border-color:#165b61;box-shadow:0 2px #174c54}
    #tutorial[aria-expanded=true]{background:#fff9e4}
    #lesson{padding:9px 12px}
    #lesson h2{font-size:18px;margin:0;line-height:1.25}
    #lesson #program{overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
    #lesson small{color:#3a5865;display:block;font-size:12px}
    #lesson select{max-width:100%;width:100%;padding:6px;font:700 14px system-ui;color:#163952;background:#fffef8;border:1px solid #ae8950;border-radius:7px;margin:7px 0}
    #lesson select:focus-visible{outline:3px solid #259ba2}
    #prompt{min-height:64px;font-size:16px;line-height:1.36;display:flow-root}
    #pixels{float:right;margin:2px 0 3px 9px;width:76px;border-radius:5px;background:white}
    #lesson .actions{display:flex;gap:5px;clear:both}
    #lesson .actions button{padding:5px;min-height:38px}
    #lesson #say{background:#514a77}
    #lesson #prev:disabled{cursor:default;opacity:.48}
    #lesson:not([hidden])~footer{display:none}
    @media(max-width:335px){nav{grid-template-columns:1fr 1fr}}
    #guide button{display:block;text-align:left;width:100%;margin-bottom:6px}
    #reply:not(:empty){background:#fff0c5;border-left:4px solid #b37b2d;padding:9px}
    @media(max-width:355px){nav button,#more{padding-inline:4px}time{font-size:17px}}
    @media(max-width:260px){header{grid-template-columns:82px minmax(0,1fr)}#coach{grid-row:span 2}#more{min-height:32px}}
    @media(max-height:175px) and (min-width:336px){
      header{grid-template-columns:clamp(44px,calc(100dvh - 65px),96px) minmax(0,1fr) auto}
      #heading{grid-template-columns:auto minmax(0,1fr);align-items:center}
      #phase{grid-column:1/-1;grid-row:2}
      #heading b{font-size:16px}
      time{font-size:17px}
    }
    @media(prefers-reduced-motion:no-preference){
      #bob.arrive{animation:walkIn 1.1s ease-out both}
      @keyframes walkIn{from{transform:translateX(-64%)}to{transform:translateX(0)}}
    }
    #instructions{white-space:pre-line}
    #help-flow{max-height:min(400px,70vh);overflow:auto;scrollbar-gutter:stable}
    #help-flow button,#help-flow a{display:block;width:100%;margin:7px 0;text-align:left;min-height:42px}
    #help-flow h3{margin:10px 0 5px;font-size:17px}
    #help-flow select{width:100%;font:inherit;padding:8px;color:#173751;background:white;border:1px solid #a98b59;border-radius:8px;margin:6px 0}
    #help-flow .help-choice,#help-flow .help-secondary{background:#fffdf5;color:#173751;border:1px solid #a98b59}
    #help-flow .help-primary,#help-flow .help-solved{background:#08766c;color:white}
    #help-flow .help-urgent{background:#982c36;color:white;border-color:#7b2631}
    .help-urgent-notice{background:#ffe3e0;padding:8px;border-radius:8px}
    .help-progress{display:flex;gap:6px;align-items:center;margin:7px 0;color:#173751}
    .help-progress span{border:1px solid #a98b59;border-radius:8px;padding:2px 7px;font-size:22px;color:#77511b}
    .help-progress span.done{background:#08766c;color:white;border-color:#08766c}
    .help-activity{font-weight:800;color:#18475b}
    .help-resource{white-space:pre-wrap;max-height:150px;overflow:auto;padding:9px;border:1px solid #cdbb98;border-radius:8px;background:white}
    #help-flow .help-link{padding:9px;background:#e1edf5;border:1px solid #558aa4;border-radius:8px;color:#123b56;font-weight:750}
    .help-notice{background:#e1f3e9;padding:8px;border-radius:8px}
    #help-flow textarea{font:inherit}
  </style>
  <main aria-label="BOB toolbox">
    <header><button id="coach" aria-label="Ask BOB" title="Ask BOB" aria-expanded="false"><img id="bob" alt=""></button><div id="heading"><b>BOB</b><small id="phase"></small><time></time></div><button id="more" aria-expanded="false">More ▾</button></header>
    <nav><button id="snap">📷 Screenshot</button><button id="tutorial" aria-expanded="false" aria-controls="lesson">Tutorial</button><button id="help">Help</button><button id="messages">Messages<span id="badge" hidden></span></button></nav>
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
      <section id="lesson" hidden aria-label="Program tutorial">
        <small id="lessonKind"></small><h2 id="program"></h2>
        <select id="topics" aria-label="Jump to a tutorial step"></select>
        <div id="prompt" aria-live="polite" aria-atomic="true">
          <svg id="pixels" hidden viewBox="0 0 80 70" role="img" aria-label="Pixel example" xmlns="http://www.w3.org/2000/svg">
            <rect id="fillBox" x="20" y="20" width="40" height="30" fill="#ffcc5e"/>
            <path id="outline" d="M15 15H65V55H15Z" fill="none" stroke="#21527d" stroke-width="10"/>
            <rect x="10" y="10" width="10" height="10" fill="#21527d"/>
            <rect id="erased" x="30" y="30" width="10" height="10" fill="white"/>
            <path id="detail" d="M30 30h10v10H30zM50 30h10v10H50z" fill="#21527d"/>
            <path d="M0 0H80V70H0Z M0 10H80M0 20H80M0 30H80M0 40H80M0 50H80M0 60H80M10 0V70M20 0V70M30 0V70M40 0V70M50 0V70M60 0V70M70 0V70" stroke="#345168" stroke-opacity=".28" fill="none"/>
          </svg>
          <p id="stepText"></p>
        </div>
        <div class="actions"><button id="prev">← Back</button><button id="say">🔊 Read</button><button id="next">Next →</button></div>
      </section>
      <section id="directions"><h2></h2><p id="instructions"></p></section>
      <section id="help-flow" hidden aria-label="Ask 3 Before Me"></section>
      <section id="notes" hidden>
        <p>Send a private note. Use Help for questions about activities.</p>
        <label>Send a private message<textarea maxlength="260" rows="2" placeholder="What do you need help with?"></textarea></label>
        <button id="send">Send to teacher</button> <button id="refresh">Refresh</button>
        <div id="threads"></div>
      </section>
      <section id="preview" hidden><h2>Is this your work?</h2><img id="picture" alt="Screenshot preview">
        <button id="keep">Save to Evidence Vault</button> <button id="retry">Retake</button> <button id="cancel">Cancel</button>
      </section>
      <footer><button id="steps">Directions</button><button id="book">Notebook</button><button id="home">The Thinkery</button></footer>
    </div>
  </main>`;
  const q = selector => shadow.querySelector(selector);
  const button = (id,fn) => q("#"+id).onclick = () => { if (alive()) fn(); };
  const life = new AbortController();
  const alive = () => !life.signal.aborted && valid();
  function message(node,text){
    node.textContent=text;
    if(!node.ownerDocument||helpOnly)return;
    for(const id of messageTargets(text)){
      const local={messages:'messages',tutorial:'tutorial',directions:'steps'}[id];
      if(local&&node.id==='instructions'&&id==='directions')continue;
      if(!local&&!['inventors-workshop','captains-log','mission-briefing','evidence-vault'].includes(id))continue;
      const target=root.querySelector?.('[data-mission-stop="'+id+'"],[data-screen="'+id+'"]');
      if(!local&&(!target||target.dataset.promptLocked==='true'||target.getAttribute('aria-disabled')==='true'))continue;
      shortcut(node,destinations[id],()=>{if(alive()){if(local)q('#'+local).click();else navigate(id)}})
    }
  }
  const tell = text => message(q("[role=status]"),text);
  const floating = win !== window;
  const source = floating ? "Window" : "Chrome Tab";
  const hint = floating ? "Choose Window, select the window showing your work, then click Share." : "Choose Chrome Tab, select your work, then click Share.";
  q("#snap").setAttribute("data-source",source+" only");
  q("#snap").title=hint;
  let file, url, pending, revision=0;
  const bob=q("#bob");
  let mode="", pose="", cue="", unread=0, speaking, entering=!!art;
  const speech=win.speechSynthesis;
  function updatePose(){
    if(!art||entering)return;
    const next=pending||mode==="preview"?"photo":
      (mode==="notes"||mode==="help-flow")?"ask":cue==="tidy"?cue:unread?"mail":cue||"idle";
    if(next!==pose){pose=next;bob.src=art+"#"+next;}
  }
  function arrive(){
    if(!entering)return;
    entering=false;
    bob.classList.remove("arrive");
    updatePose();
  }
  if(art){
    bob.onerror=()=>{bob.onerror=null;entering=false;bob.src=new URL("./assets/images/whiteboard-bob.webp?v=clear1",document.baseURI).href;};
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
    q("#say").textContent="🔊 Read";
  }
  function panel(name) {
    stopVoice();
    q("#tutorial").setAttribute("aria-expanded",String(name==="lesson"));
    mode=name;updatePose();
    q("#coach").setAttribute("aria-expanded",String(name==="guide"));
    q("#tools").hidden = !name;
    q("#more").textContent = name ? "Less ▴" : "More ▾";
    q("#more").setAttribute("aria-expanded",String(!!name));
    for (const id of ["directions","notes","preview","guide","lesson","help-flow"]) q("#"+id).hidden = name !== id;
    if (floating) {
      try { win.resizeTo(Math.max(368,win.outerWidth), name==="lesson" ? 464 : name ? 535 : 232); } catch {}
    }
  }
  q("#directions h2").textContent = active.title;
  const instructions=active.directions||"Open The Thinkery for your class assignment.";
  message(q("#instructions"),instructions);
  const reply=text=>message(q("#reply"),text);
  button("coach",()=>{tell("");panel(mode==="guide"?"":"guide");});
  button("return",()=>navigate("inventors-workshop"));
  function readAloud(text,control){
    if(speaking){stopVoice();return;}
    const unavailable=()=>tell("Audio is unavailable on this device. Follow the words below.");
    if(!speech||!win.SpeechSynthesisUtterance){unavailable();return;}
    const utterance=new win.SpeechSynthesisUtterance(text);
    const voices=speech.getVoices().filter(v=>/^en[-_]US/i.test(v.lang));
    utterance.voice=voices[3]||voices[0]||null;
    utterance.lang="en-US";utterance.rate=.92;
    utterance.onend=()=>{if(speaking===utterance)stopVoice();};
    utterance.onerror=()=>{if(speaking===utterance){stopVoice();unavailable();}};
    speaking=utterance;q(control).textContent="Stop";
    speech.speak(utterance);
  }
  button("listen",()=>{
    const text=instructions;
    reply(text);
    readAloud(text,"#listen");
  });
  const lesson=programTutorial(active);
  const topics=q("#topics");
  let index=active.tutorialStep||0;
  if(index>=lesson.steps.length)index=0;
  q("#program").textContent=lesson.name;
  q("#lessonKind").textContent=lesson.key==="general"?"Getting started · General tips":"BOB’s tutorial";
  lesson.steps.forEach(([name],i)=>{
    const option=host.ownerDocument.createElement("option");
    option.textContent=(i+1)+" of "+lesson.steps.length+" · "+name;
    option.value=String(i);
    topics.append(option);
  });
  function step(i){
    if(!lesson.steps[i])return;
    stopVoice();
    index=active.tutorialStep=i;
    topics.value=String(i);
    q("#stepText").textContent=lesson.steps[i][1];
    q("#prev").disabled=i===0;
    q("#next").textContent=i===lesson.steps.length-1?"Done ✓":"Next →";
    const illustrated=lesson.key==="pixilart"&&i<5;
    q("#pixels").setAttribute("visibility",illustrated?"visible":"hidden");
    q("#pixels").toggleAttribute("hidden",!illustrated);
    if(illustrated){
      q("#pixels").setAttribute("aria-label",["One dark blue pixel","A closed blue outline","A yellow fill inside the outline","One yellow pixel erased","Two details in the outline color"][i]);
      for(const [id,visible] of [["outline",i>0],["fillBox",i>=2],["erased",i===3],["detail",i===4]]){
        q("#"+id).setAttribute("visibility",visible?"visible":"hidden");
      }
    }
  }
  topics.onchange=()=>{if(alive())step(Number(topics.value));};
  button("tutorial",()=>{
    tell("");
    if(mode==="lesson"){panel("");return;}
    panel("lesson");step(index);
  });
  button("prev",()=>step(index-1));
  button("next",()=>{
    if(index+1<lesson.steps.length){step(index+1);return;}
    active.tutorialStep=index=0;panel("");
  });
  button("say",()=>readAloud(lesson.steps[index].join(". "),"#say"));
  button("goal",()=>{
    stopVoice();
    const goals=root.querySelector(".platform-student-goal:not([hidden]) .op-card, [data-screen='mission-briefing'] .op-card");
    const items=Array.from(goals?.querySelectorAll("li")||[],li=>li.textContent.trim()).filter(Boolean);
    reply(items.join("\n")||goals?.querySelector("p")?.textContent.trim()||"Your activity is "+active.title+". "+instructions);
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
    q("#snap").textContent="📷 Screenshot";
    q("#snap").setAttribute("data-source",source+" only");
    q("#snap").title=hint;
  }
  async function snap(){
    if(pending)return;
    if(file){panel("preview");return;}
    tell(hint);
    pending=new AbortController();updatePose();
    q("#snap").disabled=true;
    try{
      const image=await capture({page:win.document,media:win.navigator.mediaDevices,signal:pending.signal});
      if(!alive())return;
      file=image;
      url=URL.createObjectURL(image);
      q("#picture").src=url;
      q("#snap").textContent="📷 Review";
      q("#snap").removeAttribute("data-source");
      q("#snap").title="Review your screenshot";
      tell(floating?"Sharing stopped. Check for private details and other tab titles before saving.":"Sharing stopped. Check your picture before saving.");
      panel("preview");
    }catch(error){
      if(alive()){
        tell(error.message==="vault"?"Finish your Looksee or Vault draft first.":"No picture taken. "+hint);
        if(floating)try{win.resizeTo(Math.max(368,win.outerWidth),Math.max(344,win.outerHeight))}catch{}
      }
    }finally{pending=null;updatePose();q("#snap").disabled=false;}
  }
  button("snap",snap);
  button("retry",()=>{clearImage();panel("");snap();});
  button("cancel",()=>{clearImage();tell("");panel("");});
  button("keep",()=>{if(file&&!stage(file))tell("Finish your Looksee or Vault draft first.");});
  const studio=root.querySelector("student-bob-studio");
  const samples=[];
  async function notes(action,text,until,extra={}){
    if(practice){
      if(action==="send")samples.unshift({text,replies:[]});
      return {items:samples};
    }
    const {room,student}=studio?.dataset||{};
    if(!room||!student||JSON.stringify([room,student])!==active.key||!alive())throw Error();
    const response=await fetch("/api/bob-notes",{method:"POST",cache:"no-store",signal:life.signal,
      headers:{"Content-Type":"application/json"},
      body:JSON.stringify({action,text,until,viewer:student,expected:student,classroom:room,staff:false,...extra})});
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
  const help=createHelpFlow({host:q("#help-flow"),active,studio,valid:alive,signal:life.signal,
    send:({text,activity,attempts,urgent})=>notes("help",text,undefined,{activity,attempts,urgent}),
    returnActivity:()=>{panel("");tell("");returnActivity?.();}});
  const openHelp=()=>{panel("help-flow");tell("");help.open();};
  button("help",openHelp);
  button("send",async()=>{
    const field=q("#notes textarea");
    const text=field.value.trim();
    if(!text){tell("Write a question first.");field.focus();return;}
    field.disabled=q("#send").disabled=true;
    try{
      await notes("send",text);
      field.value="";tell(practice?"Practice only. Nothing was sent.":"Sent to your teacher.");read();
    }catch{if(alive())tell("Couldn’t confirm delivery. Check Messages before sending again.");}
    finally{field.disabled=q("#send").disabled=false;}
  });
  function dispose(){
    if(life.signal.aborted)return;
    stopVoice();life.abort();help.dispose();pending?.abort();clearImage();win.clearInterval(clock);win.clearInterval(polling);
    host.remove();onClose();
    if(floating&&!win.closed)win.close();
  }
  win.addEventListener("pagehide",dispose,{once:true,signal:life.signal});
  dispose.openHelp=openHelp;
  if(helpOnly){q("header").hidden=true;q("nav").hidden=true;q("footer").hidden=true;openHelp();}
  return dispose;
}
