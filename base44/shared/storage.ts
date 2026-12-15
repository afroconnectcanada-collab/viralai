// Private media storage on Base44. Files are never public: viewers get short-lived signed URLs.

export async function uploadPrivate(svc: any, bytes: Uint8Array, mime: string, fileName: string): Promise<string> {
  const file = new File([bytes], fileName, { type: mime });
  const res = await svc.integrations.Core.UploadPrivateFile({ file });
  const uri = res?.file_uri || res?.data?.file_uri;
  if (!uri) throw new Error("UploadPrivateFile returned no file_uri");
  return uri;
}

export async function signedUrl(svc: any, fileUri: string, expiresIn = 3600): Promise<string> {
  const seconds = Math.max(60, Math.min(3600, Math.floor(expiresIn)));
  const res = await svc.integrations.Core.CreateFileSignedUrl({ file_uri: fileUri, expires_in: seconds });
  const url = res?.signed_url || res?.data?.signed_url;
  if (!url) throw new Error("CreateFileSignedUrl returned no signed_url");
  return url;
}

export async function downloadBytes(url: string, maxBytes: number, timeoutMs = 60_000): Promise<{ bytes: Uint8Array; contentType: string }> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: ctrl.signal });
    if (!res.ok) throw new Error(`download failed: HTTP ${res.status}`);
    const len = Number(res.headers.get("content-length") || 0);
    if (len && len > maxBytes) throw new Error(`file too large: ${len} bytes`);
    const buf = new Uint8Array(await res.arrayBuffer());
    if (buf.byteLength > maxBytes) throw new Error(`file too large: ${buf.byteLength} bytes`);
    return { bytes: buf, contentType: res.headers.get("content-type") || "" };
  } finally {
    clearTimeout(timer);
  }
}
