/** Teacher-assigned websites only; never inject identity or proxy outside sites. */
export function launchModeFor(resource = {}) {
  if (resource.launchMode === "external" || resource.launchMode === "embedded") return resource.launchMode;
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

export function activityLaunchMarkup(resource, label, { className = "platform-button platform-button-secondary", html = null } = {}) {
  const mode = launchModeFor(resource);
  const url = activityUrl(resource.url, window.location.href, mode);
  const content = html ?? esc(label);
  if (!url) return '<span class="platform-activity-unavailable">This link is unavailable. Ask your teacher.</span>';
  if (mode === "external") return `<a class="${esc(className)}" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${content}</a>`;
  return `<button type="button" class="${esc(className)}" data-activity-launch data-activity-url="${esc(url)}" data-activity-title="${esc(resource.title || label)}">${content}</button>`;
}

export function launchModeOptions(resource = {}) {
  const mode = launchModeFor(resource);
  return `<option value="embedded"${mode === "embedded" ? " selected" : ""}>Play inside THINKamigBOB</option><option value="external"${mode === "external" ? " selected" : ""}>Open in a separate tab</option>`;
}

export function installActivityPlayer({ root, getContext, onEvidence, onHelp, getTimer, mount = document.body, practice = false }) {
  let current = null, frame = null, timer = null, trigger = null;
  const dialog = document.createElement("dialog");
  dialog.className = "platform-activity-player";
  const titleId = practice ? "practice-activity-player-title" : "activity-player-title";
  dialog.setAttribute("aria-labelledby", titleId);
  dialog.innerHTML = `<header class="activity-player-bar"><button type="button" data-player-back>← Back to activities</button><div class="activity-player-heading"><small data-player-kind>THINKamigBOB · Activity Player</small><h2 id="${titleId}"></h2></div><output data-player-timer hidden></output><button type="button" data-player-help>Help</button><button type="button" data-player-evidence>Evidence Vault</button><button type="button" data-player-expand aria-pressed="false">Expand</button><button type="button" data-player-close>End activity</button></header><div class="activity-player-info"><p role="status" data-player-status></p><button type="button" data-player-issue>Not loading?</button></div><div class="activity-player-frame" data-player-frame></div>`;
  const resume = document.createElement("button");
  resume.type = "button"; resume.className = "platform-activity-resume"; resume.hidden = true;
  mount.append(dialog, resume);
  const controller = new AbortController();
  const el = name => dialog.querySelector(`[data-player-${name}]`);
  const updateTimer = () => {
    const value = !current?.preview && getTimer?.();
    el("timer").hidden = !value; el("timer").textContent = value ? `Class timer: ${value}` : "";
  };
  function finish() {
    current = null; frame?.remove(); frame = null;
    clearInterval(timer); timer = null; resume.hidden = true;
    if (dialog.open) dialog.close();
    if (trigger?.isConnected && !trigger.closest("[inert]")) trigger.focus({preventScroll:true});
    trigger = null;
  }
  function back() {
    if (!current) return;
    if (current.preview) { finish(); return; }
    dialog.close(); resume.hidden = false;
    resume.textContent = `Resume: ${current.title}`;
    if (trigger?.isConnected) trigger.focus({preventScroll:true});
  }
  function open(resource, preview, button) {
    const url = activityUrl(resource.url, location.href);
    if (!url) { window.alert("Use an HTTPS activity address that supports embedding."); return; }
    const context = getContext();
    if (!context || (preview ? context.role !== "teacher" : context.role !== "student")) return;
    if (current?.url === url && current.preview === preview && current.key === context.key) {
      trigger = button; resume.hidden = true; dialog.showModal(); return;
    }
    if (current && !window.confirm("End the current activity and open a different one? Unsaved website work may be lost.")) return;
    finish();
    trigger = button;
    current = {url, title: resource.title || "Website activity", key: context.key, preview};
    dialog.querySelector("h2").textContent = current.title;
    el("kind").textContent = preview ? "Teacher preview · no student information" : practice ? "Practice student · no student information" : "THINKamigBOB · Activity Player";
    el("back").textContent = preview ? "← Back to setup" : "← Back to activities";
    el("help").hidden = preview; el("evidence").hidden = preview;
    el("status").textContent = preview ? "Try playing the activity here. Some sites block embedding; the preview cannot guarantee compatibility." : "Your activity stays here. Return to your dashboard whenever you need.";
    frame = document.createElement("iframe");
    frame.title = current.title;
    // The practice student must not inherit an existing student's app storage.
    // Chromium's credentialless frame uses an ephemeral storage context.
    if (practice && "credentialless" in frame) frame.credentialless = true;
    frame.setAttribute("sandbox", practice && !("credentialless" in frame) ? "allow-scripts allow-forms" : activitySandbox(url, location.href));
    frame.referrerPolicy = "no-referrer";
    frame.setAttribute("allow", "fullscreen; camera 'none'; microphone 'none'; geolocation 'none'; payment 'none'");
    frame.src = url;
    el("frame").replaceChildren(frame);
    updateTimer(); timer = setInterval(updateTimer, 1000);
    resume.hidden = true; dialog.showModal(); el("back").focus();
  }
  el("back").onclick = back;
  el("close").onclick = () => { if (current?.preview || window.confirm("End activity? Unsaved website work may be lost.")) finish(); };
  el("expand").onclick = () => {
    const expanded = dialog.classList.toggle("is-expanded");
    el("expand").setAttribute("aria-pressed", String(expanded));
    el("expand").textContent = expanded ? "Restore" : "Expand";
  };
  el("evidence").onclick = () => { back(); onEvidence?.(); };
  el("help").onclick = () => { back(); onHelp?.(); };
  el("issue").onclick = () => {
    el("status").textContent = current?.preview ?
      "If the website is blank, blocked, or requires sign-in, choose Open in a separate tab when assigning it, or select another activity." :
      "This website may not allow embedded play. Ask your teacher to change the activity. You can return to your activities without opening a new tab.";
  };
  dialog.addEventListener("cancel", e => { e.preventDefault(); back(); });
  resume.onclick = () => { if (current && !dialog.open) { resume.hidden = true; dialog.showModal(); } };
  root.addEventListener("click", event => {
    const button = event.target.closest("[data-activity-launch],[data-activity-preview]");
    if (!button || button.disabled) return;
    const preview = button.hasAttribute("data-activity-preview");
    if (!preview && button.closest('[aria-disabled="true"], .is-captains-log-locked, [hidden]')) return;
    event.preventDefault(); event.stopPropagation();
    if (preview) {
      const fields = button.closest(".platform-direction-resource-row") || button.closest("form");
      open({url: button.dataset.activityUrl || fields?.querySelector('[name="resourceUrl"],[name="url"]')?.value, title: button.dataset.activityTitle || fields?.querySelector('[name="resourceTitle"],[name="title"]')?.value}, true, button);
    } else open({url: button.dataset.activityUrl, title: button.dataset.activityTitle}, false, button);
  }, {capture:true, signal:controller.signal});
  const validate = () => {
    if (!current) return;
    const active = current;
    const context = getContext();
    if (current !== active) return;
    // Logout, switching students, withdrawn assignments, and visibility gates
    // must not leave behind a playable iframe.
    if (context?.key !== current.key || context?.role !== (current.preview ? "teacher" : "student") ||
        (!current.preview && !Array.from(root.querySelectorAll("[data-activity-launch]")).some(button =>
          button.dataset.activityUrl === current.url && !button.closest('[aria-disabled="true"],.is-captains-log-locked')))) finish();
  };
  const observer = new MutationObserver(validate);
  observer.observe(root, {subtree:true,childList:true,attributes:true,attributeFilter:["aria-disabled","class","hidden"]});
  window.addEventListener("hashchange", validate, {signal:controller.signal});
  function dispose() {
    finish(); observer.disconnect(); controller.abort();
    dialog.remove(); resume.remove();
  }
  return {finish, validate, dispose};
}
