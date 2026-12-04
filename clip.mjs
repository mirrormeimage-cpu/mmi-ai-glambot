import { getStore } from "@netlify/blobs";
// Shared helpers for the GlamBot functions.
const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store" },
  });

// Optional operator PIN. Set APP_PIN in Netlify env vars to require it.
function checkPin(req) {
  const pin = process.env.APP_PIN;
  if (!pin) return true;
  return req.headers.get("x-pin") === pin;
}

function falKey() {
  const k = process.env.FAL_KEY;
  if (!k) throw new Error("FAL_KEY is not set in Netlify environment variables");
  return k;
}

const isFalQueueUrl = (u) => {
  try {
    const x = new URL(u);
    return x.protocol === "https:" && x.hostname === "queue.fal.run";
  } catch { return false; }
};

const isFalMediaUrl = (u) => {
  try {
    const x = new URL(u);
    return x.protocol === "https:" &&
      (x.hostname === "fal.media" || x.hostname.endsWith(".fal.media") ||
       x.hostname === "storage.googleapis.com");
  } catch { return false; }
};

// GET /api/clip?id=<id>  -> the saved branded clip (supports Range for iPhone playback)

export default async (req) => {
  const u = new URL(req.url);
  const id = u.searchParams.get("id") || "";
  if (!/^[a-z0-9]{6,32}$/.test(id)) return new Response("Bad id", { status: 400 });
  const store = getStore("glambot-clips");
  const res = await store.getWithMetadata(id, { type: "arrayBuffer" });
  if (!res) return new Response("Not found", { status: 404 });
  const buf = res.data;
  const type = (res.metadata && res.metadata.type) || "video/mp4";
  const ext = type.includes("webm") ? "webm" : "mp4";
  const base = {
    "content-type": type,
    "accept-ranges": "bytes",
    "cache-control": "public, max-age=86400",
  };
  if (u.searchParams.get("dl")) base["content-disposition"] = `attachment; filename="glambot-${id}.${ext}"`;

  const range = req.headers.get("range");
  const m = range && /bytes=(\d*)-(\d*)/.exec(range);
  if (m) {
    const size = buf.byteLength;
    let start = m[1] ? parseInt(m[1], 10) : 0;
    let end = m[2] ? Math.min(parseInt(m[2], 10), size - 1) : size - 1;
    if (!m[1] && m[2]) { start = Math.max(0, size - parseInt(m[2], 10)); end = size - 1; }
    if (start > end || start >= size) {
      return new Response("", { status: 416, headers: { "content-range": `bytes */${size}` } });
    }
    return new Response(buf.slice(start, end + 1), {
      status: 206,
      headers: { ...base, "content-range": `bytes ${start}-${end}/${size}`, "content-length": String(end - start + 1) },
    });
  }
  return new Response(buf, { status: 200, headers: { ...base, "content-length": String(buf.byteLength) } });
};

export const config = { path: "/api/clip" };
