// Dashboard preferences affect this teacher's view only. Student access stays separate.
const tools = [
  ["board", "Whiteboard", "Draw or assign a board", "open-whiteboard"],
  ["timer", "Timer", "Run a timed activity", "#teacher-timer-card"],
  ["memo", "Class message", "Write a message for the smartboard", "open-message-board-quick"],
  ["display", "Classroom display", "Present to the class", "open-classroom-presentation-window"],
  ["doNow", "Do Now", "Prepare a warm-up activity", "open-do-now-editor"],
  ["picker", "Name picker", "Choose a student", "open-name-picker-display"],
  ["voice", "Voice meter", "Monitor class volume", "open-voice-meter-display"],
  ["live", "Live lesson", "See the current plan and controls", "#teacher-live-lesson-dashboard"],
  ["work", "Student work", "Review evidence and assignments", "#teacher-mission-data"],
  ["google", "Google Assignments", "Share individual file links", "#teacher-google-assignments"],
  ["research", "Research", "Share approved websites", '[data-lesson-builder="research"]'],
  ["extras", "Extra activities", "Choose Side Paths and machines", ".platform-workshop-start-settings"],
  ["backup", "Backup assignment", "Plan independent work", '[data-lesson-builder="backup"]'],
  ["log", "Captain’s Log", "Plan weekly reflections", "#teacher-mission-captains-log"],
  ["resources", "Resources", "Share class links and activities", "#teacher-todays-resources"],
];

export function mountDashboard(root, teacherId, classId, showGoogle, offer) {
  const toolbar = root.querySelector("[data-my-tools]");
  if (!toolbar || !classId) return;
  const storageKey = id => JSON.stringify(["dashboard-tools-v1", teacherId, id]);
  const key = storageKey(classId);
  let prefs = {};
  try { prefs = JSON.parse(localStorage.getItem(key)) || {}; } catch {}
  const pins = new Set(prefs.pins);
  let before = new Set(pins);
  function offerPinChanges() {
    const added = [...pins].filter(id => !before.has(id));
    const removed = [...before].filter(id => !pins.has(id));
    before = new Set(pins);
    if (!added.length && !removed.length) return;
    const labels = available.filter(([id]) => added.includes(id) || removed.includes(id))
      .map(([id, name]) => (added.includes(id) ? "Add " : "Remove ") + name);
    offer(classId, labels.join(", "), target => {
      const other = JSON.parse(localStorage.getItem(storageKey(target))) || {};
      const next = new Set(other.pins);
      added.forEach(id => next.add(id));
      removed.forEach(id => next.delete(id));
      localStorage.setItem(storageKey(target), JSON.stringify({ ...other, pins: [...next] }));
      return true;
    }, { removal: removed.length > 0, note: "Only these dashboard shortcuts will change on this browser." });
  }
  const available = tools.filter(([, , , action]) => !/^[.#\[]/.test(action) || root.querySelector(action));
  const dialog = toolbar.querySelector("dialog");
  const list = dialog.querySelector("[data-options]");
  const shortcuts = toolbar.querySelector("[data-shortcuts]");
  const tip = toolbar.querySelector("[data-tip]");
  const suggestions = dialog.querySelector("[data-suggestions]");
  suggestions.checked = prefs.suggestions !== false;
  const save = () => {
    prefs.pins = [...pins];
    prefs.suggestions = suggestions.checked;
    try { localStorage.setItem(key, JSON.stringify(prefs)); }
    catch { toolbar.querySelector("[role=status]").textContent = "Changes will only last until this page reloads."; }
  };
  function draw() {
    shortcuts.replaceChildren();
    for (const [id, label, , action] of available) {
      if (!pins.has(id)) continue;
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = label;
      if (/^[.#\[]/.test(action)) {
        button.onclick = () => {
          const panel = root.querySelector(action);
          if (!panel) return;
          if (id === "google") showGoogle();
          if (id === "timer" || id === "resources") toolbar.closest(".platform-teacher-overview").after(panel);
          for (let el = panel; el && el !== root; el = el.parentElement) {
            el.hidden = false;
            if (el instanceof HTMLDetailsElement) el.open = true;
          }
          panel.tabIndex = -1;
          panel.focus({ preventScroll: true });
          panel.scrollIntoView({ block: "start" });
        };
      } else button.dataset.action = action;
      shortcuts.append(button);
    }
    for (const input of list.querySelectorAll("input")) input.checked = pins.has(input.value);
  }
  list.innerHTML = available.map(([id, label, help]) => `<label><input type="checkbox" value="${id}"><span><strong>${label}</strong><small>${help}</small></span></label>`).join("");
  function suggest(id, reason) {
    tip.replaceChildren();
    const tool = available.find(item => item[0] === id);
    if (!suggestions.checked || !tool || pins.has(id) || prefs.dismissed?.includes(id)) return;
    tip.innerHTML = '<span></span><button type="button"></button><button type="button" aria-label="Dismiss suggestion">×</button>';
    tip.firstChild.textContent = reason;
    tip.querySelector("button").textContent = "Add " + tool[1];
    tip.querySelector("button").onclick = () => { pins.add(id); save(); draw(); offerPinChanges(); tip.replaceChildren(); };
    tip.lastChild.onclick = () => { prefs.dismissed = [...(prefs.dismissed || []), id]; save(); tip.replaceChildren(); };
  }
  toolbar.querySelector("[data-add-tools]").onclick = () => dialog.showModal();
  dialog.querySelector("[data-done]").onclick = () => dialog.close();
  dialog.onclose = offerPinChanges;
  dialog.onchange = event => {
    const input = event.target;
    if (list.contains(input)) {
      if (input.checked) pins.add(input.value);
      else {
        pins.delete(input.value);
        const selector = available.find(item => item[0] === input.value)[3];
        if (/^[.#\[]/.test(selector)) root.querySelector(selector).hidden = true;
      }
    }
    tip.replaceChildren();
    save();
    draw();
  };
  draw();
  const layout = toolbar.closest(".platform-teacher-mission-layout");
  layout.addEventListener("click", event => {
    const action = event.target.closest("[data-action]")?.dataset.action;
    if (action === "add-lesson-step") suggest("board", "Want to model a step for students?");
    if (action === "open-class-readiness") suggest("timer", "Planning a timed activity?");
    if (action === "open-whiteboard") suggest("work", "Review completed boards from here.");
    if (action === "open-todays-student-preview") suggest("log", "Want students to reflect after class?");
  });
}
