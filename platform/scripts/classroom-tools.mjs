export const CLASSROOM_TOOLS = Object.freeze([
  ["directions", "Today’s Spark", "Student Hub", "Show today’s goals and weekly evidence"],
  ["message", "Show a message on the smartboard", "Smartboard", "Message controls and Classroom Display"],
  ["timer", "Use a class timer", "Teacher Page and Smartboard", "Start, pause, and end the class timer"],
  ["reflection", "Looksee", "Student Hub", "Show reflection prompts and reminders"],
  ["autoFloatBob", "Float BOB on outside links", "Student Hub", "Turn off for independent work without an automatic toolbox. Students can still open BOB."],
  ["extras", "Tinkerings", "Student Hub", "Show optional side quests and apps"],
  ["backup", "Have a backup activity ready", "Student Hub", "A saved and released independent activity"],
]);

export const PINNABLE_CLASSROOM_TOOLS = Object.freeze([
  ["whiteboard", "Whiteboard", "open-whiteboard"],
  ["namePicker", "Name Picker", "open-name-picker-display"],
  ["voiceMeter", "Voice Meter", "open-voice-meter-display"],
  ["savedMessages", "Saved Messages", "open-message-board-quick"],
]);

export function normalizeClassroomTools(value) {
  return Object.fromEntries([...CLASSROOM_TOOLS, ...PINNABLE_CLASSROOM_TOOLS].map(([key]) => [key, key === "autoFloatBob" ? value?.[key] !== false : value?.[key] === true]));
}

export function classroomToolsPatch(input) {
  const patch = {};
  if (input?.defaults && typeof input.defaults === "object") patch.defaults = normalizeClassroomTools(input.defaults);
  if (/^\d{4}-\d{2}-\d{2}$/.test(input?.today?.date ?? "") && input.today.tools && typeof input.today.tools === "object") {
    patch.today = { date: input.today.date, tools: normalizeClassroomTools(input.today.tools) };
  }
  return patch;
}

export function resolveClassroomTools(settings, date, fallback) {
  return normalizeClassroomTools(settings?.today?.date === date ? settings.today.tools : settings?.defaults ?? fallback);
}
