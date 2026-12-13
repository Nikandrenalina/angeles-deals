/* Angeles Deals: static catalog. Data: data/venues.json, texts: i18n/<lang>.json */
(function () {
  "use strict";

  const LANG = "en"; // i18n-ready: add i18n/tl.json and switch here
  const app = document.getElementById("app");
  let T = {};
  let DATA = null;

  // ---------- helpers ----------
  const esc = (s) => String(s == null ? "" : s)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  const t = (key, vars) => {
    let s = T[key] || key;
    if (vars) for (const k in vars) s = s.replace("{" + k + "}", vars[k]);
    return s;
  };
  const peso = (n) => "₱" + Number(n).toLocaleString("en-PH");
  const today = () => new Date().toISOString().slice(0, 10);
  const isExpired = (v) => v.validUntil && v.validUntil < today();
  const fmtDate = (iso) => new Date(iso + "T00:00:00").toLocaleDateString("en-PH", { month: "short", day: "numeric", year: "numeric" });
  const byId = (list, id) => list.find((x) => x.id === id) || { name: id, icon: "" };
  const pct = (v) => (v.price != null && v.oldPrice ? Math.round((1 - v.price / v.oldPrice) * 100) : 0);
  const telHref = (p) => "tel:" + p.replace(/[^\d+]/g, "");
  const waHref = (p) => "https://wa.me/" + p.replace(/\D/g, "");
  const mapHref = (v) => "https://www.google.com/maps/search/?api=1&query=" +
    encodeURIComponent(v.name + ", " + v.address + ", Angeles City, Pampanga");

  function parseHash() {
    const h = location.hash.replace(/^#/, "") || "/";
    const [path, qs] = h.split("?");
    return { path, params: new URLSearchParams(qs || "") };
  }
  function setParams(p) {
    const qs = new URLSearchParams();
    if (p.city && DATA.cities && p.city !== DATA.cities[0].id) qs.set("city", p.city);
    if (p.area) qs.set("area", p.area);
    if (p.cat) qs.set("cat", p.cat);
    if (p.q) qs.set("q", p.q);
    const s = qs.toString();
    history.replaceState(null, "", "#/" + (s ? "?" + s : ""));
  }

  // ---------- list ----------
  function renderList(params) {
    const cities = DATA.cities || [{ id: "", name: "" }];
    const state = { city: params.get("city") || cities[0].id, area: params.get("area") || "", cat: params.get("cat") || "", q: params.get("q") || "" };
    const areasOf = (c) => DATA.areas.filter((a) => !a.city || a.city === c);
    const cityOf = (v) => (byId(DATA.areas, v.area).city || "");

    app.innerHTML = `
      <input class="search" type="search" id="q" placeholder="${esc(t("search.placeholder"))}" value="${esc(state.q)}" autocomplete="off">
      ${cities.length > 1 ? `<div class="chips cities" role="group" aria-label="City">
        ${cities.map((c) => `<button class="chip" data-city="${esc(c.id)}">📍 ${esc(c.name)}</button>`).join("")}
      </div>` : ""}
      <div class="chips areas" role="group" aria-label="Area">
        <button class="chip" data-area="">${esc(t("filter.allAreas"))}</button>
        ${areasOf(state.city).map((a) => `<button class="chip" data-area="${esc(a.id)}">${esc(a.name)}</button>`).join("")}
      </div>
      <div class="chips cats" role="group" aria-label="Category">
        <button class="chip" data-cat="">${esc(t("filter.allCategories"))}</button>
        ${DATA.categories.map((c) => `<button class="chip" data-cat="${esc(c.id)}">${c.icon} ${esc(c.name)}</button>`).join("")}
      </div>
      <p class="count" id="count"></p>
      <div class="grid" id="grid"></div>`;

    const grid = app.querySelector("#grid");
    const count = app.querySelector("#count");

    function update() {
      app.querySelectorAll("[data-area]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.area === state.area));
      app.querySelectorAll("[data-cat]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.cat === state.cat));
      const q = state.q.trim().toLowerCase();
      const list = DATA.venues
        .filter((v) => !state.city || !cityOf(v) || cityOf(v) === state.city)
        .filter((v) => !state.area || v.area === state.area)
        .filter((v) => !state.cat || v.category === state.cat)
        .filter((v) => !q || [v.name, v.deal, v.dealDetails, byId(DATA.categories, v.category).name, byId(DATA.areas, v.area).name]
          .join(" ").toLowerCase().includes(q))
        .sort((a, b) => (isExpired(a) - isExpired(b)) || ((b.featured ? 1 : 0) - (a.featured ? 1 : 0)) || a.name.localeCompare(b.name));

      count.textContent = list.length === 1 ? t("list.countOne") : t("list.count", { n: list.length });
      grid.innerHTML = list.length ? list.map(card).join("") :
        `<div class="empty"><p>${esc(t("list.empty"))}</p><button class="btn btn-ghost" id="reset">${esc(t("list.reset"))}</button></div>`;
      const reset = grid.querySelector("#reset");
      if (reset) reset.onclick = () => { state.area = state.cat = state.q = ""; app.querySelector("#q").value = ""; setParams(state); update(); };
    }

    app.querySelectorAll("[data-city]").forEach((b) => { b.setAttribute("aria-pressed", b.dataset.city === state.city); b.onclick = () => { state.city = b.dataset.city; state.area = ""; setParams(state); renderList(new URLSearchParams(location.hash.split("?")[1] || "")); }; });
    app.querySelectorAll("[data-area]").forEach((b) => b.onclick = () => { state.area = b.dataset.area; setParams(state); update(); });
    app.querySelectorAll("[data-cat]").forEach((b) => b.onclick = () => { state.cat = b.dataset.cat; setParams(state); update(); });
    app.querySelector("#q").oninput = (e) => { state.q = e.target.value; setParams(state); update(); };
    update();
  }

  function card(v) {
    const cat = byId(DATA.categories, v.category);
    const area = byId(DATA.areas, v.area);
    const off = pct(v);
    return `
      <a class="card" href="#/deal/${encodeURIComponent(v.id)}">
        ${v.featured && !isExpired(v) ? `<span class="badge top">★ ${esc(t("deal.featured"))}</span>` : ""}
        <span class="meta">${cat.icon} ${esc(cat.name)} · ${esc(area.name)}</span>
        <h3>${esc(v.deal)}</h3>
        <span class="venue">${esc(v.name)}</span>
        ${v.price != null ? `<span class="priceline"><span class="price">${peso(v.price)}</span>${v.oldPrice ? `<span class="old">${peso(v.oldPrice)}</span>` : ""}${off > 0 ? `<span class="badge">${t("deal.off", { p: off })}</span>` : ""}</span>` : ""}
        <span class="valid">${isExpired(v) ? `<span class="expired">${esc(t("deal.expired"))}</span>` : esc(t("deal.validUntil", { date: fmtDate(v.validUntil) }))}</span>
      </a>`;
  }

  // ---------- deal page ----------
  function renderDeal(id) {
    const v = DATA.venues.find((x) => x.id === id);
    if (!v) {
      app.innerHTML = `<a class="back" href="#/">← ${esc(t("deal.back"))}</a><p class="empty">${esc(t("deal.notFound"))}</p>`;
      return;
    }
    const cat = byId(DATA.categories, v.category);
    const area = byId(DATA.areas, v.area);
    const off = pct(v);
    const expired = isExpired(v);
    document.title = v.deal + " · " + v.name + " | " + t("site.title");

    app.innerHTML = `
      <a class="back" href="#/">← ${esc(t("deal.back"))}</a>
      <article class="deal">
        <span class="meta">${cat.icon} ${esc(cat.name)} · ${esc(area.name)}</span>
        <h1>${esc(v.deal)}</h1>
        <p class="venue">${esc(v.name)}</p>
        ${v.price != null ? `<div class="priceline"><span class="price">${peso(v.price)}</span>${v.oldPrice ? `<span class="old">${peso(v.oldPrice)}</span>` : ""}${off > 0 ? `<span class="badge">${t("deal.off", { p: off })}</span>` : ""}</div>` : ""}
        <p class="details">${esc(v.dealDetails)}</p>
        <p class="valid">${expired ? `<span class="expired">${esc(t("deal.expired"))}</span>` : esc(t("deal.validUntil", { date: fmtDate(v.validUntil) }))}</p>

        ${expired ? "" : `
        <div class="codebox" id="codebox">
          <button class="btn btn-wide" id="reveal">🎟️ ${esc(t("deal.showCode"))}</button>
        </div>`}

        <div class="actions">
          ${v.phone ? `<a class="btn btn-ghost" href="${esc(telHref(v.phone))}">📞 ${esc(t("deal.call"))}</a>` : ""}
          <a class="btn btn-ghost" href="${esc(mapHref(v))}" target="_blank" rel="noopener">📍 ${esc(t("deal.map"))}</a>
          ${v.whatsapp ? `<a class="btn btn-ghost" href="${esc(waHref(v.whatsapp))}" target="_blank" rel="noopener">💬 ${esc(t("deal.whatsapp"))}</a>` : ""}
          ${v.facebook ? `<a class="btn btn-ghost" href="${esc(v.facebook)}" target="_blank" rel="noopener">f ${esc(t("deal.facebook"))}</a>` : ""}
          <button class="btn btn-ghost" id="share">↗ ${esc(t("deal.share"))}</button>
        </div>

        <ul class="info">
          <li><b>${esc(t("deal.address"))}</b><span>${esc(v.address)}</span></li>
          <li><b>${esc(t("deal.hours"))}</b><span>${esc(v.hours)}</span></li>
        </ul>
      </article>`;

    const reveal = app.querySelector("#reveal");
    if (reveal) reveal.onclick = () => {
      const box = app.querySelector("#codebox");
      box.innerHTML = `<div class="code" id="code">${esc(v.code)}</div>
        <p class="hint">${esc(t("deal.codeHint"))}</p>
        <button class="btn btn-ghost btn-small" id="copy">${esc(t("deal.copy"))}</button>`;
      const copy = box.querySelector("#copy");
      copy.onclick = async () => {
        try { await navigator.clipboard.writeText(v.code); copy.textContent = t("deal.copied"); } catch (e) { /* ignore */ }
      };
    };
    app.querySelector("#share").onclick = async () => {
      const url = location.href;
      const text = v.deal + " at " + v.name;
      if (navigator.share) { try { await navigator.share({ title: text, text, url }); } catch (e) { /* cancelled */ } }
      else { try { await navigator.clipboard.writeText(url); app.querySelector("#share").textContent = t("deal.copied"); } catch (e) { /* ignore */ } }
    };
    window.scrollTo(0, 0);
  }

  // ---------- router ----------
  function route() {
    const { path, params } = parseHash();
    const m = path.match(/^\/deal\/(.+)$/);
    if (m) renderDeal(decodeURIComponent(m[1]));
    else { document.title = t("site.title") + ": " + t("site.tagline"); renderList(params); }
  }

  function applyStatic() {
    document.querySelectorAll("[data-i18n]").forEach((el) => { if (T[el.dataset.i18n]) el.textContent = T[el.dataset.i18n]; });
    document.documentElement.lang = LANG;
    const demo = /demo/i.test(DATA._help || "");
    document.getElementById("demo").hidden = !demo;
    const c = document.getElementById("contact");
    if (DATA.site && DATA.site.contactUrl) { c.href = DATA.site.contactUrl; c.hidden = false; c.target = "_blank"; c.rel = "noopener"; }
  }

  Promise.all([
    fetch("i18n/" + LANG + ".json").then((r) => r.json()),
    fetch("data/venues.json", { cache: "no-cache" }).then((r) => r.json()),
  ]).then(([texts, data]) => {
    T = texts; DATA = data;
    applyStatic();
    window.addEventListener("hashchange", route);
    route();
  }).catch((err) => {
    app.innerHTML = `<p class="empty">Could not load deals. Please refresh.<br><small>${esc(err.message)}</small></p>`;
  });
})();
