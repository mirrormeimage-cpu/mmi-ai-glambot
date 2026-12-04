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

// POST /api/save?type=video/mp4  (raw video bytes in body) -> { id }
// Stores the branded clip in Netlify Blobs so guests can download it from a QR link.

const MAX = 5.8 * 1024 * 1024; // Netlify request body limit is ~6 MB

export default async (req) => {
  if (req.method !== "POST") return json({ error: "POST only" }, 405);
  if (!checkPin(req)) return json({ error: "Wrong PIN" }, 401);
  const type = new URL(req.url).searchParams.get("type") || "video/mp4";
  if (!/^video\/(mp4|webm)/.test(type)) return json({ error: "Bad type" }, 400);
  const buf = await req.arrayBuffer();
  if (!buf.byteLength) return json({ error: "Empty body" }, 400);
  if (buf.byteLength > MAX) return json({ error: "Clip too large to save" }, 413);
  const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  const store = getStore("glambot-clips");
  await store.set(id, buf, { metadata: { type, created: new Date().toISOString() } });
  return json({ id });
};

export const config = { path: "/api/save" };
