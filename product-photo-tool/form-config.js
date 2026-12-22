// Web3Forms PUBLIC access key.
//
// Web3Forms keys are designed to be public: normally they sit in plain HTML
// form markup on millions of sites. This is NOT a password. Still, restrict
// it: in Web3Forms dashboard > your form > Settings, allow only these
// domains: sahaay.online, car-e20.in (and the *.workers.dev test domains
// while testing, remove later if the dashboard allows exact hosts only).
//
// HOW TO SET (one edit, same key works for both sites):
//   Replace PASTE_WEB3FORMS_ACCESS_KEY_HERE below with your access key,
//   keeping the quotes. Edit in GitHub web UI or locally, then commit.
//   Do NOT paste the key in chat.
//
// Preferred path is still the Cloudflare secret WEB3FORMS_ACCESS_KEY
// (server-side, key never sent to browsers). This public key is only the
// fallback used when that secret is missing/unreachable.
window.WEB3FORMS_PUBLIC_KEY = "PASTE_WEB3FORMS_ACCESS_KEY_HERE";
