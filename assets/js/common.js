/* Shared helpers for every page: loads data/venues.json + i18n/<lang>.json and fills [data-i18n] texts.
   Page setup: <body data-base="../" data-city="angeles"> (data-base = path to the site root). */
window.Site = (function () {
  "use strict";
  const LANG = "en"; // add i18n/tl.json and switch here
  const base = document.body.dataset.base || "";
  const S = { T: {}, DATA: null, base, vars: {} };

  S.esc = (s) => String(s == null ? "" : s)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");

  S.t = (key, vars) => {
    let s = S.T[key];
    if (s == null) return key;
    const all = Object.assign({}, S.vars, vars || {});
    return s.replace(/\{(\w+)\}/g, (m, k) => (k in all ? all[k] : m));
  };

  S.peso = (n) => "₱" + Number(n).toLocaleString("en-PH");
  S.fmtDate = (iso) => new Date(iso + "T00:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  S.today = () => new Date().toISOString().slice(0, 10);
  S.byId = (list, id) => (list || []).find((x) => x.id === id) || { id, name: id, icon: "" };
  S.img = (name) => base + "assets/img/" + name + ".webp";

  S.applyTexts = (root) => {
    (root || document).querySelectorAll("[data-i18n]").forEach((el) => { el.textContent = S.t(el.dataset.i18n); });
    (root || document).querySelectorAll("[data-i18n-ph]").forEach((el) => { el.placeholder = S.t(el.dataset.i18nPh); });
    (root || document).querySelectorAll("[data-i18n-label]").forEach((el) => { el.setAttribute("aria-label", S.t(el.dataset.i18nLabel)); });
  };

  S.load = () => Promise.all([
    fetch(base + "i18n/" + LANG + ".json").then((r) => r.json()),
    fetch(base + "data/venues.json", { cache: "no-cache" }).then((r) => r.json()),
  ]).then(([texts, data]) => {
    S.T = texts; S.DATA = data;
    S.vars.brand = (data.site && data.site.brand) || "Local Deals";
    document.documentElement.lang = LANG;
    return S;
  });

  return S;
})();
