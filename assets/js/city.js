/* City page: filters, cards, detail dialog, "add your business" form.
   Data: data/venues.json. A venue opens directly with <city>/#v=<venue id> (used for QR codes). */
(function () {
  "use strict";
  const S = window.Site;
  const { esc, t } = S;
  const $ = (id) => document.getElementById(id);
  const QR_SVG = '<svg viewBox="0 0 100 100" fill="#173f3a"><rect x="4" y="4" width="26" height="26" rx="4" fill="none" stroke="#173f3a" stroke-width="6"/><rect x="70" y="4" width="26" height="26" rx="4" fill="none" stroke="#173f3a" stroke-width="6"/><rect x="4" y="70" width="26" height="26" rx="4" fill="none" stroke="#173f3a" stroke-width="6"/><rect x="13" y="13" width="8" height="8"/><rect x="79" y="13" width="8" height="8"/><rect x="13" y="79" width="8" height="8"/><rect x="42" y="6" width="8" height="8"/><rect x="56" y="16" width="8" height="8"/><rect x="42" y="28" width="8" height="8"/><rect x="8" y="42" width="8" height="8"/><rect x="24" y="52" width="8" height="8"/><rect x="42" y="44" width="14" height="14"/><rect x="64" y="42" width="8" height="8"/><rect x="82" y="52" width="8" height="8"/><rect x="52" y="64" width="8" height="8"/><rect x="70" y="70" width="8" height="8"/><rect x="84" y="80" width="8" height="8"/><rect x="42" y="82" width="8" height="8"/><rect x="62" y="88" width="8" height="8"/></svg>';

  let D, city, areas, venues, allVenues, pass;
  let unlocked = new Set(); // ids open today without SulitPass
  let openedHere = false; // dialog opened by a click on this page (so the phone's Back button can close it)
  const state = { cat: "", area: "", q: "" };

  const areaOf = (v) => S.byId(D.areas, v.area);
  const catOf = (v) => S.byId(D.categories, v.category);
  const expired = (v) => v.validUntil && v.validUntil < S.today();
  const savePct = (v) => (v.price != null && v.regularPrice ? Math.round((1 - v.price / v.regularPrice) * 100) : 0);

  function media(v, alt) {
    const c = catOf(v);
    if (v.photo) {
      const src = /^https?:/.test(v.photo) ? v.photo : S.base + v.photo;
      return `<img src="${esc(src)}" alt="${esc(alt || v.name)}" loading="lazy">`;
    }
    return c.image
      ? `<img src="${S.img(c.image)}" alt="${esc(alt || c.name)}" loading="lazy" width="1000" height="476">`
      : `<div class="tile" role="img" aria-label="${esc(c.name)}">${c.icon}</div>`;
  }

  function priceLine(v) {
    if (v.price == null) return "";
    const p = savePct(v);
    return `<div class="priceline"><span class="price">${S.peso(v.price)}</span>` +
      (v.regularPrice ? `<span class="regular">${esc(t("card.regular"))} <s>${S.peso(v.regularPrice)}</s></span>` : "") +
      (p > 0 ? `<span class="save">${esc(t("card.save", { p }))}</span>` : "") + `</div>`;
  }

  function verifiedLine(v) {
    if (v.verified && !v.demo) return `<p class="verified">✓ ${esc(t("card.verified", { date: S.fmtDate(v.verified) }))}</p>`;
    return `<p class="verified no">◌ ${esc(t("card.notVerified"))}</p>`;
  }

  function validLine(v) {
    if (!v.validUntil) return "";
    return expired(v)
      ? `<p class="valid ended">${esc(t("card.expired"))}</p>`
      : `<p class="valid">${esc(t("card.validUntil", { date: S.fmtDate(v.validUntil) }))}</p>`;
  }

  // ---------- current deals ----------
  // Only deals valid today are shown (ended or not-yet-started ones are hidden automatically).
  // Order: sponsored (paid top spots) first, then real before demo, then newest first.
  const current = (v) => !expired(v) && !(v.validFrom && v.validFrom > S.today());
  function isNew(v) {
    if (!v.added) return false;
    const days = (D.site && D.site.newDays) || 7;
    return (new Date(S.today()) - new Date(v.added)) / 86400000 < days;
  }
  function order(list) {
    return list.slice().sort((a, b) =>
      ((b.sponsored ? 1 : 0) - (a.sponsored ? 1 : 0)) ||
      ((a.demo ? 1 : 0) - (b.demo ? 1 : 0)) ||
      String(b.added || "").localeCompare(String(a.added || "")));
  }
  const isLocked = (v) => !S.lockOff && !S.member && !unlocked.has(v.id);

  function badges(v) {
    return (v.demo ? `<span class="badge-demo">${esc(t("card.demo"))}</span>` : "") +
      (isNew(v) ? `<span class="badge-new">${esc(t("card.new"))}</span>` : "") +
      (v.sponsored ? `<span class="badge-sponsored">${esc(t("card.sponsored"))}</span>` : "");
  }
  function pickLine(v) {
    return v.pick ? `<p class="pick">${esc(t("card.pick"))}: ${esc(v.pick)}</p>` : "";
  }

  function lockedCard(v) {
    return `<article class="card locked">
      <div class="card-media"><div class="blur">${media(v, "")}</div>
        ${badges(v)}
        <span class="badge-cat">${catOf(v).icon} ${esc(catOf(v).name)}</span>
        <span class="lock" aria-hidden="true">🔒</span>
      </div>
      <div class="card-body">
        <p class="area-line">📍 ${esc(areaOf(v).name)}</p>
        <h3>${esc(t("card.lockedTitle"))}</h3>
        <p class="terms">${esc(t("card.lockedText"))}</p>
        <div class="card-actions"><a class="btn btn-teal" href="#pass">${esc(t("card.unlock"))}</a></div>
      </div>
    </article>`;
  }

  function adSlot() {
    return `<aside class="card ad-slot" aria-label="${esc(t("ad.label"))}">
      <span class="ad-tag">${esc(t("ad.label"))}</span>
      <p>${esc(t("ad.text"))}</p>
      <a class="btn btn-ghost" href="#pass">${esc(t("ad.cta"))}</a>
    </aside>`;
  }

  function card(v) {
    if (isLocked(v)) return lockedCard(v);
    return `<article class="card${v.sponsored ? " sponsored" : ""}">
      <div class="card-media">${media(v)}
        ${badges(v)}
        <span class="badge-cat">${catOf(v).icon} ${esc(catOf(v).name)}</span>
      </div>
      <div class="card-body">
        <p class="area-line">📍 ${esc(areaOf(v).name)}</p>
        <h3>${esc(v.name)}</h3>
        ${pickLine(v)}
        <p class="promo">${esc(v.promo)}</p>
        ${priceLine(v)}
        <p class="terms">${esc(v.terms)}</p>
        ${verifiedLine(v)}
        ${validLine(v)}
        <div class="card-actions"><button type="button" class="btn btn-primary" data-view="${esc(v.id)}">${esc(t("card.view"))}</button></div>
      </div>
    </article>`;
  }

  function pills(boxId, items, key, allLabel, extra) {
    const box = $(boxId);
    box.innerHTML = [{ id: "", name: allLabel }].concat(items).map((x) =>
      `<button type="button" class="pill${extra}" data-val="${esc(x.id)}" aria-pressed="${state[key] === x.id}">${x.icon ? x.icon + " " : ""}${esc(x.name)}</button>`).join("");
    box.querySelectorAll("button").forEach((b) => b.onclick = () => { state[key] = b.dataset.val; pills(boxId, items, key, allLabel, extra); render(); });
  }

  function render() {
    const q = state.q.trim().toLowerCase();
    // locked deals are searchable only by what is visible on them (category, area)
    const hay = (v) => (isLocked(v) ? [catOf(v).name, areaOf(v).name] : [v.name, v.promo, v.terms, v.pick, catOf(v).name, areaOf(v).name]).join(" ").toLowerCase();
    const list = venues
      .filter((v) => !state.cat || v.category === state.cat)
      .filter((v) => !state.area || v.area === state.area)
      .filter((v) => !q || hay(v).includes(q));
    const filtered = state.cat || state.area || q;
    const lockedCount = venues.filter(isLocked).length;
    $("result-count").textContent = filtered
      ? t("list.count", { n: list.length, total: venues.length })
      : (S.member && !S.lockOff ? t("list.todayMember", { total: venues.length }) : t("list.today", { total: venues.length, free: venues.length - lockedCount, locked: lockedCount }));
    $("empty").hidden = list.length !== 0;
    const showAds = !S.member && pass.adsForFree === true;
    const every = pass.adEvery || 4;
    $("grid").innerHTML = list.map((v, i) => card(v) + (showAds && (i + 1) % every === 0 && i < list.length - 1 ? adSlot() : "")).join("");
    $("grid").querySelectorAll("[data-view]").forEach((b) => b.onclick = () => { openedHere = true; location.hash = "v=" + b.dataset.view; });
  }

  function resetFilters() {
    state.cat = state.area = state.q = "";
    $("search").value = "";
    buildFilters();
    render();
  }

  function buildFilters() {
    pills("cat-pills", D.categories, "cat", t("list.all"), "");
    pills("area-pills", areas, "area", t("list.allAreas"), " area");
  }

  // ---------- detail dialog ----------
  const dlg = $("detail");
  function mapHref(v) {
    return "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent((v.address || v.name) + ", " + city.name + ", " + city.region);
  }
  function openDetail(id) {
    const v = venues.find((x) => x.id === id);
    if (!v) return;
    // A direct link (QR code at the counter, a link the business shared) always opens its own deal.
    // Locking applies to browsing the list only.
    $("dlg-media").innerHTML = media(v) + badges(v);
    const status = v.demo ? t("dlg.statusDemo") : (v.verified ? t("dlg.statusReal", { date: S.fmtDate(v.verified) }) : "");
    $("dlg-body").innerHTML = `
      <p class="area-line">📍 ${esc(areaOf(v).name)} · ${esc(city.short)}</p>
      <h3 id="dlg-title">${esc(v.name)}</h3>
      ${pickLine(v)}
      <p class="dlg-promo">${esc(v.promo)}</p>
      ${priceLine(v)}
      <p class="dlg-terms">${esc(v.terms)}</p>
      <dl class="dlg-meta">
        <div><dt>${esc(t("dlg.category"))}</dt><dd>${catOf(v).icon} ${esc(catOf(v).name)}</dd></div>
        <div><dt>${esc(t("dlg.area"))}</dt><dd>${esc(areaOf(v).name)}</dd></div>
        ${v.address ? `<div><dt>${esc(t("dlg.address"))}</dt><dd>${esc(v.address)}</dd></div>` : ""}
        ${v.hours ? `<div><dt>${esc(t("dlg.hours"))}</dt><dd>${esc(v.hours)}</dd></div>` : ""}
        ${status ? `<div><dt>${esc(t("dlg.status"))}</dt><dd>${esc(status)}</dd></div>` : ""}
      </dl>
      ${validLine(v)}
      <div class="dlg-qr"><div class="qr-box" aria-hidden="true">${QR_SVG}</div>
        <p><strong>${esc(t("dlg.qrTitle"))}</strong>${esc(t("dlg.qrText"))}</p></div>
      ${v.messenger
        ? `<a class="btn btn-teal" href="${esc(v.messenger)}" target="_blank" rel="noopener">${esc(t("dlg.messenger"))}</a>`
        : `<button type="button" class="btn btn-teal" id="dlg-messenger">${esc(t("dlg.messenger"))}</button>
           <p class="messenger-note" id="messenger-note">${esc(t("dlg.noMessenger"))}</p>`}
      <div class="dlg-actions">
        ${v.demo ? "" : `<a class="btn btn-ghost" href="${esc(mapHref(v))}" target="_blank" rel="noopener">📍 ${esc(t("dlg.directions"))}</a>`}
        <button type="button" class="btn btn-ghost" id="dlg-share">↗ ${esc(t("dlg.share"))}</button>
      </div>`;
    const m = $("dlg-messenger");
    if (m) m.onclick = () => $("messenger-note").classList.add("show");
    $("dlg-share").onclick = async () => {
      const url = location.href;
      if (navigator.share) { try { await navigator.share({ title: v.name, text: v.promo, url }); } catch (e) { /* cancelled */ } }
      else { try { await navigator.clipboard.writeText(url); $("dlg-share").textContent = t("dlg.copiedLink"); } catch (e) { /* ignore */ } }
    };
    document.title = v.name + " — " + t("city.title");
    if (!dlg.open) { if (dlg.showModal) dlg.showModal(); else dlg.setAttribute("open", ""); }
    dlg.scrollTop = 0;
  }
  function closeDetail() {
    if (dlg.open) dlg.close(); // the "close" handler below cleans up the address
  }
  $("dlg-close").onclick = closeDetail;
  dlg.addEventListener("click", (e) => { if (e.target === dlg) closeDetail(); });
  dlg.addEventListener("close", () => {
    document.title = t("city.title");
    if (!location.hash.startsWith("#v=")) return;
    if (openedHere) { openedHere = false; history.back(); }   // undo our own history step
    else history.replaceState(null, "", location.pathname + location.search); // came from a shared link / QR
  });
  function route() {
    const m = location.hash.match(/^#v=(.+)$/);
    if (m) openDetail(decodeURIComponent(m[1]));
    else if (dlg.open) { openedHere = false; dlg.close(); } // phone Back button
  }

  // ---------- add-your-business form (nothing is sent or stored) ----------
  // site.contactUrl decides where owners send the message: m.me / facebook.com link, wa.me link or a form link.
  function channelKind(url) {
    if (!url) return "none";
    if (/wa\.me|whatsapp\.com/i.test(url)) return "whatsapp";
    if (/m\.me|messenger\.com|facebook\.com/i.test(url)) return "messenger";
    return "form";
  }
  function setupForm() {
    const opts = (list) => `<option value="">${esc(t("add.choose"))}</option>` + list.map((x) => `<option>${esc(x.name)}</option>`).join("");
    $("f-category").innerHTML = opts(D.categories);
    $("f-area").innerHTML = opts(areas);
    const contactUrl = ((D.site && D.site.contactUrl) || "").trim();
    const kind = channelKind(contactUrl);
    $("no-channel").hidden = !!contactUrl;
    if (contactUrl) {
      $("open-messenger").textContent = t("add.send." + kind);
      $("open-messenger").hidden = false;
    }
    // Opening the channel copies the message first, so the owner only has to paste it.
    $("open-messenger").onclick = (e) => {
      const text = $("output-text").value;
      if (kind === "whatsapp") { e.currentTarget.href = contactUrl + (contactUrl.includes("?") ? "&" : "?") + "text=" + encodeURIComponent(text); return; }
      e.currentTarget.href = contactUrl;
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(() => { $("copy-status").textContent = t("add.copied"); }, () => {});
    };

    // Photo preview (the file never leaves the phone until the owner shares it)
    $("f-photo").addEventListener("change", () => {
      const f = $("f-photo").files[0];
      const img = $("photo-preview");
      if (f) { img.src = URL.createObjectURL(f); img.hidden = false; } else img.hidden = true;
    });
    const today = S.today();
    $("f-start").min = today; $("f-end").min = today;

    $("add-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const val = (id) => $(id).value.trim();
      const num = (id) => (val(id) === "" ? null : Number(val(id)));
      const missing = [];
      if (!val("f-name")) missing.push("business name");
      if (!val("f-category")) missing.push("category");
      if (!val("f-area")) missing.push("area");
      if (!val("f-promo")) missing.push("what the deal is");
      if (!val("f-end")) missing.push("end date");
      const regular = num("f-regular"), price = num("f-price");
      if (regular != null && price != null && price >= regular) missing.push(t("add.priceError"));
      if (val("f-start") && val("f-end") && val("f-end") < val("f-start")) missing.push(t("add.dateError"));
      if (!($("c1").checked && $("c2").checked && $("c3").checked)) missing.push(t("add.consents"));
      let text;
      const ready = missing.length === 0;
      if (!ready) {
        text = t("add.missing", { list: missing.join(", ") });
      } else {
        const lines = [t("add.msgHello"), "", "Business: " + val("f-name"), "City: " + city.name,
          "Category: " + val("f-category"), "Area: " + val("f-area")];
        if (val("f-messenger")) lines.push("Messenger: " + val("f-messenger"));
        lines.push("", "Deal: " + val("f-promo"));
        if (val("f-details")) lines.push("Details: " + val("f-details"));
        if (regular != null) lines.push("Regular price: ₱" + regular);
        if (price != null) lines.push("Deal price: ₱" + price);
        lines.push("Valid: " + (val("f-start") || "now") + " to " + val("f-end"));
        if ($("f-photo").files[0]) lines.push("Photo: attached");
        if (val("f-contact")) lines.push("Contact name: " + val("f-contact"));
        lines.push("", "Confirmed: owner/authorized ✓, responsible for the deal and its permits ✓, allows publishing ✓", "", t("add.msgBye"));
        text = lines.join("\n");
      }
      $("output-text").value = text;
      $("output").hidden = false;
      $("output-placeholder").hidden = true;
      $("copy-status").textContent = "";
      const canShare = ready && !!navigator.share && (kind === "messenger" || kind === "whatsapp");
      $("share-btn").hidden = !canShare;
      $("open-messenger").hidden = !ready || !contactUrl;
      $("output").scrollIntoView({ behavior: "smooth", block: "nearest" });
    });

    // Phone share sheet: sends the text and the photo together to Messenger / WhatsApp
    $("share-btn").onclick = async () => {
      const text = $("output-text").value;
      const f = $("f-photo").files[0];
      const data = { text };
      if (f && navigator.canShare && navigator.canShare({ files: [f] })) data.files = [f];
      try { await navigator.share(data); } catch (err) { /* cancelled */ }
    };

    $("copy-btn").onclick = () => {
      const ta = $("output-text");
      const done = () => { $("copy-status").textContent = t("add.copied"); };
      const fallback = () => { ta.select(); $("copy-status").textContent = t("add.selected"); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(ta.value).then(done, fallback);
      else fallback();
    };
  }

  // ---------- subscription block (no real payment yet) ----------
  function setupPass() {
    const price = pass.price != null ? (pass.currency || "₱") + pass.price : "";
    $("pass-price").textContent = price;
    $("pass-trial").hidden = !pass.priceIsTrial;
    const cta = $("pass-cta");
    if (pass.checkoutUrl) { cta.href = pass.checkoutUrl; cta.target = "_blank"; cta.rel = "noopener"; }
    cta.addEventListener("click", () => S.track("pass-cta-click")); // interest counter
    if (!pass.checkoutUrl) cta.onclick = (e) => { e.preventDefault(); $("pass-soon").hidden = false; };
    $("pass-preview").onclick = () => { localStorage.setItem("memberPreview", "1"); location.href = location.pathname + "#promos"; location.reload(); };
    $("preview-exit").onclick = () => { localStorage.removeItem("memberPreview"); location.href = location.pathname + "#promos"; location.reload(); };
    $("preview-banner").hidden = !S.member || S.lockOff;
    $("pass-preview").hidden = S.lockOff; // nothing to preview while everything is open
  }

  // ---------- start ----------
  S.load().then(() => {
    D = S.DATA;
    const cityId = document.body.dataset.city;
    city = S.byId(D.cities, cityId);
    city.short = city.short || city.name;
    city.region = city.region || "";
    S.vars.city = city.name;
    S.vars.short = city.short;
    areas = D.areas.filter((a) => a.city === cityId);
    const areaIds = new Set(areas.map((a) => a.id));
    const showDemo = !(D.site && D.site.showDemo === false);
    allVenues = D.venues.filter((v) => areaIds.has(v.area) && (showDemo || !v.demo));
    venues = order(allVenues.filter(current));
    pass = (D.site && D.site.pass) || {};
    unlocked = new Set(venues.slice(0, S.vars.free).map((v) => v.id));
    setupPass();

    S.applyTexts();
    document.title = t("city.title");
    document.querySelectorAll("[data-brand]").forEach((el) => { el.textContent = S.vars.brand; });
    document.querySelectorAll("[data-qr]").forEach((el) => { el.innerHTML = QR_SVG; });
    $("demo-banner").hidden = !venues.some((v) => v.demo);

    buildFilters();
    $("search").addEventListener("input", (e) => { state.q = e.target.value; render(); });
    $("reset").onclick = resetFilters;
    $("empty-reset").onclick = resetFilters;
    render();
    setupForm();
    window.addEventListener("hashchange", route);
    route();
  }).catch((err) => {
    $("result-count").textContent = (S.T["error.load"] || "Could not load promos.") + " " + err.message;
  });
})();
