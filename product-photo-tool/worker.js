// Cloudflare Workers entry (static assets + API routes).
// Redirects run in the Worker BEFORE static assets are served
// (wrangler.toml: run_worker_first = ["/*"]), so retired calculator
// URLs 301 to / even though their files still exist in the repo
// snapshot. They are also excluded from the deployed assets via
// .assetsignore, and listed in _redirects for Pages/Netlify parity.
import { onRequestPost as formPost } from "./functions/api/form.js";

const RETIRED = new RegExp(
  "^/(calculators|emi-calculator|sip-calculator|income-tax-calculator|" +
  "salary-calculator|fd-rd-calculator|gst-calculator|percentage-calculator|" +
  "age-calculator|bmi-calculator|fuel-cost-calculator|discount-calculator|" +
  "seller-profit-calculator|how-it-works|emi-for-[^/]+|" +
  "in-hand-salary-for-[^/]+|tax-on-[^/]+-salary|sip-[0-9]+-per-month|" +
  "sip-for-1-crore|fd-returns-on-[^/]+)(\\.html)?/?$"
);

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (RETIRED.test(url.pathname)) {
      return Response.redirect(new URL("/", url.origin).toString(), 301);
    }
    // Former region-specific pages -> general page (301).
    if (/^\/(real-estate-website-(mumbai|bandra|andheri)|bandra|andheri)(\.html)?\/?$/.test(url.pathname)) {
      return Response.redirect(new URL("/real-estate-websites", url.origin).toString(), 301);
    }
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
