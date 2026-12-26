import test from "node:test";
import assert from "node:assert/strict";
import { telegramWebhookSecret, handleTelegramWebhook } from "../src/index.js";

test("webhook secret derived, rejects missing/wrong, accepts correct", async () => {
  const env = { TELEGRAM_BOT_TOKEN: "test-token" };
  const secret = await telegramWebhookSecret(env);
  assert.match(secret, /^[0-9a-f]{64}$/);
  assert.equal(await telegramWebhookSecret({}), null);
  const mk = (h) => new Request("https://subwatch.shayanmonavari.ir/api/telegram/webhook", {
    method: "POST", headers: { "content-type": "application/json", ...(h ? { "x-telegram-bot-api-secret-token": h } : {}) },
    body: JSON.stringify({ message: { chat: { id: 123 }, text: "/start" } }) });
  assert.equal((await handleTelegramWebhook(mk(null), env)).status, 401);
  assert.equal((await handleTelegramWebhook(mk("wrong"), env)).status, 401);
  // correct secret: sendMessage will fail with fake token but webhook returns ok
  const ok = await handleTelegramWebhook(mk(secret), env);
  assert.equal(ok.status, 200);
});

import worker, { validateDesktopAlerts, normalizeLinkCode, createLinkCode } from "../src/index.js";

function fakeDb() {
  const t = { rate: new Map(), codes: new Map(), devices: new Map(), alerts: new Set(), settings: new Map() };
  const stmt = (sql, args = []) => ({
    bind: (...a) => stmt(sql, a),
    async first() {
      if (sql.includes("FROM rate_limits")) { const c = t.rate.get(args[0] + "|" + args[1]); return c ? { count: c } : null; }
      if (sql.includes("FROM telegram_link_codes")) return t.codes.get(args[0]) || null;
      if (sql.includes("FROM desktop_devices")) return [...t.devices.values()].find(d => d.token_hash === args[0] && !d.revoked_at) || null;
      if (sql.includes("FROM telegram_settings")) return t.settings.get(args[0]) || null;
      if (sql.includes("FROM desktop_alert_log")) return t.alerts.has(args[0] + "|" + args[1]) ? { x: 1 } : null;
      return null;
    },
    async run() {
      if (sql.startsWith("INSERT INTO rate_limits")) { const k = args[0] + "|" + args[1]; t.rate.set(k, (t.rate.get(k) || 0) + 1); return { meta: { changes: 1 } }; }
      if (sql.startsWith("DELETE FROM telegram_link_codes")) { for (const [k, v] of t.codes) if (v.chat_id === args[0] && !v.used_at) t.codes.delete(k); return { meta: { changes: 1 } }; }
      if (sql.startsWith("INSERT INTO telegram_link_codes")) { t.codes.set(args[0], { code_hash: args[0], chat_id: args[1], user_id: args[2], expires_at: args[3], used_at: null }); return { meta: { changes: 1 } }; }
      if (sql.startsWith("UPDATE telegram_link_codes")) { const row = t.codes.get(args[1]); if (!row || row.used_at) return { meta: { changes: 0 } }; row.used_at = args[0]; return { meta: { changes: 1 } }; }
      if (sql.startsWith("INSERT INTO desktop_devices")) { t.devices.set(args[0], { id: args[0], user_id: args[1], chat_id: args[2], token_hash: args[3], name: args[4], revoked_at: null }); return { meta: { changes: 1 } }; }
      if (sql.startsWith("UPDATE desktop_devices SET last_used_at")) return { meta: { changes: 1 } };
      if (sql.startsWith("UPDATE desktop_devices SET revoked_at")) { const d = t.devices.get(args[1]); if (d) d.revoked_at = args[0]; return { meta: { changes: 1 } }; }
      if (sql.startsWith("INSERT OR IGNORE INTO desktop_alert_log")) { t.alerts.add(args[0] + "|" + args[1]); return { meta: { changes: 1 } }; }
      return { meta: { changes: 0 } };
    },
    async all() { return { results: [] }; },
  });
  return { prepare: (sql) => stmt(sql), _t: t };
}

test("desktop alerts validation + code normalization", () => {
  assert.equal(normalizeLinkCode("abcde-fghjk"), "ABCDEFGHJK");
  const ok = validateDesktopAlerts({ alerts: [{ name: "Netflix", amount: 20, currency: "USD", next_renewal: "2026-12-30", days_left: 3 }] });
  assert.equal(ok.value[0].name, "Netflix");
  assert.ok(validateDesktopAlerts({ alerts: [] }).error);
  assert.ok(validateDesktopAlerts({ alerts: [{ name: "x", amount: -1, currency: "USD", next_renewal: "2026-12-30", days_left: 3 }] }).error);
  assert.ok(validateDesktopAlerts({ alerts: [{ name: "x", amount: 1, currency: "EUR", next_renewal: "2026-12-30", days_left: 3 }] }).error);
});

test("desktop link flow: one-time code -> device token -> alerts dedupe -> unlink", async () => {
  const sent = [];
  const realFetch = globalThis.fetch;
  globalThis.fetch = async (url, opt) => { sent.push(JSON.parse(opt.body)); return { ok: true, status: 200, json: async () => ({ ok: true }) }; };
  try {
    const env = { DB: fakeDb(), TELEGRAM_BOT_TOKEN: "test-token" };
    const { code } = await createLinkCode(env, "6552778353");
    assert.match(code, /^[A-Z2-9]{5}-[A-Z2-9]{5}$/);
    const call = (path, body, token) => worker.fetch(new Request("https://subwatch.shayanmonavari.ir" + path, {
      method: "POST", headers: { "content-type": "application/json", ...(token ? { authorization: "Bearer " + token } : {}) },
      body: JSON.stringify(body || {}) }), env);

    // wrong chat id is rejected, code stays usable
    let r = await call("/api/desktop/telegram/link", { code, chat_id: "111111111" });
    assert.equal(r.status, 400);
    r = await call("/api/desktop/telegram/link", { code, chat_id: "6552778353", device_name: "Windows desktop" });
    assert.equal(r.status, 200);
    const linked = await r.json();
    assert.match(linked.device_token, /^swd_/);
    assert.equal(linked.chat_id_masked, "…8353");
    // code is single-use
    r = await call("/api/desktop/telegram/link", { code });
    assert.equal(r.status, 400);
    // no token / bad token rejected
    r = await call("/api/desktop/telegram/test", {});
    assert.equal(r.status, 401);
    // test + alerts go to the linked chat only, duplicates skipped
    r = await call("/api/desktop/telegram/test", {}, linked.device_token);
    assert.equal(r.status, 200);
    const alert = { alerts: [{ name: "Netflix", amount: 20, currency: "USD", next_renewal: "2026-12-30", days_left: 3 }] };
    r = await call("/api/desktop/telegram/alerts", alert, linked.device_token);
    assert.deepEqual(await r.json(), { ok: true, sent: 1, skipped: 0 });
    r = await call("/api/desktop/telegram/alerts", alert, linked.device_token);
    assert.deepEqual(await r.json(), { ok: true, sent: 0, skipped: 1 });
    assert.ok(sent.every(m => String(m.chat_id) === "6552778353"));
    // unlink revokes the token
    r = await call("/api/desktop/telegram/unlink", {}, linked.device_token);
    assert.equal(r.status, 200);
    r = await call("/api/desktop/telegram/test", {}, linked.device_token);
    assert.equal(r.status, 401);
  } finally { globalThis.fetch = realFetch; }
});
