// Keep the current workspace through class saves, but start each new class on Students.
let currentDashboard;
export function mountDashboard(root, teacherId, classId, selectWork, target) {
  const bar = root.querySelector("[data-my-tools]");
  if (!bar || !classId) return;
  const find = selector => root.querySelector(selector);
  const areas = [
    ["students", "Assign activities", "Set up today’s lesson or choose what students see."],
    ["share", "Class display", "Present to the class or send materials to student screens."],
    ["data", "Review student work", "Review evidence, reflections and assignments here. Keep this tab off the projector."]
  ];
  const panels = {
    students: ["#teacher-classroom-tool-choices", "#teacher-mission-workshop", "#teacher-mission-captains-log"],
    share: ["#teacher-display-choices", "#teacher-timer-card", "#teacher-todays-resources", "[data-message-board-quick-panel]"],
    data: ["#teacher-mission-data"]
  };
  const extras = [".platform-workshop-start-settings", '[data-lesson-builder="research"]', '[data-lesson-builder="backup"]'];
  const controls = {
    students: [["Tinkerings", extras[0]], ["Approved research", extras[1]], ["Backup activity", extras[2]]],
    share: [["Open classroom display", "open-classroom-presentation-window"], ["Class message", "open-message-board-quick"], ["Whiteboard", "open-whiteboard"], ["Timer settings", "#teacher-timer-card"], ["Share resources", "#teacher-todays-resources"]],
    data: []
  };
  const key = JSON.stringify([teacherId, classId]);
  if (currentDashboard?.key !== key) currentDashboard = { key, area: "students" };
  const toggle=bar.querySelector("[data-tools-toggle]");
  const menu=bar.querySelector("#teacher-tools-panel");
  function expand(open){
    menu.hidden=!open;
    toggle.setAttribute("aria-expanded",String(open));
  }
  toggle.onclick=()=>expand(menu.hidden);
  const nav = bar.querySelector("[data-areas]");
  const actions = bar.querySelector("[data-shortcuts]");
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
  function show(area, destination = "") {
    currentDashboard.area = area;
    expand(area!=="students");
    toggle.textContent=area==="students"?"Teacher tools":"Teacher tools · "+areas.find(([id])=>id===area)[1];
    layout.dataset.dashboardArea = area;
    for (const button of nav.children) button.setAttribute("aria-pressed", String(button.dataset.area === area));
    bar.querySelector("[data-hint]").textContent = areas.find(([id]) => id === area)[2];
    actions.replaceChildren();
    const lessons=bar.querySelector(".tb-next");
    if(lessons)lessons.hidden=area!=="students";
    for (const [label, action] of controls[area]) {
      if (action === extras[2] && !find(action)) continue;
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = label;
      if(action===extras[0])button.dataset.openEnrichment="";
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
    const button = document.createElement("button");
    button.type = "button";
    button.dataset.area = id;
    button.textContent = title;
    button.onclick = () => {
      if (currentDashboard.area !== id) show(id);
      if(id==="students"){
        expand(false);
        bar.querySelector(".tb-tabs [data-tb-go=core]")?.click();
      }
    };
    nav.append(button);
  }
  const routes = { "teacher-mission-data":"data", "teacher-google-assignments":"data",
    "teacher-live-lesson-dashboard":"share", "teacher-todays-resources":"share", "teacher-timer-card":"share" };
  show(target ? routes[target] || "students" : currentDashboard.area, target);
  layout.addEventListener("click", event => {
    const button = event.target.closest("button");
    if(button?.closest(".tb-next")&&button.dataset.tbGo!=="vault")expand(false);
    if (button?.dataset.action === "current-plan-open-resources") show("share", "teacher-todays-resources");
    if (button?.hasAttribute("data-jump-to-data")) show("data");
    if (button?.dataset.action === "open-message-board-quick" && currentDashboard.area !== "share") show("share");
  });
}
