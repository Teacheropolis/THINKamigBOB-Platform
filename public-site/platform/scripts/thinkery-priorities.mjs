/** Teacher-authored guidance only: never infer completion from clicks or evidence. */
export const THINKERY_ORDERS = {
  "must-do": "Starred Must Do activities first",
  "teacher-order": "Follow my lesson order",
  "any": "Any assigned activity",
};
export const CATCH_UP_MODES = {
  off: "Not using catch-up",
  first: "Catch-up work first",
  "before-choice": "Catch-up before free choice",
  day: "Whole-class Catch-Up Day",
  optional: "Optional catch-up",
};

export function normalizeThinkeryPriority(value = {}) {
  return {
    order: Object.hasOwn(THINKERY_ORDERS, value?.order) ? value.order : "must-do",
    catchUpMode: Object.hasOwn(CATCH_UP_MODES, value?.catchUpMode) ? value.catchUpMode : "off",
    catchUpDate: /^\d{4}-\d{2}-\d{2}$/.test(value?.catchUpDate ?? "") ? value.catchUpDate : "",
  };
}

export function catchUpMode(priority, date) {
  const { catchUpMode: mode, catchUpDate } = normalizeThinkeryPriority(priority);
  return mode === "day" && catchUpDate !== date ? "off" : mode;
}

export function pendingCatchUp(assignments = {}) {
  return Object.keys(assignments ?? {}).filter(id => assignments[id] === "pending");
}

export function activityPlan({ priority, date, assignments, activities, starred = [], lessonOrder = [] }) {
  const mode = catchUpMode(priority, date);
  const order = normalizeThinkeryPriority(priority).order;
  const pending = pendingCatchUp(assignments);
  const required = ["first", "before-choice", "day"].includes(mode);
  const available = activities.filter(a => !a.optional && (mode === "off" || (!pending.includes(a.id) && assignments?.[a.id] !== "complete")));
  const ordered = [...available].sort((a, b) => {
    if (order === "must-do") return Number(starred.includes(b.id)) - Number(starred.includes(a.id));
    if (order === "teacher-order") {
      const rank = id => lessonOrder.includes(id) ? lessonOrder.indexOf(id) : Infinity;
      return (rank(a.id) - rank(b.id)) || 0;
    }
    return 0;
  });
  const catchUp = activities.filter(a => !a.optional && pending.includes(a.id));
  const firstCatchUp = ["first", "day"].includes(mode) && pending.length;
  const first = firstCatchUp ? catchUp : ordered.length ? ordered : mode !== "off" ? catchUp : [];
  const missing = pending.filter(id => !catchUp.some(a => a.id === id));
  return { mode, order, pending, catchUp, missing, required, first,
    choiceLocked: required && pending.length > 0,
    firstCatchUp: Boolean(firstCatchUp) };
}

export function askBobAnswer(question, plan, activities, selected) {
  const activity = activities.find(a => a.id === selected);
  if (question === "directions") {
    if (!activity) return "Choose an available activity first.";
    return activity.directions ? activity.title + ": " + activity.directions : "Open " + activity.title + " and read the teacher’s directions. If you still need help, send your teacher a private message.";
  }
  if (question === "free-choice") {
    if (plan.choiceLocked) return "Complete your assigned catch-up work and have your teacher mark it complete before free choice. If you are finished, let your teacher know.";
    return activities.some(a => a.optional) ? "Your available WhirliBOBs are listed below. Follow your teacher’s directions before choosing one." : "Free choice is not available right now. Check your teacher’s current directions.";
  }
  if (plan.firstCatchUp && !plan.catchUp.length) return "Your catch-up work is listed but unavailable. Ask your teacher which activity to open.";
  if (plan.first.length) {
    if (plan.order === "any" && !plan.firstCatchUp && !plan.catchUp.includes(plan.first[0])) return "Your teacher lets you choose any assigned activity. Start with one you still need to finish.";
    const first = plan.first[0].title.replace(/^★\s*/, "");
    return (plan.firstCatchUp ? "Start with your catch-up work: " : "Your teacher’s suggested starting activity is ") + first + ". If you have already finished it, check your remaining work or ask your teacher.";
  }
  return "No assigned activity is available right now. Follow your teacher’s current directions.";
}
