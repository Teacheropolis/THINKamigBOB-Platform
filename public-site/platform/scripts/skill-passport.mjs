const storageKey = "thinkamigbob.skill-passport.v1";

export function radiusPassportQuestion(radius) {
  if (!Number.isSafeInteger(radius) || radius < 1 || radius > Number.MAX_SAFE_INTEGER / 2) return null;
  return {
    skill: "radius-diameter",
    title: "Radius & Diameter",
    program: "Whiteboard",
    explanation: "The radius is the distance from the center to the edge. The diameter goes across the center from edge to edge.",
    question: `If the radius is ${radius} units, what is the diameter in units?`,
    hint: `A diameter is two radii. Add ${radius} + ${radius}.`,
    answer: radius * 2,
  };
}

export function createSkillPassport(storage, account) {
  const key = `${storageKey}:${JSON.stringify(account)}`;
  const read = () => {
    try {
      const stamps = JSON.parse(storage.getItem(key) || "[]");
      return Array.isArray(stamps) ? stamps : [];
    } catch { return []; }
  };
  return {
    read,
    earn(question, answer, snapshot = "") {
      if (!question || !String(answer).trim() || Number(answer) !== question.answer) return { ok: false };
      const stamps = read();
      const existing = stamps.find(({ skill }) => skill === question.skill);
      const stamp = {
        skill: question.skill, title: question.title, program: question.program,
        question: question.question, answer: question.answer, earnedAt: existing?.earnedAt ?? Date.now(),
        snapshot: snapshot || existing?.snapshot || "",
      };
      try {
        storage.setItem(key, JSON.stringify([...stamps.filter(({ skill }) => skill !== stamp.skill), stamp]));
        return { ok: true, stamp };
      } catch { return { ok: false, storageError: true }; }
    },
  };
}
