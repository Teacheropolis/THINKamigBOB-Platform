/* Read along with the existing browser voice. Word boundary events take priority;
   voices without boundaries use an estimated word pace only while audio is active. */
(() => {
  const sessions=new WeakMap();
  const tokens=text=>Array.from(text.matchAll(/[\p{L}\p{N}]+(?:[’'\u2011-][\p{L}\p{N}]+)*/gu),m=>({word:m[0],start:m.index,end:m.index+m[0].length}));
  // Segment once, against the full spoken text, so the sentence stays put as each word is highlighted.
  function sentences(text){
    try{
      if(typeof Intl.Segmenter==="function")return Array.from(new Intl.Segmenter("en",{granularity:"sentence"}).segment(text),item=>({start:item.index,end:item.index+item.segment.length}));
    }catch{}
    return Array.from(text.matchAll(/[^.!?\n]+(?:[.!?]+["'”’)]*|$)|[.!?]+["'”’)]*/g),m=>({start:m.index,end:m.index+m[0].length}));
  }
  function visible(el){return el?.isConnected&&!el.closest("[hidden]")&&el.getClientRects().length>0}
  function maps(scope,text){
    if(!scope?.querySelectorAll)return [];
    const lower=text.toLowerCase(),list=[];
    for(const el of scope.querySelectorAll("p,strong,h2,h3,h4,legend,li,blockquote,label.answer,[data-bob-readable],[data-revision-hint]")){
      if(!visible(el)||el.closest(".bob-read-along,button,summary,[role=status]"))continue;
      const raw=el.textContent,clean=raw.trim();if(clean.length<3)continue;
      const start=lower.indexOf(clean.toLowerCase());if(start<0)continue;
      list.push({el,start,end:start+clean.length,trim:raw.indexOf(clean)});
    }
    return list.sort((a,b)=>(a.end-a.start)-(b.end-b.start));
  }
  function rangeFor(doc,el,from,to){
    if(!visible(el))return null;
    const walk=doc.createTreeWalker(el,4),r=doc.createRange();let node,i=0,started=false;
    while((node=walk.nextNode())){
      const end=i+node.length;
      if(!started&&from<end){r.setStart(node,Math.max(0,from-i));started=true}
      if(started&&to<=end){r.setEnd(node,Math.max(0,to-i));return r}
      i=end;
    }
    return null;
  }
  function stop(doc){sessions.get(doc)?.finish()}
  function cancel(win){stop(win.document);win.speechSynthesis?.cancel()}
  // Create a small, accessible page-level checkbox rather than a separate settings panel.
  function voiceOff(doc,key,name){
    const box=doc.createElement("span");box.className="bob-narration-options";box.dataset.event=key;
    const label=doc.createElement("label"),check=doc.createElement("input");check.type="checkbox";check.setAttribute("data-narration-option","");
    check.setAttribute("aria-label","Turn off BOB’s voice here (now and next time): "+name);
    label.title="Stop BOB now and skip automatic reading here next time. Read aloud still works.";
    label.append(check,doc.createTextNode("Voice off here"));box.append(label);return box;
  }
  function start(anchor,text,{scope,rate=1,eventKey,onStop,button,mute}={}){
    const doc=anchor?.ownerDocument||document,win=doc.defaultView||window;
    stop(doc);text=String(text||"");const words=tokens(text),sentenceRanges=sentences(text);
    const context=scope||anchor?.closest(".stage,#writing-room,.completion-coach,.bob-evidence-dialog,.bob-jump-landing,dialog")||anchor?.parentElement;
    const targets=maps(context,text);
    const strip=doc.createElement("div");strip.className="bob-read-along";strip.setAttribute("aria-hidden","true");strip.hidden=true;
    const label=doc.createElement("strong");label.textContent="Read along with BOB";
    const line=doc.createElement("span");line.className="bob-read-along-line";strip.append(label,line);
    // A second Stop control stays visible even if the original read-aloud button scrolls away.
    let dock=null,removeMuteSync=null;
    const requestStop=()=>{if(onStop)onStop();else cancel(win)};
    const readButton=button||anchor?.closest(".bar,.reading,.spark-reading-row,.vault-status-actions")?.querySelector("button[data-spark-read],button[data-section-read],button[data-book-read],button[data-coach-read],button[data-feedback-read],button[data-review-read],button[data-launch-read],button[data-vault-read-status],button[data-castle-read],button[data-boost-read],button[data-say]")||anchor?.bobNarrationOptions?.querySelector("[data-narration-replay]");
    const original=readButton&&{html:readButton.innerHTML,aria:readButton.getAttribute("aria-label"),pressed:readButton.getAttribute("aria-pressed"),disabled:readButton.disabled};
    const toggleStop=e=>{e.preventDefault();e.stopImmediatePropagation();requestStop()};
    if(readButton){readButton.dataset.bobSpeaking="true";readButton.textContent="■ Stop reading";readButton.setAttribute("aria-label","Stop reading");readButton.setAttribute("aria-pressed","true");readButton.disabled=false;readButton.addEventListener("click",toggleStop,true)}
    if(anchor?.isConnected){
      const shadow=anchor.getRootNode?.(),dialog=anchor.closest("dialog[open]");
      const nav=dialog?.classList.contains("practice-castle-screen")?dialog.querySelector(".castle-voice-panel .bar"):dialog?.classList.contains("student-dialog")?dialog.querySelector(":scope > .bar"):null;
      const host=shadow?.host?shadow:nav||dialog||doc.body;
      if(host){
        dock=doc.createElement("div");dock.className="bob-speech-dock"+(nav&&!shadow?.host?" bob-speech-in-nav":dialog&&!shadow?.host?" bob-speech-in-modal":"");
        const button=doc.createElement("button");button.type="button";button.className="bob-stop-speech";button.textContent="■ Stop BOB";button.setAttribute("aria-label","Stop BOB reading");button.onclick=requestStop;
        const actions=doc.createElement("div");actions.className="bob-playback-actions";actions.append(button);
        if(mute&&!mute.closest("[hidden]")){
          const label=doc.createElement("label"),check=doc.createElement("input");label.className="bob-dock-mute";label.title=mute.closest("label")?.title||"Stop BOB here now and next time.";
          check.type="checkbox";check.checked=mute.checked;check.setAttribute("aria-label",mute.getAttribute("aria-label")||"Turn off BOB’s voice here (now and next time)");
          label.append(check,doc.createTextNode("Voice off here"));actions.append(label);
          const sync=()=>{check.checked=mute.checked};
          check.addEventListener("change",()=>{if(check.checked!==mute.checked)mute.click()});
          mute.addEventListener("change",sync);removeMuteSync=()=>mute.removeEventListener("change",sync);
        }
        dock.append(actions,strip);host.prepend(dock);
      }
    }
    if(!dock&&anchor?.isConnected){const bar=anchor.closest(".bar,.reading,.spark-reading-row");(bar||anchor).after(strip)}
    let timer=0,current=-1,active=true,paused=false,real=false,limit=text.length,pace=rate||1,from=0,fallbackMark=null;
    const clear=()=>{win.clearTimeout(timer);timer=0};
    const resetHighlight=()=>{
      try{win.CSS?.highlights?.delete("bob-current-word")}catch{}
      if(fallbackMark){const parent=fallbackMark.parentNode;if(parent){fallbackMark.replaceWith(...fallbackMark.childNodes);parent.normalize()}fallbackMark=null}
    };
    function showIndex(index,mode){
      if(!active||!words.length)return;
      if(!anchor?.isConnected){finish();return}
      let i=words.findIndex(w=>w.end>index);
      if(i<0)i=words.length-1;current=i;
      const w=words[i],sentence=sentenceRanges.find(r=>w.start>=r.start&&w.start<r.end)||{start:0,end:text.length};
      const original=text.slice(sentence.start,sentence.end),left=sentence.start+(original.length-original.trimStart().length),right=sentence.start+original.trimEnd().length;
      line.replaceChildren(doc.createTextNode(text.slice(left,w.start)));
      const mark=doc.createElement("mark");mark.textContent=text.slice(w.start,w.end);line.append(mark,doc.createTextNode(text.slice(w.end,right)));
      strip.dataset.readalongMode=mode;strip.hidden=false;
      if(dock&&line.getBoundingClientRect&&mark.getBoundingClientRect){
        const panel=line.getBoundingClientRect(),word=mark.getBoundingClientRect();
        if(word.bottom>panel.bottom)line.scrollTop+=word.bottom-panel.bottom+6;
        else if(word.top<panel.top)line.scrollTop-=panel.top-word.top+6;
      }
      resetHighlight();
      const target=targets.find(t=>w.start>=t.start&&w.end<=t.end&&visible(t.el));
      delete strip.dataset.inPage;
      if(target){
        const r=rangeFor(doc,target.el,w.start-target.start+target.trim,w.end-target.start+target.trim);
        if(r){
          if(win.CSS?.highlights&&win.Highlight){try{win.CSS.highlights.set("bob-current-word",new win.Highlight(r));strip.dataset.inPage="true"}catch{}}
          if(!strip.dataset.inPage&&r.startContainer===r.endContainer&&r.startContainer?.nodeType===3){
            try{const highlight=doc.createElement("mark");highlight.className="bob-spoken-word";r.surroundContents(highlight);fallbackMark=highlight;strip.dataset.inPage="true"}catch{}
          }
        }
      }
    }
    function estimate(){
      clear();if(!active||paused||real||current<0||!words[current+1]||words[current+1].start>=limit)return;
      const prior=words[current],next=words[current+1],delay=Math.max(230,Math.min(950,(245+Math.min(12,prior.word.length)*24+(/[.!?]/.test(text.slice(prior.end,next.start))?150:0))/pace));
      timer=win.setTimeout(()=>{if(!active||paused||real)return;showIndex(next.start,"estimate");estimate()},delay);
    }
    function pause(){paused=true;clear()}
    function resume(){paused=false;estimate()}
    function finish(){
      if(!active)return;active=false;clear();removeMuteSync?.();strip.remove();dock?.remove();
      if(readButton){readButton.removeEventListener("click",toggleStop,true);delete readButton.dataset.bobSpeaking;readButton.innerHTML=original.html;readButton.disabled=original.disabled;for(const [name,value] of [["aria-label",original.aria],["aria-pressed",original.pressed]])if(value===null)readButton.removeAttribute(name);else readButton.setAttribute(name,value)}
      if(sessions.get(doc)===session){resetHighlight();sessions.delete(doc)}else if(fallbackMark){const parent=fallbackMark.parentNode;if(parent){fallbackMark.replaceWith(...fallbackMark.childNodes);parent.normalize()}fallbackMark=null}
    }
    const session={finish,pause,resume,eventKey,requestStop,isActive:()=>active,attach(clip,offset=0){
      if(!active)return;const size=String(clip.text||"").length;
      clip.addEventListener("start",()=>{if(!active)return;from=offset;limit=offset+size;pace=clip.rate||rate||1;real=false;paused=false;showIndex(from,"estimate");estimate()});
      clip.addEventListener("boundary",event=>{
        if(!active||!Number.isFinite(event.charIndex))return;
        if(event.name==="sentence"){if(!real){showIndex(offset+event.charIndex,"estimate");estimate()}return}
        real=true;clear();showIndex(offset+event.charIndex,"word");
      });
      clip.addEventListener("pause",pause);clip.addEventListener("resume",resume);
      clip.addEventListener("end",clear);clip.addEventListener("error",clear);
    }};
    sessions.set(doc,session);return session;
  }
  window.BobReadAlong={voiceOff,start,stop,cancel,stopEvent:(doc,key)=>{const session=sessions.get(doc);if(key&&session?.eventKey===key)session.requestStop()},pause:doc=>sessions.get(doc)?.pause(),resume:doc=>sessions.get(doc)?.resume()};
})();
