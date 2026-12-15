// Browser-side photo preparation. Every photo is redrawn on a canvas before upload, which:
//  - removes EXIF metadata, including GPS location
//  - applies the phone's rotation so faces aren't sideways
//  - converts iPhone HEIC (when the browser can open it) and other formats to JPEG
//  - scales very large photos down to a sensible size
// The server checks the result again (type, size, dimensions, no EXIF).

const MAX_SIDE = 2048;

async function decode(file) {
  if ("createImageBitmap" in window) {
    try {
      return await createImageBitmap(file, { imageOrientation: "from-image" });
    } catch { /* fall back to <img> */ }
  }
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.decoding = "async";
    img.src = url;
    await img.decode();
    return img;
  } finally {
    URL.revokeObjectURL(url);
  }
}

function toBlob(canvas, quality = 0.9) {
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("encode failed"))), "image/jpeg", quality));
}

export class PhotoError extends Error {}

export async function preparePhoto(file, { minPx = 256, maxMb = 10 } = {}) {
  if (!file) throw new PhotoError("Choose a photo first.");
  if (file.size > 40 * 1024 * 1024) throw new PhotoError("That file is too big. Try a different photo.");
  let img;
  try {
    img = await decode(file);
  } catch {
    const heic = /hei[cf]/i.test(file.type) || /\.hei[cf]$/i.test(file.name);
    throw new PhotoError(heic
      ? "This browser can't open HEIC photos. On iPhone, use Safari, or set Settings → Camera → Formats → Most Compatible."
      : "We couldn't open that file. Please choose a JPEG, PNG or WebP photo.");
  }
  const w = img.width, h = img.height;
  if (Math.min(w, h) < minPx) throw new PhotoError(`This photo is too small. Use one at least ${minPx}px wide.`);
  const scale = Math.min(1, MAX_SIDE / Math.max(w, h));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(w * scale);
  canvas.height = Math.round(h * scale);
  canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
  if (img.close) img.close();
  let blob = await toBlob(canvas, 0.9);
  if (blob.size > maxMb * 1024 * 1024) blob = await toBlob(canvas, 0.75);
  if (blob.size > maxMb * 1024 * 1024) throw new PhotoError(`Photos must be under ${maxMb} MB.`);
  return { file: new File([blob], "photo.jpg", { type: "image/jpeg" }), previewUrl: URL.createObjectURL(blob), width: canvas.width, height: canvas.height };
}

/** Duo styles: place two photos side by side (each centre-cropped) as one 16:9 first frame. */
export async function compositeDuo(fileA, fileB) {
  const [a, b] = await Promise.all([decode(fileA), decode(fileB)]);
  const W = 1920, H = 1080, half = W / 2;
  const canvas = document.createElement("canvas");
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#111"; ctx.fillRect(0, 0, W, H);
  for (const [img, x] of [[a, 0], [b, half]]) {
    const s = Math.max(half / img.width, H / img.height);
    const sw = half / s, sh = H / s;
    ctx.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, x, 0, half, H);
    if (img.close) img.close();
  }
  const blob = await toBlob(canvas, 0.9);
  return { file: new File([blob], "duo.jpg", { type: "image/jpeg" }), previewUrl: URL.createObjectURL(blob), width: W, height: H };
}
