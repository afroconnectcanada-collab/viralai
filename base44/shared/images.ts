// Server-side image inspection without native libraries.
// Reads the real file type from its first bytes (never trusts the file name or browser MIME),
// finds width/height, and detects embedded EXIF metadata (which can contain GPS location).
//
// The browser re-encodes every photo through a canvas before upload, which removes EXIF/GPS
// and converts iPhone HEIC to JPEG. The server then verifies no EXIF remains, so a user who
// bypasses the app cannot store location data.

export type ImageInfo = {
  mime: "image/jpeg" | "image/png" | "image/webp" | null;
  width: number;
  height: number;
  hasExif: boolean;
};

const u16be = (b: Uint8Array, o: number) => (b[o] << 8) | b[o + 1];
const u32be = (b: Uint8Array, o: number) => ((b[o] << 24) | (b[o + 1] << 16) | (b[o + 2] << 8) | b[o + 3]) >>> 0;
const u24le = (b: Uint8Array, o: number) => b[o] | (b[o + 1] << 8) | (b[o + 2] << 16);
const ascii = (b: Uint8Array, o: number, n: number) => String.fromCharCode(...b.subarray(o, o + n));

export function inspectImage(bytes: Uint8Array): ImageInfo {
  const none: ImageInfo = { mime: null, width: 0, height: 0, hasExif: false };
  if (bytes.length < 32) return none;

  // JPEG
  if (bytes[0] === 0xff && bytes[1] === 0xd8) {
    let o = 2, width = 0, height = 0, hasExif = false;
    while (o + 4 < bytes.length) {
      if (bytes[o] !== 0xff) { o++; continue; }
      const marker = bytes[o + 1];
      if (marker === 0xd8 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) { o += 2; continue; }
      if (marker === 0xd9 || marker === 0xda) break; // end / start of scan
      const len = u16be(bytes, o + 2);
      if (marker === 0xe1 && ascii(bytes, o + 4, 4) === "Exif") hasExif = true;
      const isSOF = marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker);
      if (isSOF && o + 9 < bytes.length) {
        height = u16be(bytes, o + 5);
        width = u16be(bytes, o + 7);
      }
      o += 2 + len;
    }
    return { mime: "image/jpeg", width, height, hasExif };
  }

  // PNG
  if (bytes[0] === 0x89 && ascii(bytes, 1, 3) === "PNG") {
    const width = u32be(bytes, 16), height = u32be(bytes, 20);
    let hasExif = false, o = 8;
    while (o + 8 < bytes.length) {
      const len = u32be(bytes, o);
      const type = ascii(bytes, o + 4, 4);
      if (type === "eXIf") { hasExif = true; break; }
      if (type === "IDAT" || type === "IEND") break;
      o += 12 + len;
    }
    return { mime: "image/png", width, height, hasExif };
  }

  // WebP
  if (ascii(bytes, 0, 4) === "RIFF" && ascii(bytes, 8, 4) === "WEBP") {
    const chunk = ascii(bytes, 12, 4);
    let width = 0, height = 0, hasExif = false;
    if (chunk === "VP8X") {
      hasExif = (bytes[20] & 0x08) !== 0;
      width = 1 + u24le(bytes, 24);
      height = 1 + u24le(bytes, 27);
    } else if (chunk === "VP8 ") {
      width = (bytes[26] | (bytes[27] << 8)) & 0x3fff;
      height = (bytes[28] | (bytes[29] << 8)) & 0x3fff;
    } else if (chunk === "VP8L") {
      const b0 = bytes[21], b1 = bytes[22], b2 = bytes[23], b3 = bytes[24];
      width = 1 + (((b1 & 0x3f) << 8) | b0);
      height = 1 + (((b3 & 0x0f) << 10) | (b2 << 2) | ((b1 & 0xc0) >> 6));
    }
    return { mime: "image/webp", width, height, hasExif };
  }

  return none;
}
