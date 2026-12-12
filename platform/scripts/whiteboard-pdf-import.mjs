export async function importWhiteboardPdf(file) {
  if (file.size > 15 * 1024 * 1024) throw new Error("Choose a PDF no larger than 15 MB.");
  const library = new URL("../assets/vendor/pdfjs/pdf.min.mjs", new URL("./scripts/", document.baseURI));
  const pdf = await import(library.href);
  pdf.GlobalWorkerOptions.workerSrc = new URL("./pdf.worker.min.mjs", library).href;
  const task = pdf.getDocument({ data: await file.arrayBuffer(), isEvalSupported: false, useWasm: false, stopAtErrors: true });
  try {
    const document = await task.promise;
    if (document.numPages > 20) throw new Error("Choose a PDF with 20 pages or fewer.");
    const pages = [];
    for (let index = 1; index <= document.numPages; index++) {
      const page = await document.getPage(index);
      const base = page.getViewport({ scale: 1 });
      const viewport = page.getViewport({ scale: Math.min(1350 / base.width, 780 / base.height) });
      const canvas = globalThis.document.createElement("canvas");
      canvas.width = Math.ceil(viewport.width);
      canvas.height = Math.ceil(viewport.height);
      await page.render({ canvasContext: canvas.getContext("2d"), viewport, background: "#ffffff" }).promise;
      pages.push({ title: `Page ${index}`, objects: [], backgroundSrc: canvas.toDataURL("image/jpeg", 0.78) });
      page.cleanup();
    }
    return { title: file.name.replace(/\.pdf$/i, "").slice(0, 60) || "Imported PDF", pages };
  } finally { await task.destroy(); }
}
