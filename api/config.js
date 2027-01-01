// api/config.js
const DEFAULT_CONFIG = {
  telegram_link: "https://t.me/+s_328SutElUwOWI1",
  key_verification: true,
  admin_number: "+91 98765 43210",
  broadcast_msg: "",
  today_keys: 0,
  total_students: 12500,
  active_users: 8200,
  today_access: 4300,
};

// In-memory fallback (resets on cold start; connect Upstash/Vercel KV for permanent storage)
let memoryConfig = { ...DEFAULT_CONFIG };

async function kvGet() {
  const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return memoryConfig;
  const res = await fetch(`${url}/get/studyace_config`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const data = await res.json();
  return data.result ? JSON.parse(data.result) : DEFAULT_CONFIG;
}

async function kvSet(cfg) {
  memoryConfig = cfg;
  const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return;
  await fetch(`${url}/set/studyace_config`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(JSON.stringify(cfg)),
  });
}

export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  if (req.method === "OPTIONS") return res.status(200).end();

  if (req.method === "GET") {
    const cfg = await kvGet();
    return res.status(200).json(cfg);
  }

  if (req.method === "POST") {
    const body = typeof req.body === "string" ? JSON.parse(req.body) : req.body;
    if (!body || body.password !== "JANUARY") {
      return res.status(401).json({ error: "Unauthorized" });
    }
    const current = await kvGet();
    const updated = {
      ...current,
      telegram_link: body.telegram_link ?? current.telegram_link,
      key_verification: body.key_verification ?? current.key_verification,
      admin_number: body.admin_number ?? current.admin_number,
      broadcast_msg: body.broadcast_msg ?? current.broadcast_msg,
      today_keys: body.today_keys ?? current.today_keys,
    };
    await kvSet(updated);
    return res.status(200).json({ ok: true, config: updated });
  }

  return res.status(405).json({ error: "Method not allowed" });
}


