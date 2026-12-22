// Cloudflare Pages Function: POST /api/form
// Replaces Netlify Forms after migration to Cloudflare Pages.
// Delivery (set ONE in Cloudflare dashboard > Pages project > Settings >
// Environment variables, Production; never commit keys to the repo):
//   WEB3FORMS_ACCESS_KEY  (recommended, free 250/mo: web3forms.com)
//   FORM_WEBHOOK_URL      (any webhook accepting a JSON POST)
// If neither is set, returns 503 so the page JS can fall back / show an error.
export async function onRequestPost(context) {
  const { request, env } = context;
  let fields = {};
  try {
    const ct = request.headers.get("content-type") || "";
    if (ct.includes("application/json")) {
      fields = await request.json();
    } else {
      const fd = await request.formData();
      for (const [k, v] of fd.entries()) fields[k] = String(v);
    }
  } catch (e) {
    return json({ ok: false, error: "bad_request" }, 400);
  }
  // Honeypot: bots fill bot-field; pretend success, deliver nothing.
  if (fields["bot-field"]) return json({ ok: true });
  const email = String(fields.email || "").trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return json({ ok: false, error: "invalid_email" }, 422);
  }
  const formName = String(fields["form-name"] || "contact").slice(0, 80);
  const clean = {};
  for (const [k, v] of Object.entries(fields)) {
    if (k === "bot-field" || k === "form-name") continue;
    clean[k] = String(v).slice(0, 5000);
  }
  const subject = "Website form: " + formName;
  try {
    if (env.WEB3FORMS_ACCESS_KEY) {
      const r = await fetch("https://api.web3forms.com/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          access_key: env.WEB3FORMS_ACCESS_KEY,
          subject,
          from_name: "Website form (" + formName + ")",
          replyto: email,
          ...clean,
        }),
      });
      const data = await r.json().catch(() => ({}));
      if (!r.ok || data.success === false) throw new Error("web3forms " + r.status);
    } else if (env.FORM_WEBHOOK_URL) {
      const r = await fetch(env.FORM_WEBHOOK_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subject, form: formName, ...clean }),
      });
      if (!r.ok) throw new Error("webhook " + r.status);
    } else {
      return json({ ok: false, error: "form_not_configured" }, 503);
    }
  } catch (e) {
    return json({ ok: false, error: "delivery_failed" }, 502);
  }
  return json({ ok: true });
}
function json(obj, status = 200) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });
}
