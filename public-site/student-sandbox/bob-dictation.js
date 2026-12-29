/* Shared, student-controlled speech-to-text for writing and BOB's help tools. */
(function(global){
  let active=null;
  function stopAll(){active?.cancel();}
  function bind(button,{getField,beforeStart=()=>{},notice}={}){
    if(!button)return null;
    const doc=button.ownerDocument,win=doc.defaultView;
    const panel=doc.createElement("div");panel.className="bob-dictation-controls";panel.hidden=true;
    panel.setAttribute("role","group");panel.setAttribute("aria-label","Talk to write controls");
    const title=doc.createElement("strong");title.textContent="🎙 Talk to write";
    const status=doc.createElement("div");status.className="bob-dictation-status";status.setAttribute("role","status");
    const actions=doc.createElement("div");actions.className="bob-dictation-actions";
    function control(name,label){const b=doc.createElement("button");b.type="button";b.setAttribute("data-dictation-"+name,"");b.textContent=label;b.setAttribute("aria-label",label+" talk to write");actions.append(b);return b}
    const pause=control("pause","Pause"),restart=control("restart","Restart"),stop=control("stop","Stop");
    panel.append(title,status,actions);button.after(panel);
    let state="idle",mic=null,field=null,retry=null,observer=null,disposed=false;
    const notify=message=>{if(notice)notice.textContent=message;};
    const clearRetry=()=>{if(retry!==null){win.clearTimeout(retry);retry=null}};
    function valid(){return !disposed&&field?.isConnected&&panel.isConnected&&!field.disabled&&!field.readOnly&&(!field.getClientRects||field.getClientRects().length>0)}
    function render(message){
      panel.hidden=state==="idle";button.disabled=state!=="idle";
      pause.textContent=state==="paused"?"Resume":"Pause";
      pause.setAttribute("aria-label",pause.textContent+" talk to write");
      pause.disabled=state==="starting"||state==="restarting"||state==="stopping";
      restart.disabled=state==="starting"||state==="restarting"||state==="stopping";
      stop.disabled=state==="stopping";
      status.textContent=message||({starting:"Starting microphone…",listening:"Listening… Speak your ideas.",paused:"Paused. Your writing stays here.",restarting:"Restarting the microphone…",stopping:"Stopping microphone…"}[state]||"");
    }
    function cleanup(){
      clearRetry();observer?.disconnect();observer=null;win.removeEventListener?.("pagehide",pageHide);
      if(active===api)active=null;
    }
    function cancel(message=""){
      const old=mic;mic=null;state="idle";cleanup();field=null;try{old?.abort()}catch{}
      render();if(message)notify(message);
    }
    function pageHide(){cancel()}
    function fail(message){cancel(message)}
    function finishRecognition(){
      if(state==="stopping"){state="idle";cleanup();field=null;render();notify("Voice typing stopped. Your writing is still here.");return}
      if(state==="restarting"){begin();return}
      if(state==="paused"){render();return}
      if(state==="listening"||state==="starting"){
        if(!valid()){cancel();return}
        // Some browsers end even a continuous session. Keep the student's controls available.
        state="paused";render("Microphone paused. Tap Resume to keep writing.");
      }
    }
    function begin(){
      if(!valid()){cancel();return}
      clearRetry();
      const Speech=win.SpeechRecognition||win.webkitSpeechRecognition;
      if(!Speech){fail("Use Chromebook dictation or your keyboard. Voice typing is not available here.");return}
      let rec;try{rec=new Speech()}catch{fail("Could not start voice typing. Try Chromebook dictation.");return}
      mic=rec;rec.lang="en-US";rec.continuous=true;rec.interimResults=false;state="starting";render();
      rec.onstart=()=>{if(mic!==rec)return;if(state==="starting"){state="listening";render()}};
      rec.onresult=e=>{
        if(mic!==rec||state==="idle"||!valid()){if(mic===rec&&!valid())cancel();return}
        const words=[];for(let i=e.resultIndex||0;i<e.results.length;i++){const result=e.results[i];if(result.isFinal!==false&&result[0]?.transcript)words.push(result[0].transcript.trim())}
        if(!words.length)return;
        const value=[field.value.trimEnd(),...words].filter(Boolean).join(" ");
        field.value=field.maxLength>=0?value.slice(0,field.maxLength):value;
        field.dispatchEvent(new win.Event("input",{bubbles:true}));
      };
      rec.onerror=e=>{
        if(mic!==rec)return;
        if(e.error==="aborted"&&["stopping","restarting","paused"].includes(state))return;
        if(e.error==="no-speech"&&["starting","listening"].includes(state)){state="paused";render("I didn’t hear anything. Tap Resume when you’re ready.");return}
        fail("Microphone unavailable. You can use Chromebook dictation or type your ideas.");
      };
      rec.onend=()=>{if(mic!==rec)return;mic=null;clearRetry();finishRecognition()};
      try{rec.start();if(state==="starting"){state="listening";render()}}catch{fail("Could not start voice typing. Try Chromebook dictation or your keyboard.")}
    }
    function endMic(){
      if(!mic){finishRecognition();return}
      const rec=mic;
      try{rec.stop()}catch{try{rec.abort()}catch{}}
      // Guard against devices that never send an end event after stopping.
      if(mic===rec){clearRetry();retry=win.setTimeout(()=>{if(mic!==rec)return;mic=null;try{rec.abort()}catch{}finishRecognition()},1800)}
    }
    function start(){
      if(disposed||state!=="idle")return;
      field=getField?.();
      if(!valid()){notify("Choose a place to write first.");field=null;return}
      if(!win.SpeechRecognition&&!win.webkitSpeechRecognition){fail("Use Chromebook dictation or your keyboard. Voice typing is not available here.");return}
      stopAll();active=api;beforeStart();notify("");
      if(win.MutationObserver){observer=new win.MutationObserver(()=>{if(state!=="idle"&&!valid())cancel()});observer.observe(doc.documentElement,{subtree:true,childList:true,attributes:true,attributeFilter:["hidden","disabled","readonly","style"]});const root=panel.getRootNode?.();if(root&&root!==doc)observer.observe(root,{subtree:true,childList:true,attributes:true,attributeFilter:["hidden","disabled","readonly","style"]})}
      win.addEventListener?.("pagehide",pageHide);
      begin();
    }
    pause.onclick=e=>{e.stopPropagation();if(state==="paused"){state="restarting";render();if(!mic)begin()}else if(state==="listening"){state="paused";render();endMic()}};
    restart.onclick=e=>{e.stopPropagation();if(state!=="idle"){state="restarting";render();if(mic){if(retry===null)endMic()}else begin()}};
    stop.onclick=e=>{e.stopPropagation();if(state!=="idle"){state="stopping";render();endMic()}};
    button.onclick=e=>{e.stopPropagation();start()};
    const api={cancel,dispose(){cancel();disposed=true;button.onclick=null;panel.remove()},get state(){return state}};
    return api;
  }
  global.BobDictation={bind,stopAll};
})(window);
