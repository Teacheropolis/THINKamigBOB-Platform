// A live camera is a video stream internally. Wait for an actual decoded
// frame before enabling the still-photo shutter.
export function cameraFrameReady(video) {
  return video.readyState >= 2 && video.videoWidth > 0 && video.videoHeight > 0;
}

// A sandboxed srcdoc may have a decoded stream but never paint it. Check a
// tiny portion of the actual painted canvas; no image is saved or sent.
export function cameraViewfinderHasPixels(canvas, context) {
  if (!canvas.width || !canvas.height) return false;
  const sample = context.getImageData(Math.floor(canvas.width / 2), Math.floor(canvas.height / 2), 1, 1);
  return sample.data[3] > 0;
}

export async function startCameraPreview(video, viewfinder, stream, isCurrent, {
  requestFrame = (callback) => requestAnimationFrame(callback),
  cancelFrame = (id) => cancelAnimationFrame(id),
  timeoutMs = 8000,
} = {}) {
  video.muted = true;
  video.playsInline = true;
  video.controls = false;
  video.srcObject = stream;
  video.hidden = false;
  let request;
  let timeout;
  let stopped = false;
  const stop = () => {
    stopped = true;
    clearTimeout(timeout);
    if (request !== undefined) cancelFrame(request);
    if (video.srcObject === stream) {
      video.pause();
      video.srcObject = null;
      video.hidden = true;
      if (viewfinder) viewfinder.hidden = true;
    }
  };
  try {
    const ready = new Promise((resolve, reject) => {
      const check = () => {
        if (!isCurrent() || stopped) { reject(new Error("Camera canceled")); return; }
        if (cameraFrameReady(video)) { resolve(); return; }
        request = requestFrame(check);
      };
      check();
    });
    const deadline = new Promise((_, reject) => {
      timeout = setTimeout(() => reject(new Error("No camera frame")), timeoutMs);
    });
    // Handle both promises together, including rejection before a frame arrives.
    await Promise.race([Promise.all([video.play(), ready]), deadline]);
    clearTimeout(timeout);
    if (!isCurrent()) throw new Error("Camera canceled");
    if (viewfinder) {
      const context = viewfinder.getContext("2d");
      if (!context) throw new Error("Camera viewfinder unavailable");
      let painted = false;
      await new Promise((resolve, reject) => {
        const paintDeadline = setTimeout(() => reject(new Error("No visible camera image")), timeoutMs);
        timeout = paintDeadline;
        const draw = () => {
          if (stopped || !isCurrent()) { reject(new Error("Camera canceled")); return; }
          try {
            if (cameraFrameReady(video)) {
              if (viewfinder.width !== video.videoWidth) viewfinder.width = video.videoWidth;
              if (viewfinder.height !== video.videoHeight) viewfinder.height = video.videoHeight;
              context.drawImage(video, 0, 0);
              if (!painted && cameraViewfinderHasPixels(viewfinder, context)) {
                painted = true;
                clearTimeout(paintDeadline);
                viewfinder.hidden = false;
                resolve();
              }
            }
            request = requestFrame(draw);
          } catch (error) {
            if (!painted) reject(error);
          }
        };
        draw();
      });
    }
    return stop;
  } catch (error) {
    stop();
    throw error;
  }
}

export async function captureCameraPhoto(video, page) {
  if (!cameraFrameReady(video)) throw new Error("Camera frame not ready");
  const canvas = page.createElement("canvas");
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Photo capture unavailable");
  context.drawImage(video, 0, 0);
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => blob?.size ? resolve(blob) : reject(new Error("No photo captured")), "image/jpeg", 0.9);
  });
}

// The standalone camera check verified that a visible top-level native video
// receives the physical camera feed. Keep photo capture outside the sandboxed
// practice iframe; hand back only the JPEG selected by the teacher.
export function mountPracticePhotoCamera(panel, frame, {
  getMedia = (constraints) => navigator.mediaDevices.getUserMedia(constraints),
  startPreview = startCameraPreview,
  takePhoto = captureCameraPhoto,
} = {}) {
  const control = new AbortController();
  const options = { signal: control.signal };
  const video = panel.querySelector("[data-practice-photo-live]");
  const status = panel.querySelector("[data-practice-photo-status]");
  const shutter = panel.querySelector("[data-practice-photo-shutter]");
  const retry = panel.querySelector("[data-practice-photo-retry]");
  const cancel = panel.querySelector("[data-practice-photo-cancel]");
  const selector = panel.querySelector("[data-practice-photo-devices]");
  const selectorLabel = panel.querySelector("[data-practice-photo-device-label]");
  let generation = 0;
  let request;
  let stream;
  let stop;

  function release() {
    generation++;
    stop?.();
    stop = null;
    stream?.getTracks().forEach(track => track.stop());
    stream = null;
    video.hidden = true;
    shutter.disabled = true;
    retry.disabled = false;
    if (selectorLabel) selectorLabel.hidden = true;
  }

  function close() {
    const wasOpen = !panel.hidden;
    release();
    request = null;
    panel.hidden = true;
    if (wasOpen && frame.isConnected) frame.hidden = false;
  }

  function current(id, activeRequest) {
    return !control.signal.aborted && generation === id && request === activeRequest
      && !panel.hidden && activeRequest.isActive();
  }

  async function connect(deviceId) {
    if (!request || !request.isActive() || panel.hidden) return;
    release();
    const activeRequest = request;
    const id = generation;
    status.textContent = "Opening camera…";
    retry.hidden = true;
    retry.disabled = true;
    let next;
    try {
      // Use the same default camera selection as the working standalone check.
      next = await getMedia({ video: deviceId ? { deviceId: { exact: deviceId } } : true, audio: false });
      if (!current(id, activeRequest)) { next.getTracks().forEach(track => track.stop()); return; }
      stream = next;
      const stopVideo = await startPreview(video, null, next, () => current(id, activeRequest));
      if (!current(id, activeRequest)) { stopVideo(); next.getTracks().forEach(track => track.stop()); return; }
      stop = stopVideo;
      status.textContent = "Aim your camera. If you see your picture, select Take Photo.";
      shutter.disabled = false;
      retry.hidden = true;
      // Allow choosing another physical camera on flip-screen Chromebooks.
      if (selector && selectorLabel && typeof navigator !== "undefined" && navigator.mediaDevices?.enumerateDevices) {
        void navigator.mediaDevices.enumerateDevices().then(devices => {
          if (!current(id, activeRequest)) return;
          const cameras = devices.filter(device => device.kind === "videoinput");
          if (cameras.length < 2) return;
          const selected = next.getVideoTracks()[0]?.getSettings().deviceId;
          selector.replaceChildren(...cameras.map((device, index) => {
            const option = panel.ownerDocument.createElement("option");
            option.value = device.deviceId;
            option.textContent = device.label || "Camera " + (index + 1);
            option.selected = device.deviceId === selected;
            return option;
          }));
          selectorLabel.hidden = false;
        }).catch(() => {});
      }
    } catch (error) {
      next?.getTracks().forEach(track => track.stop());
      if (!current(id, activeRequest)) return;
      release();
      retry.hidden = false;
      status.textContent = error.name === "NotAllowedError"
        ? "Camera access was blocked. Allow access and try again, or choose a photo file."
        : "The camera did not start. Try again or choose a photo file.";
    } finally {
      if (request === activeRequest) retry.disabled = false;
    }
  }

  async function open(activeRequest) {
    close();
    request = activeRequest;
    if (!request.isActive()) { close(); return; }
    panel.hidden = false;
    frame.hidden = true;
    panel.querySelector("h3")?.focus();
    await connect();
  }

  async function capture() {
    const activeRequest = request;
    const id = generation;
    if (!activeRequest || shutter.disabled || !current(id, activeRequest) || !cameraFrameReady(video)) return;
    shutter.disabled = true;
    try {
      const blob = await takePhoto(video, panel.ownerDocument);
      if (!current(id, activeRequest)) return;
      close();
      activeRequest.onPhoto(new File([blob], "Photo-" + Date.now() + ".jpg", { type: "image/jpeg" }));
    } catch {
      if (!current(id, activeRequest)) return;
      status.textContent = "No photo was captured. Try Take Photo again.";
      shutter.disabled = false;
    }
  }

  function cancelCapture() {
    const activeRequest = request;
    close();
    activeRequest?.onCancel();
  }

  shutter.addEventListener("click", capture, options);
  retry.addEventListener("click", () => void connect(), options);
  cancel.addEventListener("click", cancelCapture, options);
  selector?.addEventListener("change", () => void connect(selector.value), options);
  panel.ownerDocument.addEventListener("visibilitychange", () => {
    if (panel.ownerDocument.hidden && request) cancelCapture();
  }, options);
  return { open, close, capture, dispose() { close(); control.abort(); } };
}

export function mountStudentEvidenceDemo({ document: page, renderMarkup, types, projectUrl, isActive, photoCamera }) {
  const region = page.querySelector("[data-evidence-foundation]");
  const events = new AbortController();
  const demo = { draft: null, items: [], logOpen: false, notice: "" };
  let stream;
  let recorder;
  let stopPreview;
  let cameraVideo;
  let opening = false;
  let capturing = false;

  function stopCamera() {
    stopPreview?.();
    stopPreview = null;
    photoCamera?.close();
    cameraVideo = null;
    opening = false;
    capturing = false;
    if (recorder?.state === "recording") recorder.stop();
    recorder = null;
    stream?.getTracks().forEach((track) => track.stop());
    stream = null;
  }

  function resetDraft() {
    const old = demo.draft;
    demo.draft = null;
    stopCamera();
    if (old?.previewUrl) URL.revokeObjectURL(old.previewUrl);
    if (old?.fileUrl) URL.revokeObjectURL(old.fileUrl);
  }

  function cleanup() {
    events.abort();
    resetDraft();
    demo.items.forEach((entry) => {
      if (entry.demoMediaUrl) URL.revokeObjectURL(entry.demoMediaUrl);
      if (entry.demoFileUrl) URL.revokeObjectURL(entry.demoFileUrl);
    });
    demo.items.length = 0;
    photoCamera?.dispose();
  }

  function checkTime() {
    return !events.signal.aborted && isActive();
  }

  if (!region) return cleanup;

  const cameraType = (type) => type === types.PHOTO || type === types.VIDEO;
  const linkType = (type) => type === types.SLIDES || type === types.LINK;
  const find = (selector) => region.querySelector(selector);
  const render = () => { find(".platform-evidence-workspace").outerHTML = renderMarkup(demo); };
  function error(message) {
    const output = find("[data-evidence-error]");
    if (!output) { demo.notice = message; render(); return; }
    output.hidden = false;
    output.textContent = message;
  }

  function start(type, googleProject) {
    resetDraft();
    demo.notice = "";
    demo.draft = { type, googleProject };
    render();
    find("#evidence-capture-title")?.focus();
    if (cameraType(type)) void openCamera();
  }

  function stage(file, type = demo.draft?.type) {
    if (!file || !checkTime()) return;
    const inferred = file.type.startsWith("image/") ? types.PHOTO : file.type.startsWith("video/") ? types.VIDEO : types.MORE;
    const chosen = type || inferred;
    if ((chosen === types.PHOTO || chosen === types.SCREENSHOT) && inferred !== types.PHOTO ||
        chosen === types.VIDEO && inferred !== types.VIDEO) {
      error(chosen === types.VIDEO ? "Choose a video file." : "Choose an image file.");
      return;
    }
    resetDraft();
    demo.draft = {
      type: chosen, fileName: file.name, detail: file.name, hasSelection: true,
      previewUrl: chosen === types.MORE ? "" : URL.createObjectURL(file),
      fileUrl: chosen === types.MORE ? URL.createObjectURL(file.slice(0, file.size, "application/octet-stream")) : "",
    };
    render();
    find("#evidence-capture-title")?.focus();
  }

  async function openCamera() {
    const draft = demo.draft;
    const output = find("[data-evidence-camera-status]");
    const embeddedVideo = find("[data-evidence-camera-preview]");
    const viewfinder = find("[data-evidence-photo-viewfinder]");
    const capture = find('[data-action="evidence-camera-capture"]');
    const retry = find('[data-action="evidence-camera-open"]');
    if (!draft || !output || !embeddedVideo || !capture || !retry || stream || opening) return;
    if (draft.type === types.PHOTO && photoCamera) {
      const active = () => checkTime() && draft === demo.draft && output.isConnected;
      await photoCamera.open({
        isActive: active,
        onPhoto: (file) => { if (active()) stage(file, types.PHOTO); },
        onCancel: () => { if (active()) { output.textContent = "Camera closed. Open Camera or choose a photo file."; retry.hidden = false; } },
      });
      return;
    }
    opening = true;
    const video = embeddedVideo;
    cameraVideo = video;
    retry.disabled = true;
    capture.hidden = true;
    output.textContent = "Opening camera…";
    let next;
    const active = () => checkTime() && draft === demo.draft && output.isConnected;
    try {
      const recording = draft.type === types.VIDEO;
      try {
        next = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" } }, audio: recording });
      } catch (error) {
        if (!recording || !active() || !["NotAllowedError", "NotFoundError", "NotReadableError"].includes(error.name)) throw error;
        next = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      }
      if (!active()) { next.getTracks().forEach((track) => track.stop()); return; }
      stream = next;
      const stop = await startCameraPreview(video, viewfinder, next, () => active() && stream === next);
      if (!active() || stream !== next) { stop(); next.getTracks().forEach((track) => track.stop()); return; }
      stopPreview = stop;
      capture.hidden = false;
      retry.hidden = true;
      output.textContent = recording ? "Camera ready. Select Start Recording." : "Ready! Aim your camera, then select Take Photo.";
    } catch (error) {
      next?.getTracks().forEach((track) => track.stop());
      if (active()) {
        if (stream === next) stream = null;
        cameraVideo = null;
        retry.hidden = false;
        capture.hidden = true;
        output.textContent = error.name === "NotAllowedError"
          ? "Camera access is blocked. Allow your camera, then try again or choose a photo file."
          : "No visible camera picture. Check your camera or open this preview in a regular Chrome window. You can also choose a photo file.";
      }
    } finally {
      if (active()) { opening = false; retry.disabled = false; }
    }
  }

  async function capture(button) {
    const draft = demo.draft;
    const video = cameraVideo;
    const output = find("[data-evidence-camera-status]");
    if (!stream || !draft || !video) return;
    if (!cameraFrameReady(video)) {
      if (output) output.textContent = "Wait for the live picture, then try again.";
      return;
    }
    if (draft.type === types.PHOTO) {
      if (capturing) return;
      capturing = true;
      button.disabled = true;
      try {
        const blob = await captureCameraPhoto(video, page);
        if (draft === demo.draft && checkTime()) stage(new File([blob], "Demo photo.jpg", { type: "image/jpeg" }), draft.type);
      } catch {
        if (draft === demo.draft) error("No photo was captured. Try Take Photo again or choose a file.");
      } finally {
        if (draft === demo.draft) { capturing = false; button.disabled = false; }
      }
      return;
    }
    if (recorder?.state === "recording") { recorder.stop(); return; }
    try {
      const recording = new MediaRecorder(stream);
      const chunks = [];
      recording.addEventListener("dataavailable", (event) => { if (event.data.size) chunks.push(event.data); });
      recording.addEventListener("stop", () => {
        if (draft !== demo.draft || !chunks.length) return;
        const mime = recording.mimeType || chunks[0].type || "video/webm";
        stage(new File(chunks, mime.startsWith("video/mp4") ? "Demo video.mp4" : "Demo video.webm", { type: mime }), draft.type);
      });
      recording.start();
      recorder = recording;
      button.textContent = "Stop Recording";
    } catch { error("Recording is unavailable. You can still choose a video file."); }
  }

  function save() {
    const draft = demo.draft;
    if (!draft) return;
    const link = linkType(draft.type) ? projectUrl(find("[data-evidence-project-url]")?.value, draft.type) : "";
    const detail = linkType(draft.type) ? link : draft.type === types.REFLECTION
      ? find("[data-evidence-reflection]").value.trim() : draft.fileName;
    if (!detail) { error(linkType(draft.type) ? "Paste a valid HTTPS project link." : "Add evidence before saving."); return; }
    const label = find("[data-evidence-label-input]")?.value.trim() || find("[data-evidence-project-title]")?.value.trim();
    demo.items.unshift({
      id: String(demo.items.length + 1), savedAt: Date.now(), type: draft.type,
      title: label || draft.fileName || draft.type, detail, projectUrl: link,
      activity: find(".platform-evidence-context strong").textContent,
      demoMediaUrl: draft.previewUrl, demoFileUrl: draft.fileUrl, fileName: draft.fileName,
    });
    draft.previewUrl = "";
    draft.fileUrl = "";
    resetDraft();
    demo.logOpen = true;
    demo.notice = "Saved in this demo.";
    render();
    find("#evidence-log-title")?.focus();
  }

  region.addEventListener("click", (event) => {
    if (!checkTime()) return;
    const button = event.target.closest("button[data-action]");
    switch (button?.dataset.action) {
      case "evidence-start": start(button.dataset.evidenceType, button.dataset.googleProject); break;
      case "evidence-camera-open": void openCamera(); break;
      case "evidence-camera-capture": capture(button); break;
      case "evidence-save": save(); break;
      case "evidence-retake": start(demo.draft.type, demo.draft.googleProject); break;
      case "evidence-cancel": resetDraft(); render(); break;
      case "evidence-open-log":
        demo.logOpen = !demo.logOpen;
        find("#student-evidence-log").hidden = !demo.logOpen;
        button.setAttribute("aria-expanded", String(demo.logOpen));
        button.textContent = demo.logOpen ? "Close Evidence Log" : "Open Evidence Log";
        break;
    }
  }, { signal: events.signal });
  region.addEventListener("submit", (event) => {
    const form = event.target;
    if (form.dataset.form !== "rename-evidence") return;
    event.preventDefault();
    if (!checkTime()) return;
    const title = form.elements.label.value.trim();
    const entry = demo.items.find((item) => item.id === form.dataset.evidenceId);
    const status = form.querySelector('[role="status"]');
    if (!title || !entry) { status.textContent = "Enter a label first."; return; }
    entry.title = title;
    form.closest("li").querySelector("[data-evidence-label]").textContent = title;
    status.textContent = "Label saved in this demo.";
  }, { signal: events.signal });
  region.addEventListener("change", (event) => {
    if (event.target.matches("[data-evidence-file]")) {
      stage(event.target.files[0], event.target.closest(".platform-evidence-drop") ? "" : demo.draft?.type);
    }
  }, { signal: events.signal });
  region.addEventListener("dragover", (event) => {
    if (event.target.closest(".platform-evidence-drop, .platform-evidence-capture")) event.preventDefault();
  }, { signal: events.signal });
  region.addEventListener("drop", (event) => {
    if (!event.target.closest(".platform-evidence-drop, .platform-evidence-capture")) return;
    event.preventDefault();
    stage(event.dataTransfer.files[0], event.target.closest(".platform-evidence-file") ? demo.draft?.type : "");
  }, { signal: events.signal });
  page.addEventListener("paste", (event) => {
    const image = [...(event.clipboardData?.files || [])].find((file) => file.type.startsWith("image/"));
    if (image && !event.target.closest?.("input, textarea, [contenteditable]")) {
      event.preventDefault();
      stage(image, types.SCREENSHOT);
    }
  }, { signal: events.signal });

  // Leaving the Evidence Vault must immediately release the camera. Preserve
  // saved practice evidence, but require reopening an unfinished capture.
  cleanup.pauseCamera = () => {
    if (!demo.draft || !cameraType(demo.draft.type) || demo.draft.hasSelection) return;
    resetDraft();
    render();
  };
  render();
  return cleanup;
}
