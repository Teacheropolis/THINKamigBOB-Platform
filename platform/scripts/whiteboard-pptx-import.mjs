import { createWhiteboardObject } from "./whiteboard-objects.mjs";

const shapes = new Map([["rect", "rectangle"], ["roundRect", "rectangle"], ["ellipse", "ellipse"],
  ["triangle", "triangle"], ["diamond", "diamond"], ["line", "line"], ["straightConnector1", "line"]]);
const pictureTypes = { png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", webp: "image/webp", gif: "image/gif" };
const children = (node, name) => [...(node?.children ?? [])].filter((child) => child.localName === name);
const child = (node, name) => children(node, name)[0];

function color(node) {
  const value = child(child(node, "solidFill"), "srgbClr")?.getAttribute("val");
  return /^[0-9a-f]{6}$/i.test(value ?? "") ? `#${value}` : undefined;
}

function fileDataUrl(bytes, type) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(new Blob([bytes], { type }));
  });
}

export async function importWhiteboardPptx(file) {
  if (file.size > 15 * 1024 * 1024) throw new Error("Choose a PowerPoint deck no larger than 15 MB.");
  const zipLibrary = new URL("../assets/vendor/fflate/fflate.mjs", new URL("./scripts/", document.baseURI));
  const { unzipSync } = await import(zipLibrary.href);
  let unpackedSize = 0;
  const archive = unzipSync(new Uint8Array(await file.arrayBuffer()), { filter(entry) {
    if (!/^ppt\/(?:presentation\.xml|_rels\/presentation\.xml\.rels|slides\/(?:_rels\/)?[^/]+|media\/[^/]+)$/.test(entry.name)) return false;
    unpackedSize += entry.originalSize;
    if (unpackedSize > 35 * 1024 * 1024) throw new Error("The expanded PowerPoint deck is too large.");
    return true;
  } });
  const decoder = new TextDecoder();
  function xml(path) {
    if (!archive[path]) return null;
    const source = decoder.decode(archive[path]);
    if (/<!DOCTYPE/i.test(source)) throw new Error("This deck contains unsupported XML.");
    const document = new DOMParser().parseFromString(source, "application/xml");
    if (document.querySelector("parsererror")) throw new Error("This PowerPoint deck could not be read.");
    return document.documentElement;
  }

  function relationshipTargets(path) {
    const slash = path.lastIndexOf("/");
    const folder = path.slice(0, slash + 1);
    const filename = path.slice(slash + 1);
    const rels = xml(`${folder}_rels/${filename}.rels`);
    return new Map(children(rels, "Relationship").filter((link) => link.getAttribute("TargetMode") !== "External")
      .map((link) => [link.getAttribute("Id"), new URL(link.getAttribute("Target"), `https://pptx.invalid/${path}`).pathname.slice(1)]));
  }

  const presentation = xml("ppt/presentation.xml");
  const slideList = children(child(presentation, "sldIdLst"), "sldId");
  if (!slideList.length || slideList.length > 20) throw new Error("Choose a PowerPoint deck with 1–20 slides.");
  const size = child(presentation, "sldSz");
  const width = Number(size?.getAttribute("cx"));
  const height = Number(size?.getAttribute("cy"));
  if (!(width > 0 && height > 0)) throw new Error("This deck has an invalid slide size.");
  const scale = Math.min(900 / width, 520 / height);
  const relationshipId = (node, name) => [...(node?.attributes ?? [])].find((attribute) =>
    attribute.localName === name && attribute.namespaceURI?.endsWith("/relationships"))?.value;
  const deckTargets = relationshipTargets("ppt/presentation.xml");
  const pictures = new Map();
  const pages = [];
  let skipped = 0;

  for (const slide of slideList) {
    const path = deckTargets.get(relationshipId(slide, "id"));
    const tree = path && child(child(xml(path), "cSld"), "spTree");
    if (!tree) throw new Error("A slide is missing from this deck.");
    const targets = relationshipTargets(path);
    const objects = [];
    for (const item of tree.children) {
      if (["nvGrpSpPr", "grpSpPr", "extLst"].includes(item.localName)) continue;
      if (!["sp", "pic", "cxnSp"].includes(item.localName)) { skipped++; continue; }
      const properties = child(item, "spPr");
      const transform = child(properties, "xfrm");
      const offset = child(transform, "off");
      const extent = child(transform, "ext");
      if (!offset || !extent) { skipped++; continue; }
      const bounds = {
        x: Number(offset.getAttribute("x")) * scale, y: Number(offset.getAttribute("y")) * scale,
        width: Number(extent.getAttribute("cx")) * scale, height: Number(extent.getAttribute("cy")) * scale,
        rotation: (Number(transform.getAttribute("rot")) || 0) * Math.PI / 10_800_000,
      };
      if (!Object.values(bounds).every(Number.isFinite)) { skipped++; continue; }
      if (item.localName === "pic") {
        const blip = child(child(item, "blipFill"), "blip");
        const target = targets.get(relationshipId(blip, "embed"));
        const type = target && pictureTypes[target.split(".").at(-1).toLowerCase()];
        if (!type || !archive[target] || archive[target].byteLength > 3 * 1024 * 1024) { skipped++; continue; }
        if (!pictures.has(target)) pictures.set(target, await fileDataUrl(archive[target], type));
        objects.push(createWhiteboardObject("image", { ...bounds, src: pictures.get(target) }));
        continue;
      }
      const text = child(item, "txBody");
      const geometry = child(properties, "prstGeom")?.getAttribute("prst");
      const line = child(properties, "ln");
      const fill = color(properties);
      const type = shapes.get(geometry);
      const isTextBox = child(child(item, "nvSpPr"), "cNvSpPr")?.getAttribute("txBox") === "1";
      if (type && (!isTextBox || fill || color(line))) {
        const arrow = type === "line" && child(line, "tailEnd") && child(line, "tailEnd").getAttribute("type") !== "none";
        const flipped = (name) => ["1", "true"].includes(transform.getAttribute(name));
        if (type === "line") {
          if (flipped("flipH")) { bounds.x += bounds.width; bounds.width *= -1; }
          if (flipped("flipV")) { bounds.y += bounds.height; bounds.height *= -1; }
        }
        objects.push(createWhiteboardObject(arrow ? "arrow" : type, {
          ...bounds, fillColor: fill, color: color(line) ?? "#12384d",
          size: Math.max(1, (Number(line?.getAttribute("w")) || 12700) * scale),
        }));
      } else if (!text) skipped++;
      let textY = bounds.y + 3;
      for (const paragraph of children(text, "p")) {
        const runs = children(paragraph, "r");
        const content = runs.map((run) => child(run, "t")?.textContent ?? "").join("");
        if (!content) continue;
        const style = child(runs[0], "rPr");
        const fontSize = Math.max(9, (Number(style?.getAttribute("sz")) || 1800) * 127 * scale);
        objects.push(createWhiteboardObject("text", {
          ...bounds, x: bounds.x + 3, y: textY, height: Math.ceil(fontSize * 1.2),
          text: content, fontSize, bold: style?.getAttribute("b") === "1",
          italic: style?.getAttribute("i") === "1", color: color(style) ?? "#12384d",
        }));
        textY += Math.ceil(fontSize * 1.2);
      }
    }
    pages.push({ title: `Slide ${pages.length + 1}`, objects });
  }
  return { title: file.name.replace(/\.pptx$/i, "").slice(0, 60) || "Imported PowerPoint", pages, skipped };
}
