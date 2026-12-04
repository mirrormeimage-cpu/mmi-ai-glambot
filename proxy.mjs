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

// GET /api/proxy?url=<fal media url>
// Streams the raw AI clip through our own domain so the browser can draw it
// onto a canvas for branding (avoids cross-origin "tainted canvas" errors).

export default async (req) => {
  const url = new URL(req.url).searchParams.get("url");
  if (!isFalMediaUrl(url)) return new Response("Invalid url", { status: 400 });
  const r = await fetch(url);
  if (!r.ok) return new Response("Upstream error " + r.status, { status: 502 });
  return new Response(r.body, {
    status: 200,
    headers: {
      "content-type": r.headers.get("content-type") || "video/mp4",
      "cache-control": "public, max-age=3600",
    },
  });
};

export const config = { path: "/api/proxy" };
