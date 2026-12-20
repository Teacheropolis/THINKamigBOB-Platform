// Bobiscool navigation is a projection of the student's existing authorized
// dashboard. No second data store, credentials, or independent assignments.
const primaryStops = [
  ["mission-briefing", "Mission Briefing", "#current-goal-title"],
  ["inventors-workshop", "Inventor’s Workshop", "#student-todays-activities"],
  ["evidence-vault", "Evidence Vault", "#evidence-connections-title"],
  ["captains-log", "Captain’s Log", "#reflection-check-title"],
];
const castleTaskIds = new Set([...primaryStops.map(([id]) => id), "lookbook", "board", "backup", "more"]);
const moreToolIds = ["lookbook", "skill-passport", "timer", "my-bob"];
const bobSettingsIds = ["nameplate", "bob-studio", "bob-name", "recovery"];

function visible(target) {
  return target && !target.closest("[hidden]");
}

export function collectStudentHubTasks(root) {
  const tasks = new Map();
  const add = (id, label, target, extra = {}) => {
    if (!visible(target)) return;
    const locked = Boolean(extra.locked || target.closest('[aria-disabled="true"],.is-captains-log-locked'));
    tasks.set(id, {id, label, target, ...extra, locked});
  };
  for (const [id, label, selector] of primaryStops) {
    const route = root.querySelector(`.platform-student-quest-map a[data-mission-stop="${id}"]`);
    if (visible(route)) add(id, label, root.querySelector(selector), {primary:true, locked:route.dataset.promptLocked === "true"});
  }
  // Existing feature visibility and assignment gates determine availability.
  add("board", "Assigned Whiteboard", root.querySelector("[data-student-whiteboard-launch]"), {primary:true});
  add("backup", "Backup Activity", root.querySelector("[data-student-backup]"), {primary:true});
  add("lookbook", "My Lookbook", root.querySelector(".platform-student-later"));
  add("calendar", "Mission Ledger", root.querySelector(".platform-student-calendar"));
  add("stem-work", "My STEM Work", root.querySelector(".platform-stem-work"));
  add("skill-passport", "Skill Passport", root.querySelector("[data-skill-passport]"));
  add("timer", "Class Timer", root.querySelector("[data-student-pomodoro-status]"));
  add("bob-studio", "Customize Bob", root.querySelector("student-bob-studio"));
  add("nameplate", "My Nameplate", root.querySelector(".platform-student-nameplate-customizer"));
  add("bob-name", "My Bob Name", root.querySelector("[data-student-bob-name]"));
  add("recovery", "Sign-In Recovery", root.querySelector("[data-student-recovery-setup]"));
  add("limerick", "Our Class Limerick", root.querySelector(".platform-student-class-limerick"));
  const workshop = tasks.get("inventors-workshop");
  if (workshop) {
    const locked = workshop.locked;
    const machines = root.querySelector("#school-start-launcher-title");
    if (machines?.parentElement?.querySelector(".platform-workshop-program")) add("machines", "Auxiliary Machines", machines.parentElement, {locked});
    const paths = root.querySelector('[aria-labelledby="student-side-paths-title"]');
    if (paths?.querySelector("[data-student-side-paths]")) add("side-paths", "Side Paths", paths, {locked});
    add("research", "Approved Research", root.querySelector('[aria-labelledby="assigned-research-student-title"]'), {locked});
    const resources = root.querySelector("#student-lesson-resources");
    if (resources?.querySelector(".platform-student-activity-tray")) add("lesson-resources", "Lesson Resources", resources, {locked});
  }
  const evidence = tasks.get("evidence-vault");
  if (evidence) add("google-files", "My Assigned Google Files", root.querySelector("[data-student-google-assignments]"), {locked:evidence.locked});
  // Personal tools remain in one settings page rather than taking up shortcuts.
  const settings = bobSettingsIds.map(id => tasks.get(id)).filter(task => task && !task.locked);
  if (settings.length) add("my-bob", "My Bob Settings", settings[0].target, {targets:settings.map(task => task.target)});
  return tasks;
}

// Keep the focused dashboard views and existing castle bridge IDs, but only
// show the few useful top-level shortcuts in the menu. Related tools are
// accessible inside Lookbook, Workshop, Evidence Vault or My Bob Settings.
export function studentHubMenuTasks(tasks) {
  return [...tasks.values()].filter(task => task.primary)
    .concat(moreToolIds.map(id => tasks.get(id)).filter(Boolean));
}

export function resolveStudentHubTask(tasks, id) {
  const requested = tasks.get(id);
  if (!requested) return null;
  if (!requested.locked) return requested;
  const reflection = tasks.get("captains-log");
  // Never display a gated tool even if a stale or forged task ID arrives.
  return reflection && !reflection.locked ? reflection : null;
}

export function castleTaskList(tasks) {
  // The independent castle already knows these task identifiers. New shortcuts
  // stay in the platform's own navigation; no URLs or student data are sent.
  return [...tasks.values()].filter(({id}) => castleTaskIds.has(id))
    .map(({id,locked}) => ({id,locked:Boolean(locked)})).concat([{id:"more",locked:false}]);
}

export function focusStudentHubTool(root, target, {hiddenClass, focusClass, keepSelector}) {
  const home = root.querySelector(".platform-student-home");
  if (!home || !target) return;
  const targets = Array.isArray(target) ? target : [target];
  for (const node of home.children) {
    const focus = targets.some(target => node.contains(target));
    node.classList.toggle(hiddenClass, !focus && !node.matches(keepSelector));
    node.classList.toggle(focusClass, focus);
  }
  // Open the enclosing Lookbook/Nameplate/Recovery details as needed.
  for (const target of targets) {
    for (let el=target; el && el!==home; el=el.parentElement) {
      if (el.tagName === "DETAILS") el.open = true;
    }
  }
}

export function installStudentHubMenu({mount, getTasks, onOpen, onSignOut}) {
  const nav = document.createElement("nav");
  nav.className = "platform-class-tools-nav";
  nav.setAttribute("aria-label", "Bobiscool class tools");
  const row = document.createElement("div");
  row.className = "platform-class-tools-row";
  const label = document.createElement("strong");
  label.textContent = "Class Tools";
  const primary = document.createElement("div");
  primary.className = "platform-class-tools-main";
  const more = document.createElement("button");
  more.type = "button";
  more.textContent = "More Tools ▾";
  more.setAttribute("aria-expanded","false");
  const panel = document.createElement("div");
  panel.className = "platform-class-tools-more";
  panel.hidden = true;
  row.append(label,primary,more);nav.append(row,panel);mount.append(nav);
  const control = new AbortController();
  let signature;
  function showMore(open) {
    panel.hidden=!open;
    more.setAttribute("aria-expanded",String(open));
    more.textContent=open ? "More Tools ▴" : "More Tools ▾";
  }
  more.addEventListener("click",()=>showMore(panel.hidden),{signal:control.signal});
  function makeButton(task) {
    const button=document.createElement("button");
    button.type="button";
    button.textContent=task.label+(task.locked?" 🔒":"");
    if(task.locked)button.title="Complete Captain’s Log first";
    button.addEventListener("click",()=>{
      if(!getTasks().has(task.id)){refresh();return;}
      showMore(false);onOpen(task.id);
    },{signal:control.signal});
    return button;
  }
  function refresh() {
    const tasks=studentHubMenuTasks(getTasks());
    const next=JSON.stringify(tasks.map(({id,label,locked,primary})=>[id,label,locked,primary]));
    if(signature===next)return;
    signature=next;
    primary.replaceChildren(...tasks.filter(task=>task.primary).map(makeButton));
    const extras=tasks.filter(task=>!task.primary).map(makeButton);
    if(onSignOut){
      const button=document.createElement("button");
      button.type="button";button.textContent="Sign Out / Switch Bob";
      button.addEventListener("click",()=>{showMore(false);onSignOut()},{signal:control.signal});
      extras.push(button);
    }
    panel.replaceChildren(...extras);
    more.hidden=!extras.length;
    if(more.hidden)showMore(false);
  }
  refresh();
  return {refresh,show(visible){nav.hidden=!visible;if(!visible)showMore(false)},openMore(){refresh();showMore(true);more.focus()},dispose(){control.abort();nav.remove()}};
}
