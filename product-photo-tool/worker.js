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
  { id: "inc42", name: "Inc42", url: "https://inc42.com/feed/", filterCyber: true },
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


/* ---------- Server-rendered indexable pages (traffic foundation) ---------- */
function slugify(s){return String(s||"").toLowerCase().replace(/&/g,"and").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"")}
function escHtml(s){return String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function fmtDateSSR(iso){if(!iso)return "Date not stated";const d=new Date(iso);return isNaN(d)?escHtml(iso):d.toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric"})}
function withinSSR(iso,days){if(!iso)return false;return Date.now()-new Date(iso).getTime()<=days*864e5}
const SECTORS=["Technology","Finance","Government","Telecom","Manufacturing","Retail","Healthcare","Energy / utilities","Education","Transport"];
function countryRecords(data,country){
  return {reports:data.reports.filter(r=>r.country===country),
          breaches:data.breaches.filter(b=>b.country===country)};
}
function indexableCountries(data){
  const counts=new Map();
  for(const r of data.reports)counts.set(r.country,(counts.get(r.country)||0)+1);
  for(const b of data.breaches)counts.set(b.country,(counts.get(b.country)||0)+1);
  return [...counts.entries()].filter(([c,n])=>c!=="Unknown / global"&&n>=3)
    .sort((a,b)=>b[1]-a[1]).slice(0,30).map(([c])=>c);
}
function indexableSectors(data){
  return SECTORS.filter(sec=>
    data.reports.filter(r=>r.sector===sec&&withinSSR(r.date,30)).length+
    data.breaches.filter(b=>b.sector===sec&&withinSSR(b.addedDate,30)).length>=2);
}
const SSR_CSS=`body{margin:0;background:#0a0e0d;color:#e6ede8;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Helvetica,Arial,sans-serif;line-height:1.55}
.wrap{max-width:980px;margin:0 auto;padding:28px 20px 64px}header{border-bottom:1px solid #3d5548;padding:16px 20px}
header a{color:#e6ede8;text-decoration:none;font-family:Georgia,serif;font-size:1.35rem;font-weight:700}
header small{display:block;font-family:ui-monospace,Menlo,monospace;font-size:.65rem;letter-spacing:.22em;text-transform:uppercase;color:#2ee66b}
h1{font-family:Georgia,serif;font-size:clamp(1.9rem,5vw,3rem);line-height:1.15;margin:18px 0 12px}
h2{font-family:Georgia,serif;font-size:1.45rem;margin:34px 0 6px}.kicker{font-family:ui-monospace,Menlo,monospace;font-size:.72rem;font-weight:700;letter-spacing:.2em;text-transform:uppercase;color:#2ee66b}
.lede{color:#a9b8ad;font-size:1.08rem;max-width:760px}.stats{display:flex;gap:34px;flex-wrap:wrap;margin:20px 0}
.stats b{font-family:ui-monospace,Menlo,monospace;color:#25c7d9;font-size:1.8rem;display:block;line-height:1.1}
.stats span{font-size:.74rem;letter-spacing:.07em;text-transform:uppercase;color:#718276}
.record{border-bottom:1px solid #22302a;padding:15px 0}.record h3{font-family:Georgia,serif;margin:0 0 5px;font-size:1.08rem;line-height:1.35}
.record h3 a{color:#e6ede8;text-decoration:none}.record h3 a:hover{color:#25c7d9}
.record p{margin:0 0 7px;color:#a9b8ad;font-size:.93rem}.byline{font-family:ui-monospace,Menlo,monospace;font-size:.72rem;letter-spacing:.08em;text-transform:uppercase;color:#718276;line-height:1.7}
a{color:#25c7d9}.disclaimer{border-top:1px solid #22302a;border-bottom:1px solid #22302a;padding:10px 0;font-size:.84rem;color:#a9b8ad;margin:20px 0}
.share{display:flex;gap:10px;flex-wrap:wrap;margin:20px 0}.share a,.share button{border:1px solid #3d5548;background:transparent;color:#e6ede8;font-family:ui-monospace,Menlo,monospace;font-size:.8rem;font-weight:600;padding:8px 14px;text-decoration:none;cursor:pointer}
.share a:hover,.share button:hover{border-color:#2ee66b;color:#2ee66b}
.related{display:flex;gap:8px 18px;flex-wrap:wrap;margin-top:10px}.adslot{border-top:1px solid #22302a;border-bottom:1px solid #22302a;padding:20px 0;text-align:center;color:#718276;margin:36px 0}
.adslot b{display:block;font-family:ui-monospace,Menlo,monospace;font-size:.66rem;letter-spacing:.26em;text-transform:uppercase;margin-bottom:6px}
footer{border-top:1px solid #3d5548;margin-top:48px;padding-top:18px;color:#a9b8ad;font-size:.88rem}
footer nav{display:flex;gap:20px;flex-wrap:wrap;margin-bottom:12px}footer nav a{color:#a9b8ad;text-decoration:none;font-family:ui-monospace,Menlo,monospace;font-size:.76rem;font-weight:700;letter-spacing:.12em;text-transform:uppercase}
code{background:#101613;border:1px solid #22302a;padding:12px;display:block;overflow-x:auto;font-size:.8rem;color:#a9b8ad}`;
function ssrPage({title,description,path,ogSlug,kicker,h1,lede,body,jsonLd,noindex}){
  const url="https://sahaay.online"+path;
  const og="https://sahaay.online/og/"+ogSlug+".svg";
  const shareText=encodeURIComponent(title);
  const shareUrl=encodeURIComponent(url);
  return `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="color-scheme" content="dark">
<title>${escHtml(title)} | Sahaay Cyber Attack Tracker</title>
<meta name="description" content="${escHtml(description)}">
<link rel="canonical" href="${url}">${noindex?'<meta name="robots" content="noindex,follow">':'<meta name="robots" content="index,follow">'}
<meta property="og:type" content="website"><meta property="og:site_name" content="Sahaay Cyber Attack Tracker">
<meta property="og:title" content="${escHtml(title)}"><meta property="og:description" content="${escHtml(description)}">
<meta property="og:url" content="${url}"><meta property="og:image" content="${og}">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${escHtml(title)}">
<meta name="twitter:description" content="${escHtml(description)}"><meta name="twitter:image" content="${og}">
<meta name="theme-color" content="#0a0e0d"><link rel="icon" type="image/svg+xml" href="/favicon.svg">
<script type="application/ld+json">${JSON.stringify(jsonLd||{"@context":"https://schema.org","@type":"WebPage",name:title,url,description})}</script>
<style>${SSR_CSS}</style></head><body>
<header><a href="/"><small>Sahaay</small>Cyber Attack Tracker</a></header>
<main class="wrap">
<p class="kicker">${escHtml(kicker)}</p><h1>${escHtml(h1)}</h1><p class="lede">${lede}</p>
<div class="disclaimer" role="note"><strong>Disclaimer:</strong> We are not responsible for this data. It is sourced and aggregated from multiple other public sources, is not independently verified by us, and may be incomplete, delayed or inaccurate. Always check the original source before acting. <a href="/#method">Full disclaimer</a></div>
<div class="share" aria-label="Share this page">
<a href="https://twitter.com/intent/tweet?text=${shareText}&url=${shareUrl}" rel="noopener" target="_blank">Share on X</a>
<a href="https://wa.me/?text=${shareText}%20${shareUrl}" rel="noopener" target="_blank">WhatsApp</a>
<a href="https://www.linkedin.com/sharing/share-offsite/?url=${shareUrl}" rel="noopener" target="_blank">LinkedIn</a>
<button type="button" onclick="navigator.clipboard&&navigator.clipboard.writeText('${url}');this.textContent='Link copied'">Copy link</button>
</div>
${body}
<div class="adslot" aria-label="Advertisement placeholder"><b>Advertisement</b><span>Ad space — ads will appear here once approved.</span></div>
<footer><nav><a href="/">Tracker</a><a href="/latest-breaches">Latest breaches</a><a href="/ransomware-tracker">Ransomware</a><a href="/exploited-vulnerabilities">Exploited flaws</a><a href="/about">About</a><a href="/contact">Contact</a><a href="/privacy">Privacy</a><a href="/terms">Terms</a></nav>
<p>Publicly reported incidents only, aggregated from CISA, Have I Been Pwned (CC BY 4.0) and security news feeds, checked every 15 minutes. Not responsible for third-party data; verify at the original source.</p></footer>
</main></body></html>`;
}
function reportHtmlSSR(r){
  return `<article class="record"><h3><a href="${escHtml(r.link)}" rel="noopener" target="_blank">${escHtml(r.title)}</a></h3>
<p>${escHtml(r.summary||"")}</p><div class="byline">${escHtml(r.country)} · ${escHtml(r.category)} · ${escHtml(r.sector)} · ${fmtDateSSR(r.date)} · Source: ${escHtml(r.source)}</div></article>`;
}
function breachHtmlSSR(b){
  return `<article class="record"><h3><a href="${escHtml(b.link)}" rel="noopener" target="_blank">${escHtml(b.company)}</a>${b.domain?" ("+escHtml(b.domain)+")":""}</h3>
<p>${escHtml(b.summary||"")}</p><div class="byline">${escHtml(b.country)} · Data breach · ${escHtml(b.sector)} · Breached ${fmtDateSSR(b.breachDate)} · ${Number(b.accounts||0).toLocaleString("en-GB")} accounts · Source: Have I Been Pwned</div></article>`;
}
function relatedLinks(data,excludeCountry){
  const countries=indexableCountries(data).filter(c=>c!==excludeCountry).slice(0,8);
  const sectors=indexableSectors(data).slice(0,5);
  return `<h2>Related trackers</h2><div class="related">
<a href="/">World map of reported attacks</a><a href="/latest-breaches">Latest company breaches</a>
<a href="/ransomware-tracker">Ransomware tracker</a><a href="/exploited-vulnerabilities">Exploited vulnerabilities</a>
${countries.map(c=>`<a href="/cyber-attacks/${slugify(c)}">Cyber attacks in ${escHtml(c)}</a>`).join("")}
${sectors.map(sec=>`<a href="/cyber-attacks/sector/${slugify(sec)}">${escHtml(sec)} sector attacks</a>`).join("")}
</div>`;
}
function countryPage(data,country){
  const {reports,breaches}=countryRecords(data,country);
  const total=reports.length+breaches.length;
  const accounts=breaches.reduce((a,b)=>a+(b.accounts||0),0);
  const recent30=reports.filter(r=>withinSSR(r.date,30)).length+breaches.filter(b=>withinSSR(b.addedDate,30)).length;
  const sectors=new Map();
  [...reports,...breaches].forEach(r=>{if(r.sector&&r.sector!=="Not stated")sectors.set(r.sector,(sectors.get(r.sector)||0)+1)});
  const topSector=[...sectors.entries()].sort((a,b)=>b[1]-a[1])[0];
  const latest=reports[0];
  const title=`Cyber Attacks in ${country} — Companies Breached and Incidents Reported`;
  const description=`${total} publicly reported cyber incidents attributed to ${country}: ${breaches.length} breached companies and ${reports.length} incident reports, updated near-real-time from public sources.`;
  const body=`
<div class="stats">
<div><b>${total}</b><span>Reported records</span></div>
<div><b>${breaches.length}</b><span>Breached companies</span></div>
<div><b>${reports.length}</b><span>Incident reports</span></div>
<div><b>${recent30}</b><span>Records, past 30 days</span></div>
<div><b>${accounts.toLocaleString("en-GB")}</b><span>Accounts in breaches</span></div>
</div>
<p>${topSector?`The most-reported sector for ${escHtml(country)} in this dataset is <a href="/cyber-attacks/sector/${slugify(topSector[0])}">${escHtml(topSector[0])}</a> (${topSector[1]} records). `:""}${latest?`The most recent incident report is “${escHtml(latest.title)}” (${fmtDateSSR(latest.date)}, via ${escHtml(latest.source)}). `:""}Attribution follows the country named in source reporting; inclusion means a source reported an incident, not proof of fault or current risk. See ${escHtml(country)} on the <a href="/#country=${encodeURIComponent(country)}">live world map</a>.</p>
<h2>Companies reported breached in ${escHtml(country)}</h2>
${breaches.length?breaches.map(breachHtmlSSR).join(""):"<p>No breached companies attributed to this country in the current dataset.</p>"}
<h2>Incident reports attributed to ${escHtml(country)}</h2>
${reports.length?reports.map(reportHtmlSSR).join(""):"<p>No recent incident reports attributed to this country in the current dataset.</p>"}
${relatedLinks(data,country)}`;
  return ssrPage({title,description,path:"/cyber-attacks/"+slugify(country),ogSlug:slugify(country),
    kicker:"Reported attacks by country",h1:`Cyber attacks in ${country}`,
    lede:`Companies reported breached and incidents reported in ${escHtml(country)}, aggregated from public sources and checked every 15 minutes.`,
    body,noindex:total<3,
    jsonLd:{"@context":"https://schema.org","@type":"WebPage",name:title,url:"https://sahaay.online/cyber-attacks/"+slugify(country),description,
      about:{"@type":"Place",name:country}}});
}
function sectorPage(data,sector){
  const reports=data.reports.filter(r=>r.sector===sector&&withinSSR(r.date,30));
  const breaches=data.breaches.filter(b=>b.sector===sector&&withinSSR(b.addedDate,30));
  const total=reports.length+breaches.length;
  const countries=new Map();
  [...reports,...breaches].forEach(r=>{if(r.country!=="Unknown / global")countries.set(r.country,(countries.get(r.country)||0)+1)});
  const topCountries=[...countries.entries()].sort((a,b)=>b[1]-a[1]).slice(0,5);
  const title=`${sector} Sector Cyber Attacks — Reported Incidents and Breaches`;
  const description=`${total} publicly reported ${sector.toLowerCase()} sector cyber incidents in the past 30 days: ${reports.length} incident reports and ${breaches.length} breached companies, updated near-real-time.`;
  const body=`
<div class="stats">
<div><b>${total}</b><span>Records, past 30 days</span></div>
<div><b>${reports.length}</b><span>Incident reports</span></div>
<div><b>${breaches.length}</b><span>Breached companies</span></div>
</div>
<p>${topCountries.length?`Countries with the most reported ${escHtml(sector.toLowerCase())} records in this window: ${topCountries.map(([c,n])=>`<a href="/cyber-attacks/${slugify(c)}">${escHtml(c)}</a> (${n})`).join(", ")}. `:""}Sector attribution follows keywords in source reporting, so treat it as indicative. Select the sector on the <a href="/#sector=${encodeURIComponent(sector)}">live tracker</a> to filter interactively.</p>
<h2>Incident reports — ${escHtml(sector)}, past 30 days</h2>
${reports.length?reports.map(reportHtmlSSR).join(""):"<p>No incident reports attributed to this sector in the past 30 days.</p>"}
<h2>Breached companies — ${escHtml(sector)}, added past 30 days</h2>
${breaches.length?breaches.map(breachHtmlSSR).join(""):"<p>No breached companies attributed to this sector were added in the past 30 days.</p>"}
${relatedLinks(data,null)}`;
  return ssrPage({title,description,path:"/cyber-attacks/sector/"+slugify(sector),ogSlug:"sector-"+slugify(sector),
    kicker:"Reported attacks by sector",h1:`${sector} sector cyber attacks`,
    lede:`Publicly reported incidents and breaches in the ${escHtml(sector.toLowerCase())} sector over the past 30 days, from security news and the breach catalogue.`,
    body,noindex:total<2});
}
function hubPage(data,kind){
  if(kind==="breaches"){
    const list=data.breaches.slice(0,60);
    const recent30=data.breaches.filter(b=>withinSSR(b.addedDate,30)).length;
    return ssrPage({title:"Latest Company Data Breaches — Reported Breaches Worldwide",
      description:`The latest company data breaches added to the catalogue: ${recent30} added in the past 30 days, with companies, countries, accounts exposed and sources.`,
      path:"/latest-breaches",ogSlug:"latest-breaches",kicker:"Breach catalogue",
      h1:"Latest company data breaches",
      lede:`Newly catalogued breaches worldwide — ${recent30} added in the past 30 days. Data: Have I Been Pwned (CC BY 4.0), checked hourly.`,
      body:`<div class="stats"><div><b>${recent30}</b><span>Added, past 30 days</span></div><div><b>${data.breaches.length}</b><span>In current dataset</span></div></div>`
        +list.map(breachHtmlSSR).join("")+relatedLinks(data,null)});
  }
  if(kind==="ransomware"){
    const list=data.reports.filter(r=>r.category==="Ransomware");
    return ssrPage({title:"Ransomware Tracker — Latest Ransomware Attacks Reported",
      description:`Latest ransomware and extortion reporting worldwide: ${list.length} reports in the current feed window, with companies, countries and sources.`,
      path:"/ransomware-tracker",ogSlug:"ransomware-tracker",kicker:"Ransomware watch",
      h1:"Ransomware tracker",
      lede:`Ransomware and extortion reporting from security news sources, checked every 15 minutes. Claims by criminal groups are reported as claims — verify with the original source. ${data.kevRansomwareTotal.toLocaleString("en-GB")} flaws in CISA's exploited-vulnerability catalogue are flagged as linked to ransomware campaigns.`,
      body:`<div class="stats"><div><b>${list.length}</b><span>Ransomware reports</span></div><div><b>${data.kevRansomwareTotal.toLocaleString("en-GB")}</b><span>Ransomware-linked exploited flaws (CISA)</span></div></div>`
        +(list.length?list.map(reportHtmlSSR).join(""):"<p>No ransomware reports in the current feed window.</p>")
        +relatedLinks(data,null)});
  }
  const list=data.vulnerabilities;
  return ssrPage({title:"Actively Exploited Vulnerabilities — Latest CISA KEV Additions",
    description:`Latest additions to CISA's Known Exploited Vulnerabilities catalogue (${data.kevTotal.toLocaleString("en-GB")} entries): CVE, vendor, product, fix-by dates and ransomware links.`,
    path:"/exploited-vulnerabilities",ogSlug:"exploited-vulnerabilities",kicker:"CISA catalogue",
    h1:"Actively exploited vulnerabilities",
    lede:`Flaws confirmed to be exploited in the wild, from CISA's Known Exploited Vulnerabilities catalogue (${data.kevTotal.toLocaleString("en-GB")} entries, checked hourly). Latest ${list.length} additions below.`,
    body:`<div class="stats"><div><b>${data.kevTotal.toLocaleString("en-GB")}</b><span>Catalogue entries</span></div><div><b>${data.kevRansomwareTotal.toLocaleString("en-GB")}</b><span>Ransomware-linked</span></div></div>`
      +list.map(v=>`<article class="record"><h3><a href="${escHtml(v.link)}" rel="noopener" target="_blank">${escHtml(v.cve)}</a> — ${escHtml(v.vendor)} ${escHtml(v.product)}</h3><p>${escHtml(v.summary||v.name||"")}</p><div class="byline">Added ${fmtDateSSR(v.dateAdded)} · Fix by ${fmtDateSSR(v.dueDate)}${v.ransomware?" · Ransomware-linked":""} · Source: CISA KEV</div></article>`).join("")
      +relatedLinks(data,null)});
}
function ogSvg(title,sub){
  const t=escHtml(String(title).slice(0,64)), st=escHtml(String(sub||"").slice(0,90));
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
<rect width="1200" height="630" fill="#0a0e0d"/>
<g stroke="rgba(46,230,107,.12)">${Array.from({length:13},(_,i)=>`<line x1="${i*100}" y1="0" x2="${i*100}" y2="630"/>`).join("")}${Array.from({length:7},(_,i)=>`<line x1="0" y1="${i*100}" x2="1200" y2="${i*100}"/>`).join("")}</g>
<text x="64" y="110" font-family="monospace" font-size="26" letter-spacing="6" fill="#2ee66b">SAAHAY CYBER ATTACK TRACKER</text>
<text x="64" y="300" font-family="Georgia,serif" font-size="72" font-weight="bold" fill="#e6ede8">${t}</text>
<text x="64" y="380" font-family="monospace" font-size="30" fill="#25c7d9">${st}</text>
<text x="64" y="540" font-family="monospace" font-size="24" fill="#718276">sahaay.online · publicly reported incidents · checked every 15 minutes</text></svg>`;
}
function sitemapXml(data){
  const today=new Date().toISOString().slice(0,10);
  const urls=["/","/about","/contact","/privacy","/terms","/latest-breaches","/ransomware-tracker","/exploited-vulnerabilities","/embed",
    ...indexableCountries(data).map(c=>"/cyber-attacks/"+slugify(c)),
    ...indexableSectors(data).map(sec=>"/cyber-attacks/sector/"+slugify(sec))];
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n`
    +urls.map(u=>`  <url><loc>https://sahaay.online${u}</loc><lastmod>${today}</lastmod></url>`).join("\n")
    +`\n</urlset>\n`;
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
    // Server-rendered indexable pages + dynamic sitemap/OG images
    const ssrCountry = url.pathname.match(/^\/cyber-attacks\/([a-z0-9-]+)\/?$/);
    const ssrSector = url.pathname.match(/^\/cyber-attacks\/sector\/([a-z0-9-]+)\/?$/);
    const ogMatch = url.pathname.match(/^\/og\/([a-z0-9-]+)\.svg$/);
    if (ogMatch) {
      const slug = ogMatch[1];
      const pretty = slug.replace(/^sector-/, "").split("-").map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
      const title = slug.startsWith("sector-") ? pretty + " sector attacks"
        : slug === "latest-breaches" ? "Latest company breaches"
        : slug === "ransomware-tracker" ? "Ransomware tracker"
        : slug === "exploited-vulnerabilities" ? "Exploited vulnerabilities"
        : "Cyber attacks in " + pretty;
      return new Response(ogSvg(title, "Reported incidents · updated near-real-time"), {
        headers: { "Content-Type": "image/svg+xml", "Cache-Control": "public, max-age=86400" } });
    }
    if (ssrCountry || ssrSector || ["/latest-breaches","/ransomware-tracker","/exploited-vulnerabilities","/embed","/embed/card","/sitemap.xml"].includes(url.pathname)) {
      try {
        const data = await cyberPayload(ctx);
        const htmlHeaders = { "Content-Type": "text/html; charset=utf-8",
          "Cache-Control": "public, max-age=300, s-maxage=900", "X-Content-Type-Options": "nosniff" };
        if (url.pathname === "/sitemap.xml") {
          return new Response(sitemapXml(data), { headers: { "Content-Type": "application/xml; charset=utf-8",
            "Cache-Control": "public, max-age=3600" } });
        }
        if (url.pathname === "/embed/card") {
          const recent = data.reports.filter(r => withinSSR(r.date, 7)).length;
          return new Response(`<!doctype html><html><head><meta charset="utf-8"><meta name="robots" content="noindex"></head>
<body style="margin:0;background:#0a0e0d;color:#e6ede8;font-family:monospace;padding:16px">
<a href="https://sahaay.online/" target="_blank" rel="noopener" style="color:#e6ede8;text-decoration:none">
<div style="font-size:11px;letter-spacing:2px;color:#2ee66b">SAAHAY CYBER ATTACK TRACKER</div>
<div style="font-size:28px;font-weight:bold;margin:8px 0">${recent} reports in 7 days</div>
<div style="font-size:12px;color:#a9b8ad">Publicly reported attacks by country — sahaay.online</div></a></body></html>`,
            { headers: htmlHeaders });
        }
        if (url.pathname === "/embed") {
          return new Response(ssrPage({ title: "Embed the Cyber Attack Tracker",
            description: "Add a free live cyber-attack tracker widget or badge to your website, linking to sahaay.online.",
            path: "/embed", ogSlug: "embed", kicker: "Free widget", h1: "Embed the tracker",
            lede: "Add the live reported-activity card to your site or blog. It updates from the same public sources and links back to the full tracker.",
            body: `<h2>Widget snippet</h2><code>&lt;iframe src="https://sahaay.online/embed/card" width="320" height="140" style="border:1px solid #22302a" title="Sahaay Cyber Attack Tracker" loading="lazy"&gt;&lt;/iframe&gt;</code>
<p>Data is publicly reported incidents aggregated from CISA, Have I Been Pwned and security news feeds; see the <a href="/#method">disclaimer</a> before republishing figures.</p>`
              + relatedLinks(data, null) }), { headers: htmlHeaders });
        }
        if (ssrSector) {
          const sector = SECTORS.find(sec => slugify(sec) === ssrSector[1]);
          if (!sector) return new Response("Not found", { status: 404, headers: htmlHeaders });
          return new Response(sectorPage(data, sector), { headers: htmlHeaders });
        }
        if (ssrCountry) {
          const known = [...COUNTRIES.map(c => c[0]), ...data.reports.map(r => r.country), ...data.breaches.map(b => b.country)];
          const country = [...new Set(known)].find(c => slugify(c) === ssrCountry[1]);
          if (!country || country === "Unknown / global") return new Response("Not found", { status: 404, headers: htmlHeaders });
          return new Response(countryPage(data, country), { headers: htmlHeaders });
        }
        const kind = url.pathname === "/latest-breaches" ? "breaches"
          : url.pathname === "/ransomware-tracker" ? "ransomware" : "vulns";
        return new Response(hubPage(data, kind), { headers: htmlHeaders });
      } catch (err) {
        return new Response("Temporarily unavailable — please retry shortly.", { status: 502,
          headers: { "Content-Type": "text/plain; charset=utf-8" } });
      }
    }
    if (url.pathname.startsWith("/api/")) {
      return new Response(JSON.stringify({ ok: false, error: "not_found" }), {
        status: 404, headers: { "Content-Type": "application/json" } });
    }
    return env.ASSETS.fetch(request);
  },
};
