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

// POST /api/submit  { model, input }  -> fal queue response (request_id, status_url, response_url)

export default async (req) => {
  if (req.method !== "POST") return json({ error: "POST only" }, 405);
  if (!checkPin(req)) return json({ error: "Wrong PIN" }, 401);
  let body;
  try { body = await req.json(); } catch { return json({ error: "Bad JSON" }, 400); }
  const { model, input } = body || {};
  if (!model || !/^[\w\-./]+$/.test(model) || !input) return json({ error: "Missing model or input" }, 400);
  try {
    const r = await fetch(`https://queue.fal.run/${model}`, {
      method: "POST",
      headers: { Authorization: `Key ${falKey()}`, "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });
    const text = await r.text();
    return new Response(text, { status: r.status, headers: { "content-type": "application/json" } });
  } catch (e) {
    return json({ error: String(e.message || e) }, 500);
  }
};

export const config = { path: "/api/submit" };
