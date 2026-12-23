import {createHelpFlow} from "./bob-help-flow.mjs";
// A single student-owned view. No third-party page or student IDs are embedded.
export function bobToolbox({host, root, active, valid, timer, capture, stage, navigate, returnActivity, onClose, helpOnly=false}) {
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
    img{width:100%;max-height:43vh;object-fit:contain;background:white}
    [role=status]:not(:empty){padding:8px;background:#fff1be}
    #phase{display:block;font:700 10px system-ui;text-transform:uppercase;color:#a9d7cb;max-width:132px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
    #messages{position:relative}
    #badge{position:absolute;right:-4px;top:-7px;background:#a33e35;color:white;border:1px solid #f9e1b5;border-radius:16px;min-width:20px;padding:2px;font-size:11px}
    #home{background:#28516c}
    #notes .choice{display:block;width:100%;text-align:left;background:#fffdf5;color:#25465a;border-color:#a98b59;margin-bottom:6px}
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
    <header><b>⚙ BOB</b><div><small id="phase"></small><time></time></div><button id="more" aria-expanded="false">More ▾</button></header>
    <nav><button id="snap">📷 Evidence</button><button id="help">Help</button><button id="messages">Messages<span id="badge" hidden></span></button></nav>
    <div role="status"></div>
    <div id="tools" hidden>
      <section id="directions"><h2></h2><p id="instructions"></p></section>
      <section id="help-flow" hidden aria-label="Ask 3 Before Me"></section>
      <section id="notes" hidden>
        <p>Send a private note. Use Help for questions about activities.</p>
        <label>Send a private message<textarea maxlength="260" rows="2" placeholder="What do you need help with?"></textarea></label>
        <button id="send">Send to teacher</button> <button id="refresh">Refresh</button>
        <div id="threads"></div>
      </section>
      <section id="preview" hidden><h2>Is this your work?</h2><img alt="Screenshot preview">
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
  function panel(name) {
    q("#tools").hidden = !name;
    q("#more").textContent = name ? "Less ▴" : "More ▾";
    q("#more").setAttribute("aria-expanded",String(!!name));
    for (const id of ["directions","notes","preview","help-flow"]) q("#"+id).hidden = name !== id;
    if (floating) {
      try { win.resizeTo(Math.max(344,win.outerWidth), name ? 495 : 186); } catch {}
    }
  }
  q("h2").textContent = active.title;
  q("#instructions").textContent = active.directions || "Open The Thinkery for your class assignment.";
  button("more",()=>panel(q("#tools").hidden ? file ? "preview" : "directions" : ""));
  button("steps",()=>panel("directions"));
  button("home",()=>navigate("inventors-workshop"));
  button("book",()=>navigate("captains-log"));
  function tick(){
    const value=timer();
    q("time").textContent=value.replace(/^Class timer: /,"");
    q("#phase").textContent=!value?"":value.startsWith("Thinkery")?"":root.querySelector("[data-student-pomodoro-phase]")?.textContent||"Class timer";
  }
  tick();
  const clock=win.setInterval(tick,1000);
  function clearImage(){
    if(url) URL.revokeObjectURL(url);
    file=url=null;
    q("img").removeAttribute("src");
    q("#snap").textContent="📷 Evidence";
  }
  async function snap(){
    if(pending)return;
    if(file){panel("preview");return;}
    tell("Choose your project’s Chrome tab and click Share.");
    pending=new AbortController();
    q("#snap").disabled=true;
    try{
      const image=await capture({page:win.document,media:win.navigator.mediaDevices,signal:pending.signal});
      if(!alive())return;
      file=image;
      url=URL.createObjectURL(image);
      q("img").src=url;
      q("#snap").textContent="📷 Review";
      tell("Sharing stopped. Save only your own work.");
      panel("preview");
    }catch(error){
      if(alive())tell(error.message==="vault"?"Finish your Looksee or Vault draft first.":"No picture taken. Choose a Chrome tab or paste a screenshot in the activity player.");
    }finally{pending=null;q("#snap").disabled=false;}
  }
  button("snap",snap);
  button("retry",()=>{clearImage();panel("");snap();});
  button("cancel",()=>{clearImage();tell("");panel("");});
  button("keep",()=>{if(file&&!stage(file))tell("Finish your Looksee or Vault draft first.");});
  const studio=root.querySelector("student-bob-studio");
  async function notes(action,text,until,extra={}){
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
    const field=q("textarea");
    const text=field.value.trim();
    if(!text){tell("Write a question first.");field.focus();return;}
    field.disabled=q("#send").disabled=true;
    try{
      await notes("send",text);
      field.value="";tell("Sent to your teacher.");read();
    }catch{if(alive())tell("Couldn’t confirm delivery. Check Messages before sending again.");}
    finally{field.disabled=q("#send").disabled=false;}
  });
  function dispose(){
    if(life.signal.aborted)return;
    life.abort();help.dispose();pending?.abort();clearImage();win.clearInterval(clock);win.clearInterval(polling);
    host.remove();onClose();
    if(floating&&!win.closed)win.close();
  }
  win.addEventListener("pagehide",dispose,{once:true,signal:life.signal});
  dispose.openHelp=openHelp;
  if(helpOnly){q("header").hidden=true;q("nav").hidden=true;q("footer").hidden=true;openHelp();}
  return dispose;
}
