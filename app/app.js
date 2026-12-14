(function () {
  const D = window.CW_DATA;
  const S = D.stores;
  const $ = id => document.getElementById(id);
  const fmt = n => "₹" + Math.round(n).toLocaleString("en-IN");
  const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
  const save = (k, v) => localStorage.setItem(k, JSON.stringify(v));
  const ICON = { Dairy: "🥛", Protein: "🥚", Staples: "🌾", Bakery: "🍞", "Fruits & Veg": "🥬", Snacks: "🍿", Beverages: "🥤", Household: "🧴" };

  const state = {
    list: load("cw_list", []),
    max: load("cw_max", 2),
    enabled: load("cw_stores", S.map((_, i) => i)),
    alerts: load("cw_alerts", [{ id: "dal", target: 150 }, { id: "oil", target: 140 }]),
    hist: load("cw_hist", null)
  };
  if (!state.hist) {
    const d = n => new Date(Date.now() - n * 864e5).toISOString();
    state.hist = [
      { at: d(21), total: 1764, saved: 238, n: 14 },
      { at: d(14), total: 1592, saved: 291, n: 13 },
      { at: d(7), total: 1688, saved: 264, n: 15 }
    ];
  }
  function persist() {
    save("cw_list", state.list); save("cw_max", state.max); save("cw_stores", state.enabled);
    save("cw_alerts", state.alerts); save("cw_hist", state.hist);
  }

  function toast(m) { const t = $("toast"); t.innerHTML = m; t.classList.add("show"); clearTimeout(toast.h); toast.h = setTimeout(() => t.classList.remove("show"), 2600); }

  // ---------- list ----------
  function addItem(id, qty = 1) {
    const ex = state.list.find(x => x.id === id);
    if (ex) ex.qty += qty; else state.list.push({ id, qty });
  }

  function parseList(text) {
    const parts = text.split(/,|\n|;|\band\b|&|\+/i).map(s => s.trim()).filter(Boolean);
    const added = [], missed = [];
    for (let raw of parts) {
      let qty = 1, s = raw.toLowerCase();
      let m = s.match(/^(\d+(?:\.\d+)?)\s*(x|kg|kgs|g|gm|gms|grams?|l|ltr|litres?|liters?|ml|pcs|pc|packets?|packs?|dozen|bottles?)?\s*(.+)$/);
      if (m) {
        const unit = m[2] || "";
        qty = /^(g|gm|gms|gram|grams|ml)$/.test(unit) ? 1 : Math.max(1, Math.round(parseFloat(m[1])));
        s = m[3];
      }
      const t = s.match(/^(.+?)\s*(?:x\s*)?(\d+)$/);
      if (t) { s = t[1]; qty = Math.max(1, parseInt(t[2])); }
      const p = D.findProduct(s);
      const per = /pcs/.test(p ? p.unit : "") ? parseInt(p.unit) : 0;
      if (per && qty >= per && qty % per === 0) qty /= per;
      if (p) { addItem(p.id, qty); added.push(`${qty}× ${p.name}`); } else missed.push(raw);
    }
    return { added, missed };
  }

  function renderList() {
    const el = $("list");
    if (!state.list.length) {
      el.innerHTML = '<div class="empty"><div>🧺</div>Your list is empty.<br>Type items above or tap <b>Sample list</b>.</div>';
      return;
    }
    el.innerHTML = state.list.map(({ id, qty }) => {
      const p = D.byId[id], c = D.cheapest(p);
      return `<div class="item"><div class="ic">${ICON[p.cat]}</div>
        <div class="nm">${p.name}<small>${p.unit} · from ${fmt(c.price)} at ${c.store.name}</small></div>
        <div class="qty"><button data-d="-1" data-id="${id}">−</button><span>${qty}</span><button data-d="1" data-id="${id}">+</button></div></div>`;
    }).join("");
  }

  // ---------- optimiser ----------
  function items() { return state.list.map(x => ({ p: D.byId[x.id], qty: x.qty })); }

  function storeTotal(its, i) {
    let sub = 0, missing = 0;
    its.forEach(({ p, qty }) => { if (p.prices[i] == null) missing++; else sub += p.prices[i] * qty; });
    const fee = sub > 0 && sub < S[i].freeAbove ? S[i].fee : 0;
    return { i, sub, fee, total: sub + fee, missing };
  }

  function optimise(its) {
    if (!its.length) return null;
    const en = state.enabled.slice().sort();
    const stocked = its.filter(({ p }) => en.some(i => p.prices[i] != null));
    const unavailable = its.filter(x => !stocked.includes(x));
    let best = null;
    for (let mask = 1; mask < 1 << en.length; mask++) {
      const sub = en.filter((_, b) => mask & (1 << b));
      if (sub.length > state.max) continue;
      const groups = {};
      let ok = true;
      for (const it of stocked) {
        let bi = -1;
        sub.forEach(i => { if (it.p.prices[i] != null && (bi < 0 || it.p.prices[i] < it.p.prices[bi])) bi = i; });
        if (bi < 0) { ok = false; break; }
        (groups[bi] = groups[bi] || { items: [], sub: 0 }).items.push(it);
        groups[bi].sub += it.p.prices[bi] * it.qty;
      }
      if (!ok) continue;
      let total = 0, fees = 0;
      for (const k in groups) {
        const g = groups[k];
        g.fee = g.sub < S[k].freeAbove ? S[k].fee : 0;
        fees += g.fee; total += g.sub + g.fee;
      }
      if (!best || total < best.total - 0.01 || (Math.abs(total - best.total) < 0.01 && Object.keys(groups).length < Object.keys(best.groups).length))
        best = { total, fees, groups, unavailable };
    }
    const singles = en.map(i => storeTotal(stocked, i));
    const full = singles.filter(s => s.missing === 0);
    const baseline = full.length ? full.reduce((a, s) => a + s.total, 0) / full.length : best ? best.total : 0;
    const worst = full.length ? Math.max(...full.map(s => s.total)) : 0;
    return best && { ...best, singles, baseline, worst, saved: Math.max(0, baseline - best.total) };
  }

  function renderCompare(r) {
    const big = $("bigCard");
    if (!r) {
      big.innerHTML = '<small>NO ITEMS YET</small><div class="v">₹0</div><p>Add items to your list to see the cheapest basket.</p>';
      $("plan").innerHTML = '<div class="empty"><div>⚖️</div>Your plan will appear here.</div>';
      $("ranks").innerHTML = ""; $("planMeta").textContent = "";
      return;
    }
    const pct = r.baseline ? Math.round((r.saved / r.baseline) * 100) : 0;
    big.innerHTML = `<small>🤖 AI-OPTIMISED BASKET</small><div class="v">${fmt(r.total)}</div>
      <p>You save <b style="color:#4ade80">${fmt(r.saved)} (${pct}%)</b> vs. the average single-store price${r.worst ? `, and <b style="color:#4ade80">${fmt(r.worst - r.total)}</b> vs. the most expensive` : ""}.</p>`;
    const keys = Object.keys(r.groups);
    $("planMeta").textContent = `${keys.length} store${keys.length > 1 ? "s" : ""} · fees ${fmt(r.fees)}`;
    $("plan").innerHTML = keys.map(k => {
      const g = r.groups[k], s = S[k];
      return `<div class="sp"><div class="h"><b><i class="dot" style="background:${s.color}"></i>${s.name}</b><span>${fmt(g.sub + g.fee)}</span></div>
        <div class="meta">🕒 ${s.eta} · ${g.fee ? `🚚 Delivery ${fmt(g.fee)} (free above ${fmt(s.freeAbove)})` : "🚚 Free delivery"}</div>
        ${g.items.map(({ p, qty }) => `<div class="li"><span>${qty}× ${p.name}</span><span>${fmt(p.prices[k] * qty)}</span></div>`).join("")}</div>`;
    }).join("") + (r.unavailable.length ? `<div class="warn">⚠️ Not available in your selected stores: ${r.unavailable.map(x => x.p.name).join(", ")}</div>` : "");
    const max = Math.max(...r.singles.map(s => s.total), r.total);
    const rows = [{ name: "CartWise AI", total: r.total, color: "linear-gradient(90deg,#16a34a,#0d9488)", note: "" }]
      .concat(r.singles.map(s => ({ name: S[s.i].name, total: s.total, color: S[s.i].color, note: s.missing ? ` <small style="color:#ef4444">(−${s.missing} item${s.missing > 1 ? "s" : ""})</small>` : "" })))
      .sort((a, b) => a.total - b.total);
    $("ranks").innerHTML = rows.map(x => `<div class="rank"><span class="nm">${x.name === "CartWise AI" ? "<b>🤖 CartWise</b>" : x.name}</span>
      <div class="bar"><i style="width:${(x.total / max) * 100}%;background:${x.color}"></i></div><b>${fmt(x.total)}${x.note}</b></div>`).join("");
  }

  // ---------- health ----------
  function healthScore(its) {
    const q = its.reduce((a, x) => a + x.qty, 0);
    return q ? its.reduce((a, x) => a + x.p.health * x.qty, 0) / q : 0;
  }
  function swapsFor(its) {
    const ids = new Set(its.map(x => x.p.id));
    return its.filter(x => x.p.swap && !ids.has(x.p.swap)).map(x => {
      const s = D.byId[x.p.swap];
      return { from: x.p, to: s, qty: x.qty, diff: (D.cheapest(s).price - D.cheapest(x.p).price) * x.qty };
    });
  }
  const hcol = h => (h >= 4 ? "#16a34a" : h >= 3 ? "#f59e0b" : "#ef4444");
  const hbadge = h => `<span class="hb" style="background:${hcol(h)}22;color:${hcol(h)}">${h}/5</span>`;

  function renderHealth(its) {
    const h = healthScore(its);
    const sw = swapsFor(its);
    const after = sw.length ? healthScore(its.map(x => { const s = sw.find(w => w.from.id === x.p.id); return s ? { p: s.to, qty: x.qty } : x; })) : h;
    $("gauge").innerHTML = its.length ? `<div class="ring" style="background:conic-gradient(${hcol(h)} ${h * 20}%,#e2e8f0 0)"><div>${h.toFixed(1)}</div></div>
      <div><b style="font-size:16px">${h >= 4 ? "Great basket! 🌟" : h >= 3 ? "Pretty good 👍" : "Room to improve 🍎"}</b>
      <p>${sw.length ? `Apply all ${sw.length} swaps to reach <b style="color:#16a34a">${after.toFixed(1)}/5</b>.` : "No swaps needed. Your basket is already healthy."}</p>
      ${sw.length > 1 ? '<button class="btn bp" style="margin-top:8px;padding:8px 12px" id="swapAll">Apply all swaps</button>' : ""}</div>`
      : '<div class="empty" style="width:100%"><div>💚</div>Add items to get your health score.</div>';
    $("swapCount").textContent = sw.length ? sw.length + " suggested" : "";
    $("swaps").innerHTML = sw.length ? sw.map(w => `<div class="swap">
      <div class="r">${ICON[w.from.cat]} ${w.from.name} <span>→</span> ${w.to.name}</div>
      <div class="d"><span>Health ${hbadge(w.from.health)} → ${hbadge(w.to.health)}</span><span>${w.diff > 0 ? "+" + fmt(w.diff) : w.diff < 0 ? "−" + fmt(-w.diff) : "same price"}</span></div>
      <button class="btn bo" data-swap="${w.from.id}">Swap it</button></div>`).join("")
      : '<div class="empty"><div>✅</div>No swaps right now.</div>';
    const b = $("swBadge"); b.hidden = !sw.length; b.textContent = sw.length;
    const cats = {};
    its.forEach(x => { (cats[x.p.cat] = cats[x.p.cat] || { q: 0, h: 0 }); cats[x.p.cat].q += x.qty; cats[x.p.cat].h += x.p.health * x.qty; });
    $("hcat").innerHTML = Object.keys(cats).length ? Object.entries(cats).map(([c, v]) => {
      const a = v.h / v.q;
      return `<div class="cbar"><span>${ICON[c]} ${c}</span><div class="t"><i style="width:${a * 20}%;background:${hcol(a)}"></i></div><b>${a.toFixed(1)}</b></div>`;
    }).join("") : '<div class="empty">No data yet.</div>';
  }

  // ---------- insights ----------
  function renderCats(r) {
    if (!r) { $("cats").innerHTML = '<div class="empty"><div>📊</div>Add items to see your spending.</div>'; return; }
    const cats = {};
    for (const k in r.groups) r.groups[k].items.forEach(({ p, qty }) => (cats[p.cat] = (cats[p.cat] || 0) + p.prices[k] * qty));
    const max = Math.max(...Object.values(cats));
    const total = Object.values(cats).reduce((a, b) => a + b, 0);
    $("cats").innerHTML = Object.entries(cats).sort((a, b) => b[1] - a[1]).map(([c, v]) =>
      `<div class="cbar"><span>${ICON[c]} ${c}</span><div class="t"><i style="width:${(v / max) * 100}%"></i></div><b>${Math.round((v / total) * 100)}%</b></div>`).join("") +
      `<p class="hint">Projected monthly spend at this basket (×4 weeks): <b>${fmt(r.total * 4)}</b>, with savings of <b style="color:#16a34a">${fmt(r.saved * 4)}/month</b>.</p>`;
  }

  function rng(seed) { let s = 0; for (const ch of seed) s = (s * 31 + ch.charCodeAt(0)) >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
  function series(p, i) {
    if (p.prices[i] == null) return null;
    const r = rng(p.id + i), pts = [p.prices[i]];
    const drift = (rng(p.id)() - 0.45) * 0.03;
    for (let w = 1; w < 8; w++) pts.unshift(Math.round(pts[0] * (1 - drift + (r() - 0.5) * 0.06)));
    return pts;
  }
  function renderTrend() {
    const p = D.byId[$("trendSel").value];
    const ser = S.map((_, i) => series(p, i));
    const all = ser.flat().filter(v => v != null);
    const lo = Math.min(...all) * 0.97, hi = Math.max(...all) * 1.03;
    const X = w => 30 + w * 42, Y = v => 150 - ((v - lo) / (hi - lo)) * 135;
    let svg = "";
    for (let g = 0; g <= 3; g++) {
      const v = lo + ((hi - lo) * g) / 3;
      svg += `<line x1="30" x2="330" y1="${Y(v)}" y2="${Y(v)}" stroke="#e2e8f0"/><text x="0" y="${Y(v) + 4}" font-size="10" fill="#94a3b8">₹${Math.round(v)}</text>`;
    }
    ser.forEach((pts, i) => {
      if (!pts) return;
      const c = S[i].id === "bl" ? "#eab308" : S[i].color;
      svg += `<polyline fill="none" stroke="${c}" stroke-width="2.5" stroke-linejoin="round" points="${pts.map((v, w) => X(w) + "," + Y(v)).join(" ")}"/>`;
      svg += `<circle cx="${X(7)}" cy="${Y(pts[7])}" r="3.5" fill="${c}"/>`;
    });
    ["8w", "6w", "4w", "2w", "Now"].forEach((l, k) => (svg += `<text x="${X([0, 2, 4, 6, 7][k]) - 8}" y="166" font-size="10" fill="#94a3b8">${l}</text>`));
    $("chart").innerHTML = svg;
    $("legend").innerHTML = S.map((s, i) => ser[i] ? `<span><i class="dot" style="background:${s.id === "bl" ? "#eab308" : s.color}"></i>${s.name}</span>` : "").join("");
    const mins = [...Array(8)].map((_, w) => Math.min(...ser.filter(Boolean).map(x => x[w])));
    const n = mins.length, mx = (n - 1) / 2, my = mins.reduce((a, b) => a + b, 0) / n;
    let num = 0, den = 0;
    mins.forEach((v, x) => { num += (x - mx) * (v - my); den += (x - mx) ** 2; });
    const slope = num / den, next = mins[n - 1] + slope, pct = (slope / my) * 100;
    const [bg, fg, msg] = pct > 0.4 ? ["#fee2e2", "#991b1b", `📈 Prices are rising about ${pct.toFixed(1)}% a week. <b>Buy now</b>.`]
      : pct < -0.4 ? ["#dcfce7", "#166534", `📉 Prices are falling about ${(-pct).toFixed(1)}% a week. <b>Wait</b>, or set an alert.`]
      : ["#f1f5f9", "#334155", "➖ Prices are stable. Buy whenever you need it."];
    $("forecast").innerHTML = `<div class="fc" style="background:${bg};color:${fg}">🤖 AI forecast for next week: best price about <b>${fmt(next)}</b> (linear trend on 8 weeks of data). ${msg}</div>`;
  }

  function renderAlerts() {
    $("alerts").innerHTML = state.alerts.length ? state.alerts.map((a, k) => {
      const p = D.byId[a.id], c = D.cheapest(p), hit = c.price <= a.target;
      return `<div class="al"><span>${hit ? "🎉" : "⏳"} <b>${p.name}</b> ≤ ${fmt(a.target)}<br><small style="color:${hit ? "#16a34a" : "#64748b"}">${hit ? `Deal now: ${fmt(c.price)} at ${c.store.name}` : `Now ${fmt(c.price)} at ${c.store.name}`}</small></span>
        <button class="x" data-al="${k}">✕</button></div>`;
    }).join("") : '<p class="hint">No alerts yet. Pick an item and a target price.</p>';
  }

  function renderHist() {
    const tot = state.hist.reduce((a, h) => a + h.saved, 0);
    $("totSaved").innerHTML = `<b style="color:#16a34a">${fmt(tot)} saved</b>`;
    $("hist").innerHTML = state.hist.slice().reverse().map(h =>
      `<div class="hist"><span>${new Date(h.at).toLocaleDateString("en-IN", { day: "numeric", month: "short" })} · ${h.n} items · ${fmt(h.total)}</span><b>+${fmt(h.saved)}</b></div>`).join("") +
      `<p class="hint">🌱 At this rate you'll save about <b>${fmt((tot / state.hist.length) * 52)}</b> a year.</p>`;
  }

  // ---------- render all ----------
  let last = null;
  function render() {
    const its = items();
    const r = optimise(its);
    last = r;
    $("hCount").textContent = its.reduce((a, x) => a + x.qty, 0) + " items";
    $("hTotal").textContent = r ? fmt(r.total) : "₹0";
    $("hSave").textContent = r ? fmt(r.saved) : "₹0";
    renderList(); renderCompare(r); renderHealth(its); renderCats(r); renderAlerts(); renderHist();
    persist();
  }

  // ---------- events ----------
  window.go = t => {
    document.querySelectorAll(".tab").forEach(x => x.classList.toggle("on", x.id === "t-" + t));
    document.querySelectorAll(".nav button").forEach(b => b.classList.toggle("on", b.dataset.t === t));
    document.querySelector(".main").scrollTop = 0;
  };
  document.querySelectorAll(".nav button").forEach(b => (b.onclick = () => go(b.dataset.t)));

  $("addNl").onclick = () => {
    const v = $("nl").value.trim();
    if (!v) { toast("✍️ Type a few items first, e.g. <b>2 doodh, aloo, bread</b>"); return; }
    const { added, missed } = parseList(v);
    $("nlMsg").innerHTML = (added.length ? `<p class="hint">✅ Added: ${added.join(", ")}</p>` : "") +
      (missed.length ? `<div class="warn">🤔 Couldn't recognise: ${missed.join(", ")}</div>` : "");
    $("nl").value = "";
    render();
    if (added.length) toast(`✨ AI added ${added.length} item${added.length > 1 ? "s" : ""} to your list`);
  };
  $("nl").addEventListener("keydown", e => {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); $("addNl").click(); }
  });
  $("sample").onclick = () => {
    state.list = [];
    parseList("2 doodh, 12 eggs, bread, 1kg aloo, pyaz, tamatar, atta, toor dal, rice, sugar, oil, 2 maggi, coke, chips, banana");
    render();
    toast("📋 Sample weekly list loaded. Open <b>Compare</b>!");
  };
  $("clr").onclick = () => { if (state.list.length && confirm("Clear your whole list?")) { state.list = []; render(); } };
  $("list").onclick = e => {
    const b = e.target.closest("button[data-id]"); if (!b) return;
    const it = state.list.find(x => x.id === b.dataset.id);
    it.qty += +b.dataset.d;
    if (it.qty <= 0) state.list = state.list.filter(x => x !== it);
    render();
  };

  const srch = $("srch"), res = $("res");
  srch.oninput = () => {
    const q = srch.value.toLowerCase().trim();
    if (!q) { res.hidden = true; return; }
    const m = D.products.filter(p => (p.name + " " + p.tags.join(" ")).toLowerCase().includes(q)).slice(0, 8);
    res.innerHTML = m.length ? m.map(p => `<div data-id="${p.id}">${ICON[p.cat]} ${p.name} <span>${p.unit} · from ${fmt(D.cheapest(p).price)}</span></div>`).join("") : '<div>No match <span>try "atta" or "milk"</span></div>';
    res.hidden = false;
  };
  res.onclick = e => {
    const d = e.target.closest("[data-id]"); if (!d) return;
    addItem(d.dataset.id); srch.value = ""; res.hidden = true; render();
    toast("➕ Added " + D.byId[d.dataset.id].name);
  };
  document.addEventListener("click", e => { if (!e.target.closest(".srchw")) res.hidden = true; });
  $("quick").innerHTML = ["milk", "eggs", "whitebread", "atta", "dal", "tomato", "onion", "banana", "paneer", "noodles"]
    .map(id => `<button class="chip" data-id="${id}">+ ${D.byId[id].name}</button>`).join("");
  $("quick").onclick = e => { const b = e.target.closest("[data-id]"); if (b) { addItem(b.dataset.id); render(); toast("➕ Added " + D.byId[b.dataset.id].name); } };

  document.querySelectorAll("#maxSeg button").forEach(b => {
    b.classList.toggle("on", +b.dataset.v === state.max);
    b.onclick = () => { state.max = +b.dataset.v; document.querySelectorAll("#maxSeg button").forEach(x => x.classList.toggle("on", x === b)); render(); };
  });
  $("storeToggles").innerHTML = S.map((s, i) => `<label><input type="checkbox" data-i="${i}" ${state.enabled.includes(i) ? "checked" : ""}/><i class="dot" style="background:${s.color}"></i>${s.name}</label>`).join("");
  $("storeToggles").onchange = e => {
    const i = +e.target.dataset.i;
    if (e.target.checked) state.enabled.push(i);
    else if (state.enabled.length > 1) state.enabled = state.enabled.filter(x => x !== i);
    else { e.target.checked = true; toast("Keep at least one store selected"); return; }
    render();
  };
  $("savePlan").onclick = () => {
    if (!last) { toast("Add items first 🧺"); return; }
    state.hist.push({ at: new Date().toISOString(), total: Math.round(last.total), saved: Math.round(last.saved), n: state.list.reduce((a, x) => a + x.qty, 0) });
    render(); toast(`✅ Plan saved! <b>${fmt(last.saved)}</b> added to your savings tracker.`);
  };
  $("sharePlan").onclick = () => {
    if (!last) { toast("Add items first 🧺"); return; }
    const txt = `My CartWise basket: ${fmt(last.total)}, and I saved ${fmt(last.saved)} 🎉\n` +
      Object.keys(last.groups).map(k => `• ${S[k].name}: ${last.groups[k].items.map(x => x.p.name).join(", ")}`).join("\n") + "\n#ShopSmartChallenge @CartWiseIN";
    if (navigator.share) navigator.share({ text: txt }).catch(() => {});
    else navigator.clipboard.writeText(txt).then(() => toast("📋 Plan copied. Paste it on Instagram or X!"));
  };

  function applySwap(id) {
    const it = state.list.find(x => x.id === id), to = D.byId[id].swap;
    const ex = state.list.find(x => x.id === to);
    if (ex) { ex.qty += it.qty; state.list = state.list.filter(x => x !== it); } else it.id = to;
  }
  $("swaps").onclick = e => { const b = e.target.closest("[data-swap]"); if (!b) return; applySwap(b.dataset.swap); render(); toast("💚 Swapped! Your health score went up."); };
  $("gauge").onclick = e => { if (e.target.id === "swapAll") { swapsFor(items()).forEach(w => applySwap(w.from.id)); render(); toast("💚 All swaps applied!"); } };

  const opts = D.products.map(p => `<option value="${p.id}">${p.name} (${p.unit})</option>`).join("");
  $("trendSel").innerHTML = opts; $("trendSel").value = "dal"; $("trendSel").onchange = renderTrend;
  $("alItem").innerHTML = opts;
  $("alAdd").onclick = () => {
    const t = +$("alPrice").value;
    if (!t) { toast("Enter a target price"); return; }
    state.alerts.push({ id: $("alItem").value, target: t }); $("alPrice").value = ""; render();
    const p = D.byId[$("alItem").value], c = D.cheapest(p);
    toast(c.price <= t ? `🎉 Good news: ${p.name} is already ${fmt(c.price)} at ${c.store.name}!` : `🔔 We'll alert you when ${p.name} drops to ${fmt(t)}`);
  };
  $("alerts").onclick = e => { const b = e.target.closest("[data-al]"); if (b) { state.alerts.splice(+b.dataset.al, 1); render(); } };

  render(); renderTrend();
})();
