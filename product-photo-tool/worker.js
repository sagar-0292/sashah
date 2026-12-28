// Cloudflare Workers entry for sahaay.online — Cyber Attack Tracker.
// - /api/cyber aggregates real, commercial-use-safe public sources with
//   cache-based refresh: news feeds every 15 minutes, catalogues hourly.
// - Old Sahaay Studio / calculator URLs 301 to the tracker homepage.
// - Everything else is served from static assets.
const UA = "Mozilla/5.0 (compatible; SahaayCyberTracker/1.0; +https://sahaay.online)";

const OLD_PATHS = new RegExp(
  "^/(studio|templates|checklist|real-estate-websites|real-estate-website-[^/]+|" +
  "bandra|andheri|listing-fixer|tools|guides|guide-[^/]+|amazon-title-checker|" +
  "whatsapp-catalogue-message|hashtag-generator|thank-you|calculators|" +
  "emi-calculator|sip-calculator|income-tax-calculator|salary-calculator|" +
  "fd-rd-calculator|gst-calculator|percentage-calculator|age-calculator|" +
  "bmi-calculator|fuel-cost-calculator|discount-calculator|" +
  "seller-profit-calculator|how-it-works|emi-for-[^/]+|in-hand-salary-for-[^/]+|" +
  "tax-on-[^/]+-salary|sip-[0-9]+-per-month|sip-for-1-crore|fd-returns-on-[^/]+)" +
  "(\\.html)?/?$"
);

const COUNTRIES = [
  ["India", ["india", "indian", "mumbai", "delhi", "bengaluru", "bangalore", "hyderabad", "chennai", "pune", "kolkata", "ahmedabad"]],
  ["United States", ["united states", "u.s.", "usa", "america", "american", "washington", "new york", "california", "texas", "florida"]],
  ["United Kingdom", ["united kingdom", "u.k.", "britain", "british", "england", "london", "scotland", "wales"]],
  ["China", ["china", "chinese", "beijing", "shanghai", "shenzhen"]],
  ["Russia", ["russia", "russian", "moscow", "kremlin"]],
  ["France", ["france", "french", "paris"]],
  ["Germany", ["germany", "german", "berlin", "munich"]],
  ["Japan", ["japan", "japanese", "tokyo"]],
  ["South Korea", ["south korea", "korean", "seoul"]],
  ["North Korea", ["north korea", "pyongyang", "lazarus"]],
  ["Australia", ["australia", "australian", "sydney", "melbourne", "canberra"]],
  ["Canada", ["canada", "canadian", "toronto", "ottawa"]],
  ["Brazil", ["brazil", "brazilian", "sao paulo", "são paulo"]],
  ["Israel", ["israel", "israeli", "tel aviv", "jerusalem"]],
  ["Iran", ["iran", "iranian", "tehran"]],
  ["Ukraine", ["ukraine", "ukrainian", "kyiv", "kiev"]],
  ["Spain", ["spain", "spanish", "madrid", "barcelona"]],
  ["Italy", ["italy", "italian", "rome", "milan"]],
  ["Netherlands", ["netherlands", "dutch", "amsterdam"]],
  ["Singapore", ["singapore"]],
  ["Indonesia", ["indonesia", "indonesian", "jakarta"]],
  ["Malaysia", ["malaysia", "malaysian", "kuala lumpur"]],
  ["Thailand", ["thailand", "thai", "bangkok"]],
  ["Vietnam", ["vietnam", "vietnamese", "hanoi"]],
  ["Philippines", ["philippines", "filipino", "manila"]],
  ["Pakistan", ["pakistan", "pakistani", "karachi", "islamabad", "lahore"]],
  ["Bangladesh", ["bangladesh", "dhaka"]],
  ["Sri Lanka", ["sri lanka", "colombo"]],
  ["Nepal", ["nepal", "kathmandu"]],
  ["UAE", ["uae", "united arab emirates", "dubai", "abu dhabi"]],
  ["Saudi Arabia", ["saudi arabia", "saudi", "riyadh"]],
  ["Qatar", ["qatar", "doha"]],
  ["Turkey", ["turkey", "turkish", "ankara", "istanbul"]],
  ["Poland", ["poland", "polish", "warsaw"]],
  ["Sweden", ["sweden", "swedish", "stockholm"]],
  ["Norway", ["norway", "norwegian", "oslo"]],
  ["Denmark", ["denmark", "danish", "copenhagen"]],
  ["Finland", ["finland", "finnish", "helsinki"]],
  ["Ireland", ["ireland", "irish", "dublin"]],
  ["Switzerland", ["switzerland", "swiss", "zurich", "geneva"]],
  ["Austria", ["austria", "austrian", "vienna"]],
  ["Belgium", ["belgium", "belgian", "brussels"]],
  ["Portugal", ["portugal", "portuguese", "lisbon"]],
  ["Greece", ["greece", "greek", "athens"]],
  ["Romania", ["romania", "romanian", "bucharest"]],
  ["Czech Republic", ["czech", "prague"]],
  ["Hungary", ["hungary", "hungarian", "budapest"]],
  ["Mexico", ["mexico", "mexican"]],
  ["Argentina", ["argentina", "argentine", "buenos aires"]],
  ["Chile", ["chile", "chilean", "santiago"]],
  ["Colombia", ["colombia", "colombian", "bogota", "bogotá"]],
  ["South Africa", ["south africa", "south african", "johannesburg", "cape town"]],
  ["Nigeria", ["nigeria", "nigerian", "lagos"]],
  ["Kenya", ["kenya", "kenyan", "nairobi"]],
  ["Egypt", ["egypt", "egyptian", "cairo"]],
  ["Taiwan", ["taiwan", "taiwanese", "taipei"]],
  ["Hong Kong", ["hong kong"]],
  ["New Zealand", ["new zealand", "auckland", "wellington"]],
];
const TLD_COUNTRY = { in: "India", uk: "United Kingdom", fr: "France", de: "Germany", jp: "Japan", kr: "South Korea", au: "Australia", ca: "Canada", br: "Brazil", il: "Israel", es: "Spain", it: "Italy", nl: "Netherlands", sg: "Singapore", id: "Indonesia", my: "Malaysia", th: "Thailand", vn: "Vietnam", ph: "Philippines", pk: "Pakistan", bd: "Bangladesh", lk: "Sri Lanka", np: "Nepal", ae: "UAE", sa: "Saudi Arabia", qa: "Qatar", tr: "Turkey", pl: "Poland", se: "Sweden", no: "Norway", dk: "Denmark", fi: "Finland", ie: "Ireland", ch: "Switzerland", at: "Austria", be: "Belgium", pt: "Portugal", gr: "Greece", ro: "Romania", cz: "Czech Republic", hu: "Hungary", mx: "Mexico", ar: "Argentina", cl: "Chile", co: "Colombia", za: "South Africa", ng: "Nigeria", ke: "Kenya", eg: "Egypt", tw: "Taiwan", hk: "Hong Kong", nz: "New Zealand", cn: "China", ru: "Russia", ua: "Ukraine" };

function detectCountry(text, domain) {
  const t = " " + String(text || "").toLowerCase() + " ";
  let best = null, bestScore = 0;
  for (const [name, aliases] of COUNTRIES) {
    let score = 0;
    for (const a of aliases) if (t.includes(a)) score += a.length > 5 ? 2 : 1;
    if (score > bestScore) { bestScore = score; best = name; }
  }
  if (best) return best;
  if (domain) {
    const parts = String(domain).toLowerCase().split(".");
    const tld = parts[parts.length - 1];
    if (TLD_COUNTRY[tld]) return TLD_COUNTRY[tld];
  }
  return "Unknown / global";
}
function categoryOf(text) {
  const t = String(text || "").toLowerCase();
  if (/ransomware|extortion|ransom/.test(t)) return "Ransomware";
  if (/data breach|breach|leaked|leak|exposed|stolen data|records/.test(t)) return "Data breach";
  if (/phishing|scam|fraud/.test(t)) return "Phishing / fraud";
  if (/ddos|denial.of.service|outage/.test(t)) return "DDoS / outage";
  if (/malware|trojan|backdoor|spyware|infostealer|botnet|virus/.test(t)) return "Malware";
  if (/vulnerabilit|exploit|cve-|zero.day|patch|flaw/.test(t)) return "Vulnerability";
  if (/espionage|state.sponsored|apt|hacking group|threat actor/.test(t)) return "Espionage / APT";
  if (/hack|attack|cyber/.test(t)) return "Cyber attack";
  return "Security report";
}
function sectorOf(text) {
  const t = String(text || "").toLowerCase();
  if (/bank|financ|payment|insurance|fintech|crypto|stock exchange/.test(t)) return "Finance";
  if (/hospital|health|medical|pharma|clinic/.test(t)) return "Healthcare";
  if (/government|ministry|municipal|federal|army|military|police|election/.test(t)) return "Government";
  if (/university|school|college|education|student/.test(t)) return "Education";
  if (/energy|power grid|oil|gas pipeline|utility|water/.test(t)) return "Energy / utilities";
  if (/retail|ecommerce|e-commerce|shop|store chain/.test(t)) return "Retail";
  if (/airline|airport|rail|transport|logistics|shipping/.test(t)) return "Transport";
  if (/telecom|mobile network|broadband|isp/.test(t)) return "Telecom";
  if (/manufactur|factory|industrial|automotive|car maker/.test(t)) return "Manufacturing";
  if (/software|tech|cloud|saas|platform/.test(t)) return "Technology";
  return "Not stated";
}
function decodeEntities(s) {
  return String(s || "")
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"')
    .replace(/&#0?39;|&apos;/g, "'").replace(/&nbsp;/g, " ")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n))
    .replace(/&amp;/g, "&");
}
function stripHtml(s, max = 240) {
  const t = decodeEntities(s).replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  return t.length > max ? t.slice(0, max - 1).trimEnd() + "…" : t;
}
function tag(block, name) {
  const m = block.match(new RegExp("<" + name + "(?:\\s[^>]*)?>([\\s\\S]*?)</" + name + ">", "i"));
  return m ? decodeEntities(m[1]).trim() : "";
}
function parseRss(xml, source, filterCyber) {
  const items = [];
  const blocks = String(xml).match(/<item[\s>][\s\S]*?<\/item>/gi) ||
    String(xml).match(/<entry[\s>][\s\S]*?<\/entry>/gi) || [];
  for (const b of blocks) {
    const title = stripHtml(tag(b, "title"), 200);
    let link = tag(b, "link").trim();
    if (!link) { const lm = b.match(/<link[^>]*href="([^"]+)"/i); link = lm ? lm[1] : ""; }
    const dateRaw = tag(b, "pubDate") || tag(b, "dc:date") || tag(b, "date") || tag(b, "published") || tag(b, "updated");
    const summary = stripHtml(tag(b, "description") || tag(b, "summary") || tag(b, "content"), 240);
    if (!title || !/^https?:\/\//.test(link)) continue;
    const text = title + " " + summary;
    if (filterCyber && !/cyber|hack|breach|ransomware|malware|phishing|data leak|vulnerabilit|exploit|scam|fraud|ddos|security/i.test(text)) continue;
    const d = new Date(dateRaw);
    items.push({ title, link, source, date: isNaN(d) ? null : d.toISOString(), summary,
      country: detectCountry(text), category: categoryOf(text), sector: sectorOf(text) });
  }
  return items;
}

const NEWS_FEEDS = [
  { id: "bleepingcomputer", name: "BleepingComputer", url: "https://www.bleepingcomputer.com/feed/", fallbackUrl: "https://feeds.feedburner.com/bleepingcomputer" },
  { id: "thehackernews", name: "The Hacker News", url: "https://feeds.feedburner.com/TheHackersNews" },
  { id: "cisa-advisories", name: "CISA Advisories", url: "https://www.cisa.gov/cybersecurity-advisories/all.xml" },
  { id: "inc42", name: "Inc42", url: "https://inc42.com/feed/", filterCyber: true, defaultCountry: "India" },
  { id: "krebs", name: "Krebs on Security", url: "https://krebsonsecurity.com/feed/" },
  { id: "securityweek", name: "SecurityWeek", url: "https://www.securityweek.com/feed/" },
  { id: "therecord", name: "The Record", url: "https://therecord.media/feed" },
  { id: "ncsc-uk", name: "UK NCSC", url: "https://www.ncsc.gov.uk/api/1/services/v1/all-rss-feed.xml", defaultCountry: "United Kingdom" },
];
const NEWS_TTL = 15 * 60;
const CATALOG_TTL = 60 * 60;

async function cachedFetch(ctx, id, ttlSeconds, producer) {
  let cache = null;
  try { cache = caches.default; } catch (e) {}
  const key = new Request("https://cache.sahaay.online/cyber/" + id);
  if (cache) {
    const hit = await cache.match(key);
    if (hit) {
      try {
        const body = await hit.json();
        if (Date.now() - body.fetchedAt < ttlSeconds * 1000) return { ...body, cached: true };
      } catch (e) {}
    }
  }
  try {
    const data = await producer();
    const body = { fetchedAt: Date.now(), data };
    if (cache && ctx) {
      ctx.waitUntil(cache.put(key, new Response(JSON.stringify(body), {
        headers: { "Content-Type": "application/json", "Cache-Control": "public, max-age=" + ttlSeconds },
      })));
    }
    return { ...body, cached: false };
  } catch (err) {
    if (cache) {
      const stale = await cache.match(key);
      if (stale) {
        try { const body = await stale.json(); return { ...body, cached: true, stale: true }; } catch (e) {}
      }
    }
    throw err;
  }
}
async function fetchText(url) {
  const r = await fetch(url, { headers: { "User-Agent": UA, Accept: "application/rss+xml, application/xml, application/json, text/xml, */*" } });
  if (!r.ok) throw new Error(url + " HTTP " + r.status);
  return r.text();
}

async function cyberPayload(ctx) {
  const sources = [];
  const jobs = NEWS_FEEDS.map((feed) =>
    cachedFetch(ctx, "news-" + feed.id, NEWS_TTL, async () =>
      parseRss(await fetchText(feed.url).catch(() => feed.fallbackUrl ? fetchText(feed.fallbackUrl) : Promise.reject(new Error('feed unavailable'))), feed.name, feed.filterCyber).map((it) => feed.defaultCountry && it.country === "Unknown / global" ? { ...it, country: feed.defaultCountry } : it).slice(0, 60)
    ).then((r) => {
      sources.push({ name: feed.name, ok: true, fetchedAt: new Date(r.fetchedAt).toISOString(), intervalMinutes: 15, stale: !!r.stale });
      return r.data;
    }).catch(() => {
      sources.push({ name: feed.name, ok: false, fetchedAt: null, intervalMinutes: 15 });
      return [];
    })
  );

  const kevJob = cachedFetch(ctx, "cisa-kev", CATALOG_TTL, async () => {
    const j = JSON.parse(await fetchText("https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json"));
    const all = j.vulnerabilities || [];
    return {
      total: j.count || all.length,
      ransomwareTotal: all.filter((v) => v.knownRansomwareCampaignUse === "Known").length,
      vulns: all.slice().sort((a, b) => String(b.dateAdded).localeCompare(String(a.dateAdded))).slice(0, 80)
        .map((v) => ({
          cve: v.cveID, vendor: v.vendorProject, product: v.product, name: v.vulnerabilityName,
          dateAdded: v.dateAdded, dueDate: v.dueDate,
          ransomware: v.knownRansomwareCampaignUse === "Known",
          summary: stripHtml(v.shortDescription, 240),
          link: "https://www.cisa.gov/known-exploited-vulnerabilities-catalog", source: "CISA KEV",
        })),
    };
  }).then((r) => {
    sources.push({ name: "CISA Known Exploited Vulnerabilities", ok: true, fetchedAt: new Date(r.fetchedAt).toISOString(), intervalMinutes: 60, stale: !!r.stale });
    return r.data;
  }).catch(() => {
    sources.push({ name: "CISA Known Exploited Vulnerabilities", ok: false, fetchedAt: null, intervalMinutes: 60 });
    return { total: 0, ransomwareTotal: 0, vulns: [] };
  });

  const hibpJob = cachedFetch(ctx, "hibp-breaches", CATALOG_TTL, async () => {
    const arr = JSON.parse(await fetchText("https://haveibeenpwned.com/api/v3/breaches"));
    return (Array.isArray(arr) ? arr : [])
      .filter((b) => !b.IsRetired && !b.IsFabricated)
      .sort((a, b) => String(b.AddedDate).localeCompare(String(a.AddedDate)))
      .slice(0, 250)
      .map((b) => {
        const summary = stripHtml(b.Description, 240);
        return {
          company: b.Title || b.Name, domain: b.Domain || "",
          breachDate: b.BreachDate, addedDate: b.AddedDate, accounts: b.PwnCount || 0,
          dataClasses: (b.DataClasses || []).slice(0, 6), verified: !!b.IsVerified, summary,
          country: detectCountry((b.Title || "") + " " + summary, b.Domain),
          category: "Data breach", sector: sectorOf((b.Title || "") + " " + summary),
          link: "https://haveibeenpwned.com/PwnedWebsites#" + encodeURIComponent(b.Name || ""),
          source: "Have I Been Pwned",
        };
      });
  }).then((r) => {
    sources.push({ name: "Have I Been Pwned (CC BY 4.0)", ok: true, fetchedAt: new Date(r.fetchedAt).toISOString(), intervalMinutes: 60, stale: !!r.stale });
    return r.data;
  }).catch(() => {
    sources.push({ name: "Have I Been Pwned (CC BY 4.0)", ok: false, fetchedAt: null, intervalMinutes: 60 });
    return [];
  });

  const [reportGroups, kev, breaches] = await Promise.all([Promise.all(jobs), kevJob, hibpJob]);
  const seen = new Set(); const reports = [];
  for (const group of reportGroups) for (const item of group) {
    const k = item.link.split("?")[0].toLowerCase();
    if (seen.has(k)) continue;
    seen.add(k); reports.push(item);
  }
  reports.sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")));
  const fetchedTimes = sources.filter((s) => s.fetchedAt).map((s) => s.fetchedAt).sort();
  return {
    generatedAt: new Date().toISOString(),
    lastUpdatedAt: fetchedTimes.length ? fetchedTimes[fetchedTimes.length - 1] : new Date().toISOString(),
    refresh: { newsMinutes: 15, catalogueMinutes: 60 },
    sources: sources.sort((a, b) => a.name.localeCompare(b.name)),
    reports: reports.slice(0, 180), breaches, vulnerabilities: kev.vulns,
    kevTotal: kev.total, kevRansomwareTotal: kev.ransomwareTotal,
  };
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (OLD_PATHS.test(url.pathname)) {
      return Response.redirect(new URL("/", url.origin).toString(), 301);
    }
    if (url.pathname === "/api/cyber") {
      if (request.method !== "GET") {
        return new Response(JSON.stringify({ ok: false, error: "method_not_allowed" }), {
          status: 405, headers: { "Content-Type": "application/json" } });
      }
      try {
        const payload = await cyberPayload(ctx);
        return new Response(JSON.stringify({ ok: true, ...payload }), {
          headers: { "Content-Type": "application/json; charset=utf-8",
            "Cache-Control": "public, max-age=60", "X-Content-Type-Options": "nosniff" } });
      } catch (err) {
        return new Response(JSON.stringify({ ok: false, error: "sources_unavailable" }), {
          status: 502, headers: { "Content-Type": "application/json" } });
      }
    }
    if (url.pathname.startsWith("/api/")) {
      return new Response(JSON.stringify({ ok: false, error: "not_found" }), {
        status: 404, headers: { "Content-Type": "application/json" } });
    }
    return env.ASSETS.fetch(request);
  },
};
