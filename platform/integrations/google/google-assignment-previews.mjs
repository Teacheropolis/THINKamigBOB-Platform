const api = "https://www.googleapis.com/drive/v3/files";
const slides = "https://slides.googleapis.com/v1/presentations";
const route = "/api/evidence/google/v1/assignment-preview";
const idPattern = /^[\w-]{1,150}$/;

function fail(status, error) {
  return Response.json({ error }, { status, headers: { "Cache-Control": "private, no-store" } });
}

function content(body, mimeType) {
  return new Response(body, { headers: {
    "Content-Type": mimeType, "Cache-Control": "private, no-store",
    "X-Content-Type-Options": "nosniff", "Cross-Origin-Resource-Policy": "same-origin",
    "Content-Security-Policy": "default-src 'none'; sandbox",
  } });
}

export function createGoogleAssignmentPreviewHandler({
  auth, connectionStore, tokenVault, tokenClient, clientId, clientSecret, fetchImpl = fetch, accessTokens = new Map(),
}) {
  async function access(teacherId) {
    const connection = await connectionStore.get({ teacherId });
    if (!connection?.connected) { accessTokens.delete(teacherId); return null; }
    const old = accessTokens.get(teacherId);
    if (old && old.connectionVersion === connection.updatedAt && old.expires > Date.now()) return old.token;
    const value = await tokenVault.use({ teacherId, operation: (refreshToken) =>
      tokenClient.refresh({ refreshToken, clientId, clientSecret }) });
    if (accessTokens.size >= 100) accessTokens.delete(accessTokens.keys().next().value);
    if (value?.accessToken) accessTokens.set(teacherId, {
      token: value.accessToken, connectionVersion: connection.updatedAt, expires: Date.now() + Math.min(Math.max((value.expiresIn || 60) - 30, 0), 300) * 1000,
    });
    return value?.accessToken;
  }

  return async function assignmentPreview(request) {
    const url = new URL(request.url);
    if (url.pathname !== route) return null;
    if (request.method !== "GET") return fail(405, "method-not-allowed");
    if (request.headers.get("sec-fetch-site") === "cross-site") return fail(403, "same-origin-request-required");
    const teacher = await auth.authenticateTeacher();
    if (!teacher) return fail(401, "teacher-sign-in-required");
    const fileId = url.searchParams.get("fileId") || "";
    const classId = url.searchParams.get("classId") || "";
    const page = url.searchParams.get("page");
    const view = url.searchParams.get("view") || "manifest";
    if (!idPattern.test(fileId) || !idPattern.test(classId) || (page && !idPattern.test(page)) ||
      !["manifest", "thumbnail", "pdf"].includes(view) || (view === "thumbnail" && !page)) {
      return fail(400, "invalid-assignment-preview");
    }
    if (!await auth.authorizeAssignmentPreview({ classId, fileId })) return fail(403, "assignment-preview-not-authorized");
    let token;
    try { token = await access(teacher.id); } catch { return fail(409, "connect-teacher-drive"); }
    if (!token) return fail(409, "connect-teacher-drive");
    const headers = { Authorization: `Bearer ${token}` };
    const google = (endpoint) => fetchImpl(endpoint, { headers, redirect: "error" });
    try {
      const metadata = await google(`${api}/${fileId}?fields=mimeType,version,trashed,ownedByMe`);
      if (!metadata.ok) return fail(metadata.status === 429 ? 429 : 409, "google-file-permission-required");
      const file = await metadata.json();
      if (file.trashed || file.ownedByMe !== true) return fail(403, "teacher-owned-file-required");
      if (view === "manifest" && file.version && url.searchParams.get("knownVersion") === file.version) {
        return Response.json({ unchanged: true }, { headers: { "Cache-Control": "no-store" } });
      }
      if (view === "thumbnail") {
        if (file.mimeType !== "application/vnd.google-apps.presentation") return fail(415, "unsupported-preview-format");
        const result = await google(`${slides}/${fileId}/pages/${page}/thumbnail?thumbnailProperties.thumbnailSize=MEDIUM`);
        if (!result.ok) return fail(result.status === 429 ? 429 : 409, "google-preview-unavailable");
        const { contentUrl } = await result.json();
        const imageUrl = new URL(contentUrl);
        if (imageUrl.protocol !== "https:" || !imageUrl.hostname.endsWith(".googleusercontent.com") ||
            imageUrl.username || imageUrl.password || imageUrl.port) return fail(502, "invalid-thumbnail-source");
        const image = await fetchImpl(imageUrl, { redirect: "error" });
        const mimeType = image.headers.get("content-type")?.split(";")[0];
        return image.ok && ["image/png", "image/jpeg", "image/webp"].includes(mimeType)
          ? content(image.body, mimeType) : fail(502, "google-thumbnail-unavailable");
      }
      if (file.mimeType === "application/vnd.google-apps.document") {
        if (view === "manifest") return Response.json({ format: "pdf", version: file.version }, { headers: { "Cache-Control": "no-store" } });
        const result = await google(`${api}/${fileId}/export?mimeType=application%2Fpdf`);
        return result.ok && result.headers.get("content-type")?.split(";")[0] === "application/pdf"
          ? content(result.body, "application/pdf") : fail(409, "google-pdf-export-unavailable");
      }
      if (file.mimeType !== "application/vnd.google-apps.presentation" || view !== "manifest") {
        return fail(415, "unsupported-preview-format");
      }
      const presentation = await google(`${slides}/${fileId}?fields=slides(objectId)`);
      if (!presentation.ok) return fail(presentation.status === 429 ? 429 : 409, "google-preview-unavailable");
      const { slides: pages } = await presentation.json();
      return Response.json({ format: "slides", version: file.version, pages: (pages ?? [])
        .map((item) => item.objectId).filter((id) => idPattern.test(id)) }, { headers: { "Cache-Control": "no-store" } });
    } catch { return fail(502, "google-preview-unavailable"); }
  };
}
