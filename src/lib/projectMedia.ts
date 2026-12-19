export const maxBytes = 3 * 1024 * 1024;
export const formats = ["image/png", "image/jpeg", "image/webp", "image/gif", "video/mp4", "video/webm"];
export function detectFormat(buffer: Buffer) {
  if (buffer.length < 12) return null;
  const ascii = (start: number, length: number) => buffer.toString("latin1", start, start + length);
  if (buffer.subarray(0, 8).toString("hex") === "89504e470d0a1a0a") return "image/png";
  if (buffer.subarray(0, 3).toString("hex") === "ffd8ff") return "image/jpeg";
  if (ascii(0, 4) === "RIFF" && ascii(8, 4) === "WEBP") return "image/webp";
  if (["GIF87a", "GIF89a"].includes(ascii(0, 6))) return "image/gif";
  if (ascii(4, 4) === "ftyp" && /^(isom|iso[2-9]|mp4[12]|avc1|M4V )$/.test(ascii(8, 4))) return "video/mp4";
  if (buffer.readUInt32BE(0) === 0x1a45dfa3 && buffer.subarray(0, 256).includes("webm")) return "video/webm";
  return null;
}
