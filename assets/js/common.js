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
    let s = (S.lockOff && S.T[key + ".open"] != null) ? S.T[key + ".open"] : S.T[key];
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

  // Page views + button clicks via GoatCounter (no cookies). Disabled while the code is empty.
  S.loadAnalytics = (code) => {
    if (!code || S._gc) return;
    S._gc = true;
    window.goatcounter = { no_onload: false };
    const sc = document.createElement("script");
    sc.async = true; sc.src = "https://gc.zgo.at/count.js";
    sc.dataset.goatcounter = "https://" + code + ".goatcounter.com/count";
    document.head.appendChild(sc);
  };
  S.track = (name) => {
    try { if (window.goatcounter && window.goatcounter.count) window.goatcounter.count({ path: name, title: name, event: true }); } catch (e) { /* ignore */ }
  };

  S.load = () => Promise.all([
    fetch(base + "i18n/" + LANG + ".json").then((r) => r.json()),
    fetch(base + "data/venues.json", { cache: "no-cache" }).then((r) => r.json()),
  ]).then(([texts, data]) => {
    S.T = texts; S.DATA = data;
    const site = data.site || {};
    const pass = site.pass || {};
    S.vars.brand = site.brand || "Local Deals";
    S.vars.free = pass.freeDealsPerDay != null ? pass.freeDealsPerDay : 5;
    S.lockOff = pass.lockEnabled === false; // launch: everything open, texts switch to *.open keys
    S.loadAnalytics((site.analytics || {}).goatcounter);
    S.vars.period = pass.period || "month";
    S.vars.company = site.company || "";
    S.vars.country = site.companyCountry || "";
    // Demo "member preview": ?member=1 turns it on, ?member=0 off (remembered on this device). Not a real login.
    try {
      const q = new URLSearchParams(location.search).get("member");
      if (q === "1") localStorage.setItem("memberPreview", "1");
      if (q === "0") localStorage.removeItem("memberPreview");
      S.member = localStorage.getItem("memberPreview") === "1";
    } catch (e) { S.member = false; }
    document.documentElement.lang = LANG;
    return S;
  });

  return S;
})();
