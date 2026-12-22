// Cloudflare Workers entry (static assets + API routes).
// functions/ handlers are kept for the Cloudflare Pages alternative;
// this Worker imports the same handler so both hosts behave identically.
import { onRequestPost as formPost } from "./functions/api/form.js";

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/api/form") {
      if (request.method !== "POST")
        return new Response(
          JSON.stringify({ ok: false, error: "method_not_allowed" }),
          { status: 405, headers: { "Content-Type": "application/json" } }
        );
      return formPost({ request, env });
    }
    // Page JS falls back to POST "/" (Netlify Forms style) if /api/form
    // fails; handle it so a POST never false-succeeds on the homepage.
    if (request.method === "POST" && url.pathname === "/")
      return formPost({ request, env });
    return env.ASSETS.fetch(request);
  },
};
