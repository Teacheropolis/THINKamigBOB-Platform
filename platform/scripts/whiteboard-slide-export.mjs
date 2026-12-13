const encoder = new TextEncoder();

export function whiteboardSlidesPdf(slides) {
  const chunks = [];
  const offsets = [0];
  let length = 0;
  const append = (value) => {
    const bytes = typeof value === "string" ? encoder.encode(value) : value;
    chunks.push(bytes);
    length += bytes.length;
  };
  const object = (...parts) => {
    offsets.push(length);
    append(`${offsets.length - 1} 0 obj\n`);
    parts.forEach(append);
    append("\nendobj\n");
  };
  append("%PDF-1.4\n");
  object("<< /Type /Catalog /Pages 2 0 R >>");
  object(`<< /Type /Pages /Count ${slides.length} /Kids [${slides.map((_, index) => `${3 + index * 3} 0 R`).join(" ")}] >>`);
  for (const [index, { width, height, data }] of slides.entries()) {
    const pageId = 3 + index * 3;
    const stream = `q ${width} 0 0 ${height} 0 0 cm /Slide Do Q\n`;
    const jpeg = Uint8Array.from(atob(data.split(",")[1]), (char) => char.charCodeAt(0));
    object(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${width} ${height}] /Resources << /XObject << /Slide ${pageId + 2} 0 R >> >> /Contents ${pageId + 1} 0 R >>`);
    object(`<< /Length ${stream.length} >>\nstream\n${stream}endstream`);
    object(`<< /Type /XObject /Subtype /Image /Width ${width} /Height ${height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>\nstream\n`, jpeg, "\nendstream");
  }
  const xref = length;
  append(`xref\n0 ${offsets.length}\n0000000000 65535 f\r\n`);
  offsets.slice(1).forEach((offset) => append(`${String(offset).padStart(10, "0")} 00000 n\r\n`));
  append(`trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
  return new Blob(chunks, { type: "application/pdf" });
}

export function whiteboardSlidesGif(frames, width, height, delays = []) {
  const word = (value) => [value & 255, (value >> 8) & 255];
  const output = [...encoder.encode("GIF89a"), ...word(width), ...word(height), 0xf7, 0, 0];
  for (let index = 0; index < 256; index++) output.push(
    Math.round((index >> 5) * 255 / 7), Math.round(((index >> 2) & 7) * 255 / 7), (index & 3) * 85);
  output.push(0x21, 0xff, 11, ...encoder.encode("NETSCAPE2.0"), 3, 1, 0, 0, 0);
  for (const [index, pixels] of frames.entries()) {
    const delay = Math.max(2, Math.min(65535, Math.round((delays[index] ?? 1000) / 10)));
    // Reset frequently so literal codes stay nine bits wide.
    const blocks = [];
    let byte = 0, bits = 0;
    const write = (code) => {
      byte |= code << bits;
      bits += 9;
      while (bits >= 8) {
        blocks.push(byte & 255);
        byte >>= 8;
        bits -= 8;
      }
    };
    for (let pixel = 0; pixel < width * height; pixel++) {
      if (pixel % 200 === 0) write(256);
      const offset = pixel * 4;
      write((pixels[offset] & 224) | ((pixels[offset + 1] & 224) >> 3) | (pixels[offset + 2] >> 6));
    }
    write(257);
    if (bits) blocks.push(byte);
    output.push(0x21, 0xf9, 4, 4, ...word(delay), 0, 0, 0x2c, 0, 0, 0, 0, ...word(width), ...word(height), 0, 8);
    for (let offset = 0; offset < blocks.length; offset += 255) {
      const block = blocks.slice(offset, offset + 255);
      output.push(block.length, ...block);
    }
    output.push(0);
  }
  output.push(0x3b);
  return new Blob([Uint8Array.from(output)], { type: "image/gif" });
}
