async function requestJson(fetchImpl, url, options = {}) {
  const response = await fetchImpl(url, { credentials: "include", cache: "no-store", ...options });
  let payload = {};
  try { payload = await response.json(); } catch {}
  if (!response.ok) return { ok: false, status: response.status, error: payload.error || "classroom-service-unavailable" };
  return { ok: true, status: response.status, ...payload };
}

export function createClassroomLessonClient({ serviceOrigin = "", fetchImpl = fetch } = {}) {
  const endpoint = `${String(serviceOrigin).replace(/\/$/, "")}/api/classrooms/v1/lesson-steps`;
  const workspace = endpoint.replace(/lesson-steps$/, "mission-workspace");
  const media = endpoint.replace(/lesson-steps$/, "evidence-media");
  const feedbackSaved=()=>{if(typeof window!=="undefined"&&typeof window.dispatchEvent==="function")window.dispatchEvent(new CustomEvent("thinkamigbob:feedback-source-saved"))};
  return Object.freeze({
    evidenceMediaUrl(id, scope = {}) {
      return `${media}?${new URLSearchParams({ id, ...scope })}`;
    },
    saveEvidenceMedia(id, file) {
      return fetchImpl(`${media}?id=${encodeURIComponent(id)}`, {
        method: "PUT", credentials: "include", body: file,
      }).then((response) => {if(response.ok)feedbackSaved();return { ok: response.ok, status: response.status }}).catch(() => ({ ok: false }));
    },
    workspace(query) {
      return requestJson(fetchImpl, `${workspace}?${new URLSearchParams(query)}`).catch(() => ({ ok: false }));
    },
    saveWorkspace(value) {
      const endpoint = value.kind === "whiteboard-assignments" ? `${workspace}?kind=whiteboard-assignments` : workspace;
      return requestJson(fetchImpl, endpoint, {
        method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(value),
        keepalive: value.kind === "open-google-assignment",
      }).then(result=>{if(result.ok&&["evidence","captains-log"].includes(value.kind))feedbackSaved();return result}).catch(() => ({ ok: false }));
    },
    saveStep({ classId, step }) {
      return requestJson(fetchImpl, endpoint, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ classId, step }),
      });
    },
    teacherSteps(classId) {
      return requestJson(fetchImpl, `${endpoint}?classId=${encodeURIComponent(classId)}`);
    },
    studentSteps() {
      return requestJson(fetchImpl, endpoint);
    },
  });
}
