// ============================================================================
// DEPLOY-READY Square checkout Worker — PREPARED 11 Dec 2026, NOT DEPLOYED.
// Verified 11 Dec 2026 evening against the LIVE Worker inspected in the
// Cloudflare editor (645 lines, ES module, version 7c38849e):
//   [x] Live HAS confirmationEmail(order, items) AND
//       storeNewOrderEmail(order, items), well-wishes x6 — this file has
//       both, same signatures; paid branch sends customer confirmation +
//       store alert, each logged in email_logs, exactly as live.
//   [x] CORS: live header is MISSPELT "Access-Control-Allow-Mthods" — this
//       file uses the correct "Access-Control-Allow-Methods" including
//       PATCH and DELETE; Allow-Headers matches live
//       ("Content-Type, x-admin-pin, x-admin-session").
//   [x] SELECT * FROM orders (admin list LIMIT 200, by number) so Square
//       columns reach the panel. settings admin_pin, sessions (365-day
//       sliding), runFollowups + followups + scheduled + /api/followups/run,
//       email_logs (GET + DELETE /api/emails restored), messages/chat,
//       reservations, health {ok, db:"d1", orders} — all present.
//   [x] fetch(request, env) as live (no ctx in fetch; ctx only in
//       scheduled). Customer endpoints expose no square_* fields.
//   [x] D1 migration run 11 Dec 2026 (13 columns + 2 indexes, 18 rows kept).
//   [x] SQUARE_ACCESS_TOKEN present as Secret (verified by name only);
//       SQUARE_LOCATION_ID + SQUARE_ENVIRONMENT=production set + deployed.
//       ORDERING_HOURS_ENABLED and DELIVERY_ENABLED left UNSET (hours gate
//       off for tonight's test; delivery OFF — Pickup/Dine-In only).
//   [ ] Deploy Worker + frontend back-to-back in one quiet session:
//       from Worker deploy, non-card orders are rejected.
//   [ ] Existing vars/secrets untouched: ADMIN_PIN, SES_*, cron trigger.
// ============================================================================

// Cottage Randwick orders API — Cloudflare Worker + D1.
// Free tier at this scale. Same pattern as the EK415 driver-jobs API.
//
// POST /api/orders  — public, a customer placing an order from the site.
//   Body: { fulfil, name, phone, email, address, lines: [{label, qty, unit}],
//           subtotal, deliveryFee, total }
//   Returns: { ok: true, number: "CR-1234", emailSent: true|false }
//   On success it also sends the order-confirmation email (professional
//   branded HTML: order number prominent, items, price breakdown, and the
//   delivery address + phone) via SES — to the customer, plus a distinct
//   store new-order alert to cottagerandwick@gmail.com, as two separate sends so
//   one failing (e.g. SES Sandbox rejecting an unverified address) never
//   blocks the other. The order still succeeds even if an email fails, so
//   a customer is never left without an order because of an email problem.
//   SES secrets needed for email:
//   SES_ACCESS_KEY_ID, SES_SECRET_ACCESS_KEY, SES_REGION, SES_FROM_EMAIL
//   (IAM access key for SES SendEmail — SMTP secrets do NOT work here.)
//   NOTE: while SES is still in Sandbox, BOTH recipients must be verified
//   SES identities (customer email + cottagerandwick@gmail.com), or SES
//   will reject that send.
// GET  /api/orders  — admin only, header x-admin-pin must equal ADMIN_PIN.
//   Returns: { ok: true, orders: [...] } newest first.
// GET  /api/health  — { ok: true, db: "d1" }
//
// ADMIN PANEL BACKEND (added 10 Dec 2026 — see MIGRATION.md):
//   POST /api/admin/login {pin} -> { ok, token, expiresAt } (30-day token)
//   GET  /api/admin/session (x-admin-session) -> { ok } if token valid
//   POST /api/admin/logout (x-admin-session) -> deletes the token
//   POST /api/admin/change-pin {currentPin, newPin, confirmPin} —
//     in-panel PIN reset (Old PIN / New PIN / Confirm PIN). Requires a
//     valid session or the current PIN. The new PIN is stored in D1
//     (settings table, key "admin_pin"); the ADMIN_PIN env secret stays
//     as the fallback. There is NO email-based reset anywhere.
//   Admin endpoints accept EITHER x-admin-pin OR a valid x-admin-session.
//   PATCH /api/orders/:number {status} — New/Confirmed/Preparing/Ready/
//     Done/Cancelled; marking Done sends the order-done email via SES.
//   PATCH /api/reservations/:number {status} — New/Confirmed/Pending/Cancelled
//   POST /api/messages (public) — one chat exchange: {conversationId,
//     name, phone, email?, orderNumber?, from: customer|bot|staff, message}
//   GET  /api/messages (admin) — conversations grouped by conversationId,
//     newest first, each with messages in order + unread count
//   POST /api/messages/:id/reply {reply} — stores a staff message in the
//     same conversation. POST /api/messages/:id/read — marks it read.
//   GET  /api/emails (admin) — email log, newest first.
//   Every email the Worker sends is recorded in email_logs (see logEmail).
//   Email recipients: ONLY the customer's email and STORE_EMAIL
//   (cottagerandwick@gmail.com). No other address is ever emailed.

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PATCH, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, x-admin-pin, x-admin-session",
};

// Store mailbox — every new order sends a store alert here.
const STORE_EMAIL = "cottagerandwick@gmail.com";

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...CORS, "Content-Type": "application/json" },
  });
}

function bad(msg, status = 400) {
  return json({ ok: false, error: msg }, status);
}

// Random 32-byte session token (hex). Stored in the sessions table with a
// 30-day expiry; only the token ever leaves the Worker — the PIN never does.
function newSessionToken() {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
}

// Admin PIN: the D1-stored PIN (settings table, key "admin_pin", set
// from the panel's Change PIN form) wins; the ADMIN_PIN env secret is
// the fallback. The Worker can never change its own env secret at
// runtime, so the D1-stored PIN is how the PIN is changed from inside
// the panel. There is no email-based reset.
async function getStoredPin(env) {
  try {
    const row = await env.DB.prepare(
      "SELECT value FROM settings WHERE key = 'admin_pin'"
    ).first();
    return row ? String(row.value || "") : "";
  } catch (e) {
    return ""; // settings table missing until the migration runs
  }
}

async function pinMatches(env, pin) {
  if (!pin) return false;
  const stored = await getStoredPin(env);
  if (stored && pin === stored) return true;
  return !!(env.ADMIN_PIN && pin === env.ADMIN_PIN);
}

// Admin auth: EITHER the x-admin-pin header (== the D1-stored PIN or
// ADMIN_PIN) OR a valid x-admin-session token. The sessions lookup is
// guarded so a missing sessions table (migration not run yet) never
// breaks PIN auth.
async function adminAuth(request, env) {
  const pin = request.headers.get("x-admin-pin") || "";
  if (pin && (await pinMatches(env, pin))) return true;
  const token = request.headers.get("x-admin-session") || "";
  if (!token) return false;
  try {
    const row = await env.DB.prepare(
      "SELECT token FROM sessions WHERE token = ? AND expires_at > datetime('now')"
    ).bind(token).first();
    return !!row;
  } catch (e) {
    return false;
  }
}

// Email log — every email the Worker sends is recorded in D1 (email_logs)
// so the admin panel's Previous Emails view can show it. Never throws:
// logging must never break an order or a send.
async function logEmail(env, orderNumber, email, kind, status, error) {
  try {
    await env.DB.prepare(
      "INSERT INTO email_logs (order_number, email, kind, sent_at, status, error) VALUES (?, ?, ?, datetime('now'), ?, ?)"
    ).bind(orderNumber || "", email || "", kind, status, error ? String(error).slice(0, 500) : null).run();
  } catch (e) { /* table missing until the migration runs — ignore */ }
}

// Order-done email — sent when an order is marked Done in the admin panel.
// Same professional branded design as the confirmation email.
function doneEmail(order, items) {
  const total = Number(order.total).toFixed(2);
  const subject = `Your order ${order.number} is done — thank you from Cottage Randwick`;
  const text =
`Hi ${order.name},

Your order ${order.number} with Cottage Randwick is done. Thank you for ordering with us — we hope you enjoyed your meal.

Total: $${total} (${order.fulfil})

Order again: https://cottage-randwick.pages.dev
Questions? Call us on +61 2 9371 9312 or reply to this email.

We hope every bite brings a smile to your table. Wishing you and your family good health, happiness and a wonderful day ahead.

With warm wishes,
The Cottage Randwick Team

Thank you for choosing Cottage Randwick.
— The Cottage Randwick Team
136 Avoca Street, Randwick NSW 2031`;
  const html =
`<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#f5f0e8;">
  <tr><td align="center" style="padding:28px 12px;">
    <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background-color:#ffffff;border-radius:14px;overflow:hidden;">
      <tr><td style="padding:30px 32px 22px;text-align:center;background-color:#161210;font-family:Arial,sans-serif;">
        <div style="font-size:22px;font-weight:bold;letter-spacing:3px;color:#ffffff;">COTTAGE <span style="color:#ff7d18;">RANDWICK</span></div>
        <div style="padding-top:6px;font-size:12px;letter-spacing:2px;color:#c9b8a3;">FRESH &middot; MADE TO ORDER &middot; RANDWICK</div>
      </td></tr>
      <tr><td style="padding:26px 32px 0;font-family:Arial,sans-serif;">
        <p style="margin:0;font-size:16px;color:#222222;">Hi ${esc(order.name)},</p>
        <p style="margin:10px 0 0;font-size:20px;font-weight:bold;color:#222222;">Your order is done — thank you</p>
        <p style="margin:8px 0 0;font-size:14px;line-height:1.6;color:#555555;">Order <b>${esc(order.number)}</b> is done. We hope you enjoyed your meal.</p>
      </td></tr>
      <tr><td style="padding:18px 32px 0;font-family:Arial,sans-serif;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
          <tr>
            <td style="padding:12px 16px;background-color:#fff3e6;border:1px solid #ffd9b0;border-radius:10px;">
              <span style="font-size:13px;color:#8a5a1d;">ORDER NUMBER</span><br>
              <span style="font-size:24px;font-weight:bold;color:#ff7d18;">${esc(order.number)}</span>
              <span style="float:right;font-size:13px;font-weight:bold;color:#222222;padding-top:8px;">${esc(order.fulfil || "Dine-In")}</span>
            </td>
          </tr>
        </table>
      </td></tr>
      <tr><td style="padding:10px 32px 0;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="font-family:Arial,sans-serif;border-top:1px solid #eeeeee;">
        <tr><td style="padding:10px 0;color:#222222;font-size:17px;font-weight:bold;">Total</td><td align="right" style="padding:10px 0;color:#ff7d18;font-size:19px;font-weight:bold;">$${total}</td></tr>
      </table></td></tr>
      <tr><td style="padding:18px 32px 0;font-family:Arial,sans-serif;" align="center">
        <a href="https://cottage-randwick.pages.dev" style="display:inline-block;background-color:#ff7d18;color:#ffffff;font-size:16px;font-weight:bold;text-decoration:none;padding:13px 30px;border-radius:999px;">Order again</a>
      </td></tr>
      <tr><td style="padding:24px 32px 0;font-family:Arial,sans-serif;text-align:center;">
        <p style="margin:0;font-size:15px;line-height:1.7;color:#444444;">We hope every bite brings a smile to your table.<br>Wishing you and your family good health, happiness and a wonderful day ahead.</p>
        <p style="margin:12px 0 0;font-size:14px;line-height:1.6;color:#8a5a1d;font-weight:bold;">With warm wishes,<br>The Cottage Randwick Team</p>
      </td></tr>
      <tr><td style="padding:18px 32px 28px;text-align:center;font-family:Arial,sans-serif;font-size:14px;line-height:1.7;color:#777777;">Questions? Call us on <a href="tel:+61293719312" style="color:#ff7d18;text-decoration:none;font-weight:bold;">+61 2 9371 9312</a> or reply to this email.<br><a href="https://cottage-randwick.pages.dev" style="color:#ff7d18;text-decoration:none;font-weight:bold;">Order again</a><br>136 Avoca Street, Randwick NSW 2031</td></tr>
    </table>
    <p style="margin:14px 0 0;font-family:Arial,sans-serif;font-size:12px;color:#a08b74;">This is an automated message from Cottage Randwick.</p>
  </td></tr>
</table>`;
  return { subject, text, html };
}

// ---------------------------------------------------------------------------
// Follow-up email automation — WIN-BACK reminders, via Amazon SES.
// The Worker runs on a Cron Trigger (see wrangler.toml): each run finds
// customers whose latest order is more than 2 days old (no order in the
// last 2 days), emails each one once about their latest order, and records
// it in the followups table so nobody is emailed twice about the same
// order. Customers who ordered within the last 2 days get no email.
// SES secrets (never in code — `wrangler secret put ...`):
//   SES_ACCESS_KEY_ID, SES_SECRET_ACCESS_KEY, SES_REGION, SES_FROM_EMAIL
// ---------------------------------------------------------------------------

function followupEmail(order, items) {
  const date = (order.created_at || "").slice(0, 10);
  const total = Number(order.total).toFixed(2);
  const lines = items.map((i) => `${i.qty} × ${i.label} — $${(Number(i.qty) * Number(i.unit)).toFixed(2)}`).join("\n");
  const subject = `We miss you at Cottage Randwick, ${order.name} — your favourites are waiting`;
  const text =
`Hi ${order.name},

It's been a few days since your order ${order.number} with Cottage Randwick on ${date} — we hope you enjoyed your meal.

${lines}
Total: $${total} (${order.fulfil})

Your favourites are waiting whenever you are ready to order again — shawarma, burgers, pizzas and more, made fresh at 136 Avoca Street, Randwick.

Order again: https://cottage-randwick.pages.dev
Questions? Call us on +61 2 9371 9312 or reply to this email.

We hope every bite brings a smile to your table. Wishing you and your family good health, happiness and a wonderful day ahead.

With warm wishes,
The Cottage Randwick Team

Thank you for choosing Cottage Randwick.

— The Cottage Randwick Team
136 Avoca Street, Randwick NSW 2031`;
  const rows = items
    .map(
      (i) =>
        `<tr><td style="padding:10px 0;color:#222222;font-size:15px;">${i.qty} &times; ${esc(i.label)}</td>` +
        `<td align="right" style="padding:10px 0;color:#222222;font-size:15px;">$${(Number(i.qty) * Number(i.unit)).toFixed(2)}</td></tr>`
    )
    .join("");
  const html =
`<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#f5f0e8;">
  <tr><td align="center" style="padding:28px 12px;">
    <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background-color:#ffffff;border-radius:14px;overflow:hidden;">
      <tr><td style="padding:30px 32px 22px;text-align:center;background-color:#161210;font-family:Arial,sans-serif;">
        <div style="font-size:22px;font-weight:bold;letter-spacing:3px;color:#ffffff;">COTTAGE <span style="color:#ff7d18;">RANDWICK</span></div>
        <div style="padding-top:6px;font-size:12px;letter-spacing:2px;color:#c9b8a3;">FRESH &middot; MADE TO ORDER &middot; RANDWICK</div>
      </td></tr>
      <tr><td style="padding:26px 32px 0;font-family:Arial,sans-serif;">
        <p style="margin:0;font-size:16px;color:#222222;">Hi ${esc(order.name)},</p>
        <p style="margin:10px 0 0;font-size:20px;font-weight:bold;color:#222222;">We miss you — your favourites are waiting</p>
        <p style="margin:8px 0 0;font-size:14px;line-height:1.6;color:#555555;">It's been a few days since your order <b>${esc(order.number)}</b> on ${esc(date)}. We hope you enjoyed your meal — here's a reminder of what you had:</p>
      </td></tr>
      <tr><td style="padding:20px 32px 0;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="font-family:Arial,sans-serif;border-top:1px solid #eeeeee;">${rows}</table></td></tr>
      <tr><td style="padding:10px 32px 0;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="font-family:Arial,sans-serif;border-top:1px solid #eeeeee;">
        <tr><td style="padding:10px 0;color:#222222;font-size:17px;font-weight:bold;">Total (${esc(order.fulfil)})</td><td align="right" style="padding:10px 0;color:#ff7d18;font-size:19px;font-weight:bold;">$${total}</td></tr>
      </table></td></tr>
      <tr><td style="padding:18px 32px 0;font-family:Arial,sans-serif;" align="center">
        <a href="https://cottage-randwick.pages.dev" style="display:inline-block;background-color:#ff7d18;color:#ffffff;font-size:16px;font-weight:bold;text-decoration:none;padding:13px 30px;border-radius:999px;">Order again</a>
      </td></tr>
      <tr><td style="padding:24px 32px 0;font-family:Arial,sans-serif;text-align:center;">
        <p style="margin:0;font-size:15px;line-height:1.7;color:#444444;">We hope every bite brings a smile to your table.<br>Wishing you and your family good health, happiness and a wonderful day ahead.</p>
        <p style="margin:12px 0 0;font-size:14px;line-height:1.6;color:#8a5a1d;font-weight:bold;">With warm wishes,<br>The Cottage Randwick Team</p>
      </td></tr>
      <tr><td style="padding:18px 32px 28px;text-align:center;font-family:Arial,sans-serif;font-size:14px;line-height:1.7;color:#777777;">Questions? Call us on <a href="tel:+61293719312" style="color:#ff7d18;text-decoration:none;font-weight:bold;">+61 2 9371 9312</a> or reply to this email.<br>136 Avoca Street, Randwick NSW 2031</td></tr>
    </table>
    <p style="margin:14px 0 0;font-family:Arial,sans-serif;font-size:12px;color:#a08b74;">You're receiving this because you ordered from Cottage Randwick recently.</p>
  </td></tr>
</table>`;
  return { subject, text, html };
}

function esc(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// ---------------------------------------------------------------------------
// Order-confirmation email — sent as soon as an order is placed.
// Design (per Faraz, 10 Dec 2026 evening — this overrides the earlier
// "strip only, no delivery details" direction): proper professional
// branded email. White card on a warm light background, dark header with
// the Cottage Randwick name, order number prominent in an orange badge,
// greeting by customer name, items with line prices, Subtotal / Delivery
// fee / Total breakdown, a delivery-address block for Delivery orders
// (pickup details for Pickup / Dine-In), customer phone, and the store
// phone +61 2 9371 9312 and address in the footer. No Confirmed /
// Preparing / On its way / Delivered steps, no "Make it yours" section.
// Sent from orders@cottagerandwick.com.au via SES.
// The caller must pass the full order: { number, name, fulfil, total,
// subtotal, deliveryFee, address, phone } — address/phone are saved in
// D1 but were never passed to this function before (the reason delivery
// addresses never showed in the confirmation).
// ---------------------------------------------------------------------------
function confirmationEmail(order, items) {
  const subtotal = Number(order.subtotal) || 0;
  const deliveryFee = Number(order.deliveryFee) || 0;
  const total = Number(order.total).toFixed(2);
  const subject = `Your order has been confirmed — ${order.number}`;
  const isDelivery = String(order.fulfil) === "Delivery";
  const fulfilLabel = isDelivery ? "Delivery" : String(order.fulfil || "Dine-In");
  const lines = items.map((i) => `${i.qty} × ${i.label} — $${(Number(i.qty) * Number(i.unit)).toFixed(2)}`).join("\n");
  const addressBlock = isDelivery
    ? `Delivering to:\n${order.address || "—"}\nPhone: ${order.phone || "—"}`
    : `${fulfilLabel} — pick up from:\n136 Avoca Street, Randwick NSW 2031\nPhone: ${order.phone || "—"}`;
  const text =
`Hi ${order.name},

Thank you — your order ${order.number} with Cottage Randwick has been confirmed.

${lines}

Subtotal: $${subtotal.toFixed(2)}
${isDelivery ? `Delivery fee: $${deliveryFee.toFixed(2)}` : ""}
Total (${fulfilLabel}): $${total}

${addressBlock}

Questions? Call us on +61 2 9371 9312 or reply to this email.
Order again: https://cottage-randwick.pages.dev

We hope every bite brings a smile to your table. Wishing you and your family good health, happiness and a wonderful day ahead.

With warm wishes,
The Cottage Randwick Team

Thank you for choosing Cottage Randwick.
— The Cottage Randwick Team
136 Avoca Street, Randwick NSW 2031`;
  const rows = items
    .map(
      (i) =>
        `<tr><td style="padding:10px 0;color:#222222;font-size:15px;">${i.qty} &times; ${esc(i.label)}</td>` +
        `<td align="right" style="padding:10px 0;color:#222222;font-size:15px;">$${(Number(i.qty) * Number(i.unit)).toFixed(2)}</td></tr>`
    )
    .join("");
  const detailRows = isDelivery
    ? `<tr><td style="padding:6px 0;color:#555555;font-size:14px;">Delivering to</td></tr>` +
      `<tr><td style="padding:0 0 4px;color:#222222;font-size:15px;font-weight:bold;">${esc(order.address || "—")}</td></tr>` +
      `<tr><td style="padding:0;color:#555555;font-size:14px;">Phone: ${esc(order.phone || "—")}</td></tr>`
    : `<tr><td style="padding:6px 0;color:#555555;font-size:14px;">${esc(fulfilLabel)} — pick up from</td></tr>` +
      `<tr><td style="padding:0 0 4px;color:#222222;font-size:15px;font-weight:bold;">136 Avoca Street, Randwick NSW 2031</td></tr>` +
      `<tr><td style="padding:0;color:#555555;font-size:14px;">Phone: ${esc(order.phone || "—")}</td></tr>`;
  const html =
`<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#f5f0e8;">
  <tr><td align="center" style="padding:28px 12px;">
    <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background-color:#ffffff;border-radius:14px;overflow:hidden;">
      <tr><td style="padding:30px 32px 22px;text-align:center;background-color:#161210;font-family:Arial,sans-serif;">
        <div style="font-size:22px;font-weight:bold;letter-spacing:3px;color:#ffffff;">COTTAGE <span style="color:#ff7d18;">RANDWICK</span></div>
        <div style="padding-top:6px;font-size:12px;letter-spacing:2px;color:#c9b8a3;">FRESH &middot; MADE TO ORDER &middot; RANDWICK</div>
      </td></tr>
      <tr><td style="height:4px;background-color:#ff7d18;font-size:0;line-height:0;">&nbsp;</td></tr>
      <tr><td style="padding:26px 32px 0;font-family:Arial,sans-serif;">
        <p style="margin:0;font-size:16px;color:#222222;">Hi ${esc(order.name)},</p>
        <p style="margin:10px 0 0;font-size:20px;font-weight:bold;color:#222222;">Thank you — your order is confirmed</p>
        <p style="margin:8px 0 0;font-size:14px;line-height:1.6;color:#555555;">We're getting your food ready. Here are your order details:</p>
      </td></tr>
      <tr><td style="padding:18px 32px 0;font-family:Arial,sans-serif;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
          <tr>
            <td style="padding:12px 16px;background-color:#fff3e6;border:1px solid #ffd9b0;border-radius:10px;">
              <span style="font-size:13px;color:#8a5a1d;">ORDER NUMBER</span><br>
              <span style="font-size:24px;font-weight:bold;color:#ff7d18;">${esc(order.number)}</span>
              <span style="float:right;font-size:13px;font-weight:bold;color:#222222;padding-top:8px;">${esc(fulfilLabel)}</span>
            </td>
          </tr>
        </table>
      </td></tr>
      <tr><td style="padding:20px 32px 0;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="font-family:Arial,sans-serif;border-top:1px solid #eeeeee;">${rows}</table></td></tr>
      <tr><td style="padding:10px 32px 0;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="font-family:Arial,sans-serif;border-top:1px solid #eeeeee;">
        <tr><td style="padding:10px 0 0;color:#555555;font-size:14px;">Subtotal</td><td align="right" style="padding:10px 0 0;color:#222222;font-size:14px;">$${subtotal.toFixed(2)}</td></tr>
        ${isDelivery ? `<tr><td style="padding:6px 0 0;color:#555555;font-size:14px;">Delivery fee</td><td align="right" style="padding:6px 0 0;color:#222222;font-size:14px;">$${deliveryFee.toFixed(2)}</td></tr>` : ""}
        <tr><td style="padding:10px 0;color:#222222;font-size:17px;font-weight:bold;">Total (${esc(fulfilLabel)})</td><td align="right" style="padding:10px 0;color:#ff7d18;font-size:19px;font-weight:bold;">$${total}</td></tr>
      </table></td></tr>
      <tr><td style="padding:18px 32px 0;font-family:Arial,sans-serif;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
          <tr><td style="padding:14px 16px;background-color:#faf7f2;border:1px solid #ece5d8;border-radius:10px;">${detailRows}</td></tr>
        </table>
      </td></tr>
      <tr><td style="padding:24px 32px 0;font-family:Arial,sans-serif;text-align:center;">
        <p style="margin:0;font-size:15px;line-height:1.7;color:#444444;">We hope every bite brings a smile to your table.<br>Wishing you and your family good health, happiness and a wonderful day ahead.</p>
        <p style="margin:12px 0 0;font-size:14px;line-height:1.6;color:#8a5a1d;font-weight:bold;">With warm wishes,<br>The Cottage Randwick Team</p>
      </td></tr>
      <tr><td style="padding:18px 32px 28px;text-align:center;font-family:Arial,sans-serif;font-size:14px;line-height:1.7;color:#777777;">Questions? Call us on <a href="tel:+61293719312" style="color:#ff7d18;text-decoration:none;font-weight:bold;">+61 2 9371 9312</a> or reply to this email.<br><a href="https://cottage-randwick.pages.dev" style="color:#ff7d18;text-decoration:none;font-weight:bold;">Order again</a><br>136 Avoca Street, Randwick NSW 2031</td></tr>
    </table>
    <p style="margin:14px 0 0;font-family:Arial,sans-serif;font-size:12px;color:#a08b74;">This is an automated confirmation from Cottage Randwick.</p>
  </td></tr>
</table>`;
  return { subject, text, html };
}

// Store new-order alert — sent to STORE_EMAIL when an order is placed.
// Selected 11 Dec 2026 (Faraz delegated the template choice to Haider):
// the store-new-order-alert.html design, in the same dark/orange family
// as the customer confirmation, instead of a copy of the customer email.
// No estimated time is shown: order data carries no real estimate.
function storeNewOrderEmail(order, items) {
  const subtotal = Number(order.subtotal) || 0;
  const deliveryFee = Number(order.deliveryFee) || 0;
  const total = Number(order.total).toFixed(2);
  const isDelivery = String(order.fulfil) === "Delivery";
  const fulfilLabel = isDelivery ? "Delivery" : String(order.fulfil || "Dine-In");
  const subject = `New order ${order.number} — ${fulfilLabel} — $${total}`;
  const rawTime = order.created_at || order.orderTime || "";
  let when = rawTime ? new Date(String(rawTime).includes("T") ? rawTime : String(rawTime).replace(" ", "T") + "Z") : new Date();
  if (isNaN(when.getTime())) when = new Date();
  let orderTime;
  try {
    orderTime = new Intl.DateTimeFormat("en-AU", {
      timeZone: "Australia/Sydney", weekday: "long", day: "numeric",
      month: "long", year: "numeric", hour: "numeric", minute: "2-digit",
    }).format(when);
  } catch (e) {
    orderTime = when.toISOString();
  }
  const phoneDisplay = String(order.phone || "—");
  const digits = phoneDisplay.replace(/[^\d+]/g, "");
  const telHref = digits.startsWith("+") ? digits
    : digits.startsWith("0") ? "+61" + digits.slice(1)
    : digits.startsWith("61") ? "+" + digits
    : digits;
  const lines = items.map((i) => `${i.qty} × ${i.label} — $${(Number(i.qty) * Number(i.unit)).toFixed(2)}`).join("\n");
  const fulfilBlock = isDelivery
    ? `DELIVER TO:\n${order.address || "—"}`
    : `${fulfilLabel.toUpperCase()} — customer will collect from the counter.\nCottage Randwick, 136 Avoca Street, Randwick NSW 2031`;
  const text =
`NEW ORDER — Cottage Randwick

Order received at ${orderTime} (Sydney time)
Order: ${order.number} — ${fulfilLabel}

CUSTOMER
${order.name || "—"}
Phone: ${phoneDisplay}
Email: ${order.email || "—"}

${fulfilBlock}

ITEMS
${lines}

Subtotal: $${subtotal.toFixed(2)}
${isDelivery ? `Delivery fee: $${deliveryFee.toFixed(2)}\n` : ""}TOTAL TO COLLECT: $${total}

STAFF CHECKLIST
1. Confirm the order in the admin panel.
2. Start preparing and update the order status.
3. Call the customer if anything is unclear.

Cottage Randwick
136 Avoca Street, Randwick NSW 2031
+61 2 9371 9312`;
  const rows = items
    .map(
      (i) =>
        `<tr><td style="padding:10px 0;color:#222222;font-size:15px;line-height:1.5;">${esc(i.qty)} &times; ${esc(i.label)}</td>` +
        `<td align="right" valign="top" style="padding:10px 0;color:#222222;font-size:15px;white-space:nowrap;">$${(Number(i.qty) * Number(i.unit)).toFixed(2)}</td></tr>`
    )
    .join("");
  const fulfilBox = isDelivery
    ? `<div style="padding-bottom:6px;color:#8a5a1d;font-size:12px;letter-spacing:1px;font-weight:bold;">DELIVER TO</div>` +
      `<div style="padding:2px 0;color:#222222;font-size:15px;line-height:1.55;"><strong>${esc(order.address || "—")}</strong></div>`
    : `<div style="padding-bottom:6px;color:#8a5a1d;font-size:12px;letter-spacing:1px;font-weight:bold;">${esc(fulfilLabel.toUpperCase())}</div>` +
      `<div style="padding:2px 0;color:#222222;font-size:15px;line-height:1.55;"><strong>Customer will collect from the counter.</strong></div>` +
      `<div style="padding:2px 0;color:#222222;font-size:15px;line-height:1.55;">Cottage Randwick, 136 Avoca Street, Randwick NSW 2031</div>`;
  const html =
`<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#f5f0e8;">
  <tr><td align="center" style="padding:28px 12px;">
    <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background-color:#ffffff;border-radius:14px;overflow:hidden;">
      <tr><td style="padding:30px 32px 22px;text-align:center;background-color:#161210;font-family:Arial,Helvetica,sans-serif;">
        <div style="font-size:22px;font-weight:bold;letter-spacing:3px;color:#ffffff;">COTTAGE <span style="color:#ff7d18;">RANDWICK</span></div>
        <div style="padding-top:6px;font-size:12px;letter-spacing:2px;color:#c9b8a3;">FRESH &middot; MADE TO ORDER &middot; RANDWICK</div>
      </td></tr>
      <tr><td style="height:4px;background-color:#ff7d18;font-size:0;line-height:0;">&nbsp;</td></tr>
      <tr><td style="padding:24px 32px 0;text-align:center;font-family:Arial,Helvetica,sans-serif;">
        <div style="display:inline-block;padding:8px 18px;background-color:#ff7d18;border-radius:999px;color:#ffffff;font-size:14px;font-weight:bold;letter-spacing:2px;">NEW ORDER</div>
        <p style="margin:14px 0 0;font-size:15px;color:#555555;">Order received at <strong style="color:#222222;">${esc(orderTime)}</strong> (Sydney time)</p>
      </td></tr>
      <tr><td style="padding:18px 32px 0;font-family:Arial,Helvetica,sans-serif;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
          <tr><td style="padding:14px 16px;background-color:#fff3e6;border:1px solid #ffd9b0;border-radius:10px;">
            <span style="font-size:12px;letter-spacing:1px;color:#8a5a1d;">ORDER NUMBER</span><br>
            <span style="font-size:26px;font-weight:bold;color:#ff7d18;">${esc(order.number)}</span>
            <span style="float:right;font-size:14px;font-weight:bold;color:#222222;padding-top:10px;">${esc(fulfilLabel.toUpperCase())}</span>
          </td></tr>
        </table>
      </td></tr>
      <tr><td style="padding:18px 32px 0;font-family:Arial,Helvetica,sans-serif;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
          <tr><td style="padding:14px 16px;background-color:#faf7f2;border:1px solid #ece5d8;border-radius:10px;">
            <div style="padding-bottom:6px;color:#8a5a1d;font-size:12px;letter-spacing:1px;font-weight:bold;">CUSTOMER</div>
            <div style="padding:2px 0;color:#222222;font-size:15px;line-height:1.55;"><strong>${esc(order.name || "—")}</strong></div>
            <div style="padding:2px 0;color:#222222;font-size:15px;line-height:1.55;"><a href="tel:${esc(telHref)}" style="color:#ff7d18;text-decoration:none;font-weight:bold;font-size:18px;">${esc(phoneDisplay)}</a> &nbsp;<span style="color:#777777;font-size:13px;">tap to call</span></div>
            <div style="padding:2px 0;color:#222222;font-size:15px;line-height:1.55;"><a href="mailto:${esc(order.email || "")}" style="color:#555555;text-decoration:none;">${esc(order.email || "—")}</a></div>
          </td></tr>
        </table>
      </td></tr>
      <tr><td style="padding:18px 32px 0;font-family:Arial,Helvetica,sans-serif;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
          <tr><td style="padding:14px 16px;background-color:#faf7f2;border:1px solid #ece5d8;border-radius:10px;">${fulfilBox}</td></tr>
        </table>
      </td></tr>
      <tr><td style="padding:20px 32px 0;"><div style="font-family:Arial,Helvetica,sans-serif;font-size:12px;letter-spacing:1px;color:#8a5a1d;font-weight:bold;padding-bottom:4px;">ITEMS</div>
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="font-family:Arial,Helvetica,sans-serif;border-top:1px solid #eeeeee;">${rows}</table>
      </td></tr>
      <tr><td style="padding:6px 32px 0;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="font-family:Arial,Helvetica,sans-serif;">
        <tr><td style="padding:6px 0 0;color:#555555;font-size:14px;">Subtotal</td><td align="right" style="padding:6px 0 0;color:#222222;font-size:14px;white-space:nowrap;">$${subtotal.toFixed(2)}</td></tr>
        ${isDelivery ? `<tr><td style="padding:6px 0 0;color:#555555;font-size:14px;">Delivery fee</td><td align="right" style="padding:6px 0 0;color:#222222;font-size:14px;white-space:nowrap;">$${deliveryFee.toFixed(2)}</td></tr>` : ""}
        <tr><td style="padding:12px 0 4px;color:#222222;font-size:17px;font-weight:bold;border-top:1px solid #eeeeee;">TOTAL TO COLLECT</td><td align="right" style="padding:12px 0 4px;color:#ff7d18;font-size:20px;font-weight:bold;border-top:1px solid #eeeeee;white-space:nowrap;">$${total}</td></tr>
      </table></td></tr>
      <tr><td style="padding:18px 32px 0;font-family:Arial,Helvetica,sans-serif;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
          <tr><td style="padding:14px 16px;background-color:#faf7f2;border:1px solid #ece5d8;border-radius:10px;">
            <div style="padding-bottom:6px;color:#8a5a1d;font-size:12px;letter-spacing:1px;font-weight:bold;">STAFF CHECKLIST</div>
            <div style="padding:2px 0;color:#222222;font-size:15px;line-height:1.55;">1. Confirm the order in the admin panel.</div>
            <div style="padding:2px 0;color:#222222;font-size:15px;line-height:1.55;">2. Start preparing and update the order status.</div>
            <div style="padding:2px 0;color:#222222;font-size:15px;line-height:1.55;">3. Call the customer if anything is unclear.</div>
          </td></tr>
        </table>
      </td></tr>
      <tr><td style="padding:24px 32px 8px;text-align:center;font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:1.7;color:#777777;">Questions? Call us on <a href="tel:+61293719312" style="color:#ff7d18;text-decoration:none;font-weight:bold;">+61 2 9371 9312</a><br>136 Avoca Street, Randwick NSW 2031</td></tr>
      <tr><td style="padding:8px 32px 26px;text-align:center;font-family:Arial,Helvetica,sans-serif;font-size:12px;line-height:1.6;color:#a08b74;">Cottage Randwick &middot; 136 Avoca Street, Randwick NSW 2031 &middot; +61 2 9371 9312</td></tr>
    </table>
    <p style="margin:14px 0 0;font-family:Arial,Helvetica,sans-serif;font-size:12px;color:#a08b74;">This is an automated email from Cottage Randwick.</p>
  </td></tr>
</table>`;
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
  // WIN-BACK rule (Faraz, 10 Dec 2026 evening — overrides the old
  // "2–3 days after an order" logic): only customers whose LATEST order is
  // more than 2 days old — i.e. who have NOT ordered in the last 2 days.
  // If they ordered yesterday, they get no email. One email per customer
  // per cycle (their latest quiet order), recorded in followups so nobody
  // is emailed twice about the same order.
  const { results } = await env.DB.prepare(
    `SELECT * FROM orders
     WHERE created_at < datetime('now', '-2 days')
       AND (payment_status IS NULL OR payment_status IN ('paid', 'legacy'))
       AND id NOT IN (SELECT order_id FROM followups)
       AND email NOT IN (SELECT email FROM orders WHERE created_at >= datetime('now', '-2 days')
         AND (payment_status IS NULL OR payment_status IN ('paid', 'legacy')))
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
      await logEmail(env, order.number, order.email, "followup", "sent", null);
      sent.push({ order: order.number, email: order.email });
    } catch (e) {
      await logEmail(env, order.number, order.email, "followup", "failed", e.message);
      failed.push({ order: order.number, email: order.email, error: e.message });
    }
  }
  return { ok: true, checked: (results || []).length, sentCount: sent.length, sent, failed };
}

// ---- Square order + card payment helpers (from worker-square.js) ----
const SQUARE_DEFAULT_VERSION = "2025-04-16";

function audCents(amount) {
  const n = Number(amount);
  if (!Number.isFinite(n) || n < 0) throw new Error(`Invalid AUD amount: ${amount}`);
  // Round half up to cents; EPSILON guards 4.9 * 100 = 489.999... style drift.
  return Math.round((n + Number.EPSILON) * 100);
}

// Square requires buyer_phone_number in E.164 (+61...). Customers type
// 04xx xxx xxx or 4xx xxx xxx — normalise AU numbers, omit anything else
// rather than failing the payment (CR-7998 declined for this reason).
function normalizeAuPhone(raw) {
  const digits = String(raw || "").replace(/[^\d+]/g, "");
  if (/^\+61[2-478]\d{8}$/.test(digits)) return digits;
  if (/^61[2-478]\d{8}$/.test(digits)) return `+${digits}`;
  if (/^0[2-478]\d{8}$/.test(digits)) return `+61${digits.slice(1)}`;
  if (/^[2-478]\d{8}$/.test(digits)) return `+61${digits}`;
  return undefined;
}

function squareConfig(env = {}) {
  const environment = String(env.SQUARE_ENVIRONMENT || "sandbox").toLowerCase();
  return {
    environment,
    baseUrl:
      environment === "production"
        ? "https://connect.squareup.com"
        : "https://connect.squareupsandbox.com",
    accessToken: env.SQUARE_ACCESS_TOKEN || "",
    locationId: env.SQUARE_LOCATION_ID || "",
    version: env.SQUARE_VERSION || SQUARE_DEFAULT_VERSION,
    fulfilmentMode: env.SQUARE_FULFILMENT_MODE || "pickup-for-all",
    deliveryFeeMode: env.SQUARE_DELIVERY_FEE_MODE || "line-item",
    prepTimeDuration: env.SQUARE_PREP_TIME_DURATION || "PT30M",
  };
}

function squareConfigured(env = {}) {
  const c = squareConfig(env);
  return Boolean(c.accessToken && c.locationId);
}

function truncate(s, max) {
  const v = String(s || "");
  return v.length > max ? v.slice(0, max - 1) + "…" : v;
}

// order: { number, fulfil, name, phone, email, address, subtotal,
//          deliveryFee, total }
// lines: [{ label, qty, unit }]  (unit = AUD dollars, as the site sends)
function expectedTotalCents(order, lines) {
  const items = (lines || []).reduce(
    (sum, l) => sum + audCents(l.unit) * Math.max(1, Math.round(Number(l.qty) || 1)),
    0
  );
  const fee = String(order.fulfil) === "Delivery" ? audCents(order.deliveryFee || 0) : 0;
  return items + fee;
}

function buildSquareOrder(order, lines, env = {}) {
  const cfg = squareConfig(env);
  if (!cfg.locationId) throw new Error("SQUARE_LOCATION_ID is not set");
  const fulfil = String(order.fulfil || "Pickup");
  const isDelivery = fulfil === "Delivery";
  const isDineIn = fulfil === "Dine-In";

  const lineItems = (lines || []).map((l) => ({
    name: truncate(l.label || "Item", 512),
    quantity: String(Math.max(1, Math.round(Number(l.qty) || 1))),
    base_price_money: { amount: audCents(l.unit), currency: "AUD" },
  }));
  if (!lineItems.length) throw new Error("Square order needs at least one line item");

  const deliveryFeeCents = isDelivery ? audCents(order.deliveryFee || 0) : 0;
  const serviceCharges = [];
  if (deliveryFeeCents > 0 && cfg.deliveryFeeMode === "service-charge") {
    serviceCharges.push({
      uid: "delivery-fee",
      name: "Delivery fee",
      amount_money: { amount: deliveryFeeCents, currency: "AUD" },
      calculation_phase: "TOTAL_PHASE",
      taxable: false,
    });
  } else if (deliveryFeeCents > 0) {
    // Default: visible "Delivery fee" line on the Square receipt, and the
    // Square total then matches the Cottage total exactly.
    lineItems.push({
      name: "Delivery fee",
      quantity: "1",
      base_price_money: { amount: deliveryFeeCents, currency: "AUD" },
    });
  }

  const recipient = {
    display_name: truncate(order.name || "Customer", 255),
    ...(order.email ? { email_address: String(order.email) } : {}),
    ...(order.phone ? { phone_number: String(order.phone) } : {}),
  };

  let fulfilment;
  if (cfg.fulfilmentMode === "native" && isDelivery) {
    // Closed Beta: succeeds via API but will NOT show in POS/Order Manager
    // without a Square partnership. Only use after beta access is confirmed.
    fulfilment = {
      type: "DELIVERY",
      state: "PROPOSED",
      delivery_details: {
        schedule_type: "ASAP",
        prep_time_duration: cfg.prepTimeDuration,
        recipient: {
          ...recipient,
          address: { address_line_1: truncate(order.address || "", 255), country: "AU" },
        },
        dropoff_notes: truncate(`Cottage order ${order.number}. ${order.address || ""}`, 550),
      },
    };
  } else if (cfg.fulfilmentMode === "native" && isDineIn) {
    // Closed Beta: errors if the app is not enrolled.
    fulfilment = {
      type: "IN_STORE",
      state: "PROPOSED",
      in_store_details: {
        note: truncate(`DINE-IN — Cottage order ${order.number}`, 550),
        recipient,
      },
    };
  } else {
    // Default, POS-visible mapping: everything is a PICKUP fulfilment, with
    // the real fulfilment type shouted in the note staff see in POS.
    const note = isDelivery
      ? `DELIVERY — Cottage order ${order.number}. Deliver to: ${order.address || ""}. Phone: ${order.phone || ""}`
      : isDineIn
        ? `DINE-IN — Cottage order ${order.number}. Phone: ${order.phone || ""}`
        : `PICKUP — Cottage order ${order.number}. Phone: ${order.phone || ""}`;
    fulfilment = {
      type: "PICKUP",
      state: "PROPOSED",
      pickup_details: {
        schedule_type: "ASAP",
        prep_time_duration: cfg.prepTimeDuration,
        recipient,
        note: truncate(note, 550),
      },
    };
  }

  return {
    idempotency_key: `cottage-${order.number}-order`,
    order: {
      location_id: cfg.locationId,
      reference_id: String(order.number),
      source: { name: "Cottage Randwick Website" },
      line_items: lineItems,
      ...(serviceCharges.length ? { service_charges: serviceCharges } : {}),
      fulfillments: [fulfilment],
      metadata: {
        cottage_order: String(order.number),
        cottage_fulfil: fulfil,
      },
    },
  };
}

async function squareFetch(env, path, body, fetchImpl) {
  const cfg = squareConfig(env);
  const doFetch = fetchImpl || fetch;
  const res = await doFetch(`${cfg.baseUrl}${path}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${cfg.accessToken}`,
      "Content-Type": "application/json",
      "Square-Version": cfg.version,
    },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => null);
  if (!res.ok || !data || (Array.isArray(data.errors) && data.errors.length)) {
    const detail =
      data && Array.isArray(data.errors)
        ? data.errors.map((e) => e.detail || e.code || "Square error").join("; ")
        : `Square HTTP ${res.status}`;
    const err = new Error(detail);
    err.squareStatus = res.status;
    err.squareErrors = (data && data.errors) || [];
    throw err;
  }
  return data;
}

// Best-effort D1 bookkeeping. Never throws: missing migration columns must
// not break ordering. Run migration.sql before relying on these columns.
async function updateSquareColumns(db, number, result) {
  if (!db || !number) return;
  try {
    await db
      .prepare(
        `UPDATE orders
            SET square_order_id = COALESCE(?, square_order_id),
                square_payment_id = COALESCE(?, square_payment_id),
                square_status = ?,
                square_error = ?,
                payment_method = COALESCE(?, payment_method),
                payment_status = ?,
                square_receipt_url = COALESCE(?, square_receipt_url),
                square_receipt_number = COALESCE(?, square_receipt_number),
                card_brand = COALESCE(?, card_brand),
                card_last4 = COALESCE(?, card_last4),
                square_paid_at = COALESCE(?, square_paid_at)
          WHERE number = ?`
      )
      .bind(
        result.squareOrderId || null,
        result.squarePaymentId || null,
        result.status || null,
        result.error ? String(result.error).slice(0, 500) : null,
        result.paymentMethod || null,
        result.paymentStatus || null,
        result.receiptUrl || null,
        result.receiptNumber || null,
        result.cardBrand || null,
        result.cardLast4 || null,
        result.paidAt || null,
        number
      )
      .run();
  } catch (e) {
    /* columns not migrated yet — ignore */
  }
}

// Process the Square side for one Cottage order.
//
// payment: { method: "card", sourceId, verificationToken?, attemptId }
// attemptId: one ID per card tokenisation attempt (frontend-generated).
// Same attempt retried (network retry) = same idempotency key = no duplicate
// charge. Declined card + new card = NEW attemptId = new payment attempt on
// the SAME Square order (order idempotency key stays tied to the CR number).
// Card-only online: there is deliberately no cash path in this packet.
//
// Returns (never throws for Square failures):
//   { status: "paid", paymentStatus: "paid", visibleInPos: true,
//     squareOrderId, squarePaymentId, totalCents, cottageOrderKept: true }
//   { status: "payment_failed" | "square_failed" | "total_mismatch" |
//             "not_configured", paymentStatus: "unpaid", visibleInPos: false,
//     squareOrderId?, squarePaymentId?, error, cottageOrderKept: true }
//
// The caller (POST /api/orders) must only confirm the order to the customer
// and send confirmation/store emails when status === "paid". On failure the
// D1 row stays (status e.g. "Payment failed") so nothing is lost and staff
// can see the attempt, but it is NOT a confirmed paid order.
//
// Retry safety: idempotency keys are tied to the Cottage order number, so
// retrying this function for the same Cottage order reuses the same Square
// order/payment instead of creating duplicates. The frontend must also reuse
// the same Cottage order attempt (see README) rather than minting a new
// CR- number on every retry tap.
function paymentIdempotencyKey(number, attemptId) {
  const attempt = String(attemptId || "attempt1").replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 20) || "attempt1";
  // CreatePayment idempotency keys are max 45 characters.
  return `cottage-${number}-${attempt}`.slice(0, 45);
}

async function processSquareCardOrder({ env = {}, order, lines, payment, fetchImpl }) {
  const base = { paymentMethod: "card", cottageOrderKept: true };
  if (!squareConfigured(env)) {
    return {
      ...base,
      status: "not_configured",
      paymentStatus: "unpaid",
      visibleInPos: false,
      error: "Square is not configured yet (SQUARE_ACCESS_TOKEN / SQUARE_LOCATION_ID missing).",
    };
  }
  if (!payment || payment.method !== "card" || !payment.sourceId) {
    return {
      ...base,
      status: "payment_failed",
      paymentStatus: "unpaid",
      visibleInPos: false,
      error: "Card payment token missing. Online orders are card-only via Square.",
    };
  }

  let squareOrderId = null;
  let squarePaymentId = null;
  try {
    const expected = expectedTotalCents(order, lines);
    // The Cottage total the customer saw must match the lines + fee we send
    // to Square. Refuse to charge a different amount than displayed.
    if (audCents(order.total) !== expected) {
      return {
        ...base,
        status: "total_mismatch",
        paymentStatus: "unpaid",
        visibleInPos: false,
        error: `Cottage total ${audCents(order.total)}c does not match lines+fee ${expected}c. Not charged.`,
      };
    }

    const created = await squareFetch(env, "/v2/orders", buildSquareOrder(order, lines, env), fetchImpl);
    const squareOrder = created.order || {};
    squareOrderId = squareOrder.id || null;
    const squareTotal = squareOrder.total_money && squareOrder.total_money.amount;
    if (!squareOrderId || squareTotal !== expected) {
      return {
        ...base,
        status: "total_mismatch",
        paymentStatus: "unpaid",
        visibleInPos: false,
        squareOrderId,
        error: `Square order total ${squareTotal}c does not match expected ${expected}c. Not charged.`,
      };
    }

    const cfg = squareConfig(env);
    const paid = await squareFetch(
      env,
      "/v2/payments",
      {
        idempotency_key: paymentIdempotencyKey(order.number, payment.attemptId),
        source_id: payment.sourceId,
        amount_money: { amount: squareTotal, currency: "AUD" },
        order_id: squareOrderId,
        location_id: cfg.locationId,
        reference_id: String(order.number),
        autocomplete: true,
        buyer_email_address: order.email || undefined,
        buyer_phone_number: normalizeAuPhone(order.phone),
        ...(payment.verificationToken
          ? { verification_token: payment.verificationToken }
          : {}),
        note: truncate(`Cottage Randwick ${order.number} (${order.fulfil || "Pickup"})`, 500),
      },
      fetchImpl
    );
    const p = paid.payment || {};
    squarePaymentId = p.id || null;
    const amountOk = p.amount_money && p.amount_money.amount === squareTotal;
    const orderOk = !p.order_id || p.order_id === squareOrderId;
    if (p.status !== "COMPLETED" || !amountOk || !orderOk) {
      return {
        ...base,
        status: "payment_failed",
        paymentStatus: "unpaid",
        visibleInPos: false,
        squareOrderId,
        squarePaymentId,
        error: `Square payment not completed (status ${p.status || "unknown"}).`,
      };
    }

    const result = {
      ...base,
      status: "paid",
      paymentStatus: "paid",
      // Fulfilment + paid = visible in Square Dashboard/POS with receipt,
      // for the default PICKUP mapping. Native DELIVERY/IN_STORE beta
      // mappings may still not show — see README.
      visibleInPos: cfg.fulfilmentMode !== "native",
      squareOrderId,
      squarePaymentId,
      totalCents: squareTotal,
      receiptUrl: p.receipt_url || null,
      receiptNumber: p.receipt_number || null,
      // Brand + last 4 ONLY, for the admin panel. Never store/log a full
      // card number — Square never returns one to us anyway.
      cardBrand: (p.card_details && p.card_details.card && p.card_details.card.card_brand) || null,
      cardLast4: (p.card_details && p.card_details.card && p.card_details.card.last_4) || null,
      paidAt: p.created_at || new Date().toISOString(),
      error: null,
    };
    await updateSquareColumns(env.DB, order.number, result);
    return result;
  } catch (e) {
    const result = {
      ...base,
      status: squareOrderId ? "payment_failed" : "square_failed",
      paymentStatus: "unpaid",
      visibleInPos: false,
      squareOrderId,
      squarePaymentId,
      error: e.message || "Square payment failed.",
    };
    await updateSquareColumns(env.DB, order.number, result);
    return result;
  }
}

// ---- Ordering hours gate (Australia/Sydney) — DISABLED by default ----
// Enable AFTER tonight's test by setting Worker var
// ORDERING_HOURS_ENABLED=true. Hours (Faraz, 11 Dec 2026):
// Sunday-Thursday 11:00-22:00, Friday-Saturday 11:00-24:00 Sydney time.
function sydneyNowParts(date = new Date()) {
  const parts = new Intl.DateTimeFormat("en-AU", {
    timeZone: "Australia/Sydney",
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(date);
  const get = (t) => (parts.find((p) => p.type === t) || {}).value || "";
  let hour = parseInt(get("hour"), 10);
  if (hour === 24) hour = 0;
  return { day: get("weekday"), minutes: hour * 60 + parseInt(get("minute"), 10) };
}
function orderingOpenNow(env, date = new Date()) {
  if (!env || env.ORDERING_HOURS_ENABLED !== "true") return { open: true, enabled: false };
  const { day, minutes } = sydneyNowParts(date);
  const close = day === "Fri" || day === "Sat" ? 24 * 60 : 22 * 60;
  return { open: minutes >= 11 * 60 && minutes < close, enabled: true, day, minutes, close };
}

export default {
  async scheduled(event, env, ctx) {
    // Cron Trigger (every 2 days, 9am Sydney) — see wrangler.toml.
    // STAYS PAUSED while SES is in Sandbox: the run only executes when
    // FOLLOWUPS_ENABLED=true is set in Worker Settings → Variables (Faraz
    // flips it on once Amazon approves production access). Until then no
    // customer is emailed by the cron. The manual /api/followups/run
    // endpoint (admin PIN) still works for testing.
    if (env.FOLLOWUPS_ENABLED === "true") ctx.waitUntil(runFollowups(env));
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
        const address = String(b.address || "");
        const fulfil = String(b.fulfil || "Dine-In");
        const lines = Array.isArray(b.lines) ? b.lines : [];
        if (!name || !phone || !email || lines.length === 0) {
          return bad("Name, phone, email and at least one item are required.");
        }
        if (!email.includes("@") || !email.includes(".")) {
          return bad("Please enter a valid email address.");
        }
        // Delivery is OFF for now (Faraz, 11 Dec 2026): reject Delivery
        // orders server-side unless DELIVERY_ENABLED=true is set on the
        // Worker AND the frontend DELIVERY_ENABLED flag is flipped.
        if (fulfil === "Delivery" && env.DELIVERY_ENABLED !== "true") {
          return bad(
            "Delivery is unavailable right now. Please choose Pickup or Dine-In, or call the store on +61 2 9371 9312.",
            403
          );
        }
        if (fulfil === "Delivery" && !address.trim()) {
          return bad("Please enter your delivery address.");
        }
        // Ordering-hours gate (disabled unless ORDERING_HOURS_ENABLED=true;
        // left off for tonight's test — Sydney is past midnight).
        const hours = orderingOpenNow(env);
        if (hours.enabled && !hours.open) {
          return bad(
            "Online ordering is closed right now. We take online orders Sunday to Thursday 11am-10pm and Friday to Saturday 11am-12am (Sydney time). Please call the store on +61 2 9371 9312.",
            403
          );
        }
        // Card-only online ordering via Square. No cash path.
        const sourceId = String(b.sourceId || "").trim();
        const clientAttemptId = String(b.clientAttemptId || "").trim();
        const paymentAttemptId = String(b.paymentAttemptId || "").trim();
        if (b.paymentMethod !== "card" || !sourceId || !clientAttemptId || !paymentAttemptId) {
          return bad("Card payment is required for online orders.");
        }
        const normLines = lines.map((l) => ({
          label: String(l.label || ""),
          qty: Math.max(1, Math.round(Number(l.qty) || 1)),
          unit: Number(l.unit) || 0,
        }));
        if (normLines.some((l) => !l.label || !(l.unit > 0))) {
          return bad("Invalid order items.");
        }
        // Server recomputes the total; never trust the client's total.
        const DELIVERY_FEE = 4.9;
        const subtotal = Math.round(normLines.reduce((s, l) => s + l.unit * l.qty, 0) * 100) / 100;
        const deliveryFee = fulfil === "Delivery" && env.DELIVERY_ENABLED === "true" ? DELIVERY_FEE : 0;
        const total = Math.round((subtotal + deliveryFee) * 100) / 100;
        if (!(total > 0)) return bad("Invalid total.");
        if (Math.abs(Number(b.total) - total) > 0.01) {
          return bad("Order total does not match. Please refresh and try again.");
        }
        // Idempotent checkout attempt: reuse the same CR- order on retry.
        let existing = null;
        try {
          existing = await env.DB.prepare("SELECT * FROM orders WHERE client_attempt_id = ?")
            .bind(clientAttemptId).first();
        } catch (e) {
          return bad("Ordering is not available right now. Please call the store.", 500);
        }
        let number;
        if (existing && existing.payment_status === "paid") {
          // Already paid (e.g. network retry after success): return the
          // paid order, never charge or email again.
          return json({
            ok: true,
            number: existing.number,
            paymentStatus: "paid",
            squareOrderId: existing.square_order_id || null,
            squarePaymentId: existing.square_payment_id || null,
            receiptUrl: existing.square_receipt_url || null,
            receiptNumber: existing.square_receipt_number || null,
            cardBrand: existing.card_brand || null,
            cardLast4: existing.card_last4 || null,
            emailSent: false,
            copySent: false,
          });
        }
        if (existing) {
          number = existing.number;
          await env.DB.prepare(
            `UPDATE orders SET fulfil = ?, name = ?, phone = ?, email = ?, address = ?,
               items = ?, subtotal = ?, delivery_fee = ?, total = ?,
               status = 'Payment pending', payment_method = 'card',
               payment_status = 'unpaid', source = 'website'
             WHERE number = ?`
          ).bind(fulfil, name, phone, email, address, JSON.stringify(normLines),
                 subtotal, deliveryFee, total, number).run();
        } else {
          // Mint a CR- number, retrying on collision.
          let inserted = false;
          for (let attempt = 0; attempt < 8 && !inserted; attempt++) {
            number = `CR-${1000 + Math.floor(Math.random() * 9000)}`;
            try {
              await env.DB.prepare(
                `INSERT INTO orders (number, fulfil, name, phone, email, address, items,
                   subtotal, delivery_fee, total, status, payment_method,
                   payment_status, client_attempt_id, source)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Payment pending', 'card',
                   'unpaid', ?, 'website')`
              ).bind(number, fulfil, name, phone, email, address,
                     JSON.stringify(normLines), subtotal, deliveryFee, total,
                     clientAttemptId).run();
              inserted = true;
            } catch (e) {
              if (attempt === 7) throw e;
            }
          }
        }
        const result = await processSquareCardOrder({
          env,
          order: { number, fulfil, name, phone, email, address, subtotal, deliveryFee, total },
          lines: normLines,
          payment: {
            method: "card",
            sourceId,
            verificationToken: b.verificationToken || undefined,
            attemptId: paymentAttemptId,
          },
        });
        if (result.status !== "paid") {
          await env.DB.prepare(
            "UPDATE orders SET status = 'Payment failed', payment_status = 'unpaid' WHERE number = ?"
          ).bind(number).run();
          // No confirmation/store emails for an unpaid attempt. Detailed
          // Square error stays in square_error/logs only.
          return json(
            {
              ok: false,
              number,
              paymentStatus: "unpaid",
              error: "Payment was declined — please check your card and try again.",
            },
            402
          );
        }
        await env.DB.prepare(
          "UPDATE orders SET status = 'New', payment_status = 'paid' WHERE number = ?"
        ).bind(number).run();
        // Emails only after payment succeeds (best-effort, as before).
        // Matches live v7c38849e: customer confirmation + separate store
        // new-order alert, each recorded in email_logs.
        let emailSent = false;
        let copySent = false;
        let emailError = null;
        let copyError = null;
        if (env.SES_ACCESS_KEY_ID && env.SES_SECRET_ACCESS_KEY && env.SES_FROM_EMAIL) {
          const orderForEmail = {
            number, name, email, fulfil, total, subtotal, deliveryFee,
            address, phone, created_at: new Date().toISOString(),
          };
          const customerMail = confirmationEmail(orderForEmail, normLines);
          try {
            await sendSesEmail(env, email, customerMail.subject, customerMail.text, customerMail.html);
            emailSent = true;
          } catch (e) {
            emailError = e.message || "Email failed";
          }
          await logEmail(env, number, email, "confirmation", emailSent ? "sent" : "failed", emailError);
          const storeMail = storeNewOrderEmail(orderForEmail, normLines);
          try {
            await sendSesEmail(env, STORE_EMAIL, storeMail.subject, storeMail.text, storeMail.html);
            copySent = true;
          } catch (e) {
            copyError = e.message || "Store alert email failed";
          }
          await logEmail(env, number, STORE_EMAIL, "store-alert", copySent ? "sent" : "failed", copyError);
        } else {
          emailError = "SES is not configured yet (SES secrets missing).";
          copyError = emailError;
        }
        return json({
          ok: true,
          number,
          paymentStatus: "paid",
          squareOrderId: result.squareOrderId || null,
          squarePaymentId: result.squarePaymentId || null,
          receiptUrl: result.receiptUrl || null,
          receiptNumber: result.receiptNumber || null,
          cardBrand: result.cardBrand || null,
          cardLast4: result.cardLast4 || null,
          emailSent,
          copySent,
          ...(emailError ? { emailError } : {}),
          ...(copyError ? { copyError } : {}),
        });
      }

      if (seg[0] === "api" && seg[1] === "orders" && request.method === "GET") {
        if (!(await adminAuth(request, env))) {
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
          `INSERT INTO reservations (number, date, time, guests, name, phone, email, note, fee, payment_status)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, 10, 'unpaid')`
        )
          .bind(number, date, time, guests, name, phone, email, String(b.note || ""))
          .run();
        return json({ ok: true, number });
      }

      if (seg[0] === "api" && seg[1] === "reservations" && request.method === "GET") {
        if (!(await adminAuth(request, env))) {
          return bad("Admin PIN required.", 401);
        }
        const { results } = await env.DB.prepare(
          "SELECT * FROM reservations ORDER BY date ASC, time ASC, id DESC LIMIT 200"
        ).all();
        return json({ ok: true, reservations: results || [] });
      }

      if (seg[0] === "api" && seg[1] === "followups" && seg[2] === "run" && request.method === "GET") {
        // Manual test of the 2–3 day follow-up run (admin PIN required).
        if (!(await adminAuth(request, env))) {
          return bad("Admin PIN required.", 401);
        }
        return json(await runFollowups(env));
      }


      // ---- Admin sessions (Remember me) ----
      if (seg[0] === "api" && seg[1] === "admin" && seg[2] === "login" && request.method === "POST") {
        const b = await request.json().catch(() => null);
        const pin = b && String(b.pin || "");
        if (!(await pinMatches(env, pin))) return bad("Wrong PIN.", 401);
        const token = newSessionToken();
        const expiresAt = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().replace("T", " ").slice(0, 19);
        await env.DB.prepare(
          "INSERT INTO sessions (token, created_at, expires_at) VALUES (?, datetime('now'), ?)"
        ).bind(token, expiresAt).run();
        return json({ ok: true, token, expiresAt });
      }

      if (seg[0] === "api" && seg[1] === "admin" && seg[2] === "session" && request.method === "GET") {
        const token = request.headers.get("x-admin-session") || "";
        if (!token) return bad("No session.", 401);
        const row = await env.DB.prepare(
          "SELECT token FROM sessions WHERE token = ? AND expires_at > datetime('now')"
        ).bind(token).first();
        if (!row) return bad("Session expired.", 401);
        // Sliding renewal: every visit extends the saved login by a year,
        // so a signed-in device effectively never sees the login page again.
        try {
          await env.DB.prepare(
            "UPDATE sessions SET expires_at = datetime('now', '+365 days') WHERE token = ?"
          ).bind(token).run();
        } catch (e) {}
        return json({ ok: true });
      }

      if (seg[0] === "api" && seg[1] === "admin" && seg[2] === "logout" && request.method === "POST") {
        const token = request.headers.get("x-admin-session") || "";
        if (token) {
          try { await env.DB.prepare("DELETE FROM sessions WHERE token = ?").bind(token).run(); } catch (e) {}
        }
        return json({ ok: true });
      }

      // ---- POST /api/admin/change-pin — in-panel PIN reset ----
      // Body: { currentPin, newPin, confirmPin }. Requires a valid admin
      // session (x-admin-session) or the current PIN (x-admin-pin).
      // The current PIN is verified against the D1-stored PIN if present,
      // else the ADMIN_PIN env secret. The new PIN is stored in D1
      // (settings key "admin_pin"); the env secret is never changed and
      // stays as the fallback. No email step anywhere.
      if (seg[0] === "api" && seg[1] === "admin" && seg[2] === "change-pin" && request.method === "POST") {
        if (!(await adminAuth(request, env))) return bad("Admin PIN required.", 401);
        const b = await request.json().catch(() => null);
        const currentPin = b ? String(b.currentPin || "") : "";
        const newPin = b ? String(b.newPin || "") : "";
        const confirmPin = b ? String(b.confirmPin || "") : "";
        if (!currentPin || !newPin || !confirmPin) return bad("Old PIN, new PIN and confirm PIN are all required.");
        if (newPin.length < 4) return bad("New PIN must be at least 4 characters.");
        if (newPin !== confirmPin) return bad("New PIN and confirm PIN do not match.");
        if (!(await pinMatches(env, currentPin))) return bad("Old PIN is wrong.", 401);
        try {
          await env.DB.prepare(
            "INSERT INTO settings (key, value) VALUES ('admin_pin', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value"
          ).bind(newPin).run();
        } catch (e) {
          return bad("The settings table does not exist yet — run the MIGRATION.md SQL first.", 500);
        }
        return json({ ok: true });
      }

      // ---- PATCH order status (New -> Confirmed -> Preparing -> Ready -> Done) ----
      if (seg[0] === "api" && seg[1] === "orders" && seg[2] && request.method === "PATCH") {
        if (!(await adminAuth(request, env))) return bad("Admin PIN required.", 401);
        const number = decodeURIComponent(seg[2]);
        const b = await request.json().catch(() => null);
        const status = b && String(b.status || "").trim();
        const okStatuses = ["New", "Confirmed", "Preparing", "Ready", "Done", "Cancelled"];
        if (!okStatuses.includes(status)) return bad("Invalid status.");
        const row = await env.DB.prepare("SELECT * FROM orders WHERE number = ?").bind(number).first();
        if (!row) return bad("Order not found.", 404);
        const prevStatus = row.status || "New";
        // Unpaid Square attempts must never advance into the kitchen flow.
        if (
          (prevStatus === "Payment pending" || prevStatus === "Payment failed" ||
            row.payment_status === "unpaid") &&
          status !== "Cancelled"
        ) {
          return bad("This order is unpaid and cannot be advanced.", 409);
        }
        try {
          await env.DB.prepare("UPDATE orders SET status = ? WHERE number = ?").bind(status, number).run();
        } catch (e) {
          return bad("The orders table has no status column yet — run the MIGRATION.md SQL first.", 500);
        }
        const updated = await env.DB.prepare("SELECT * FROM orders WHERE number = ?").bind(number).first();
        // Marking Done sends the order-done email (best-effort: the status
        // update already succeeded, so an email failure never blocks it).
        let emailSent = false;
        if (status === "Done" && prevStatus !== "Done" && env.SES_ACCESS_KEY_ID && env.SES_SECRET_ACCESS_KEY && env.SES_FROM_EMAIL) {
          const items = JSON.parse(updated.items || "[]");
          const { subject, text, html } = doneEmail(updated, items);
          try {
            await sendSesEmail(env, updated.email, subject, text, html);
            emailSent = true;
            await logEmail(env, number, updated.email, "done", "sent", null);
          } catch (e) {
            await logEmail(env, number, updated.email, "done", "failed", e.message);
          }
          try {
            await sendSesEmail(env, STORE_EMAIL, subject, text, html);
            await logEmail(env, number, STORE_EMAIL, "done", "sent", null);
          } catch (e) {
            await logEmail(env, number, STORE_EMAIL, "done", "failed", e.message);
          }
        }
        return json({ ok: true, order: { ...updated, items: JSON.parse(updated.items || "[]") }, emailSent });
      }

      // ---- PATCH reservation status ----
      if (seg[0] === "api" && seg[1] === "reservations" && seg[2] && request.method === "PATCH") {
        if (!(await adminAuth(request, env))) return bad("Admin PIN required.", 401);
        const number = decodeURIComponent(seg[2]);
        const b = await request.json().catch(() => null);
        const status = b && String(b.status || "").trim();
        const okStatuses = ["New", "Confirmed", "Pending", "Cancelled"];
        if (!okStatuses.includes(status)) return bad("Invalid status.");
        const row = await env.DB.prepare("SELECT * FROM reservations WHERE number = ?").bind(number).first();
        if (!row) return bad("Reservation not found.", 404);
        try {
          await env.DB.prepare("UPDATE reservations SET status = ? WHERE number = ?").bind(status, number).run();
        } catch (e) {
          return bad("The reservations table has no status column yet — run the MIGRATION.md SQL first.", 500);
        }
        const updated = await env.DB.prepare("SELECT * FROM reservations WHERE number = ?").bind(number).first();
        return json({ ok: true, reservation: updated });
      }

      // ---- Chat messages: full transcript, one row per exchange ----
      // POST /api/messages (public) — the site chatbot calls this for every
      // customer message and every bot reply. Fire-and-forget from the site.
      if (seg[0] === "api" && seg[1] === "messages" && request.method === "POST") {
        const b = await request.json().catch(() => null);
        if (!b) return bad("Invalid message");
        const name = String(b.name || "").trim();
        const message = String(b.message || "").trim();
        if (!name || !message) return bad("Name and message are required.");
        const sender = ["customer", "bot", "staff"].includes(b.from) ? b.from : "customer";
        const conversationId = String(b.conversationId || "").trim() ||
          `chat-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
        const isCustomer = sender === "customer";
        await env.DB.prepare(
          `INSERT INTO messages (conversation_id, name, phone, email, order_number, sender, message, read)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
        ).bind(
          conversationId, name,
          String(b.phone || ""), String(b.email || ""),
          String(b.orderNumber || ""), sender, message, isCustomer ? 0 : 1
        ).run();
        return json({ ok: true, conversationId });
      }

      // GET /api/messages (admin) — conversations grouped by conversationId,
      // newest conversation first, messages in order, unread = customer
      // messages not yet read.
      if (seg[0] === "api" && seg[1] === "messages" && request.method === "GET") {
        if (!(await adminAuth(request, env))) return bad("Admin PIN required.", 401);
        const { results } = await env.DB.prepare(
          "SELECT * FROM messages ORDER BY created_at ASC, id ASC LIMIT 500"
        ).all();
        const byConv = new Map();
        for (const m of results || []) {
          const cid = m.conversation_id || `chat-${m.id}`;
          if (!byConv.has(cid)) {
            byConv.set(cid, { conversationId: cid, name: m.name, phone: m.phone || "", email: m.email || "", orderNumber: m.order_number || "", unread: 0, lastAt: m.created_at, messages: [] });
          }
          const c = byConv.get(cid);
          if (!c.orderNumber && m.order_number) c.orderNumber = m.order_number;
          if (m.sender === "customer" && !m.read) c.unread += 1;
          if ((m.created_at || "") >= (c.lastAt || "")) c.lastAt = m.created_at;
          c.messages.push({ id: m.id, sender: m.sender, message: m.message, created_at: m.created_at, read: !!m.read });
        }
        const conversations = [...byConv.values()].sort((a, b) => ((b.lastAt || "") < (a.lastAt || "") ? -1 : 1));
        return json({ ok: true, conversations });
      }

      // POST /api/messages/:id/reply (admin) — stores the admin reply as a
      // "staff" message in the same conversation, so the transcript stays
      // complete. Returns the updated conversation.
      if (seg[0] === "api" && seg[1] === "messages" && seg[2] && seg[3] === "reply" && request.method === "POST") {
        if (!(await adminAuth(request, env))) return bad("Admin PIN required.", 401);
        const id = Number(seg[2]);
        const b = await request.json().catch(() => null);
        const reply = b && String(b.reply || "").trim();
        if (!reply) return bad("Reply text is required.");
        const row = await env.DB.prepare("SELECT * FROM messages WHERE id = ?").bind(id).first();
        if (!row) return bad("Message not found.", 404);
        await env.DB.prepare(
          `INSERT INTO messages (conversation_id, name, phone, email, order_number, sender, message, read)
           VALUES (?, ?, ?, ?, ?, 'staff', ?, 1)`
        ).bind(row.conversation_id, row.name, row.phone || "", row.email || "", row.order_number || "", reply).run();
        const { results } = await env.DB.prepare(
          "SELECT * FROM messages WHERE conversation_id = ? ORDER BY created_at ASC, id ASC"
        ).bind(row.conversation_id).all();
        const conv = { conversationId: row.conversation_id, name: row.name, phone: row.phone || "", email: row.email || "", orderNumber: row.order_number || "", unread: 0, lastAt: "", messages: [] };
        for (const m of results || []) {
          if (m.sender === "customer" && !m.read) conv.unread += 1;
          if ((m.created_at || "") >= (conv.lastAt || "")) conv.lastAt = m.created_at;
          conv.messages.push({ id: m.id, sender: m.sender, message: m.message, created_at: m.created_at, read: !!m.read });
        }
        return json({ ok: true, conversation: conv });
      }

      // POST /api/messages/:id/read (admin) — marks the whole conversation
      // read (all its unread customer messages).
      if (seg[0] === "api" && seg[1] === "messages" && seg[2] && seg[3] === "read" && request.method === "POST") {
        if (!(await adminAuth(request, env))) return bad("Admin PIN required.", 401);
        const id = Number(seg[2]);
        const row = await env.DB.prepare("SELECT * FROM messages WHERE id = ?").bind(id).first();
        if (!row) return bad("Message not found.", 404);
        await env.DB.prepare("UPDATE messages SET read = 1 WHERE conversation_id = ? AND sender = 'customer'").bind(row.conversation_id).run();
        return json({ ok: true });
      }

      // GET /api/emails (admin) — the email log, newest first. Returns an
      // empty list (not an error) if the email_logs table is not there yet.
      if (seg[0] === "api" && seg[1] === "emails" && request.method === "GET") {
        if (!(await adminAuth(request, env))) return bad("Admin PIN required.", 401);
        let emails = [];
        try {
          const { results } = await env.DB.prepare(
            "SELECT * FROM email_logs ORDER BY sent_at DESC, id DESC LIMIT 200"
          ).all();
          emails = results || [];
        } catch (e) { emails = []; }
        return json({ ok: true, emails });
      }

      // DELETE /api/emails (admin) — clear the email log. Present in the
      // live Worker (v7c38849e); restored here so a whole-file deploy does
      // not lose it. DELETE /api/emails/:id removes a single log row;
      // DELETE /api/emails (optionally {id} in the body) clears all rows.
      if (seg[0] === "api" && seg[1] === "emails" && request.method === "DELETE") {
        if (!(await adminAuth(request, env))) return bad("Admin PIN required.", 401);
        let id = seg[2] ? Number(seg[2]) : NaN;
        if (!Number.isFinite(id)) {
          const b = await request.json().catch(() => null);
          if (b && b.id != null) id = Number(b.id);
        }
        try {
          if (Number.isFinite(id)) {
            await env.DB.prepare("DELETE FROM email_logs WHERE id = ?").bind(id).run();
          } else {
            await env.DB.prepare("DELETE FROM email_logs").run();
          }
        } catch (e) { /* email_logs table not there yet — nothing to clear */ }
        return json({ ok: true });
      }

      return bad("Not found", 404);
    } catch (e) {
      return bad(e.message || "Server error", 500);
    }
  },
};
