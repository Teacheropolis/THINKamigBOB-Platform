const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "::1"]);

export function parseStudentLabels(value) {
  const labels = String(value ?? "").split(/\r?\n/).map((label) => label.trim()).filter(Boolean);
  if (labels.length < 1 || labels.length > 40) return { ok: false, reason: "student-count" };
  if (labels.some((label) => label.length > 80)) return { ok: false, reason: "student-label-too-long" };
  const normalized = labels.map((label) => label.normalize("NFC").toLocaleLowerCase());
  if (new Set(normalized).size !== normalized.length) return { ok: false, reason: "duplicate-student-label" };
  return { ok: true, labels };
}

export function formatPastedRoster(value, order) {
  if (!["first-last", "last-first"].includes(order)) return { ok: false, reason: "name-order" };
  const lines = String(value ?? "").replace(/^\uFEFF/, "").split(/\r\n|\r|\n/)
    .map((line, index) => ({ line: line.trim(), row: index + 1 })).filter(({ line }) => line);
  if (/^(?:student\s+name|(?:first\s+name|last\s+name)[,\t ]+(?:first\s+name|last\s+name))$/i.test(lines[0]?.line ?? "")) lines.shift();
  if (!lines.length || lines.length > 40) return { ok: false, reason: "student-count" };
  const labels = [];
  for (const { line, row } of lines) {
    const delimited = /[,\t]/.test(line);
    const parts = (delimited ? line.split(/\t|,/) : line.split(/\s+/)).map((part) => part.trim());
    if (!delimited && parts.length > 2 && /^(?:jr|sr|ii|iii|iv)\.?$/i.test(parts.at(-1))) parts.pop();
    if (parts.length < 2 || (delimited && parts.length !== 2) || parts.some((part) => !/^[\p{L}\p{M} .’'\-]+$/u.test(part) || !/\p{L}/u.test(part))) {
      return { ok: false, reason: "invalid-name", row };
    }
    const given = order === "first-last" ? parts[0] : parts[1];
    const first = given.split(/\s+/)[0];
    const last = order === "last-first" ? parts[0] : parts.at(-1);
    const initial = last.match(/\p{L}\p{M}*/u)[0].toLocaleUpperCase();
    const label = `${first} ${initial}`;
    if (label.length > 80) return { ok: false, reason: "invalid-name", row };
    labels.push(label);
  }
  const seen = new Set(), duplicates = new Set();
  for (const label of labels) {
    const key = label.normalize("NFC").toLocaleLowerCase();
    if (seen.has(key)) duplicates.add(label);
    seen.add(key);
  }
  return { ok: true, labels, duplicates: [...duplicates] };
}

export function productionIdentityConfiguration({ documentRef = document, locationRef = window.location } = {}) {
  const requested = documentRef.querySelector('meta[name="thinkamigbob-production-identity"]')?.content === "enabled";
  const studentRequested = documentRef.querySelector('meta[name="thinkamigbob-student-access"]')?.content === "enabled";
  const clientId = documentRef.querySelector('meta[name="thinkamigbob-google-signin-client-id"]')?.content?.trim() || "";
  const securePublicHost = locationRef.protocol === "https:" && !LOCAL_HOSTS.has(locationRef.hostname);
  const enabled = requested && securePublicHost;
  return Object.freeze({ enabled, studentEnabled: enabled && studentRequested, clientId, googleEnabled: enabled && Boolean(clientId) });
}

export function createProductionIdentityClient({ fetchImpl = globalThis.fetch, enabled = false, origin = globalThis.location?.origin } = {}) {
  async function request(path, options = {}) {
    if (!enabled) return { ok: false, reason: "setup-required" };
    try {
      const response = await fetchImpl(`${origin}${path}`, { credentials: "same-origin", ...options });
      const value = await response.json();
      return response.ok ? { ok: true, value } : { ok: false, reason: value.error || value.status || "request-failed", status: response.status };
    } catch {
      return { ok: false, reason: "service-unavailable" };
    }
  }

  return Object.freeze({
    studentSignInRoster(classCode) {
      return request("/api/auth/v1/student-roster", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ classCode }) });
    },
    studentEntry({ classCode, studentCode, studentId }) {
      return request("/api/auth/v1/student", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ classCode, studentCode, studentId }) });
    },
    studentPictureEntry(credentials) {
      return request("/api/auth/v1/student-picture", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(credentials) });
    },
    studentPictureStatus() { return request("/api/auth/v1/student-picture"); },
    enrollStudentPicture(picture) { return request("/api/auth/v1/student-picture", { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ picture }) }); },
    setClassPictureLogin({ classId, enabled }) {
      return request("/api/classrooms/v1", { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ classId, enabled }) });
    },
    studentRecovery(payload, method = "POST") {
      return request("/api/classrooms/v1/student-recovery", {
        method, headers: { "content-type": "application/json" }, body: JSON.stringify(payload),
      });
    },
    studentBobNameOptions() {
      return request("/api/classrooms/v1/student-bob-name");
    },
    saveStudentBobName(choice) {
      return request("/api/classrooms/v1/student-bob-name", { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ choice }) });
    },
    classRoster(classId) {
      return request(`/api/classrooms/v1/roster?classId=${encodeURIComponent(classId)}`);
    },
    updateClassRoster(classId, change) {
      return request("/api/classrooms/v1/roster", { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ classId, change }) });
    },
    createClassroom({ name, studentLabels, bobNames, signInMethod, classCode, reuseClassId }) {
      return request("/api/classrooms/v1", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ name, studentLabels, bobNames, signInMethod, classCode, reuseClassId }) });
    },
    listClassrooms() { return request("/api/classrooms/v1"); },
    session() { return request("/api/auth/v1/session"); },
    signOut() { return request("/api/auth/v1/signout", { method: "POST" }); },
  });
}
