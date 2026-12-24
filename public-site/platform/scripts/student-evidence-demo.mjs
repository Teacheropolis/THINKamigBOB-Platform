import {templateLink,templateError} from './slides-template.mjs';
import {cameraSave,savedCapture} from './step-capture.mjs';
import {countdown} from './recording-countdown.mjs';
export function mountStudentEvidenceDemo({ document: page, renderMarkup, types, projectUrl, isActive, initialItems=[] }) {
  const region = page.querySelector("[data-evidence-foundation]");
  const events = new AbortController();
  const demo = { draft: null, items: [...initialItems], logOpen: false, notice: "" };
  let stream;
  let recorder, cancelCountdown, limit;

  function stopCamera() {
    cancelCountdown?.();clearTimeout(limit);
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
    if (cameraType(type)) find("[data-camera-example]")?.scrollIntoView({block:"center"});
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
    const open = find('[data-action="evidence-camera-open"]');
    if (!draft || !output || stream || !open || open.disabled || !cameraType(draft.type)) return;
    open.disabled = true;
    output.textContent = "Opening camera…";
    try {
      const next = await navigator.mediaDevices.getUserMedia({ video: true, audio: draft.type === types.VIDEO });
      if (!checkTime() || draft !== demo.draft || stream) {
        next.getTracks().forEach((track) => track.stop());
        return;
      }
      stream = next;
      const video = find("[data-evidence-camera-preview]");
      video.srcObject = stream;
      video.hidden = false;
      await video.play();
      if (!checkTime() || stream !== next || draft !== demo.draft) return;
      find('[data-action="evidence-camera-capture"]').hidden = false;
      find('[data-action="evidence-camera-open"]').hidden = true;
      find("[data-camera-example]").hidden=true;
      output.textContent = "Camera ready.";
    } catch {
      if (draft===demo.draft && output.isConnected) {
        stopCamera();
        open.disabled=false;
        find("[data-evidence-camera-preview]").hidden=true;
        output.textContent = "Camera unavailable. Ask your teacher for help or choose a file.";
      }
    }
  }

  function capture(button) {
    const draft = demo.draft;
    const video = find("[data-evidence-camera-preview]");
    if (!video?.videoWidth || !stream || !draft) return;
    if (draft.type === types.PHOTO) {
      const canvas = page.createElement("canvas");
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      canvas.getContext("2d").drawImage(video, 0, 0);
      canvas.toBlob((blob) => {
        if (blob && draft === demo.draft) {stage(new File([blob], "Demo photo.jpg", { type: "image/jpeg" }), draft.type);cameraSave(region)}
      }, "image/jpeg");
      return;
    }
    if (recorder?.state === "recording") { draft.saveVideo=true; recorder.stop(); return; }
    const output=find("[data-evidence-camera-status]");
    const source=stream;
    cancelCountdown=countdown(button,output,
      ()=>checkTime()&&draft===demo.draft&&source===stream&&source.active,
      ()=>recordVideo(button,draft,output),video);
  }

  function recordVideo(button,draft,output) {
    try {
      const recording = new MediaRecorder(stream);
      const chunks = [];
      recording.addEventListener("dataavailable", (event) => { if (event.data.size) chunks.push(event.data); });
      recording.addEventListener("stop", () => {
        if (draft !== demo.draft || !chunks.length) return;
        const mime = recording.mimeType || chunks[0].type || "video/webm";
        stage(new File(chunks, mime.startsWith("video/mp4") ? "Demo video.mp4" : "Demo video.webm", { type: mime }), draft.type);
        if(draft.saveVideo)cameraSave(region);
      });
      recording.start();
      recorder = recording;
      output.textContent="Recording…";
      limit=setTimeout(()=>{if(recording.state==="recording")recording.stop()},30000);
      button.textContent = region.dataset.stepTitle?"Stop & save video":"Stop Recording";
    } catch { error("Recording is unavailable. You can still choose a video file."); }
  }

  function save() {
    const draft = demo.draft;
    if (!draft) return;
    if(linkType(draft.type)&&templateLink(find("[data-evidence-project-url]")?.value)){error(templateError);return}
    const link = linkType(draft.type) ? projectUrl(find("[data-evidence-project-url]")?.value, draft.type) : "";
    const detail = linkType(draft.type) ? link : draft.type === types.REFLECTION
      ? find("[data-evidence-reflection]").value.trim() : draft.fileName;
    if (!detail) { error(linkType(draft.type) ? "Paste a valid HTTPS project link." : "Add evidence before saving."); return; }
    const label = find("[data-evidence-label-input]")?.value.trim() || find("[data-evidence-project-title]")?.value.trim();
    demo.items.unshift({
      id: String(demo.items.length + 1), savedAt: Date.now(), type: draft.type,
      title: label || region.dataset.stepTitle || draft.fileName || draft.type, detail, projectUrl: link,
      activity: region.dataset.stepTitle || find(".platform-evidence-context strong").textContent,
      demoMediaUrl: draft.previewUrl, demoFileUrl: draft.fileUrl, fileName: draft.fileName,
    });
    draft.previewUrl = "";
    draft.fileUrl = "";
    resetDraft();
    demo.logOpen = true;
    demo.notice = "Saved in this demo.";
    render();
    find("#evidence-log-title")?.focus();
    savedCapture(region,draft.type);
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

  cleanup.addWriting=(title,detail,demoMediaUrl)=>{
   const item={id:String(demo.items.length+1),activity:'Bridge Challenge',type:types.REFLECTION,title,detail,savedAt:Date.now(),fromFeedback:true,demoMediaUrl};
   demo.items.unshift(item);demo.logOpen=true;
   if(!demo.draft)render();
  };
  cleanup.canStageScreenshot = () => checkTime() && region.isConnected &&
    !region.matches('[aria-disabled="true"]') && !demo.draft;
  cleanup.stageScreenshot = file => {
    if (!cleanup.canStageScreenshot() || !file?.type?.startsWith("image/")) return false;
    stage(file, types.SCREENSHOT);
    return true;
  };
  render();
  return cleanup;
}
