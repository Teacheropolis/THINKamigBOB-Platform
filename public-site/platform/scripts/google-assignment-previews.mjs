let currentPreview;

export function closeGoogleAssignmentPreview() {
  currentPreview?.abort();
  currentPreview = null;
}

export async function openGoogleAssignmentPreview(host, { classId, fileId }) {
  closeGoogleAssignmentPreview();
  const controller = new AbortController();
  currentPreview = controller;
  const { signal } = controller;
  const status = document.createElement("p");
  status.setAttribute("role", "status");
  const grid = document.createElement("div");
  grid.className = "platform-assignment-page-grid";
  host.replaceChildren(status, grid);
  let version;
  let pdfDocument;
  let observer;
  let refreshing = false;
  let refreshTimer;

  const endpoint = (fields = {}) =>
    `/api/evidence/google/v1/assignment-preview?${new URLSearchParams({ classId, fileId, ...fields })}`;

  function mediaCard(index, label) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "platform-assignment-page";
    button.setAttribute("aria-expanded", "false");
    const caption = document.createElement("span");
    caption.textContent = `${label} ${index + 1}`;
    button.append(caption);
    button.addEventListener("click", () => {
      const expanded = button.getAttribute("aria-expanded") === "true";
      button.setAttribute("aria-expanded", String(!expanded));
    }, { signal });
    grid.append(button);
    return button;
  }

  async function showPdf() {
    const response = await fetch(endpoint({ view: "pdf" }), { signal });
    if (!response.ok) throw new Error("Google couldn’t export this document. Open it in Google to review it.");
    const bytes = await response.arrayBuffer();
    const pdfPath = new URL("../assets/vendor/pdfjs/pdf.min.mjs", new URL("./scripts/", document.baseURI));
    const pdf = await import(pdfPath.href);
    if (signal.aborted) return;
    pdf.GlobalWorkerOptions.workerSrc = new URL("./pdf.worker.min.mjs", pdfPath).href;
    const task = pdf.getDocument({ data: bytes, isEvalSupported: false, useWasm: false });
    signal.addEventListener("abort", () => { if (!task.destroyed) void task.destroy(); }, { once: true });
    pdfDocument = await task.promise;
    if (signal.aborted) return;
    const renderPage = async (button, scale) => {
      try {
        const page = await pdfDocument.getPage(Number(button.dataset.page));
        if (!button.isConnected || signal.aborted) return;
        const canvas = document.createElement("canvas");
        const viewport = page.getViewport({ scale });
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        await page.render({ canvasContext: canvas.getContext("2d"), viewport }).promise;
        if (button.isConnected && !signal.aborted) {
          button.querySelector("canvas")?.remove();
          button.prepend(canvas);
        }
      } catch {
        if (!signal.aborted && button.isConnected) status.textContent = "A page preview couldn’t load.";
      }
    };
    observer = new IntersectionObserver((entries) => {
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting) continue;
        observer.unobserve(target);
        void renderPage(target, 0.45);
      }
    }, { rootMargin: "100px" });
    for (let i = 0; i < pdfDocument.numPages; i++) {
      const button = mediaCard(i, "Page");
      button.dataset.page = String(i + 1);
      observer.observe(button);
      button.addEventListener("click", () => {
        if (button.getAttribute("aria-expanded") === "true") {
          observer.unobserve(button);
          void renderPage(button, 1);
        }
      }, { signal });
    }
  }

  async function refresh() {
    if (!host.isConnected || signal.aborted) { controller.abort(); return; }
    if (refreshing || document.hidden || !host.getClientRects().length) return;
    refreshing = true;
    if (!version) status.textContent = "Loading the latest saved work…";
    try {
      const res = await fetch(endpoint({ ...(version ? { knownVersion: version } : {}) }), { signal });
      const manifest = await res.json();
      if (!res.ok) throw new Error(manifest.error === "connect-teacher-drive" || manifest.error === "google-file-permission-required"
        ? "Connect your teacher’s Google Drive and give THINKamigBOB access to this file, or use Open in Google."
        : "Google previews are unavailable. Open the assignment in Google to review it.");
      if (signal.aborted || manifest.unchanged) return;
      if (pdfDocument && !pdfDocument.destroyed) await pdfDocument.destroy();
      pdfDocument = null;
      observer?.disconnect();
      grid.replaceChildren();
      if (manifest.format === "pdf") await showPdf();
      else manifest.pages.forEach((page, index) => {
        const button = mediaCard(index, "Slide");
        const image = document.createElement("img");
        image.alt = `Preview of slide ${index + 1}`;
        image.loading = "lazy";
        image.src = endpoint({ view: "thumbnail", page, version: manifest.version });
        image.addEventListener("error", () => {
          if (!signal.aborted) status.textContent = "Some slide previews couldn’t load. Use Open in Google to view the file.";
        }, { signal });
        button.prepend(image);
      });
      if (signal.aborted) return;
      version = manifest.version;
      status.textContent = "Showing saved progress. This preview checks for changes every 30 seconds.";
    } catch (error) {
      if (!signal.aborted) status.textContent = error.message;
    } finally {
      refreshing = false;
    }
  }

  signal.addEventListener("abort", () => {
    clearInterval(refreshTimer);
    observer?.disconnect();
    host.replaceChildren();
  }, { once: true });
  refreshTimer = setInterval(refresh, 30_000);
  await refresh();
}
