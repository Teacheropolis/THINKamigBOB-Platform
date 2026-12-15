export const defaultMinutes = 15;
export const maxMinutes = 1440;

export function validMinutes(minutes) {
  return Number.isInteger(minutes) && minutes >= 1 && minutes <= maxMinutes;
}

const key = (teacherId, classId) => JSON.stringify(["student-preview-minutes", teacherId, classId]);

export function readMinutes(teacherId, classId) {
  try {
    const value = Number(localStorage.getItem(key(teacherId, classId)));
    if (validMinutes(value)) return value;
  } catch { /* A private session may block browser storage. */ }
  return defaultMinutes;
}

export function saveMinutes(teacherId, classId, minutes) {
  if (!validMinutes(minutes)) return false;
  try {
    localStorage.setItem(key(teacherId, classId), String(minutes));
    return true;
  } catch { return false; }
}

// Check the wall clock so time spent in a sleeping or background tab counts.
export function previewTimer(display, expire) {
  let deadline;
  let timer;
  function stop() {
    clearTimeout(timer);
    deadline = undefined;
  }
  function check() {
    if (deadline === undefined) return false;
    if (Date.now() < deadline) return true;
    stop();
    expire();
    return false;
  }
  function tick() {
    if (!check()) return;
    const ms = Math.max(1, deadline - Date.now());
    const seconds = Math.ceil(ms / 1000);
    display(Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0"));
    timer = setTimeout(tick, (ms - 1) % 1000 + 1);
  }
  function start(minutes) {
    if (!validMinutes(minutes)) return false;
    stop();
    deadline = Date.now() + minutes * 60000;
    tick();
    return true;
  }
  return { start, check, stop };
}
