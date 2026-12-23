import {bobToolbox} from "./bob-toolbox.mjs";
/** Teacher-assigned websites only; never inject identity or proxy outside sites. */
export function launchModeFor(resource = {}) {
  if (["embedded", "window", "external"].includes(resource.launchMode)) return resource.launchMode;
  // Preserve existing Google assignment/document workflow.
  return /^http:\/\//i.test(resource.url || "") || /^(?:https:\/\/(?:docs|drive|classroom)\.google\.com\/)/i.test(resource.url || "") ? "external" : "embedded";
}

export function activityUrl(value, base, mode = "embedded") {
  const raw = String(value || "").trim();
  if (!raw || /[\u0000-\u0020\u007f\\]/.test(raw) || raw.startsWith("//") ||
      !/^(?:https?:\/\/|\.\.?\/|\/)/i.test(raw)) return null;
  try {
    const url = new URL(raw, base), parent = new URL(base);
    if (url.username || url.password) return null;
    if (url.protocol !== "https:" &&
        !(url.protocol === "http:" && (mode === "external" ||
          (url.origin === parent.origin && ["localhost", "127.0.0.1", "[::1]"].includes(parent.hostname))))) return null;
    return url.href;
  } catch { return null; }
}

const ownOrigins = new Set([
  "https://builder.thinkamigbob.com", "https://dance.thinkamigbob.com",
  "https://zap.thinkamigbob.com", "https://thinkamigbob-classroom-test.pages.dev",
]);

export function activitySandbox(url, base) {
  const origin = new URL(url).origin;
  // Only separately hosted, explicitly curated apps may use their own local storage.
  return "allow-scripts allow-forms" +
    (origin !== new URL(base).origin && ownOrigins.has(origin) ? " allow-same-origin" : "");
}

const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);

export function activityLaunchMarkup(resource, label, { className = "platform-button platform-button-secondary", html = null, home = true } = {}) {
  const mode = launchModeFor(resource);
  const url = activityUrl(resource.url, window.location.href, mode);
  const content = html ?? esc(label);
  if (!url) return '<span class="platform-activity-unavailable">This link is unavailable. Ask your teacher.</span>';
  const attributes = `data-activity-launch${home ? " data-home-activity" : ""} data-activity-mode="${mode}" data-activity-url="${esc(url)}" data-activity-title="${esc(resource.title || label)}"`;
  if (mode === "external") return `<a class="${esc(className)}" href="${esc(url)}" target="_blank" rel="noopener noreferrer" ${attributes}>${content}</a>`;
  return `<button type="button" class="${esc(className)}" ${attributes}>${content}</button>`;
}

export function launchModeOptions(resource = {}) {
  const mode = launchModeFor(resource);
  return `<option value="embedded"${mode === "embedded" ? " selected" : ""}>Inside THINKamigBOB</option><option value="window"${mode === "window" ? " selected" : ""}>Activity Window (separate window)</option><option value="external"${mode === "external" ? " selected" : ""}>Browser Tab</option>`;
}

// The browser controls the appearance, focus and permissions of outside
// windows. Keep a parent-side handle for focus only; never expose the parent
// to the outside website or send the student's platform identifiers.
export function activityWindowGeometry(screenInfo = {}, parent = {}) {
  const availableWidth = screenInfo.availWidth || 1200, availableHeight = screenInfo.availHeight || 800;
  const usableWidth = Math.min(availableWidth, parent.outerWidth || availableWidth);
  const usableHeight = Math.min(availableHeight, parent.outerHeight || availableHeight);
  const width = Math.min(1440, Math.max(320, Math.round(usableWidth * 0.94)));
  // Reserve enough room below the popup for browser chrome and the evidence dock.
  const height = Math.min(900, Math.max(260, Math.round(usableHeight - 265)));
  const parentLeft = Number.isFinite(parent.screenX) ? parent.screenX : (screenInfo.availLeft || 0);
  const parentTop = Number.isFinite(parent.screenY) ? parent.screenY : (screenInfo.availTop || 0);
  const left = Math.round(parentLeft + Math.max(0, (usableWidth - width) / 2));
  const top = Math.round(parentTop + 8);
  return {width,height,left,top};
}

export function requestActivityWindow(value, {base = location.href, screenInfo = window.screen, parent = window, open = (...args) => window.open(...args)} = {}) {
  const url = activityUrl(value, base, "window");
  if (!url) return null;
  const {width,height,left,top} = activityWindowGeometry(screenInfo,parent);
  let popup;
  try {
    // Open a trusted blank document, detach its opener synchronously, then
    // navigate it without sending a referrer. Never load an outside URL while
    // the untrusted page could access the platform through window.opener.
    popup = open("about:blank", "_blank", `popup=yes,width=${width},height=${height},left=${left},top=${top}`);
    if (!popup) return null;
    popup.opener = null;
    if (popup.opener !== null) throw new Error("Could not detach opener");
    const link = popup.document.createElement("a");
    link.href = url;
    link.target = "_self";
    link.rel = "noreferrer noopener";
    link.referrerPolicy = "no-referrer";
    popup.document.body.append(link);
    link.click();
    return popup;
  } catch {
    // Only close the trusted blank window we just created if setup failed.
    try { popup?.close(); } catch {}
    return null;
  }
}

// Never navigate a previously launched window: its path may have changed
// during play and assigning its URL would discard in-memory work.
export function focusActivityWindow(popup) {
  try {
    if (!popup || popup.closed) return false;
    popup.focus();
    return true;
  } catch { return false; }
}

function abortError() { return new DOMException("Capture canceled", "AbortError"); }

// This function is only called from an intentional capture-button click.
// Ask Chrome to share one tab/window, reject full-monitor capture, take one
// frame and stop every track before encoding. No recording or auto-upload.
export async function captureActivityScreenshot({mode, signal, title = "Activity", media = globalThis.navigator?.mediaDevices, page = globalThis.document} = {}) {
  if (signal?.aborted) throw abortError();
  if (!media?.getDisplayMedia) throw new Error("Screen capture unavailable");
  const stream = await media.getDisplayMedia({
    video: { displaySurface: ["embedded","toolbox"].includes(mode) ? "browser" : "window" },
    audio: false, monitorTypeSurfaces: "exclude",
    selfBrowserSurface: mode === "embedded" ? "include" : "exclude",
    surfaceSwitching: "exclude",
  });
  let video, deadline, poll, onAbort;
  let stopped = false;
  const stop = () => {
    if (stopped) return;
    stopped = true;
    stream.getTracks().forEach(track => track.stop());
    if (video) { video.pause(); video.srcObject = null; }
  };
  try {
    if (signal?.aborted) throw abortError();
    const track = stream.getVideoTracks()[0];
    const surface = track?.getSettings().displaySurface;
    if (!track || (["embedded","toolbox"].includes(mode) ? surface !== "browser" : !["window","browser"].includes(surface))) {
      throw new Error("Choose the activity tab or window, not your whole screen.");
    }
    video = page.createElement("video");
    video.muted = true; video.playsInline = true; video.srcObject = stream;
    const ready = new Promise((resolve,reject) => {
      const check = () => {
        if (signal?.aborted || track.readyState === "ended") { reject(abortError()); return; }
        if (video.readyState >= 2 && video.videoWidth && video.videoHeight) { resolve(); return; }
        poll = setTimeout(check, 60);
      };
      check();
    });
    const cancel = new Promise((_,reject)=>{
      onAbort = () => { stop(); reject(abortError()); };
      signal?.addEventListener("abort", onAbort, {once:true});
      deadline = setTimeout(() => reject(new Error("No activity image was available.")), 8000);
    });
    await Promise.race([Promise.all([video.play(),ready]), cancel]);
    if (signal?.aborted) throw abortError();
    const canvas = page.createElement("canvas");
    const scale = Math.min(1,1920/video.videoWidth,1200/video.videoHeight);
    canvas.width = Math.max(1,Math.round(video.videoWidth*scale));
    canvas.height = Math.max(1,Math.round(video.videoHeight*scale));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Unable to capture image");
    context.drawImage(video,0,0,canvas.width,canvas.height);
    // End sharing before encoding the single image.
    stop();
    const blob = await new Promise((resolve,reject)=>canvas.toBlob(value=>value?.size?resolve(value):reject(new Error("No screenshot was captured")),"image/png"));
    if (signal?.aborted) throw abortError();
    const name = String(title || "Activity").replace(/[^a-zA-Z0-9 -]/g,"").trim().slice(0,60) || "Activity";
    return new File([blob],`${name}-screenshot.png`,{type:"image/png"});
  } finally {
    signal?.removeEventListener("abort",onAbort);
    clearTimeout(deadline); clearTimeout(poll); stop();
  }
}

// Home shortcuts are derived from the same released, gated launch controls as
// the workshop. They never request a URL or accept one from the castle iframe.
export function isAvailableActivity(button) {
  return Boolean(button && !button.disabled &&
    !button.closest('[aria-disabled="true"],.is-captains-log-locked,[hidden]'));
}

export function homeActivityEntries(root) {
  const entries = new Map();
  for (const source of root.querySelectorAll("[data-activity-launch][data-home-activity]")) {
    if (!isAvailableActivity(source)) continue;
    const mode = launchModeFor({url:source.dataset.activityUrl,launchMode:source.dataset.activityMode});
    const url = activityUrl(source.dataset.activityUrl, location.href, mode);
    if (!url) continue;
    const title = source.dataset.activityTitle || "Website activity";
    const key = JSON.stringify([url, title, mode]);
    if (!entries.has(key)) entries.set(key, {key, title, source});
  }
  return [...entries.values()];
}

export function installHomeActivityDock({root, mount, launch}) {
  const dock = document.createElement("section");
  dock.className = "platform-home-activity-dock";
  dock.setAttribute("aria-label", "Website activities");
  const label = document.createElement("strong");
  label.textContent = "Website Activities";
  const list = document.createElement("div");
  list.className = "platform-home-activity-list";
  dock.append(label, list);
  mount.append(dock);
  const controller = new AbortController();
  let signature;
  function refresh() {
    const entries = homeActivityEntries(root);
    const next = JSON.stringify(entries.map(({key}) => key));
    if (signature === next) return;
    signature = next;
    if (!entries.length) {
      const empty = document.createElement("span");
      empty.textContent = "No website activities available right now.";
      list.replaceChildren(empty);
      return;
    }
    list.replaceChildren(...entries.map(({key, title}) => {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = "▶ " + title;
      button.title = title;
      button.addEventListener("click", () => {
        // Resolve against the current DOM, never a stale assignment after polling.
        const latest = homeActivityEntries(root).find(entry => entry.key === key);
        if (latest) launch(latest.source, button);
        else refresh();
      }, {signal:controller.signal});
      return button;
    }));
  }
  const observer = new MutationObserver(refresh);
  observer.observe(root, {subtree:true, childList:true, attributes:true,
    attributeFilter:["hidden","disabled","aria-disabled","class","data-activity-url","data-activity-title","data-activity-mode","data-home-activity"]});
  refresh();
  return {
    show(visible) { dock.hidden = !visible; },
    refresh,
    dispose() { observer.disconnect(); controller.abort(); dock.remove(); },
  };
}

export function installActivityPlayer({ root, getContext, onEvidence, onHelp, getTimer, canCaptureEvidence, onScreenshot, takeScreenshot = captureActivityScreenshot, mount = document.body, practice = false }) {
  let current = null, frame = null, timer = null, trigger = null, captureAbort = null;
  const dialog = document.createElement("dialog");
  dialog.className = "platform-activity-player";
  const titleId = practice ? "practice-activity-player-title" : "activity-player-title";
  dialog.setAttribute("aria-labelledby", titleId);
  dialog.innerHTML = `<header class="activity-player-bar"><button type="button" data-player-back>← Back to activities</button><div class="activity-player-heading"><small data-player-kind>THINKamigBOB · Activity Player</small><h2 id="${titleId}"></h2></div><output data-player-timer hidden></output><button type="button" data-player-tools hidden>⚙ Float BOB</button><button type="button" data-player-help>Help</button><button type="button" data-player-evidence>Evidence Vault</button><button type="button" data-player-expand aria-pressed="false">Expand</button><button type="button" class="activity-capture-button" data-player-capture>📷 Capture Evidence</button><button type="button" data-player-close>Finish Activity</button></header><div class="activity-player-info"><p role="status" data-player-status></p><button type="button" data-player-issue>Not loading?</button></div><div class="activity-player-frame" data-player-frame></div><section class="activity-window-return" data-player-window hidden><p data-player-window-message></p><div class="platform-actions"><button class="platform-button platform-button-primary" type="button" data-player-reopen>Open Activity Window</button><a class="platform-button platform-button-secondary" data-player-fallback target="_blank" rel="noopener noreferrer">Open New Browser Tab</a></div><p class="activity-window-origin" data-player-origin></p><p data-player-window-practice hidden>Practice preview: this outside website uses this browser’s normal website account and settings.</p></section>`;
  const resume = document.createElement("button");
  resume.type = "button"; resume.className = "platform-activity-resume"; resume.hidden = true;
  mount.append(dialog, resume);
  const controller = new AbortController();
  const el = name => dialog.querySelector(`[data-player-${name}]`);
  let closeTools, opening, cardHelpClose, cardHelpDialog, cardHelpValid, helpOwner;
  const drafts=new Map();
  function draftFor(card,context){
    if(helpOwner!==context.key){drafts.clear();helpOwner=context.key;}
    if(!card?.dataset.helpId)return undefined;
    const key=card.dataset.helpId;
    if(!drafts.has(key))drafts.set(key,{kind:"step",text:"",attempts:[],chosen:null,urgent:false});
    return drafts.get(key);
  }
  function cardResources(card){
    try{return JSON.parse(card?.dataset.helpResources||"[]").flatMap(r=>{
      const safe=activityUrl(r.url,location.href,"external");
      return safe&&typeof r.title==="string"?[{title:r.title,url:safe}]:[];
    });}catch{return [];}
  }
  function showCardHelp(button){
    const context=getContext(),card=button.closest(".iw-card");
    if(practice||context?.role!=="student"||!root.querySelector("student-bob-studio")||!card||
      !isAvailableActivity(button)||button.closest("[inert], [aria-disabled=true]"))return;
    if(cardHelpClose)cardHelpClose();
    const active={key:context.key,title:card.dataset.planTitle||card.querySelector("h4")?.textContent||"Activity",
      directions:card.dataset.helpDirections||"",helpResources:cardResources(card),helpDraft:draftFor(card,context)};
    const modal=document.createElement("dialog");cardHelpDialog=modal;
    modal.setAttribute("aria-label","Bob’s Ask 3 Before Me");
    modal.style.cssText="width:min(94vw,510px);border:2px solid #b88744;border-radius:14px;background:#fff6df;padding:10px;max-height:87vh";
    const close=document.createElement("button"),host=document.createElement("div");
    close.type="button";close.textContent="← Return to activity";
    close.style.cssText="padding:9px;background:#13756c;color:white;border:0;border-radius:8px;font-weight:700;margin-bottom:8px";
    modal.append(close,host);document.body.append(modal);modal.showModal();
    const valid=()=>getContext()?.key===active.key&&card.isConnected&&isAvailableActivity(button)&&!button.closest("[inert], [aria-disabled=true]")&&modal.open;
    cardHelpValid=valid;
    cardHelpClose=bobToolbox({host,root,active,valid,timer:()=>"",capture:()=>{},stage:()=>false,navigate:()=>{},
      returnActivity:()=>modal.close(),onClose:()=>{if(modal.open)modal.close();modal.remove();if(cardHelpDialog===modal){cardHelpClose=null;cardHelpDialog=null;cardHelpValid=null;}},helpOnly:true});
    close.onclick=()=>modal.close();modal.onclose=()=>{if(cardHelpDialog===modal)cardHelpClose?.();};
  }
  function resetTools(){
    opening=null;
    closeTools?.();
    el("tools").disabled=false;
    el("tools").textContent="⚙ Float BOB";
  }
  async function openTools(showHelp=false){
    if(closeTools){if(showHelp)closeTools.openHelp();else resetTools();return;}
    validate();
    const active=current;
    if(!active||active.preview||opening)return;
    opening=active;
    el("tools").disabled=true;
    let pip;
    try { if(!showHelp)pip=await window.documentPictureInPicture.requestWindow({width:355,height:130}); }
    catch { /* The inline version works when floating windows are unavailable. */ }
    if(opening!==active||current!==active||!dialog.open){pip?.close();return;}
    opening=null;
    el("tools").disabled=false;
    const host=document.createElement("div");
    if(pip){
      pip.document.title="BOB toolbox";
      pip.document.body.style.cssText="margin:0;background:#12354e";
      pip.document.body.append(host);
      el("status").textContent=active.mode==="embedded"?"BOB is ready.":"BOB is ready. Open your activity below or switch to its tab.";
    }else{
      host.style.cssText="position:absolute;right:8px;top:70px;width:min(355px,95%);max-height:70%;overflow:auto;z-index:10";
      dialog.append(host);
      el("status").textContent="BOB stays here on this device. Return to this tab for your tools.";
    }
    el("tools").textContent="Close toolbox";
    const valid=()=>{validate();return current===active&&dialog.open;};
    closeTools=bobToolbox({host,root,active,valid,timer:()=>el("timer").textContent,
      capture:options=>{
        if(!captureAllowed(active))throw Error("vault");
        return takeScreenshot({...options,title:active.title,mode:"toolbox"});
      },
      stage:file=>{
        if(!captureAllowed(active))return false;
        window.focus();
        reviewScreenshot(file,active);
        return !dialog.open;
      },
      navigate:id=>{
        const link=root.querySelector('.platform-student-quest-map [data-mission-stop="'+id+'"]');
        if(!link||link.dataset.promptLocked==="true"||link.getAttribute("aria-disabled")==="true"){
          (pip||window).alert("This tool is not available yet. Check your class plan.");return;
        }
        window.focus();back();
        if(root.dispatchEvent(new CustomEvent("bob-toolbox-open",{cancelable:true,detail:id})))link.click();
      },
      returnActivity:()=>{
        if(current!==active)return;
        window.focus();
        if(active.mode==="window"&&active.windowStarted)returnToWindow();
        else if(active.mode==="external")el("status").textContent="Return to your open activity tab. Your help progress is saved while this activity is open.";
        else frame?.focus();
      },
      onClose:()=>{closeTools=null;el("tools").textContent="⚙ Float BOB";}
    });
    if(showHelp)closeTools.openHelp();
  }
  el("tools").onclick=()=>openTools();
  let reward=null;
  function setThinkery(token,deadline){reward={token,deadline}}
  function endThinkery(token){
    if(reward?.token===token)reward=null;
    if(!token||current?.ticket!==token)return false;
    const visible=dialog.open;
    finish();
    return visible;
  }
  const updateTimer = () => {
    if(current?.ticket&&current.ticket===reward?.token){
      const seconds=Math.max(0,Math.ceil((reward.deadline-Date.now())/1000));
      el("timer").hidden=false;
      el("timer").textContent="Thinkery Time · "+Math.floor(seconds/60)+":"+String(seconds%60).padStart(2,"0");
      return;
    }
    const value = !current?.preview && getTimer?.();
    el("timer").hidden = !value; el("timer").textContent = value ? `Class timer: ${value}` : "";
  };
  function cancelCapture() {
    resetTools();
    captureAbort?.abort();
    captureAbort = null;
    el("capture").disabled = false;
  }
  function finish() {
    cancelCapture();
    current = null; frame?.remove(); frame = null;
    clearInterval(timer); timer = null; resume.hidden = true;
    if (dialog.open) dialog.close();
    if (trigger?.isConnected && !trigger.closest("[inert]")) trigger.focus({preventScroll:true});
    trigger = null;
  }
  function back() {
    if (!current) return;
    cancelCapture();
    if (current.preview) { finish(); return; }
    dialog.close(); resume.hidden = false;
    resume.textContent = `Resume: ${current.title}`;
    if (trigger?.isConnected) trigger.focus({preventScroll:true});
  }
  function open(resource, preview, button) {
    const mode = launchModeFor(resource);
    const url = activityUrl(resource.url, location.href, mode);
    if (!url) { window.alert("Use a valid HTTPS activity address, or choose Browser Tab for an approved HTTP website."); return; }
    const context = getContext();
    if (!context || (preview ? context.role !== "teacher" : context.role !== "student")) return;
    const ticket=button?.dataset?.thinkeryTicket;
    if(ticket&&(ticket!==reward?.token||Date.now()>=reward.deadline||mode!=="embedded"))return;
    if (current?.ticket===ticket && current?.url === url && current.preview === preview && current.key === context.key && current.mode === mode) {
      trigger = button; resume.hidden = true; if (!dialog.open) dialog.showModal();
      if (mode === "window" && current.windowStarted) returnToWindow();
      return;
    }
    if (current && ["embedded","window"].includes(current.mode) && !window.confirm("End the current activity and open a different one? Unsaved website work may be lost.")) return;
    finish();
    trigger = button;
    el("tools").hidden=preview;
    const card=(resource.source||button)?.closest(".iw-card");
    const directions=card?.dataset.helpDirections??(card?.querySelector(".iw-body details p")||card?.querySelector(".iw-body p"))?.textContent;
    const helpResources=cardResources(card);
    current = {ticket, directions, helpResources, helpDraft:draftFor(card,context), url, title: resource.title || "Website activity", key: context.key, preview, mode};
    dialog.querySelector("h2").textContent = current.title;
    el("kind").textContent = preview ? "Teacher preview · no student information" : practice ? "Practice student · no student information" : "THINKamigBOB · Activity Player";
    el("back").textContent = preview ? "← Back to setup" : "← Back to activities";
    el("help").hidden = preview; el("evidence").hidden = preview;
    el("expand").hidden = mode !== "embedded";
    el("issue").hidden = mode !== "embedded";
    el("window").hidden = mode === "embedded";
    el("frame").hidden = mode !== "embedded";
    el("close").textContent = "Finish Activity";
    el("capture").hidden = !onScreenshot;
    dialog.classList.toggle("is-window-launcher", mode === "window");
    dialog.classList.toggle("is-tab-launcher", mode === "external");
    if (mode !== "embedded") {
      el("kind").textContent = mode === "window" ? "THINKamigBOB · Activity Window" : "THINKamigBOB · Browser Tab";
      el("status").textContent = "Outside website · " + new URL(url).hostname;
      el("origin").textContent = new URL(url).origin;
      el("window-message").textContent = mode === "window"
        ? "Before closing the outside window, capture your work here. If the window covers these controls, resize or move it. You can also take a Chromebook screenshot, click this toolbar, and press Ctrl+V."
        : "Return here before closing the activity if you want to capture your work.";
      el("fallback").setAttribute("href", url);
      el("fallback").hidden = false;
      el("window-practice").hidden = !(preview || practice);
      el("reopen").hidden = mode !== "window";
      updateTimer(); timer = setInterval(updateTimer, 1000);
      resume.hidden = true;
      dialog.showModal();
      // Open synchronously from the user click and retain the handle in
      // this activity/session only.
      if(!preview&&!practice){
        el("reopen").textContent="Open Activity Window";
        el("window-message").textContent="Choose Float BOB first to keep your tools with you. Then open your activity below. Keep this tab open.";
        return;
      }
      if (mode === "window") startWindow();
      else window.open(url, "_blank", "noopener,noreferrer");
      return;
    }
    el("status").textContent = preview ? "Try playing the activity here. Some sites block embedding; the preview cannot guarantee compatibility." : "Capture your work before finishing, or return to your activities.";
    frame = document.createElement("iframe");
    frame.title = current.title;
    // The practice student must not inherit an existing student's app storage.
    // Chromium's credentialless frame uses an ephemeral storage context.
    if (practice && "credentialless" in frame) frame.credentialless = true;
    frame.setAttribute("sandbox", practice && !("credentialless" in frame) ? "allow-scripts allow-forms" : activitySandbox(url, location.href));
    frame.referrerPolicy = "no-referrer";
    frame.setAttribute("allow", "fullscreen; camera 'none'; microphone 'none'; geolocation 'none'; payment 'none'; display-capture 'none'");
    frame.src = url;
    el("frame").replaceChildren(frame);
    updateTimer(); timer = setInterval(updateTimer, 1000);
    resume.hidden = true; dialog.showModal(); el("back").focus();
  }
  function startWindow() {
    if (current?.mode !== "window") return;
    current.popup = requestActivityWindow(current.url);
    current.windowStarted = !!current.popup;
    el("reopen").textContent = current.windowStarted ? "Return to Activity Window" : "Open Activity Window";
    el("fallback").hidden = current.windowStarted;
    if (!current.windowStarted) el("status").textContent = "Chrome may have blocked the activity window. Allow pop-ups for THINKamigBOB, then choose Open Activity Window.";
  }
  function returnToWindow() {
    if (current?.mode !== "window") return;
    validate();
    if (current?.mode !== "window") return;
    if (!current.windowStarted) { startWindow(); return; }
    if (focusActivityWindow(current.popup)) {
      el("status").textContent = "Your existing activity window is still open. If Chrome did not bring it forward, use the window switcher.";
    } else {
      // Certain sites use Cross-Origin-Opener-Policy, which severs the
      // handle even while the original window is open. Never start a new
      // copy just because focus/closed cannot be checked.
      el("status").textContent = "Use Chrome’s window switcher to return to your original activity. If you already closed it, finish this activity and start it again.";
    }
  }
  function captureAllowed(active) {
    if (!active || active.preview || !onScreenshot) {
      el("status").textContent = "Use Preview Student View to practice saving evidence.";
      return false;
    }
    validate();
    if (current !== active) return false;
    if (!canCaptureEvidence?.()) {
      el("status").textContent = "Open Evidence Vault to finish unsaved work or complete the required Looksee first.";
      return false;
    }
    return true;
  }
  function reviewScreenshot(file, active) {
    if (!captureAllowed(active)) return;
    if (!onScreenshot(file)) {
      el("status").textContent = "Couldn’t prepare evidence. Open Evidence Vault or ask your teacher.";
      return;
    }
    // Preserve the embedded frame or the existing outside window for
    // Resume after evidence review. Students close outside windows separately.
    back();
    onEvidence?.();
  }
  async function captureEvidence() {
    const active = current;
    if (captureAbort || !captureAllowed(active)) return;
    const operation = new AbortController();
    captureAbort = operation;
    el("capture").disabled = true;
    el("status").textContent = active.mode === "embedded"
      ? "Choose this activity’s Chrome tab. Only the selected tab will be captured."
      : "Choose the activity window or tab, not your entire screen.";
    try {
      const file = await takeScreenshot({mode:active.mode,title:active.title,signal:operation.signal});
      if (current !== active || operation.signal.aborted) return;
      reviewScreenshot(file,active);
    } catch {
      if (current !== active || operation.signal.aborted) return;
      el("status").textContent = "No screenshot taken. Try again, or use the Chromebook screenshot key, click this toolbar, and press Ctrl+V.";
    } finally {
      if (captureAbort === operation) { captureAbort = null; el("capture").disabled = false; }
    }
  }
  el("capture").onclick = captureEvidence;
  dialog.addEventListener("paste", event => {
    const image = [...(event.clipboardData?.files || [])].find(file=>file.type.startsWith("image/")) ||
      [...(event.clipboardData?.items || [])].find(item=>item.kind === "file" && item.type.startsWith("image/"))?.getAsFile();
    if (!image || !current || captureAbort || !onScreenshot) return;
    event.preventDefault();
    event.stopPropagation();
    reviewScreenshot(image,current);
  }, {signal:controller.signal});
  el("back").onclick = back;
  el("close").onclick = () => {
    if (!current) return;
    if (current.preview || window.confirm(current.mode === "embedded" ? "Finish activity? Save any evidence you need before leaving." : "Finish in THINKamigBOB? Capture evidence first if needed, then close the outside window.")) finish();
  };
  el("reopen").onclick = returnToWindow;
  el("fallback").onclick = event => {
    validate();
    if (!current || current.mode === "embedded") event.preventDefault();
  };
  el("expand").onclick = () => {
    const expanded = dialog.classList.toggle("is-expanded");
    el("expand").setAttribute("aria-pressed", String(expanded));
    el("expand").textContent = expanded ? "Restore" : "Expand";
  };
  el("evidence").onclick = () => { back(); onEvidence?.(); };
  el("help").onclick = () => { if(practice){back();onHelp?.();}else void openTools(true); };
  el("issue").onclick = () => {
    el("status").textContent = current?.preview ?
      "If the website is blank, blocked, or requires sign-in, choose Activity Window or Browser Tab when assigning it, or select another activity." :
      "This website may not allow embedded play. Ask your teacher to change the activity. You can return to your activities without opening a new tab.";
  };
  dialog.addEventListener("cancel", e => { e.preventDefault(); back(); });
  resume.onclick = () => {
    validate();
    if (current && !dialog.open) {
      resume.hidden = true; dialog.showModal();
      if (current.mode === "window") returnToWindow();
    }
  };
  root.addEventListener("click", event => {
    const helpButton=event.target.closest("[data-card-help]");
    if(helpButton?.hasAttribute("data-card-help")){event.preventDefault();event.stopPropagation();showCardHelp(helpButton);return;}
    const button = event.target.closest("[data-activity-launch],[data-activity-preview]");
    if (!button || button.disabled) return;
    const preview = button.hasAttribute("data-activity-preview");
    if (!preview && !isAvailableActivity(button)) { event.preventDefault(); return; }
    if (!preview && button.dataset.activityMode === "external" && button.tagName === "A") {
      const context = getContext();
      if (context?.role !== "student") event.preventDefault();
      if (practice || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    }
    event.preventDefault(); event.stopPropagation();
    if (preview) {
      const fields = button.closest(".platform-direction-resource-row") || button.closest("form");
      open({url: button.dataset.activityUrl || fields?.querySelector('[name="resourceUrl"],[name="url"]')?.value, title: button.dataset.activityTitle || fields?.querySelector('[name="resourceTitle"],[name="title"]')?.value, launchMode: button.dataset.activityMode || fields?.querySelector('[name="resourceLaunchMode"],[name="launchMode"]')?.value}, true, button);
    } else open({url: button.dataset.activityUrl, title: button.dataset.activityTitle, launchMode:button.dataset.activityMode}, false, button);
  }, {capture:true, signal:controller.signal});
  const validate = () => {
    if(helpOwner&&getContext()?.key!==helpOwner){drafts.clear();helpOwner=null;cardHelpClose?.();}
    if(cardHelpDialog&&!cardHelpValid?.())cardHelpClose?.();
    if (!current) return;
    const active = current;
    const context = getContext();
    if (current !== active) return;
    // Logout, switching students, withdrawn assignments, and visibility gates
    // must not leave behind a playable iframe or a new-launch control.
    // Independent outside windows remain under the user's browser control.
    if (context?.key !== current.key || context?.role !== (current.preview ? "teacher" : "student") ||
        (!current.preview && !Array.from(root.querySelectorAll("[data-activity-launch]")).some(button =>
          button.dataset.activityUrl === current.url && launchModeFor({url:button.dataset.activityUrl,launchMode:button.dataset.activityMode}) === current.mode && isAvailableActivity(button)))) finish();
  };
  const observer = new MutationObserver(validate);
  observer.observe(root, {subtree:true,childList:true,attributes:true,attributeFilter:["aria-disabled","class","hidden","disabled","data-activity-url","data-activity-mode"]});
  window.addEventListener("hashchange", validate, {signal:controller.signal});
  window.addEventListener("pagehide", cancelCapture, {signal:controller.signal});
  function dispose() {
    finish(); cardHelpClose?.();drafts.clear();observer.disconnect(); controller.abort();
    dialog.remove(); resume.remove();
  }
  // Home controls live outside the (often inert) student dashboard, but
  // authorization comes exclusively from its actual assigned launch button.
  function launchAssigned(source, homeButton) {
    if (!root.contains(source) || !source.matches("[data-activity-launch][data-home-activity]") ||
        !isAvailableActivity(source)) return;
    open({source,url:source.dataset.activityUrl,title:source.dataset.activityTitle,launchMode:source.dataset.activityMode}, false, homeButton);
  }
  return {finish, validate, dispose, launchAssigned, setThinkery, endThinkery};
}
