// Cottage Randwick orders API — Cloudflare Worker + D1.
// Free tier at this scale. Same pattern as the EK415 driver-jobs API.
//
// POST /api/orders  — public, a customer placing an order from the site.
//   Body: { fulfil, name, phone, email, address, lines: [{label, qty, unit}],
//           subtotal, deliveryFee, total }
//   Returns: { ok: true, number: "CR-1234" }
// GET  /api/orders  — admin only, header x-admin-pin must equal ADMIN_PIN.
//   Returns: { ok: true, orders: [...] } newest first.
// GET  /api/health  — { ok: true, db: "d1" }

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, x-admin-pin",
};

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...CORS, "Content-Type": "application/json" },
  });
}

function bad(msg, status = 400) {
  return json({ ok: false, error: msg }, status);
}

// ---------------------------------------------------------------------------
// Follow-up email automation — every 2–3 days after an order, via Amazon SES.
// The Worker runs on a Cron Trigger (see wrangler.toml): it finds orders
// placed 2–3 days ago that have never had a follow-up, emails each customer
// once about their latest order, and records it in the followups table so
// nobody is emailed twice about the same order.
// SES secrets (never in code — `wrangler secret put ...`):
//   SES_ACCESS_KEY_ID, SES_SECRET_ACCESS_KEY, SES_REGION, SES_FROM_EMAIL
// ---------------------------------------------------------------------------

function followupEmail(order, items) {
  const date = (order.created_at || "").slice(0, 10);
  const lines = items.map((i) => `• ${i.qty} × ${i.label}`).join("\n");
  const subject = `Thank you for ordering from Cottage Randwick, ${order.name}`;
  const text =
`Hi ${order.name},

Thank you for your order ${order.number} with Cottage Randwick on ${date}.

${lines}
Total: $${Number(order.total).toFixed(2)} (${order.fulfil})

We hope you enjoyed your meal. Your favourites are waiting whenever you are ready to order again — shawarma, burgers, pizzas and more, made fresh at 136 Avoca Street, Randwick.

Order again: https://cottage-randwick.pages.dev
Questions? Call us on +61 401 402 736 or reply to this email.

Thank you for choosing Cottage Randwick.

— The Cottage Randwick Team
136 Avoca Street, Randwick NSW 2031`;
  const html = `<p>Hi ${order.name},</p>
<p>Thank you for your order <b>${order.number}</b> with Cottage Randwick on ${date}.</p>
<p>${items.map((i) => `${i.qty} × ${i.label}`).join("<br>")}<br>Total: <b>$${Number(order.total).toFixed(2)}</b> (${order.fulfil})</p>
<p>We hope you enjoyed your meal. Your favourites are waiting whenever you are ready to order again — shawarma, burgers, pizzas and more, made fresh at 136 Avoca Street, Randwick.</p>
<p><a href="https://cottage-randwick.pages.dev">Order again</a><br>Questions? Call us on +61 401 402 736 or reply to this email.</p>
<p>Thank you for choosing Cottage Randwick.<br>— The Cottage Randwick Team<br>136 Avoca Street, Randwick NSW 2031</p>`;
  return { subject, text, html };
}

async function sha256Hex(data) {
  const buf = await crypto.subtle.digest(
    "SHA-256",
    typeof data === "string" ? new TextEncoder().encode(data) : data
  );
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function hmac(key, data) {
  const k = await crypto.subtle.importKey(
    "raw", typeof key === "string" ? new TextEncoder().encode(key) : key,
    { name: "HMAC", hash: "SHA-256" }, false, ["sign"]
  );
  return crypto.subtle.sign("HMAC", k, new TextEncoder().encode(data));
}

// Amazon SES SendEmail over HTTPS (SigV4). No SMTP, no extra service.
async function sendSesEmail(env, to, subject, text, html) {
  const region = env.SES_REGION || "ap-southeast-2";
  const host = `email.${region}.amazonaws.com`;
  const now = new Date();
  const amzDate = now.toISOString().replace(/[-:]/g, "").replace(/\.\d+Z$/, "Z");
  const dateStamp = amzDate.slice(0, 8);
  const params = new URLSearchParams({
    Action: "SendEmail",
    Version: "2010-12-01",
    Source: env.SES_FROM_EMAIL,
    "Destination.ToAddresses.member.1": to,
    "Message.Subject.Data": subject,
    "Message.Body.Text.Data": text,
    "Message.Body.Html.Data": html,
  });
  const body = params.toString();
  const payloadHash = await sha256Hex(body);
  const headers = {
    host,
    "content-type": "application/x-www-form-urlencoded",
    "x-amz-date": amzDate,
  };
  const signedHeaders = Object.keys(headers).sort().join(";");
  const canonicalHeaders = Object.keys(headers).sort().map((k) => `${k}:${headers[k]}\n`).join("");
  const canonicalRequest = ["POST", "/", "", canonicalHeaders, signedHeaders, payloadHash].join("\n");
  const scope = `${dateStamp}/${region}/ses/aws4_request`;
  const stringToSign = ["AWS4-HMAC-SHA256", amzDate, scope, await sha256Hex(canonicalRequest)].join("\n");
  let k = await hmac(`AWS4${env.SES_SECRET_ACCESS_KEY}`, dateStamp);
  k = await hmac(k, region);
  k = await hmac(k, "ses");
  k = await hmac(k, "aws4_request");
  const sig = [...new Uint8Array(await hmac(k, stringToSign))].map((b) => b.toString(16).padStart(2, "0")).join("");
  const res = await fetch(`https://${host}/`, {
    method: "POST",
    headers: {
      ...headers,
      Authorization: `AWS4-HMAC-SHA256 Credential=${env.SES_ACCESS_KEY_ID}/${scope}, SignedHeaders=${signedHeaders}, Signature=${sig}`,
    },
    body,
  });
  if (!res.ok) throw new Error(`SES ${res.status}: ${await res.text()}`);
  return true;
}

async function runFollowups(env) {
  if (!env.SES_ACCESS_KEY_ID || !env.SES_SECRET_ACCESS_KEY || !env.SES_FROM_EMAIL) {
    return { ok: false, error: "SES is not configured yet (SES secrets missing)." };
  }
  // Orders from 2–3 days ago, never followed up. One email per customer —
  // if they ordered twice in that window, only the latest order is emailed.
  const { results } = await env.DB.prepare(
    `SELECT * FROM orders
     WHERE created_at >= datetime('now', '-3 days')
       AND created_at < datetime('now', '-2 days')
       AND id NOT IN (SELECT order_id FROM followups)
     ORDER BY created_at DESC`
  ).all();
  const byEmail = new Map();
  for (const o of results || []) {
    if (!byEmail.has(o.email)) byEmail.set(o.email, o);
  }
  const sent = [];
  const failed = [];
  for (const order of byEmail.values()) {
    const items = JSON.parse(order.items || "[]");
    const { subject, text, html } = followupEmail(order, items);
    try {
      await sendSesEmail(env, order.email, subject, text, html);
      await env.DB.prepare("INSERT INTO followups (order_id, email) VALUES (?, ?)")
        .bind(order.id, order.email).run();
      sent.push({ order: order.number, email: order.email });
    } catch (e) {
      failed.push({ order: order.number, email: order.email, error: e.message });
    }
  }
  return { ok: true, checked: (results || []).length, sent: sent.length, sent, failed };
}

export default {
  async scheduled(event, env, ctx) {
    // Cron Trigger (every 2 days, 9am Sydney) — see wrangler.toml.
    ctx.waitUntil(runFollowups(env));
  },

  async fetch(request, env) {
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: CORS });
    }
    const url = new URL(request.url);
    const seg = url.pathname.split("/").filter(Boolean);

    try {
      if (seg[0] === "api" && seg[1] === "health" && request.method === "GET") {
        const row = await env.DB.prepare("SELECT COUNT(*) AS n FROM orders").first();
        return json({ ok: true, db: "d1", orders: row ? row.n : 0 });
      }

      if (seg[0] === "api" && seg[1] === "orders" && request.method === "POST") {
        const b = await request.json().catch(() => null);
        if (!b) return bad("Invalid order");
        const name = String(b.name || "").trim();
        const phone = String(b.phone || "").trim();
        const email = String(b.email || "").trim();
        const lines = Array.isArray(b.lines) ? b.lines : [];
        if (!name || !phone || !email || lines.length === 0) {
          return bad("Name, phone, email and at least one item are required.");
        }
        if (!email.includes("@") || !email.includes(".")) {
          return bad("Please enter a valid email address.");
        }
        if (b.fulfil === "Delivery" && !String(b.address || "").trim()) {
          return bad("Please enter your delivery address.");
        }
        const total = Number(b.total);
        if (!Number.isFinite(total) || total <= 0) return bad("Invalid total.");
        const number = `CR-${1000 + Math.floor(Math.random() * 9000)}`;
        await env.DB.prepare(
          `INSERT INTO orders (number, fulfil, name, phone, email, address, items, subtotal, delivery_fee, total)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
          .bind(
            number,
            String(b.fulfil || "Dine-In"),
            name,
            phone,
            email,
            String(b.address || ""),
            JSON.stringify(
              lines.map((l) => ({ label: String(l.label || ""), qty: Number(l.qty) || 1, unit: Number(l.unit) || 0 }))
            ),
            Number(b.subtotal) || 0,
            Number(b.deliveryFee) || 0,
            total
          )
          .run();
        return json({ ok: true, number });
      }

      if (seg[0] === "api" && seg[1] === "orders" && request.method === "GET") {
        const pin = request.headers.get("x-admin-pin") || "";
        if (!env.ADMIN_PIN || pin !== env.ADMIN_PIN) {
          return bad("Admin PIN required.", 401);
        }
        const { results } = await env.DB.prepare(
          "SELECT * FROM orders ORDER BY created_at DESC, id DESC LIMIT 200"
        ).all();
        return json({
          ok: true,
          orders: (results || []).map((o) => ({ ...o, items: JSON.parse(o.items || "[]") })),
        });
      }

      if (seg[0] === "api" && seg[1] === "reservations" && request.method === "POST") {
        const b = await request.json().catch(() => null);
        if (!b) return bad("Invalid reservation");
        const name = String(b.name || "").trim();
        const phone = String(b.phone || "").trim();
        const email = String(b.email || "").trim();
        const date = String(b.date || "").trim();
        const time = String(b.time || "").trim();
        const guests = Number(b.guests) || 0;
        if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return bad("Please choose a date.");
        if (date < new Date().toISOString().slice(0, 10)) return bad("Please choose today or a future date.");
        if (!time) return bad("Please choose a time.");
        if (guests < 1 || guests > 10) return bad("Guests must be between 1 and 10.");
        if (!name || !phone || !email) return bad("Name, phone and email are required.");
        if (!email.includes("@") || !email.includes(".")) return bad("Please enter a valid email address.");
        const number = `RSV-${1000 + Math.floor(Math.random() * 9000)}`;
        await env.DB.prepare(
          `INSERT INTO reservations (number, date, time, guests, name, phone, email, note)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
        )
          .bind(number, date, time, guests, name, phone, email, String(b.note || ""))
          .run();
        return json({ ok: true, number });
      }

      if (seg[0] === "api" && seg[1] === "reservations" && request.method === "GET") {
        const pin = request.headers.get("x-admin-pin") || "";
        if (!env.ADMIN_PIN || pin !== env.ADMIN_PIN) {
          return bad("Admin PIN required.", 401);
        }
        const { results } = await env.DB.prepare(
          "SELECT * FROM reservations ORDER BY date ASC, time ASC, id DESC LIMIT 200"
        ).all();
        return json({ ok: true, reservations: results || [] });
      }

      if (seg[0] === "api" && seg[1] === "followups" && seg[2] === "run" && request.method === "GET") {
        // Manual test of the 2–3 day follow-up run (admin PIN required).
        const pin = request.headers.get("x-admin-pin") || "";
        if (!env.ADMIN_PIN || pin !== env.ADMIN_PIN) {
          return bad("Admin PIN required.", 401);
        }
        return json(await runFollowups(env));
      }

      return bad("Not found", 404);
    } catch (e) {
      return bad(e.message || "Server error", 500);
    }
  },
};
