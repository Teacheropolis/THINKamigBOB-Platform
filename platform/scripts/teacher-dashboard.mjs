// Static navigation icons from the approved first-login dashboard design.
const dashboardIcons = Object.freeze({
  students: `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="4" width="16" height="12" rx="2"/><path d="M4 16 2 19q0 1 2 1h16q2 0 2-1l-2-3M10 18h4"/></svg>`,
  share: `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="3" width="20" height="14" rx="2"/><path d="M12 17v4m-5 0h10M10 7l5 3-5 3z" fill="currentColor"/></svg>`,
  data: `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3v18h18"/><path stroke-width="3.3" d="M8 16v-5m5 5V5m5 11V8"/></svg>`,
  spark: `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2 4 14h7l-1 8 10-13h-7z" fill="#ffbf26"/></svg>`,
  think: `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m10 2-.6 2.5-2 .9L5 4.1 2.5 8l1.9 1.9v4.2L2.5 16 5 20l2.4-1.4 2 .9L10 22h4l.6-2.5 2-.9L19 20l2.5-4-1.9-1.9V9.9L21.5 8 19 4.1l-2.4 1.3-2-.9L14 2z"/><circle cx="12" cy="12" r="3.6"/></svg>`,
  vault: `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h3l2-3h6l2 3h3q2 0 2 2v9q0 2-2 2H4q-2 0-2-2V9q0-2 2-2z"/><circle cx="12" cy="13" r="4"/><path d="M18.5 10h.1"/></svg>`,
  look: `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="10.3" cy="10.3" r="7.3"/><path d="m16 16 5 5M7 10q0-3 3-3"/></svg>`
});
function dashboardButton(key, label) {
  const button = document.createElement("button");
  button.type = "button";
  // Icon markup is a fixed constant above; labels remain text.
  button.innerHTML = dashboardIcons[key];
  const text = document.createElement("span");
  text.textContent = label;
  button.append(text);
  return button;
}
// Keep the current workspace through class saves, but start each new class on Students.
let currentDashboard;
export function mountDashboard(root, teacherId, classId, selectWork, target) {
  const bar = root.querySelector("[data-my-tools]");
  if (!bar || !classId) return;
  const find = selector => root.querySelector(selector);
  const areas = [
    ["students", "Student Platform", "Choose what students can see and do in Bobiscool."],
    ["share", "Class Display", "Present to the class or send materials to student screens."],
    ["data", "Teacher Data", "Review evidence, reflections and assignments here. Keep this tab off the projector."]
  ];
  const panels = {
    students: ["#teacher-classroom-tool-choices", "#teacher-mission-workshop", "#teacher-mission-captains-log"],
    share: ["#teacher-display-choices", "#teacher-timer-card", "#teacher-todays-resources", "[data-message-board-quick-panel]"],
    data: ["#teacher-mission-data"]
  };
  const extras = [".platform-workshop-start-settings", '[data-lesson-builder="research"]', '[data-lesson-builder="backup"]'];
  const controls = {
    students: [["Allowed websites", "[data-website-access-manager]"], ["WhirliBOBs", extras[0]], ["Approved research", extras[1]], ["Backup activity", extras[2]]],
    share: [["Open classroom display", "open-classroom-presentation-window"], ["Class message", "open-message-board-quick"], ["Whiteboard", "open-whiteboard"], ["Timer settings", "#teacher-timer-card"], ["Share resources", "#teacher-todays-resources"]],
    data: []
  };
  const key = JSON.stringify([teacherId, classId]);
  if (currentDashboard?.key !== key) currentDashboard = { key, area: "students" };
  const nav = bar.querySelector("[data-areas]");
  const actions = bar.querySelector("[data-shortcuts]");
  const jumps = bar.querySelector("[data-dashboard-jumps]");
  const layout = bar.closest(".platform-teacher-mission-layout");
  const overview = bar.closest(".platform-teacher-overview");
  // Reuse the original forms and delegated events, including unsaved edits.
  for (const selector of ["#teacher-timer-card", "#teacher-todays-resources"]) {
    const panel = find(selector);
    if (panel) overview.after(panel);
  }
  const reveal = selector => {
    for (const other of [...extras, "#teacher-mission-captains-log", "#teacher-timer-card", "#teacher-todays-resources"]) {
      if (other !== selector && find(other)) find(other).hidden = true;
    }
    const panel = find(selector);
    if (!panel) return;
    panel.hidden = false;
    if (panel instanceof HTMLDetailsElement) panel.open = true;
    panel.tabIndex = -1;
    panel.focus({preventScroll:true});
    panel.scrollIntoView({block:"start"});
  };
  function jumpTo(key) {
    if (key === "spark") {
      find('#teacher-mission-briefing [data-action="open-class-readiness"]')?.click();
    } else if (key === "think") {
      const core = find('#quick-assign .tb-tabs [data-tb-go="core"]');
      if (core) core.click();
      else reveal("#teacher-mission-workshop");
    } else if (key === "vault") {
      show("data", "teacher-mission-data");
      reveal("#teacher-mission-data");
    } else if (key === "look") {
      reveal("#teacher-mission-captains-log");
    }
  }
  for (const [key, label, targetId] of [
    ["spark", "Today’s Spark", "teacher-mission-briefing"],
    ["think", "The Thinkery", "quick-assign"],
    ["vault", "Evidence Vault", "teacher-mission-data"],
    ["look", "Looksee", "teacher-mission-captains-log"]
  ]) {
    if (key === "spark" && !find('#quick-assign [data-tb-go="spark"]')) continue;
    const button = dashboardButton(key, label);
    button.dataset.jump = key;
    button.setAttribute("aria-controls", targetId);
    button.onclick = () => jumpTo(key);
    jumps.append(button);
  }
  function show(area, destination = "") {
    currentDashboard.area = area;
    layout.dataset.dashboardArea = area;
    jumps.hidden = area !== "students";
    for (const button of nav.children) button.setAttribute("aria-pressed", String(button.dataset.area === area));
    bar.querySelector("[data-hint]").textContent = areas.find(([id]) => id === area)[2];
    actions.replaceChildren();
    for (const [label, action] of controls[area]) {
      if (action === extras[2] && !find(action)) continue;
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = label;
      if (action === extras[0]) button.onclick = () => {
        const lane = find('#quick-assign .tb-tabs [data-tb-go="extra"]:not([hidden])');
        if (lane) lane.click(); else reveal(action);
      };
      else if (/^[.#\[]/.test(action)) button.onclick = () => reveal(action);
      else button.dataset.action = action;
      actions.append(button);
    }
    for (const [id, selectors] of Object.entries(panels)) {
      selectors.forEach((selector, index) => {
        const panel = find(selector);
        if (panel) panel.hidden = id !== area || (index > 0 && selector !== "#teacher-mission-workshop" && selector !== "#" + destination);
      });
    }
    extras.forEach(selector => { if (find(selector)) find(selector).hidden = true; });
    find("#teacher-live-lesson-dashboard").hidden = area === "data";
    if (area === "data") selectWork(destination === "teacher-google-assignments" ? "google" : "evidence");
  }
  for (const [id, title] of areas) {
    const button = dashboardButton(id, title);
    button.dataset.area = id;
    button.setAttribute("aria-controls", panels[id].filter(x => x.startsWith("#")).map(x => x.slice(1)).join(" "));
    button.onclick = () => { if (currentDashboard.area !== id) show(id); };
    nav.append(button);
  }
  const routes = { "teacher-mission-data":"data", "teacher-google-assignments":"data",
    "teacher-live-lesson-dashboard":"share", "teacher-todays-resources":"share", "teacher-timer-card":"share" };
  show(target ? routes[target] || "students" : currentDashboard.area, target);
  layout.addEventListener("click", event => {
    const button = event.target.closest("button");
    if (button?.dataset.action === "current-plan-open-resources") show("share", "teacher-todays-resources");
    if (button?.hasAttribute("data-jump-to-data")) show("data");
    if (button?.dataset.action === "open-message-board-quick" && currentDashboard.area !== "share") show("share");
  });
}
