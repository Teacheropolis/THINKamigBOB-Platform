import test from "node:test";
import assert from "node:assert/strict";
import { startCameraPreview, captureCameraPhoto, cameraFrameReady, cameraViewfinderHasPixels, mountPracticePhotoCamera } from "../../platform/scripts/student-evidence-demo.mjs";

function videoFixture() {
  return {
    readyState: 0, videoWidth: 0, videoHeight: 0, hidden: true, controls: true,
    playCalled: false, pauseCalled: false,
    play() { this.playCalled = true; return Promise.resolve(); },
    pause() { this.pauseCalled = true; },
  };
}

test("photo viewfinder waits for a real frame, displays canvas instead of controls, and stops", async () => {
  const video = videoFixture();
  const stream = {};
  const pendingFrames = new Map();
  let frameId = 0;
  let draws = 0;
  const viewfinder = {
    hidden: true, width: 0, height: 0,
    getContext: () => ({ getImageData: () => ({data:[20,30,40,255]}), drawImage(source, x, y) { assert.equal(source, video); assert.equal(x, 0); assert.equal(y, 0); draws++; } }),
  };
  const started = startCameraPreview(video, viewfinder, stream, () => true, {
    requestFrame(callback) { pendingFrames.set(++frameId, callback); return frameId; },
    cancelFrame(id) { pendingFrames.delete(id); },
    timeoutMs: 1000,
  });
  assert.equal(video.playCalled, true);
  assert.equal(video.controls, false);
  assert.equal(viewfinder.hidden, true);
  assert.equal(cameraFrameReady(video), false);
  Object.assign(video, { readyState: 2, videoWidth: 640, videoHeight: 480 });
  const first = pendingFrames.get(1);
  pendingFrames.delete(1);
  first();
  const stop = await started;
  assert.equal(viewfinder.hidden, false);
  assert.equal(viewfinder.width, 640);
  assert.equal(viewfinder.height, 480);
  assert.equal(draws, 1);
  stop();
  assert.equal(pendingFrames.size, 0);
  assert.equal(video.srcObject, null);
  assert.equal(video.pauseCalled, true);
  assert.equal(viewfinder.hidden, true);
});

test("a camera without a decoded frame produces an actionable failure", async () => {
  const video = videoFixture();
  await assert.rejects(startCameraPreview(video, null, {}, () => true, {
    requestFrame() { return 1; }, cancelFrame() {}, timeoutMs: 5,
  }), /No camera frame/);
  assert.equal(video.hidden, true);
  assert.equal(video.srcObject, null);
});

test("Take Photo produces a still JPEG at the frame resolution, not a recording", async () => {
  const video = Object.assign(videoFixture(), { readyState: 2, videoWidth: 1280, videoHeight: 720 });
  let drawCount = 0;
  const photo = {
    width: 0, height: 0,
    getContext: () => ({ getImageData: () => ({data:[20,30,40,255]}), drawImage(source, x, y) { assert.equal(source, video); assert.equal(x, 0); assert.equal(y, 0); drawCount++; } }),
    toBlob(callback, type, quality) { assert.equal(type, "image/jpeg"); assert.equal(quality, 0.9); callback(new Blob(["synthetic test frame"], {type})); },
  };
  const result = await captureCameraPhoto(video, {createElement(tag) { assert.equal(tag, "canvas"); return photo; }});
  assert.equal(result.type, "image/jpeg");
  assert.equal(photo.width, 1280);
  assert.equal(photo.height, 720);
  assert.equal(drawCount, 1);
  await assert.rejects(captureCameraPhoto(videoFixture(), {}), /not ready/);
});

test("transparent camera pixels are not reported as a visible feed", () => {
  const canvas = {width: 640, height: 480};
  assert.equal(cameraViewfinderHasPixels(canvas, {getImageData: () => ({data:[0,0,0,0]})}), false);
  assert.equal(cameraViewfinderHasPixels(canvas, {getImageData: () => ({data:[0,0,0,255]})}), true);
});

function photoPanelFixture() {
  class Element extends EventTarget {
    hidden = false; disabled = false; isConnected = true;
    focus() {}
  }
  const video = Object.assign(new Element(), { readyState: 2, videoWidth: 640, videoHeight: 480, hidden: true });
  const status = new Element(), shutter = new Element(), retry = new Element(), cancel = new Element();
  const panel = new Element();
  panel.hidden = true;
  panel.ownerDocument = new EventTarget();
  const elements = new Map([
    ["[data-practice-photo-live]", video], ["[data-practice-photo-status]", status],
    ["[data-practice-photo-shutter]", shutter], ["[data-practice-photo-retry]", retry],
    ["[data-practice-photo-cancel]", cancel],
  ]);
  panel.querySelector = selector => elements.get(selector);
  return { panel, frame: new Element(), video, status, shutter, retry, cancel };
}

test("practice photo uses a visible top-level video, returns a JPEG, and releases the camera", async () => {
  const { panel, frame, video, shutter } = photoPanelFixture();
  let stops = 0, previewsStopped = 0, photo;
  const stream = { getTracks: () => [{ stop() { stops++; } }] };
  const controller = mountPracticePhotoCamera(panel, frame, {
    async getMedia(constraints) { assert.deepEqual(constraints, { video: true, audio: false }); return stream; },
    async startPreview(target, canvas, input, current) {
      assert.equal(target, video); assert.equal(canvas, null); assert.equal(input, stream);
      assert.equal(current(), true); assert.equal(frame.hidden, true); target.hidden = false;
      return () => { previewsStopped++; };
    },
    async takePhoto(target, page) {
      assert.equal(target, video); assert.equal(page, panel.ownerDocument);
      return new Blob(["fixture"], { type: "image/jpeg" });
    },
  });
  await controller.open({ isActive: () => true, onPhoto: file => { photo = file; }, onCancel() {} });
  assert.equal(panel.hidden, false); assert.equal(frame.hidden, true);
  assert.equal(video.hidden, false); assert.equal(shutter.disabled, false);
  await controller.capture();
  assert.equal(photo.type, "image/jpeg"); assert.match(photo.name, /\.jpg$/);
  assert.equal(panel.hidden, true); assert.equal(frame.hidden, false);
  assert.equal(stops, 1); assert.equal(previewsStopped, 1);
  controller.dispose();
});

test("cancel closes the practice camera and releases late permission results", async () => {
  const { panel, frame, cancel } = photoPanelFixture();
  let resolveMedia, stopped = 0, cancelled = 0;
  const controller = mountPracticePhotoCamera(panel, frame, {
    getMedia: () => new Promise(resolve => { resolveMedia = resolve; }),
    startPreview: () => { assert.fail("Cancelled camera must not start."); },
  });
  const opening = controller.open({ isActive: () => true, onPhoto() {}, onCancel() { cancelled++; } });
  cancel.dispatchEvent(new Event("click"));
  resolveMedia({ getTracks: () => [{ stop() { stopped++; } }] });
  await opening;
  assert.equal(panel.hidden, true); assert.equal(frame.hidden, false);
  assert.equal(cancelled, 1); assert.equal(stopped, 1);
  controller.dispose();
});
