// Shared form submission with fallback chain:
//   1. POST /api/form  (Cloudflare Worker; uses WEB3FORMS_ACCESS_KEY secret)
//   2. Direct POST https://api.web3forms.com/submit with the public key
//      from form-config.js (only if a real key has been pasted there)
// Resolves on confirmed delivery, rejects otherwise. Never false-succeeds.
(function () {
  function fieldsOf(form) {
    var out = {};
    new FormData(form).forEach(function (v, k) { out[k] = String(v); });
    return out;
  }
  window.submitWebsiteForm = function (form) {
    var fields = fieldsOf(form);
    if (fields["bot-field"]) return Promise.resolve(); // honeypot
    var data = new URLSearchParams(fields).toString();
    return fetch("/api/form", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: data,
    }).then(function (r) {
      if (r.ok) return;
      var key = window.WEB3FORMS_PUBLIC_KEY || "";
      if (!key || key.indexOf("PASTE_") === 0 || key.length < 20)
        throw new Error("form_not_configured");
      var formName = fields["form-name"] || "contact";
      var payload = {
        access_key: key,
        subject: "Website form: " + formName,
        from_name: "Website form (" + formName + ")",
        replyto: fields.email || "",
      };
      Object.keys(fields).forEach(function (k) {
        if (k !== "bot-field" && k !== "form-name") payload[k] = fields[k];
      });
      return fetch("https://api.web3forms.com/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(payload),
      }).then(function (r2) {
        return r2.json().catch(function () { return {}; }).then(function (d) {
          if (!r2.ok || d.success === false) throw new Error("web3forms " + r2.status);
        });
      });
    });
  };
})();
