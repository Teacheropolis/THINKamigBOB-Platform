const BOB_FORMS = Object.freeze([
  "Bob", "Bobarella", "Bobzilla", "Bobbio", "Bobinator", "Bobtastic",
  "Bobaroo", "Bobster", "Bobonaut", "Bobasaurus", "Bobnado", "Bobomatic",
  "Bobmeister", "Bobkins", "Bobbity", "Bobble", "Bobadillo", "Bobapalooza",
  "Bobiverse", "Bobventure", "Bobberino", "Bobbo", "Bobbles", "Bobalicious",
  "Bobarooza", "Bobmobile", "Bobrocket", "Bobwhiz", "Boboodle", "Boborama",
  "Bobificent", "Bobmazing", "Bobbot", "Bobarooey", "Bobdoodle", "Bobkaboom",
  "Bobquake", "Bobstorm", "Bobshine", "Bobwizard", "Bobgadget", "Bobspark",
  "Bobzoom", "Bobwhirl", "Bobtopia", "Bobcraft", "Bobbolt", "Bobberry",
]);

const RHYMING_BOB_FORMS = Object.freeze({
  savannah: Object.freeze(["Bobanana", "Bob Cabana", "BananaBob"]),
  lydia: Object.freeze(["Bobbedia", "Giddy-a-Bob", "Bobblydia"]),
  miley: Object.freeze(["SmileyBob", "WileyBob", "Bob Smiley"]),
  siamara: Object.freeze(["Bob Tiara", "Bob-a-Rama", "TiaraBob"]),
  mariela: Object.freeze(["Bobarella", "Bob Umbrella", "MarshmallowBobella"]),
  faith: Object.freeze(["Bob-the-Eighth", "Great-Faith-Bob", "Bob of Great Faith"]),
});

function cleanName(value) {
  return String(value || "").trim().replace(/\s+/g, " ").replace(/[^\p{L}'’-]/gu, "").slice(0, 24);
}

export function firstNameFromRosterLine(value) {
  const line = String(value || "").trim();
  if (!line) return "";
  const commaParts = line.split(",").map((part) => part.trim()).filter(Boolean);
  const likelyFirst = commaParts.length > 1 ? commaParts[1] : line.split(/\t|\s+/)[0];
  const name = cleanName(String(likelyFirst || "").split(/\s+/)[0]);
  return name ? name.charAt(0).toLocaleUpperCase() + name.slice(1).toLocaleLowerCase() : "";
}

function stableNumber(value) {
  return [...String(value)].reduce((total, character) => ((total * 31) + character.codePointAt(0)) >>> 0, 7);
}

function boundedLabel(value) {
  return String(value).replace(/\s+/g, " ").trim().slice(0, 40).trim();
}

function bobLastName(value) {
  return String(value || "").trim().split(/\s+/).at(-1).toLocaleLowerCase();
}

function labelContainsName(label, firstName) {
  const wanted = firstName.toLocaleLowerCase();
  return cleanName(String(label || "").split(/\s+/)[0]).toLocaleLowerCase() === wanted;
}

function rhymingBobForms(firstName) {
  const exact = RHYMING_BOB_FORMS[firstName.toLocaleLowerCase()] || [];
  const lower = firstName.toLocaleLowerCase();
  const soundBased = lower.endsWith("y") || lower.endsWith("ie")
    ? ["SillyBob", "SmileyBob", "WigglyBob"]
    : lower.endsWith("a")
      ? ["Bob-a-Rama", "Bob Cabana", "Bobanana"]
      : lower.endsWith("an")
        ? ["Bob-the-Can-Do-Man", "Bob Fan", "Bob-a-Plan"]
        : lower.endsWith("er")
          ? ["SuperBob", "BuilderBob", "WhirringBob"]
          : ["Bobble-Doodle", "Bob Kaboom", "Bobbity-Bop"];
  return [...new Set([...exact, ...soundBased, ...BOB_FORMS])];
}

export function generateNameBobs(value, { usedLabels = [], usedBobLastNames = [] } = {}) {
  const lines = Array.isArray(value) ? value : String(value || "").split(/\r?\n/);
  const firstNames = lines.map(firstNameFromRosterLine).filter(Boolean);
  const used = new Set(usedLabels.map((label) => String(label).trim().toLocaleLowerCase()).filter(Boolean));
  const bobLastNames = new Set(usedBobLastNames.map(bobLastName).filter(Boolean));
  const labels = [];

  for (const [index, firstName] of firstNames.entries()) {
    const seed = stableNumber(`${firstName}-${index}`);
    const forms = rhymingBobForms(firstName);
    let label = "";
    for (let attempt = 0; attempt < forms.length && !label; attempt += 1) {
      const formIndex = attempt < 3 ? attempt : (seed + attempt) % forms.length;
      const candidate = boundedLabel(`${firstName} ${forms[formIndex]}`);
      if (!used.has(candidate.toLocaleLowerCase()) && !bobLastNames.has(bobLastName(candidate))) label = candidate;
    }
    if (!label) {
      let number = 3;
      label = boundedLabel(`${firstName} Bob2`);
      while (used.has(label.toLocaleLowerCase()) || bobLastNames.has(bobLastName(label))) label = boundedLabel(`${firstName} Bob${number++}`);
    }
    used.add(label.toLocaleLowerCase());
    bobLastNames.add(bobLastName(label));
    labels.push(label);
  }
  return Object.freeze({ labels: Object.freeze(labels), sourceCount: lines.filter((line) => String(line).trim()).length });
}

export function randomNameBobChoices(rosterName, { usedLabels = [], random = Math.random } = {}) {
  const firstName = firstNameFromRosterLine(rosterName) || "Builder";
  const used = new Set(usedLabels.map((label) => String(label).trim().normalize("NFKC").toLowerCase()));
  const pool = [...new Set(rhymingBobForms(firstName).map((form) => boundedLabel(`${firstName} ${form}`)))]
    .filter((label) => !used.has(label.normalize("NFKC").toLowerCase()));
  for (let number = 2; pool.length < 3; number += 1) {
    const label = boundedLabel(`${firstName} Bob${number}`);
    if (!used.has(label.normalize("NFKC").toLowerCase()) && !pool.includes(label)) pool.push(label);
  }
  return Array.from({ length: 3 }, () => pool.splice(Math.floor(random() * pool.length), 1)[0]);
}

export function retryNameBob(firstNameValue, currentLabels, { usedLabels = [] } = {}) {
  const firstName = firstNameFromRosterLine(firstNameValue);
  const labels = Array.from(currentLabels || [], (label) => String(label).trim()).filter(Boolean);
  if (!firstName) return Object.freeze({ ok: false, reason: "student-name-required", labels: Object.freeze(labels) });
  const index = labels.findIndex((label) => labelContainsName(label, firstName));
  if (index < 0) return Object.freeze({ ok: false, reason: "student-not-found", labels: Object.freeze(labels) });
  const otherLabels = labels.filter((_, labelIndex) => labelIndex !== index);
  const generated = generateNameBobs(firstName, { usedLabels: [...usedLabels, ...labels], usedBobLastNames: otherLabels });
  if (!generated.labels[0]) return Object.freeze({ ok: false, reason: "retry-unavailable", labels: Object.freeze(labels) });
  const retried = [...labels];
  retried[index] = generated.labels[0];
  return Object.freeze({ ok: true, firstName, label: retried[index], labels: Object.freeze(retried) });
}

function joinedNames(names) {
  if (names.length < 2) return names[0] || "the Bob crew";
  if (names.length === 2) return `${names[0]} and ${names[1]}`;
  return `${names.slice(0, -1).join(", ")}, and ${names.at(-1)}`;
}

export function generateClassNameBobLimerick(currentLabels) {
  const labels = Array.from(currentLabels || [], (label) => boundedLabel(label)).filter(Boolean).slice(0, 40);
  if (!labels.length) return Object.freeze({ ok: false, reason: "class-names-required", limerick: "", labels: Object.freeze([]) });
  const stanzas = [];
  const middleAdventures = Object.freeze([
    Object.freeze(["A gear gave a glittery POP!", "They tightened one bolt at the top,"]),
    Object.freeze(["Their rocket spun twice in the air,", "Then landed on Bob's rolling chair,"]),
    Object.freeze(["A robot cried, “BEEPITY-BOP!”", "And danced with a mop till it dropped,"]),
    Object.freeze(["Their bridge did a wibble-wobble,", "They fixed it with one clever bobble,"]),
    Object.freeze(["A windmill went WHOOSH through the room,", "Then powered a bright paper moon,"]),
    Object.freeze(["Their marble raced under a bell,", "Then rang it and hollered, “All well!”"]),
  ]);
  const totalStanzas = Math.ceil(labels.length / 4);
  for (let index = 0; index < labels.length; index += 4) {
    const stanzaIndex = Math.floor(index / 4);
    const crew = labels.slice(index, index + 4);
    const lead = crew[0];
    const helpers = joinedNames(crew.slice(1));
    const middle = middleAdventures[(stableNumber(labels.join("|")) + stanzaIndex) % middleAdventures.length];
    const opening = stanzaIndex === 0
      ? `In THINKamigBOB's workshop, ${lead} led the way,`
      : `Then ${lead} brought a bright plan into play,`;
    const partners = `${helpers} joined the invention that day.`;
    const ending = stanzaIndex === totalStanzas - 1
      ? "Together they cheered, “We improved it—hooray!”"
      : "They learned, made it better, then cleared the way.";
    stanzas.push([opening, partners, ...middle, ending].join("\n"));
  }
  return Object.freeze({ ok: true, labels: Object.freeze(labels), limerick: stanzas.join("\n\n") });
}

const STUDENT_LIMERICK_DETAILS = Object.freeze(["copper", "clockwork", "glowing", "whirling"]);
const STUDENT_LIMERICKS = Object.freeze([
  (name, detail) => `${name} arrived with a plan,\nFor a ${detail} mechanical fan.\nIt rattled—ker-pop!\nBut they would not stop,\nTill it hummed just as smooth as it can!`,
  (name, detail) => `${name} painted a rocket bright blue,\nWith a ${detail} gold engine or two.\nIt looped through the air,\nSinged Bob's hat and hair,\nThen landed precisely on cue!`,
  (name, detail) => `${name} built a robot named Bop,\nFor the ${detail} invention shop.\nIt danced with a mop,\nDid a flip and a hop,\nThen bowed when the music went “STOP!”`,
  (name, detail) => `${name} raised a bridge over town,\nWith ${detail} gears spinning around.\nA toy truck rolled through,\nAnd a rubber duck too,\nWhile not one strong beam tumbled down!`,
  (name, detail) => `${name} launched a kite in the night,\nWith a ${detail} tail shining bright.\nIt tugged at the string,\nMade the weather vane sing,\nThen sailed like a starship in flight!`,
  (name, detail) => `${name} made a boat that could float,\nWith a ${detail} propeller and coat.\nIt splashed past a frog,\nThen outraced a log,\nAnd parked by the drawbridge's moat!`,
  (name, detail) => `${name} designed a tall crane,\nWith a ${detail} hook and a chain.\nIt lifted a chair,\nSpun it twice through the air,\nThen set it down softly again!`,
  (name, detail) => `${name} invented a wheel,\nMade of ${detail} springs and blue steel.\nIt rolled up a wall,\nBounced over a ball,\nThen stopped for a grand big reveal!`,
  (name, detail) => `${name} built a tower with power,\nAnd a ${detail} clock counting each hour.\nIt chimed with a BONG,\nPlayed a Bob-themed song,\nThen sprinkled the room with a flower!`,
  (name, detail) => `${name} mapped a marvelous maze,\nFull of ${detail} tunnels and ways.\nA marble zipped right,\nFound the finish by night,\nAnd left the whole workshop amazed!`,
]);

export function generateStudentNameBobLimerick(nameValue, variantIndex = null) {
  const label = boundedLabel(nameValue);
  if (!label || !/bob/i.test(label)) return Object.freeze({ ok: false, reason: "namebob-required", label: "", limerick: "" });
  const index = Number.isSafeInteger(variantIndex) && variantIndex >= 0 ? variantIndex : stableNumber(label);
  const template = STUDENT_LIMERICKS[index % STUDENT_LIMERICKS.length];
  const detail = STUDENT_LIMERICK_DETAILS[Math.floor(index / STUDENT_LIMERICKS.length) % STUDENT_LIMERICK_DETAILS.length];
  return Object.freeze({ ok: true, label, limerick: template(label, detail) });
}

export function generateAllNameBobLimericks(currentLabels) {
  const classResult = generateClassNameBobLimerick(currentLabels);
  if (!classResult.ok) return Object.freeze({ ...classResult, studentLimericks: Object.freeze([]) });
  const studentLimericks = classResult.labels.map((label, index) => generateStudentNameBobLimerick(label, index)).filter((result) => result.ok);
  return Object.freeze({ ...classResult, studentLimericks: Object.freeze(studentLimericks) });
}
