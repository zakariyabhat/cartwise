// "Cara" – CartWise assistant. Rule-based intent matching, no API key needed.
(function () {
  const base = document.currentScript.dataset.base || "";
  const D = window.CW_DATA;

  const css = `
  .cw-bot-btn{position:fixed;right:22px;bottom:22px;width:62px;height:62px;border-radius:50%;border:2px solid rgba(255,255,255,.35);cursor:pointer;
    background:linear-gradient(135deg,#16a34a,#0d9488);color:#fff;font-size:28px;display:grid;place-items:center;padding:0;box-shadow:0 10px 30px rgba(22,163,74,.45);z-index:9998;transition:transform .2s}
  .cw-bot-btn img{width:62%;height:62%;border-radius:10px;display:block}
  .cw-bot-btn:hover{transform:scale(1.08)}
  .cw-bot-badge{position:absolute;top:-4px;right:-4px;background:#ef4444;color:#fff;font:700 11px/20px Inter,sans-serif;width:20px;height:20px;border-radius:50%}
  .cw-bot{position:fixed;right:22px;bottom:96px;width:370px;max-width:calc(100vw - 30px);height:540px;max-height:calc(100vh - 120px);
    background:#fff;border-radius:20px;box-shadow:0 25px 60px rgba(15,23,42,.3);display:none;flex-direction:column;overflow:hidden;z-index:9999;font-family:Inter,system-ui,sans-serif}
  .cw-bot.open{display:flex;animation:cwUp .25s ease}
  @keyframes cwUp{from{opacity:0;transform:translateY(15px)}to{opacity:1;transform:none}}
  .cw-bot-head{background:linear-gradient(135deg,#16a34a,#0d9488);color:#fff;padding:16px 18px;display:flex;align-items:center;gap:12px}
  .cw-bot-av{width:40px;height:40px;border-radius:12px;background:rgba(255,255,255,.18);display:grid;place-items:center;font-size:22px;overflow:hidden;border:1px solid rgba(255,255,255,.25)}
  .cw-bot-av img{width:100%;height:100%;display:block}
  .cw-bot-head b{display:block;font-size:15px}.cw-bot-head small{opacity:.85;font-size:12px}
  .cw-bot-x{margin-left:auto;background:none;border:0;color:#fff;font-size:22px;cursor:pointer}
  .cw-bot-body{flex:1;overflow-y:auto;padding:16px;background:#f8fafc;display:flex;flex-direction:column;gap:10px}
  .cw-msg{max-width:85%;padding:10px 14px;border-radius:16px;font-size:14px;line-height:1.45;color:#0f172a}
  .cw-msg.bot{background:#fff;border:1px solid #e2e8f0;border-bottom-left-radius:4px;align-self:flex-start}
  .cw-msg.user{background:#16a34a;color:#fff;border-bottom-right-radius:4px;align-self:flex-end}
  .cw-msg a{color:#0d9488;font-weight:600}
  .cw-chips{display:flex;flex-wrap:wrap;gap:6px}
  .cw-chip{border:1px solid #16a34a;color:#16a34a;background:#fff;border-radius:999px;padding:6px 12px;font-size:12.5px;cursor:pointer;font-family:inherit}
  .cw-chip:hover{background:#16a34a;color:#fff}
  .cw-typing span{display:inline-block;width:7px;height:7px;margin:0 2px;background:#94a3b8;border-radius:50%;animation:cwB 1s infinite}
  .cw-typing span:nth-child(2){animation-delay:.15s}.cw-typing span:nth-child(3){animation-delay:.3s}
  @keyframes cwB{0%,60%,100%{transform:none}30%{transform:translateY(-6px)}}
  .cw-bot-foot{display:flex;gap:8px;padding:12px;border-top:1px solid #e2e8f0;background:#fff}
  .cw-bot-foot input{flex:1;border:1px solid #cbd5e1;border-radius:999px;padding:10px 16px;font-size:14px;outline:none;font-family:inherit}
  .cw-bot-foot input:focus{border-color:#16a34a}
  .cw-bot-foot button{border:0;background:#16a34a;color:#fff;border-radius:50%;width:42px;height:42px;cursor:pointer;font-size:17px}
  .cw-tbl{width:100%;border-collapse:collapse;margin-top:6px;font-size:13px}
  .cw-tbl td{padding:3px 0;border-bottom:1px dashed #e2e8f0}.cw-tbl td:last-child{text-align:right;font-weight:600}
  `;
  const style = document.createElement("style");
  style.textContent = css;
  document.head.appendChild(style);

  const btn = document.createElement("button");
  btn.className = "cw-bot-btn";
  btn.setAttribute("aria-label", "Chat with Cara");
  btn.innerHTML = `<img src="${base}logo.svg" alt="CartWise" /><span class="cw-bot-badge">1</span>`;

  const box = document.createElement("div");
  box.className = "cw-bot";
  box.innerHTML = `
    <div class="cw-bot-head"><div class="cw-bot-av"><img src="${base}logo.svg" alt="CartWise" /></div><div><b>Cara · CartWise Assistant</b><small>● Online – replies instantly</small></div>
    <button class="cw-bot-x" aria-label="Close">×</button></div>
    <div class="cw-bot-body"></div>
    <form class="cw-bot-foot"><input placeholder="Ask me anything… e.g. price of milk" /><button type="submit">➤</button></form>`;
  document.body.appendChild(btn);
  document.body.appendChild(box);

  const body = box.querySelector(".cw-bot-body");
  const form = box.querySelector("form");
  const input = form.querySelector("input");
  let greeted = false;

  function add(html, who) {
    const m = document.createElement("div");
    m.className = "cw-msg " + who;
    m.innerHTML = html;
    body.appendChild(m);
    body.scrollTop = body.scrollHeight;
    return m;
  }
  function chips(list) {
    const c = document.createElement("div");
    c.className = "cw-chips";
    list.forEach(t => {
      const b = document.createElement("button");
      b.className = "cw-chip"; b.type = "button"; b.textContent = t;
      b.onclick = () => { c.remove(); send(t); };
      c.appendChild(b);
    });
    body.appendChild(c);
    body.scrollTop = body.scrollHeight;
  }
  function botSay(html, next) {
    const t = add('<span class="cw-typing"><span></span><span></span><span></span></span>', "bot");
    setTimeout(() => { t.innerHTML = html; body.scrollTop = body.scrollHeight; if (next) chips(next); }, 550 + Math.min(html.length * 4, 900));
  }

  const MAIN = ["What is CartWise?", "Price of milk", "Upcoming events", "Join the challenge", "Is it free?"];

  function priceAnswer(p) {
    const rows = D.stores.map((s, i) => `<tr><td>${s.name}</td><td>${p.prices[i] == null ? "Out of stock" : "₹" + p.prices[i]}</td></tr>`).join("");
    const c = D.cheapest(p);
    let html = `<b>${p.name}</b> (${p.unit})<table class="cw-tbl">${rows}</table>✅ Cheapest at <b>${c.store.name}</b> for ₹${c.price}.`;
    if (p.swap) {
      const s = D.byId[p.swap];
      html += `<br>💚 Healthier swap: <b>${s.name}</b> (health ${s.health}/5 vs ${p.health}/5).`;
    }
    return html;
  }

  const intents = [
    { k: ["hi", "hello", "hey", "namaste", "good morning", "good evening", "yo"], a: () => ["Hi there! 👋 I'm Cara. I can compare grocery prices, tell you about our events, or help you join CartWise.", MAIN] },
    { k: ["what is", "about", "cartwise", "who are you", "what do you do", "explain"], a: () => ["<b>CartWise</b> is an AI shopping assistant. Type your grocery list once, and we compare prices across BigBasket, Blinkit, JioMart and DMart, then find the <b>cheapest store combination</b> (including delivery fees) and suggest <b>healthier swaps</b>. Users save around 18% per order in our demo data.", ["How does it work?", "What makes you different?", "Open the app"]] },
    { k: ["how does it work", "how it works", "how to use", "steps", "use it"], a: () => ["It takes 3 steps:<br>1️⃣ Type or paste your list (even in Hinglish: “2 doodh, aloo, bread”)<br>2️⃣ CartWise AI compares every store and delivery fee<br>3️⃣ Get the cheapest split, healthier swaps and a savings report.", ["Open the app", "Is it free?"]] },
    { k: ["different", "usp", "unique", "why cartwise", "better", "competitor"], a: () => ["Our USP: other apps compare <i>one product</i> at a time. CartWise optimises your <b>whole basket</b>. It weighs delivery fees and free-delivery thresholds to choose the cheapest 1- or 2-store split, and it adds a <b>health score</b> with smarter swaps. You save money and eat better.", ["Open the app", "Business model"]] },
    { k: ["free", "cost", "pricing", "subscription", "pay", "plan", "premium"], a: () => ["CartWise is <b>free</b> for shoppers. 🎉<br><b>CartWise Plus</b> (₹49/month) adds price-drop alerts, family lists and monthly budget analytics. Students get Plus free for 3 months with a college email.", ["Join the waitlist", "Business model"]] },
    { k: ["business model", "revenue", "make money", "monetis", "monetiz"], a: () => ["We have 3 revenue streams:<br>💳 Freemium subscription (CartWise Plus)<br>🤝 Affiliate commission from partner stores (2–4% per order)<br>📊 Anonymised demand insights for FMCG brands and retailers.", ["What makes you different?"]] },
    { k: ["event", "events", "workshop", "meetup", "launch", "activities", "activity"], a: () => [`Upcoming events:<br>🚀 <b>Launch Night</b>: 20 Nov, 6 PM, Campus Auditorium<br>🧠 <b>Data-Driven Shopping Workshop</b>: 27 Nov, 3 PM, Room 27.309<br>🏆 <b>#ShopSmartChallenge</b>: 1–31 Dec, online<br><a href="${base}index.html#events">See all events →</a>`, ["Join the challenge", "Register for an event"]] },
    { k: ["challenge", "shopsmart", "contest", "prize", "giveaway", "win"], a: () => [`The <b>#ShopSmartChallenge</b> 🏆: save ₹500 on groceries in December using CartWise and post your savings screenshot on Instagram or X with <b>#ShopSmartChallenge</b>. Top savers win ₹5,000 in grocery vouchers!<br><a href="${base}campaign.html">View the campaign →</a>`, ["Register for an event", "Follow on Instagram"]] },
    { k: ["join", "sign up", "signup", "register", "waitlist", "subscribe", "member"], a: () => [`Great! 🙌 You can register on our <a href="${base}index.html#join">join form</a>. It takes 20 seconds. You'll get early access to the app and invites to every event.`, ["Upcoming events", "Open the app"]] },
    { k: ["app", "download", "try", "demo", "open the app", "android", "ios"], a: () => [`Try the live CartWise app right now in your browser: <a href="${base}app/index.html">Open CartWise app →</a><br>It works on mobile too. Add it to your home screen!`, ["How does it work?"]] },
    { k: ["store", "stores", "shops", "supermarket", "which shop", "partners"], a: () => ["We currently compare <b>BigBasket, Blinkit, JioMart and DMart Ready</b>, with Zepto, Swiggy Instamart and local kirana stores coming soon.", ["Price of milk", "Price of rice"]] },
    { k: ["save", "saving", "savings", "how much", "cheap"], a: () => ["In our sample data, CartWise saves shoppers <b>₹150–₹400 on a typical weekly basket</b> (about 15–20%). Over a year that's more than ₹10,000. Ask me for any product price, e.g. “price of eggs”.", ["Price of eggs", "Open the app"]] },
    { k: ["health", "healthy", "diet", "swap", "nutrition", "calorie"], a: () => ["Every item gets a health score from 1 to 5. CartWise flags less healthy items and suggests better swaps, like white bread → brown bread or cola → coconut water, and shows the price difference.", ["Price of bread", "Open the app"]] },
    { k: ["instagram", "twitter", " x ", "social", "follow", "insta"], a: () => [`Follow us for deals and challenges:<br>📸 Instagram: <b>@cartwise.in</b><br>𝕏: <b>@CartWiseIN</b><br><a href="${base}campaign.html">See our campaign page →</a>`, ["Join the challenge"]] },
    { k: ["privacy", "data", "safe", "secure"], a: () => ["Your privacy matters. We never sell personal data. Insights shared with brands are aggregated and anonymised, and you can delete your account anytime.", MAIN] },
    { k: ["team", "founder", "who made", "who built"], a: () => [`CartWise was founded by <b>Zakariya Bhat</b>, an MBA student in AI &amp; Data Analytics. <a href="${base}index.html#team">Meet the team →</a>`, MAIN] },
    { k: ["contact", "email", "phone", "support", "help", "address", "office"], a: () => ["📧 hello@cartwise.in<br>🛟 support@cartwise.in<br>📞 +91 98765 43210 (Mon–Sat, 9 AM–7 PM)<br>📍 Room 27.309, Innovation Hub, Bengaluru 560038<br><i>(Demo contact details)</i>", MAIN] },
    { k: ["thank", "thanks", "great", "awesome", "cool", "nice"], a: () => ["You're welcome! 💚 Happy smart shopping!", MAIN] },
    { k: ["bye", "goodbye", "see you"], a: () => ["Bye! 👋 Come back anytime to save more.", null] }
  ];

  function reply(text) {
    const q = " " + text.toLowerCase().replace(/[?!.,]/g, " ") + " ";

    const priceAsk = /(price|cost|rate|how much|cheapest|kitna)/.test(q);
    const p = D && D.findProduct(q.replace(/\b(price|prices|cost|rate|of|for|the|what|how much|is|cheapest|kitna|hai|ka|a)\b/g, " ").replace(/\s+/g, " "));
    if (p && (priceAsk || q.trim().split(/\s+/).length <= 3)) return [priceAnswer(p), ["Price of eggs", "Open the app"]];
    if (priceAsk && /price of|cost of/.test(q)) return ["I couldn't find that item yet. Try milk, eggs, rice, atta, dal, bread, onion, banana, oil and more. 🛒", ["Price of milk", "Price of atta"]];

    if (/register for an event/.test(q)) return intents.find(i => i.k.includes("join")).a();
    if (/follow on instagram/.test(q)) return intents.find(i => i.k.includes("instagram")).a();
    if (/join the waitlist/.test(q)) return intents.find(i => i.k.includes("join")).a();

    let best = null, score = 0;
    for (const it of intents) {
      let s = 0;
      for (const k of it.k) if (q.includes(k.length <= 3 ? " " + k.trim() + " " : k)) s += k.length;
      if (s > score) { score = s; best = it; }
    }
    if (best) return best.a();
    return ["Hmm, I'm not sure about that yet 🤔. I can help with prices, how CartWise works, events, the #ShopSmartChallenge, or joining us.", MAIN];
  }

  function send(text) {
    if (!text.trim()) return;
    add(text.replace(/</g, "&lt;"), "user");
    const [html, next] = reply(text);
    botSay(html, next);
  }

  function open() {
    box.classList.add("open");
    const badge = btn.querySelector(".cw-bot-badge");
    if (badge) badge.remove();
    if (!greeted) {
      greeted = true;
      botSay("Hi! 👋 I'm <b>Cara</b>, your CartWise assistant. Ask me for any grocery price, how we save you money, or our upcoming events!", MAIN);
    }
    setTimeout(() => input.focus(), 100);
  }
  btn.onclick = () => (box.classList.contains("open") ? box.classList.remove("open") : open());
  box.querySelector(".cw-bot-x").onclick = () => box.classList.remove("open");
  form.onsubmit = e => { e.preventDefault(); send(input.value); input.value = ""; };
  window.CWBot = { open, send };
})();
