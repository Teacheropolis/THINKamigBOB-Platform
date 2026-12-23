// Shared by the student UI, server validation and tests.
export const helpSources = Object.freeze({
  directions: {label:"Reread the directions", icon:"📋", tip:"Go back to the activity directions. Find the step you are on and read it again. Look at the pictures, too.", short:"Directions"},
  example: {label:"Look at an example", icon:"🔍", tip:"Compare your work with a sample or picture your teacher provided. What is different? Try the next step.", short:"Example"},
  tutorial: {label:"Use Bob’s tutorial", icon:"▶️", tip:"Open the activity’s tutorial or help tool, if one is available. Pause at the part you need and try it yourself.", short:"Tutorial"},
  peer: {label:"Ask a classmate", icon:"💬", tip:"Ask someone nearby, “Can you show me how to do this step?” Ask for a hint, not the answer.", short:"Classmate"},
  expert: {label:"Find a classroom expert", icon:"🛠️", tip:"Look for a different classmate who knows how to do this part. Ask, “What did you try when you got stuck?”", short:"Classroom expert"},
  search: {label:"Search for help online", icon:"🌐", tip:"Choose a search engine approved by your teacher. Search for a few words about the problem, not your name or school.", short:"Online search"},
  retry: {label:"Try a different way", icon:"🔧", tip:"Pause and check what you tried. Change one thing, then test whether it works.", short:"Tried another way"},
  reference: {label:"Use an approved resource", icon:"📚", tip:"Look at your teacher’s approved resources, help cards, or the app’s own help section. Search only if your teacher allows it.", short:"Approved resource"}
});
export const helpKinds = Object.freeze({
  start: {label:"I don’t know where to start", recommended:["directions","example","peer","tutorial","expert","reference"]},
  step: {label:"I’m stuck on a step", recommended:["directions","tutorial","peer","example","expert","reference"]},
  app: {label:"I need help using an app or website", recommended:["tutorial","directions","reference","peer","expert","example"]},
  project: {label:"My project isn’t working", recommended:["example","directions","expert","peer","tutorial","reference"]},
  other: {label:"Something else", recommended:["directions","peer","expert","tutorial","example","reference"]}
});
export function availableHelpSources(kind, completed = [], options = {}) {
  const recommended=(Object.hasOwn(helpKinds,kind)?helpKinds[kind]:helpKinds.other).recommended;
  const choices=options.searchAllowed?[...recommended,"retry","search"]:[...recommended,"retry"];
  return choices.filter(source=>!completed.includes(source)&&!(options.unavailable||[]).includes(source));
}
export function validHelpAttempts(attempts, urgent = false, options = {}) {
  return Array.isArray(attempts) && attempts.length <= 3 &&
    (urgent === true || attempts.length === 3) && new Set(attempts).size === attempts.length &&
    attempts.every(source => typeof source === "string" && Object.hasOwn(helpSources,source) && (source!=="search"||options.searchAllowed===true));
}
export function triedSummary(attempts, urgent = false) {
  const summary = attempts.length ? `Tried: ${attempts.map(source=>helpSources[source].short).join(" · ")}` : "";
  return [urgent && attempts.length < 3 ? "Urgent — skipped Try 3" : "", summary].filter(Boolean).join("\n");
}
