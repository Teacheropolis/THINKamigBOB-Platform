import assert from "node:assert/strict";
import test from "node:test";
import { createGoogleAssignmentPreviewHandler } from "../../platform/integrations/google/google-assignment-previews.mjs";

function fixture({ allowed = true, owned = true, teacher = { id: "teacher" } } = {}) {
  const calls = [];
  const handler = createGoogleAssignmentPreviewHandler({
    auth: { authenticateTeacher: async () => teacher, authorizeAssignmentPreview: async () => allowed },
    connectionStore: { get: async () => ({ connected: true, updatedAt: 1 }) },
    tokenVault: { use: ({ operation }) => operation("refresh") },
    tokenClient: { refresh: async () => ({ accessToken: "access", expiresIn: 3600 }) },
    fetchImpl: async (url, init) => {
      const { hostname, pathname } = new URL(url);
      calls.push({ hostname, pathname, headers: init.headers });
      if (hostname === "www.googleapis.com") return Response.json({
        ownedByMe: owned, mimeType: "application/vnd.google-apps.presentation", version: "3",
      });
      if (pathname.endsWith("/thumbnail")) return Response.json({ contentUrl: "https://lh3.googleusercontent.com/image" });
      if (hostname === "slides.googleapis.com") return Response.json({ slides: [{ objectId: "slide1" }] });
      return new Response("image", { headers: { "Content-Type": "image/png" } });
    },
  });
  return {
    calls,
    request: (query = "") => handler(new Request(
      `https://platform.example/api/evidence/google/v1/assignment-preview?classId=class&fileId=file${query}`,
    )),
  };
}

test("preview requires an authenticated teacher and assigned file before calling Google", async () => {
  for (const [options, status] of [[{ teacher: null }, 401], [{ allowed: false }, 403]]) {
    const { request, calls } = fixture(options);
    assert.equal((await request()).status, status);
    assert.equal(calls.length, 0);
  }
});

test("preview rejects files owned by another account", async () => {
  const { request, calls } = fixture({ owned: false });
  assert.equal((await request()).status, 403);
  assert.equal(calls.length, 1);
});

test("only reads slide pages when Google reports a new file version", async () => {
  const { request, calls } = fixture();
  assert.deepEqual(await (await request("&knownVersion=3")).json(), { unchanged: true });
  assert.equal(calls.length, 1);
  assert.deepEqual(await (await request()).json(), { format: "slides", version: "3", pages: ["slide1"] });
});

test("proxies thumbnail bytes privately without sending the teacher token to the image URL", async () => {
  const { request, calls } = fixture();
  const result = await request("&view=thumbnail&page=slide1");
  assert.equal(result.status, 200);
  assert.equal(result.headers.get("Cache-Control"), "private, no-store");
  assert.equal(await result.text(), "image");
  assert.equal(calls.at(-1).headers, undefined);
});
