import { createWhiteboardObject } from "./whiteboard-objects.mjs";

const wordNamespaces = [
  "http://schemas.openxmlformats.org/wordprocessingml/2006/main",
  "http://purl.oclc.org/ooxml/wordprocessingml/main",
];

function wordText(node, namespace) {
  if (node.namespaceURI !== namespace) return "";
  switch (node.localName) {
    case "t": return node.textContent;
    case "tab": return " ";
    case "br":
    case "cr": return "\n";
    case "drawing":
    case "pict":
    case "del": return "";
    default: return Array.from(node.children, (child) => wordText(child, namespace)).join("");
  }
}

function* wrapText(text, context, width) {
  let line = "";
  for (const character of text) {
    if (character === "\n") {
      yield line;
      line = "";
      continue;
    }
    const preview = line + character;
    if (line && (preview.length > 120 || context.measureText(preview).width > width)) {
      const space = line.lastIndexOf(" ");
      yield space > 0 ? line.slice(0, space) : line;
      line = (space > 0 ? line.slice(space + 1) : "") + (space > 0 ? character : character.trimStart());
    } else line = preview;
  }
  yield line;
}

export async function importWhiteboardDocx(file) {
  if (file.size > 15 * 1024 * 1024) throw new Error("Choose a Word file no larger than 15 MB.");
  const zipLibrary = new URL("../assets/vendor/fflate/fflate.mjs", new URL("./scripts/", document.baseURI));
  const { unzipSync } = await import(zipLibrary.href);
  const part = "word/document.xml";
  const archive = unzipSync(new Uint8Array(await file.arrayBuffer()), { filter(entry) {
    if (entry.name !== part) return false;
    if (entry.originalSize > 5 * 1024 * 1024) throw new Error("The Word document text is too large to import.");
    return true;
  } });
  if (!archive[part]) throw new Error("Choose a Word document saved as .docx.");
  const source = new TextDecoder("utf-8", { fatal: true }).decode(archive[part]);
  if (/<!DOCTYPE/i.test(source)) throw new Error("This Word document contains unsupported XML.");
  const xml = new DOMParser().parseFromString(source, "application/xml");
  const namespace = xml.documentElement.namespaceURI;
  const body = xml.getElementsByTagNameNS(namespace, "body")[0];
  if (!wordNamespaces.includes(namespace) || !body) throw new Error("This Word document could not be read.");

  const context = document.createElement("canvas").getContext("2d");
  const fontSize = 22;
  const lineHeight = 29;
  const width = 820;
  context.font = `${fontSize}px Arial`;
  const pages = [];
  let objects = [];
  let y = 30;
  const finishPage = () => {
    if (objects.length) pages.push({ title: `Page ${pages.length + 1}`, objects });
    objects = [];
    y = 30;
  };
  for (const paragraph of body.getElementsByTagNameNS(namespace, "p")) {
    const text = wordText(paragraph, namespace).trim();
    if (!text) continue;
    for (const line of wrapText(text, context, width)) {
      if (y + lineHeight > 495) finishPage();
      if (pages.length >= 20) throw new Error("This document needs more than 20 whiteboard pages. Try importing a shorter section.");
      if (line.trim()) objects.push(createWhiteboardObject("text", {
        text: line.trimEnd(), x: 40, y, width, height: lineHeight, fontSize, fontFamily: "Arial", color: "#12384d",
      }));
      y += lineHeight;
    }
    y += 8;
  }
  finishPage();
  if (!pages.length) throw new Error("This Word file has no readable body text. Save it as PDF to bring in its page images.");
  return { title: file.name.replace(/\.docx$/i, "").slice(0, 60) || "Imported Word document", pages };
}
