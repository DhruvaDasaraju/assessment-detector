/* Budget Bites: student food-budget planner prototype.
   Plain JS, no build step. State lives in localStorage. */

const STORE_KEY = "budgetbites.v1";
const DAYS_IN_MONTH = 31;
const MONTH_LABEL = "December";
const SLOTS = ["breakfast", "lunch", "snack", "dinner"];
const SLOT_LABEL = { breakfast: "Breakfast", lunch: "Lunch", snack: "Snack", dinner: "Dinner" };
const SLOT_EMOJI = { breakfast: "🥞", lunch: "🍛", snack: "🍜", dinner: "🍲" };
const PLAN_SLOTS = { 1: ["dinner"], 2: ["lunch", "dinner"], 3: ["breakfast", "lunch", "dinner"], 4: ["breakfast", "lunch", "snack", "dinner"] };
const PLATFORM_FEE = 5;
const COINS_PER_DAY = 20;
const STREAK_BONUS = 50; // every 7 days in a row

const SURVEY = [
  { v: "86%", t: "run out of food money before the month ends, at least sometimes" },
  { v: "76%", t: "rated a budget meal-planner app 4 or 5 out of 5" },
  { v: "90%", t: "are open to a parent-funded food wallet (most: “depends on the limits”)" },
  { v: "96%", t: "have their food money paid by parents or family" },
];

/* ---------- helpers ---------- */
const $ = (s, el = document) => el.querySelector(s);
const inr = (n) => "₹" + Math.round(n).toLocaleString("en-IN");
const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const uid = () => Math.random().toString(36).slice(2, 9);

/* ---------- seed data ---------- */
function seedState() {
  // Deterministic "history" for Dec 1-19 so the tracker has something to show.
  let s = 7;
  const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  // Sample history built from real Swiggy dishes near the hostel (see swiggy-mcp.js).
  const picks = {
    breakfast: [["Masala Dosa", 85, "Asha Tiffins"], ["2 Idly Vada", 99, "Asha Tiffins"], ["Thatte Idli", 94, "Cafe Amudham"]],
    lunch: [["Curd Rice", 89, "Asha Tiffins"], ["Dal Aloo Chokha Signature Rice Thali", 162, "Thali Culture"], ["Paneer Roll", 99, "Chakh Le India"], ["Veg Fried Rice", 150, "Ramdev Sagar"]],
    snack: [["Single Egg Roll", 69, "Chakh Le India"], ["Plain Maggi", 99, "Mithila Bhojanalaya"]],
    dinner: [["Chicken Ipl Biryani", 239, "Mani's Dum Biryani"], ["Double Egg Roll", 109, "Kolkata Roll Center"], ["Curd Rice", 109, "TMC - The Mysore Cafe"], ["Veg Thali", 180, "Rekha Restaurant"]],
  };
  const fees = { "Asha Tiffins": 20, "Cafe Amudham": 30, "Thali Culture": 30, "Chakh Le India": 30, "Ramdev Sagar": 30, "Mithila Bhojanalaya": 30, "Mani's Dum Biryani": 30, "Kolkata Roll Center": 30, "TMC - The Mysore Cafe": 20, "Rekha Restaurant": 20 };
  const txns = [
    { id: uid(), day: 1, type: "topup", total: 6000, from: "Amma", note: "Monthly food money" },
    { id: uid(), day: 13, type: "topup", total: 1500, from: "Amma", note: "Top-up" },
  ];
  for (let d = 1; d <= 19; d++) {
    const r0 = rnd();
    const slots = r0 < 0.6 ? ["dinner"] : r0 < 0.85 ? ["lunch", "dinner"] : ["breakfast", "dinner"];
    if (rnd() < 0.12) slots.push("snack");
    for (const sl of slots) {
      const list = picks[sl];
      const [name, price, rest] = list[Math.floor(rnd() * list.length)];
      const total = price + fees[rest] + PLATFORM_FEE;
      txns.push({ id: uid(), day: d, type: "order", slot: sl, restaurant: rest, items: [{ name, price, qty: 1 }], total });
    }
  }
  // A couple of "weekend splurges" that blow the daily cap.
  txns.push({ id: uid(), day: 7, type: "order", slot: "dinner", restaurant: "Thalairaj Biryani", items: [{ name: "Pepper Chicken Boneless Biryani (650 g)", price: 299, qty: 2 }], total: 299 * 2 + 20 + PLATFORM_FEE });
  txns.push({ id: uid(), day: 14, type: "order", slot: "dinner", restaurant: "Mani's Dum Biryani", items: [{ name: "Chicken Masaledar Biryani", price: 249, qty: 2 }], total: 249 * 2 + 30 + PLATFORM_FEE });

  return {
    setup: false,
    name: "Dhruva",
    budget: 9000,
    mealsPerDay: 2,
    vegOnly: false,
    shareLevel: "totals", // totals | categories | full
    day: 20,
    txns,
    coinsSpent: 0,
    coupon: null, // { kind: 'freedel' | 'off40' }
    cart: [],
    parent: { name: "Amma", dailyLimit: 500, autoTopup: false, autoAmount: 1000 },
    requests: [],
    role: "student",
    loggedIn: false,
    tab: "home",
    ptab: "pdash",
  };
}

let S = load();
function load() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) return JSON.parse(raw);
  } catch (e) { /* ignore */ }
  return seedState();
}
function save() { try { localStorage.setItem(STORE_KEY, JSON.stringify(S)); } catch (e) { /* storage unavailable */ } }

/* ---------- budget maths ---------- */
const orders = () => S.txns.filter((t) => t.type === "order");
const spentOn = (d) => orders().filter((t) => t.day === d).reduce((a, t) => a + t.total, 0);
const spentBefore = (d) => orders().filter((t) => t.day < d).reduce((a, t) => a + t.total, 0);
const spentMonth = () => orders().reduce((a, t) => a + t.total, 0);
const walletBalance = () => S.txns.reduce((a, t) => a + (t.type === "topup" ? t.total : -t.total), 0);

// The cap for a given day: what is left of the budget at the start of that day, spread over the days left.
function capFor(d) {
  const left = S.budget - spentBefore(d);
  return Math.max(0, left / (DAYS_IN_MONTH - d + 1));
}
function today() {
  const cap = capFor(S.day);
  const spent = spentOn(S.day);
  const ordersToday = orders().filter((t) => t.day === S.day);
  const slotsDone = new Set(ordersToday.map((t) => t.slot));
  const planSlots = PLAN_SLOTS[S.mealsPerDay];
  const slotsLeft = planSlots.filter((s) => !slotsDone.has(s));
  const remaining = cap - spent;
  const mealCap = slotsLeft.length ? Math.max(0, remaining / slotsLeft.length) : Math.max(0, remaining);
  return { cap, spent, remaining, mealCap, slotsLeft, planSlots };
}
function pace() {
  const spent = spentMonth();
  const ideal = (S.budget * (S.day - 1)) / DAYS_IN_MONTH;
  const avg = S.day > 1 ? spentBefore(S.day) / (S.day - 1) : 0;
  const projected = spentBefore(S.day) + avg * (DAYS_IN_MONTH - S.day + 1);
  return { spent, ideal, avg, projected, left: S.budget - spent };
}
// Days (before today) that closed at or under their own cap.
function dayResults() {
  const res = [];
  for (let d = 1; d < S.day; d++) res.push({ day: d, spent: spentOn(d), cap: capFor(d), ok: spentOn(d) <= capFor(d) + 0.5 });
  return res;
}
function coinStats() {
  const res = dayResults();
  let earned = 0, run = 0, best = 0;
  for (const r of res) {
    if (r.ok) { run++; earned += COINS_PER_DAY; if (run % 7 === 0) earned += STREAK_BONUS; }
    else run = 0;
    best = Math.max(best, run);
  }
  return { earned, balance: earned - S.coinsSpent, streak: run, best, okDays: res.filter((r) => r.ok).length };
}

/* ---------- toast / sheet ---------- */
let toastT;
function toast(msg) {
  const t = $("#toast");
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(toastT);
  toastT = setTimeout(() => t.classList.remove("show"), 2600);
}
function openSheet(html) {
  $("#sheet").innerHTML = `<div class="grab"></div>` + html;
  $("#sheet").classList.add("show");
  $("#backdrop").classList.add("show");
}
function closeSheet() {
  placeOpen = null;
  $("#sheet").classList.remove("show");
  $("#backdrop").classList.remove("show");
}

/* ---------- render root ---------- */
const NAV = {
  student: [["home", "⌂", "Home"], ["meals", "🍽", "Meals"], ["places", "🏪", "Restaurants"], ["tracker", "📈", "Tracker"], ["rewards", "★", "Rewards"], ["me", "👛", "Wallet & settings"], ["about", "ℹ", "About the idea"]],
  parent: [["pdash", "⌂", "Dashboard"], ["about", "ℹ", "About the idea"]],
};
const curTab = () => (S.role === "parent" ? S.ptab : S.tab);
function renderChrome() {
  const isP = S.role === "parent";
  const nm = isP ? S.parent.name : S.name;
  $("#account").innerHTML = `<div class="avatar ${isP ? "parent" : ""}">${esc(nm.slice(0, 1).toUpperCase())}</div>
    <div class="grow"><div class="nm">${esc(nm)}</div><div class="rl">${isP ? `Parent · funds ${esc(S.name)}'s wallet` : "Student · Hostel Block C"}</div></div>
    <button class="linkbtn" data-action="logout">Log out</button>`;
  $("#nav").innerHTML = NAV[S.role].map(([k, i, l]) => `<button data-tab="${k}" class="${curTab() === k ? "active" : ""}"><span class="ti">${i}</span>${l}</button>`).join("");
}
function syncTheme() {
  const dark = document.documentElement.getAttribute("data-theme") === "dark";
  document.querySelectorAll('[data-action="theme"]').forEach((b) => { b.textContent = dark ? "☀" : "☾"; b.title = dark ? "Switch to light" : "Switch to dark"; });
}
function render() {
  const screen0 = $("#screen");
  document.body.classList.toggle("login", !S.loggedIn);
  if (!S.loggedIn) { screen0.innerHTML = renderLogin(); syncTheme(); animateView(); return; }
  renderChrome();
  document.body.classList.toggle("parent", S.role === "parent");
  document.body.classList.toggle("onboarding", S.role === "student" && !S.setup);
  document.querySelectorAll(".role").forEach((b) => b.classList.toggle("active", b.dataset.role === S.role));
  document.querySelectorAll("#tabbar button, #nav button").forEach((b) => b.classList.toggle("active", b.dataset.tab === S.tab));
  $("#demoDay").textContent = `Simulated date: ${S.day} ${MONTH_LABEL} · day ${S.day} of ${DAYS_IN_MONTH}`;
  const screen = $("#screen");
  if (S.role === "parent") screen.innerHTML = S.ptab === "about" ? renderAbout() : renderParent();
  else if (!S.setup) screen.innerHTML = renderOnboarding();
  else {
    const view = ({ home: renderHome, meals: renderMeals, places: renderPlaces, tracker: renderTracker, rewards: renderRewards, me: renderMe, about: renderAbout })[S.tab] || renderHome;
    screen.innerHTML = view();
    if (S.tab === "meals") { loadMeals(); initAI(); initLive(); }
    if (S.tab === "home") loadHomeSuggestions();
    if (S.tab === "places") loadPlaces();
  }
  syncTheme();
  animateView();
}

/* ---------- login ---------- */
// Simulated phone + OTP login. No account, SMS or server is involved.
const DEMO_PHONE = { student: "90000 12345", parent: "90000 67890" };
const DEMO_OTP = "1234";
let loginUI = { role: "student", step: "phone", phone: DEMO_PHONE.student, err: "" };
function renderLogin() {
  const L = loginUI;
  const isP = L.role === "parent";
  return `
  <div class="login-wrap">
    <section class="login-art">
      <span class="orb"></span><span class="orb b"></span>
      <div class="brand" style="padding:0;position:relative">
        <div class="brand-mark">BB</div>
        <div><div class="brand-name">Budget Bites</div><div class="brand-sub">Student food budget, on Swiggy</div></div>
      </div>
      <div style="position:relative">
        <h1>Eat well all month, not just till the 20th.</h1>
        <p>Students plan Swiggy meals inside a monthly budget. Parents top up a food wallet and see that it's on track, without seeing every order.</p>
      </div>
      <div class="login-plates" style="position:relative">
        ${SURVEY.slice(0, 3).map((x) => `<div><b>${x.v}</b><span>${x.t}</span></div>`).join("")}
      </div>
    </section>
    <section class="login-side">
      <div class="login-top"><button class="theme-btn" data-action="theme" aria-label="Switch light or dark theme">☾</button></div>
      <div class="login-card">
        <h2>Log in</h2>
        <div class="muted">Who's using Budget Bites?</div>
        <div class="who" role="radiogroup" aria-label="Account type">
          <button role="radio" aria-checked="${!isP}" class="${!isP ? "on" : ""}" data-login-role="student"><span class="wi">🎓</span><div><b>Student</b><span>Plan meals, track spend</span></div></button>
          <button role="radio" aria-checked="${isP}" class="parent ${isP ? "on" : ""}" data-login-role="parent"><span class="wi">👪</span><div><b>Parent</b><span>Top up, set limits</span></div></button>
        </div>
        ${L.step === "phone" ? `
          <div class="field" style="margin-bottom:8px">
            <label for="login-phone">Mobile number</label>
            <div class="phone-in"><input class="input cc" value="+91" readonly aria-label="Country code"><input class="input" id="login-phone" inputmode="numeric" autocomplete="tel-national" value="${esc(L.phone)}"></div>
            <div class="err">${esc(L.err)}</div>
          </div>
          <button class="btn block ${isP ? "blue" : ""}" data-action="send-otp">Send OTP</button>
        ` : `
          <div class="field" style="margin-bottom:4px">
            <label>Enter the 4-digit code sent to +91 ${esc(L.phone)}</label>
            <div class="otp">${[0, 1, 2, 3].map((i) => `<input id="otp${i}" inputmode="numeric" maxlength="1" autocomplete="one-time-code" aria-label="Digit ${i + 1}">`).join("")}</div>
            <div class="err">${esc(L.err)}</div>
          </div>
          <div class="demo-hint"><span>Demo code: <b>${DEMO_OTP}</b></span><button class="btn ghost sm" data-action="fill-otp">Fill it in</button></div>
          <button class="btn block ${isP ? "blue" : ""}" data-action="verify-otp">Verify & log in</button>
          <button class="linkbtn" style="margin-top:8px" data-action="change-number">← Change number</button>
        `}
        <div class="or">or jump straight in</div>
        <div class="quick">
          <button class="btn ghost" data-action="quick-login" data-as="student">🎓 Demo student</button>
          <button class="btn ghost" data-action="quick-login" data-as="parent">👪 Demo parent</button>
        </div>
        <p class="small muted" style="margin-top:18px;line-height:1.5">Prototype: no real accounts, SMS or payments. Any number works; the code is always ${DEMO_OTP}.</p>
      </div>
    </section>
  </div>`;
}
function logIn(role) {
  S.role = role;
  S.loggedIn = true;
  if (role === "student") S.tab = S.setup ? "home" : S.tab;
  else S.ptab = "pdash";
  loginUI = { role, step: "phone", phone: DEMO_PHONE[role], err: "" };
  save(); closeSheet(); render(); window.scrollTo(0, 0);
  toast(role === "parent" ? `Welcome, ${S.parent.name}` : `Welcome back, ${S.name}`);
}

/* ---------- onboarding ---------- */
function renderOnboarding() {
  const daily = S.budget / DAYS_IN_MONTH;
  return `
  <div class="onboard">
    <div class="emoji">🍱</div>
    <h2>Set your monthly food budget</h2>
    <p class="muted" style="margin:0 0 20px;line-height:1.5">We'll split it into a daily cap and only show Swiggy meals that fit.</p>
    <div class="field">
      <label for="ob-name">Your name</label>
      <input class="input" id="ob-name" value="${esc(S.name)}">
    </div>
    <div class="field">
      <label for="ob-budget">Monthly budget for outside food</label>
      <div class="money"><span>₹</span><input class="input" id="ob-budget" type="number" min="500" step="100" value="${S.budget}"></div>
      <input type="range" id="ob-range" min="1000" max="12000" step="250" value="${S.budget}" style="margin-top:10px">
      <div class="split" id="ob-split">${splitHTML(daily)}</div>
    </div>
    <div class="field">
      <label>Meals you order from Swiggy per day</label>
      <div class="seg" id="ob-meals">${[1, 2, 3, 4].map((n) => `<button data-n="${n}" class="${S.mealsPerDay === n ? "on" : ""}">${n}</button>`).join("")}</div>
      <div class="hint">Hostel mess covering some meals? Pick only the ones you order.</div>
    </div>
    <div class="setting">
      <div class="grow"><div class="t">Veg only</div><div class="d">Only suggest vegetarian dishes</div></div>
      <label class="switch"><input type="checkbox" id="ob-veg" ${S.vegOnly ? "checked" : ""}><i></i></label>
    </div>
    <button class="btn block" style="margin-top:18px" data-action="finish-setup">Start planning</button>
  </div>`;
}
function splitHTML(daily) {
  return `<div><b>${inr(daily)}</b><span>per day</span></div>
          <div><b>${inr(daily * 7)}</b><span>per week</span></div>
          <div><b>${inr(daily / S.mealsPerDay)}</b><span>per meal</span></div>`;
}

/* ---------- home ---------- */
function renderHome() {
  const t = today(), p = pace(), c = coinStats();
  const pct = clamp((p.spent / S.budget) * 100, 0, 100);
  const pacePct = clamp(((S.day - 0.5) / DAYS_IN_MONTH) * 100, 0, 100);
  const daysLeft = DAYS_IN_MONTH - S.day + 1;
  const wallet = walletBalance();
  const alerts = [];
  if (t.remaining < 0) alerts.push(["red", "⚠️", `You're <b>${inr(-t.remaining)} over</b> today's cap. Tomorrow's cap drops to <b>${inr(Math.max(0, (S.budget - p.spent) / Math.max(1, daysLeft - 1)))}</b>.`]);
  else if (p.projected > S.budget) alerts.push(["amber", "📉", `At your current pace you'll spend <b>${inr(p.projected)}</b> this month, <b>${inr(p.projected - S.budget)}</b> over budget. Stick to today's cap to fix it.`]);
  else alerts.push(["green", "✅", `On track. At this pace you'll finish the month about <b>${inr(Math.max(0, S.budget - p.projected))}</b> under budget.`]);
  if (wallet < t.cap * 3) alerts.push(["amber", "👛", `Wallet balance is low (${inr(wallet)}). <a href="#" data-action="request-topup">Ask ${esc(S.parent.name)} for a top-up</a>.`]);
  const pend = S.requests.filter((r) => r.status === "pending");

  return `
  <div class="hdr"><div><div class="sub">Hi ${esc(S.name)} 👋</div><h2>${S.day} ${MONTH_LABEL}</h2></div><span class="pill">🔥 ${c.streak}-day streak</span></div>
  <div class="grid2"><div class="stack-col">
  <div class="hero">
    <div class="lbl">Left to spend today</div>
    <div class="big" data-count="${Math.round(Math.max(0, t.remaining))}" data-fmt="inr">${inr(Math.max(0, t.remaining))}</div>
    <div class="lbl">of today's ${inr(t.cap)} cap · ${t.slotsLeft.length ? `${t.slotsLeft.length} meal${t.slotsLeft.length > 1 ? "s" : ""} to go, about ${inr(t.mealCap)} each` : "all planned meals done"}</div>
  </div>
  ${alerts.map(([k, i, m]) => `<div class="alert ${k}"><span class="ai">${i}</span><div>${m}</div></div>`).join("")}
  <button class="btn block" data-goto="meals">Find meals under ${inr(t.mealCap || t.remaining)} →</button>
  </div><div class="stack-col">
  <div class="card">
    <div class="row between"><h3 style="margin:0">${MONTH_LABEL} budget</h3><span class="small muted">${daysLeft} days left</span></div>
    <div class="row between" style="margin:10px 0 8px"><span><b style="font-size:20px">${inr(p.spent)}</b> <span class="muted small">spent of ${inr(S.budget)}</span></span></div>
    <div class="bar ${p.spent > p.ideal * 1.05 ? "red" : "green"}"><i style="width:${pct}%"></i><span class="pace" style="left:${pacePct}%" title="Where you should be today"></span></div>
    <div class="row between small muted" style="margin-top:6px"><span>${inr(Math.max(0, p.left))} left</span><span>| = where you should be today</span></div>
  </div>
  <div class="tiles">
    <button class="tile tap" data-goto="me"><div class="k">FOOD WALLET</div><div class="v">${inr(wallet)}</div><div class="s">Topped up by ${esc(S.parent.name)}</div></button>
    <button class="tile tap" data-goto="rewards"><div class="k">BITE COINS</div><div class="v">🪙 ${c.balance}</div><div class="s">${c.okDays} days under cap</div></button>
  </div>
  ${pend.length ? `<div class="alert amber"><span class="ai">⏳</span><div>Top-up request of <b>${inr(pend[0].amount)}</b> sent to ${esc(S.parent.name)}. Waiting for approval.</div></div>` : ""}
  </div></div>
  <div class="row between" style="margin:28px 0 12px"><h3 style="margin:0;font-size:18px">Fits your next meal</h3><button class="btn ghost sm" data-goto="meals">See all →</button></div>
  <div id="results"><div class="loading"><div class="spinner"></div>Asking Swiggy…</div></div>
  ${cartBar()}`;
}
async function loadHomeSuggestions() {
  const t = today();
  const slot = defaultSlot();
  mealUI.slot = mealUI.slot || slot;
  const items = await SwiggyMCP.search_menu({ maxPrice: Math.max(0, t.mealCap), vegOnly: S.vegOnly, slot });
  const box = $("#results");
  if (!box || S.tab !== "home" || S.role !== "student") return;
  items.sort((a, b) => score(b) - score(a));
  box.innerHTML = items.length ? items.slice(0, 6).map((m) => itemHTML(m)).join("")
    : `<div class="alert amber"><span class="ai">🤏</span><div>Nothing on Swiggy fits ${inr(t.mealCap)} right now. Check the Meals tab for “Rest of day” options.</div></div>`;
  animateCards(box, "home|" + S.day + "|" + slot);
}

/* ---------- meals ---------- */
let mealUI = { slot: null, query: "", strict: true, plan: false };
function defaultSlot() {
  const t = today();
  const h = new Date().getHours();
  const byClock = h < 11 ? "breakfast" : h < 16 ? "lunch" : h < 19 ? "snack" : "dinner";
  if (t.slotsLeft.includes(byClock) || !t.slotsLeft.length) return byClock;
  return t.slotsLeft[0];
}
function renderMeals() {
  if (!mealUI.slot) mealUI.slot = defaultSlot();
  const t = today();
  const cap = Math.max(0, mealUI.strict ? t.mealCap : t.remaining);
  return `
  <div class="hdr"><div><div class="sub">Delivering to Hostel Block C</div><h2>Meals in budget</h2></div></div>
  <div class="meals-tools">
  <div class="search"><span>🔍</span><input id="q" placeholder="Search dosa, biryani, rolls…" value="${esc(mealUI.query)}"></div>
  <div class="capbox">
    <div><div class="small muted">Showing meals up to</div><b>${inr(cap)}</b> <span class="small muted">incl. delivery</span></div>
    <div class="seg" style="width:170px"><button class="${mealUI.strict ? "on" : ""}" data-strict="1">Per meal</button><button class="${!mealUI.strict ? "on" : ""}" data-strict="0">Rest of day</button></div>
  </div>
  </div>
  <div class="meals-top">
  <div class="chips" style="margin:0">${SLOTS.map((s) => `<button class="chip ${mealUI.slot === s ? "on" : ""}" data-slot="${s}">${SLOT_EMOJI[s]} ${SLOT_LABEL[s]}</button>`).join("")}</div>
  <button class="btn ghost" data-action="plan-day">✨ Plan the rest of my day in ${inr(Math.max(0, t.remaining))}</button>
  </div>
  <div id="planBox" style="margin-top:12px;max-width:620px"></div>
  ${aiCardHTML()}
  <div id="liveBar"></div>
  <div id="results"><div class="loading"><div class="spinner"></div>Asking Swiggy for meals under ${inr(cap)}…</div></div>
  <div class="mcp-tag">${SwiggyMCP.dishCount} real dishes from ${SwiggyMCP.restaurantCount} Swiggy restaurants near the hostel, fetched with Swiggy MCP on 20 Dec 2026 · photos load from Swiggy · delivery fees are estimates · ordering is simulated</div>
  ${cartBar()}`;
}
function cartBar() {
  if (!S.cart.length) return "";
  const n = S.cart.reduce((a, c) => a + c.qty, 0);
  return `<button class="cartbar" data-action="open-cart"><span>${n} item${n > 1 ? "s" : ""} · ${inr(cartTotals().total)}</span><span>View cart →</span></button>`;
}
let mealReq = 0;
async function loadMeals() {
  const req = ++mealReq;
  const t = today();
  const cap = Math.max(0, mealUI.strict ? t.mealCap : t.remaining);
  const useLive = liveUI.on && mealUI.query.trim().length >= 3;
  let items, liveErr = "";
  if (useLive) {
    $("#results").innerHTML = `<div class="loading"><div class="spinner"></div>Searching Swiggy live for “${esc(mealUI.query)}”…</div>`;
    try {
      const all = await SwiggyMCP.live_search({ query: mealUI.query.trim(), vegOnly: S.vegOnly });
      items = all.filter((m) => m.price + m.restaurant.fee <= cap);
      if (!items.length && all.length) items = null, liveErr = `Swiggy found ${all.length} result${all.length > 1 ? "s" : ""}, but none fit ${inr(cap)} with delivery.`;
    } catch (err) {
      liveErr = `Live search failed (${esc(err.code || err.message || "error")}). Showing the saved snapshot instead.`;
    }
  }
  if (!items) items = await SwiggyMCP.search_menu({ query: mealUI.query, maxPrice: cap, vegOnly: S.vegOnly, slot: mealUI.slot });
  if (req !== mealReq || S.tab !== "meals" || S.role !== "student") return;
  const box = $("#results");
  if (!box) return;
  const note = liveErr ? `<div class="alert amber"><span class="ai">📡</span><div>${liveErr}</div></div>` : useLive ? `<div class="alert green"><span class="ai">📡</span><div>Live from Swiggy with your account, filtered to ${inr(cap)} incl. estimated delivery.</div></div>` : "";
  items.sort((a, b) => (b.restaurant.rating * 40 - (b.price + b.restaurant.fee)) - (a.restaurant.rating * 40 - (a.price + a.restaurant.fee)));
  if (!items.length) {
    const over = await SwiggyMCP.search_menu({ query: mealUI.query, vegOnly: S.vegOnly, slot: mealUI.slot });
    over.sort((a, b) => a.price + a.restaurant.fee - (b.price + b.restaurant.fee));
    box.innerHTML = note + `<div class="alert amber"><span class="ai">🤏</span><div>Nothing fits ${inr(cap)} right now. The cheapest option is <b>${esc(over[0]?.name || "n/a")}</b> at ${inr((over[0]?.price || 0) + (over[0]?.restaurant.fee || 0))}. Try “Rest of day” or another meal slot.</div></div>`
      + over.slice(0, 3).map((m) => itemHTML(m, true)).join("");
    animateCards(box, "meals|" + mealUI.slot + "|" + mealUI.query + "|" + mealUI.strict + "|" + useLive);
    return;
  }
  box.innerHTML = note + items.map((m) => itemHTML(m)).join("");
  animateCards(box, "meals|" + mealUI.slot + "|" + mealUI.query + "|" + mealUI.strict + "|" + useLive);
}
const THUMB_BG = ["#fff1e6", "#e9f7ef", "#eef3ff", "#fdf0f6", "#fff8dc", "#eefafa"];
const DISH_EMOJI = (n) => /burger/i.test(n) ? "🍔" : /momo/i.test(n) ? "🥟" : /samosa|bhature|chaat/i.test(n) ? "🥟" : /shawarma|wrap/i.test(n) ? "🌯" : /coffee|shake/i.test(n) ? "🥤" : /poha|upma|khara bath/i.test(n) ? "🍚" : DISH_EMOJI0(n);
const DISH_EMOJI0 = (n) => /biryani/i.test(n) ? "🍚" : /dosa|idli|pongal|vada/i.test(n) ? "🥘" : /roll/i.test(n) ? "🌯" : /thali|dal|rajma|curry/i.test(n) ? "🍛" : /pizza/i.test(n) ? "🍕" : /maggi|noodle/i.test(n) ? "🍜" : /sandwich|omelette|paratha/i.test(n) ? "🥪" : /coffee|smoothie|chai/i.test(n) ? "🥤" : /bowl|rice/i.test(n) ? "🥗" : "🍽";
// Photos come straight from Swiggy's image CDN (linked, not copied): the dish's own photo when
// Swiggy has one, otherwise the restaurant's. If it can't load, for example where a page's
// content policy blocks outside images, the emoji underneath shows.
const safeImg = (u) => (/^https:\/\/media-assets\.swiggy\.com\//.test(u || "") ? encodeURI(u) : "");
function thumbHTML(r, dishName, cls = "thumb", dishImg = "") {
  const bg = THUMB_BG[parseInt(String(r.id).slice(-3)) % THUMB_BG.length];
  const src = safeImg(dishImg) || safeImg(r.img);
  const alt = dishName ? `Photo of ${dishName}` : `${r.name}`;
  return `<div class="${cls}${safeImg(dishImg) ? " dishpic" : ""}" style="background:${bg}"><span class="emo">${dishName ? DISH_EMOJI(dishName) : PLACE_EMOJI(r.cuisine)}</span>${src ? `<img class="rimg" src="${esc(src)}" alt="${esc(alt)}" loading="lazy" decoding="async" referrerpolicy="no-referrer">` : ""}</div>`;
}
const PLACE_EMOJI = (c) => /biryani/i.test(c) ? "🍚" : /south indian/i.test(c) ? "🥘" : /pizza/i.test(c) ? "🍕" : /burger|american/i.test(c) ? "🍔" : /chinese|momo|asian/i.test(c) ? "🥡" : /roll|wrap|shawarma|arabian/i.test(c) ? "🌯" : /dessert|bakery|ice cream|cake/i.test(c) ? "🍰" : /juice|beverage|tea|coffee/i.test(c) ? "🥤" : /thali|home food|north indian/i.test(c) ? "🍛" : "🍽";
document.addEventListener("error", (e) => {
  if (e.target.classList?.contains("rimg")) e.target.remove();
}, true);
document.addEventListener("load", (e) => {
  if (e.target.classList?.contains("rimg")) e.target.classList.add("ok");
}, true);

function itemHTML(m, over = false) {
  const inCart = S.cart.find((c) => c.id === m.id);
  const r = m.restaurant;
  return `<div class="item${m.live ? " live" : ""}">
    ${thumbHTML(r, m.name, "thumb", m.img)}
    <div class="grow">
      <div class="nm"><span class="veg ${m.veg ? "" : "nv"}"></span>${esc(m.name)}</div>
      <div class="rs"><a href="#" class="rlink" data-place="${esc(r.id)}">${esc(r.name)}</a> · ★ ${r.rating}${r.eta ? ` · ${r.eta} min · ${r.km} km` : ""}${m.live ? ` · <span class="live-dot">live</span>` : ""}</div>
      <div class="row between">
        <div><span class="price">${inr(m.price)}</span> <span class="small muted">+ ~${inr(m.restaurant.fee)} delivery</span>
          ${m.tag ? `<div><span class="pill ${m.tag === "Top rated" ? "green" : ""}" style="margin-top:4px">${m.tag}</span></div>` : ""}
          ${over ? `<div><span class="pill red" style="margin-top:4px">Over your cap</span></div>` : ""}
        </div>
        ${inCart ? `<div class="qty"><button data-dec="${m.id}">−</button><span>${inCart.qty}</span><button data-inc="${m.id}">+</button></div>`
                 : `<button class="add" data-add="${m.id}" data-r="${m.r}">ADD</button>`}
      </div>
    </div>
  </div>`;
}

// Best combination of one dish per remaining slot that fits the rest of today's cap.
async function planDay() {
  const t = today();
  const box = $("#planBox");
  if (!t.slotsLeft.length) { box.innerHTML = `<div class="alert green"><span class="ai">🎉</span><div>You've already ordered all ${S.mealsPerDay} planned meals today.</div></div>`; return; }
  box.innerHTML = `<div class="loading"><div class="spinner"></div>Building a plan with Swiggy MCP…</div>`;
  const lists = await Promise.all(t.slotsLeft.map((sl) => SwiggyMCP.search_menu({ slot: sl, vegOnly: S.vegOnly, maxPrice: Math.max(0, t.remaining) })));
  const tops = lists.map((l) => l.sort((a, b) => score(b) - score(a)).slice(0, 7));
  let best = null;
  const walk = (i, picked, cost) => {
    if (cost > t.remaining) return;
    if (i === tops.length) {
      const sc = picked.reduce((a, m) => a + score(m), 0);
      const ids = new Set(picked.map((m) => m.id));
      if (ids.size === picked.length && (!best || sc > best.sc)) best = { sc, picked: picked.slice(), cost };
      return;
    }
    for (const m of tops[i]) walk(i + 1, [...picked, m], cost + m.price + m.restaurant.fee + PLATFORM_FEE);
  };
  walk(0, [], 0);
  if (!best) { box.innerHTML = `<div class="alert red"><span class="ai">😬</span><div>Your remaining ${inr(t.remaining)} can't cover ${t.slotsLeft.length} delivered meals today. Try one cheap snack or the mess, and tomorrow's cap will recover.</div></div>`; return; }
  box.innerHTML = `<div class="card plan">
    <div class="row between"><h3 style="margin:0">✨ Your plan for today</h3><span class="pill green">${inr(t.remaining - best.cost)} spare</span></div>
    <div style="margin-top:8px">${best.picked.map((m, i) => `<div class="plan-line"><div><div class="slot-lbl">${SLOT_LABEL[t.slotsLeft[i]]}</div>${esc(m.name)} <span class="muted small">· ${esc(m.restaurant.name)}</span></div><b>${inr(m.price + m.restaurant.fee + PLATFORM_FEE)}</b></div>`).join("")}</div>
    <div class="row" style="margin-top:10px;gap:8px">
      <button class="btn sm grow" data-action="order-plan-first" data-id="${best.picked[0].id}" data-slot="${t.slotsLeft[0]}">Order ${SLOT_LABEL[t.slotsLeft[0]].toLowerCase()} now</button>
      <button class="btn ghost sm" data-action="close-plan">Dismiss</button>
    </div>
  </div>`;
}
const score = (m) => m.restaurant.rating * 30 - (m.price + m.restaurant.fee) / 6 - m.restaurant.eta / 4;

/* ---------- cart & checkout ---------- */
const MENU_CACHE = {};
async function itemById(id) { return MENU_CACHE[id] || (MENU_CACHE[id] = await SwiggyMCP.get_item(id)); }
function cartTotals() {
  let items = 0, fee = 0;
  const rests = new Set();
  for (const c of S.cart) {
    const m = MENU_CACHE[c.id];
    if (!m) continue;
    items += m.price * c.qty;
    if (!rests.has(m.r)) { rests.add(m.r); fee += m.restaurant.fee; }
  }
  let discount = 0;
  if (S.coupon?.kind === "freedel") discount = fee;
  if (S.coupon?.kind === "off40") discount = Math.min(40, items);
  const total = Math.max(0, items + fee + (S.cart.length ? PLATFORM_FEE : 0) - discount);
  return { items, fee, discount, total, rests: [...rests] };
}
async function addToCart(id) {
  const m = await itemById(id);
  if (S.cart.length && MENU_CACHE[S.cart[0].id]?.r !== m.r) {
    toast(`Started a new cart from ${m.restaurant.name}`);
    S.cart = [];
  }
  S.cart.push({ id, qty: 1, slot: mealUI.slot });
  save();
}
function changeQty(id, d) {
  const c = S.cart.find((x) => x.id === id);
  if (!c) return;
  c.qty += d;
  if (c.qty <= 0) S.cart = S.cart.filter((x) => x !== c);
  save();
}
function openCart() {
  const t = today();
  const tot = cartTotals();
  const over = tot.total - Math.max(0, t.remaining);
  const lines = S.cart.map((c) => { const m = MENU_CACHE[c.id]; return `<div class="row between"><span><span class="veg ${m.veg ? "" : "nv"}"></span>${esc(m.name)} × ${c.qty}</span><span>${inr(m.price * c.qty)}</span></div>`; }).join("");
  const rest = MENU_CACHE[S.cart[0].id].restaurant;
  openSheet(`
    <h3>${esc(rest.name)}</h3>
    <div class="small muted">${rest.eta} min · Hostel Block C, Room 214</div>
    <div class="bill">
      ${lines}
      <div class="row between muted"><span>Delivery fee (estimate)</span><span>${inr(tot.fee)}</span></div>
      <div class="row between muted"><span>Platform fee</span><span>${inr(PLATFORM_FEE)}</span></div>
      ${tot.discount ? `<div class="row between" style="color:var(--green)"><span>${S.coupon.kind === "freedel" ? "Free delivery reward" : "₹40 off reward"}</span><span>−${inr(tot.discount)}</span></div>` : ""}
      <div class="row between tot"><span>To pay</span><span>${inr(tot.total)}</span></div>
    </div>
    ${over > 0
      ? `<div class="alert red"><span class="ai">⚠️</span><div>This order is <b>${inr(over)} over</b> what's left for today (${inr(Math.max(0, t.remaining))}).</div></div>`
      : `<div class="alert green"><span class="ai">👍</span><div>Fits today's budget. You'll still have <b>${inr(t.remaining - tot.total)}</b> left today.</div></div>`}
    <div class="row between small" style="margin:4px 0 14px"><span>Pay from <b>Food Wallet</b></span><span>Balance ${inr(walletBalance())}</span></div>
    <button class="btn block ${over > 0 ? "" : "green"}" data-action="checkout">Pay ${inr(tot.total)} & place order</button>
    <button class="btn ghost block" style="margin-top:8px" data-action="close-sheet">Keep browsing</button>`);
}
async function checkout(force = false) {
  const t = today();
  const tot = cartTotals();
  const wallet = walletBalance();
  // The parent-set daily limit comes first: it is a hard stop.
  if (t.spent + tot.total > S.parent.dailyLimit) {
    return openSheet(blockedHTML("🛑", "Over your daily wallet limit", `This order would take today's spend to ${inr(t.spent + tot.total)}. The daily limit agreed with ${esc(S.parent.name)} is ${inr(S.parent.dailyLimit)}.`, true));
  }
  if (tot.total > wallet) {
    return openSheet(blockedHTML("👛", "Not enough in your food wallet", `You need ${inr(tot.total)} but have ${inr(wallet)}.`, true));
  }
  // Soft warning: the student can still go ahead.
  if (!force && tot.total > t.remaining) return showOverspend(tot, t);
  await placeOrder(tot);
}
function blockedHTML(icon, title, msg, canRequest = false) {
  return `<div style="text-align:center;padding:10px 0"><div style="font-size:42px">${icon}</div><h3>${title}</h3><p class="muted" style="line-height:1.5">${msg}</p></div>
    ${canRequest ? `<button class="btn block" data-action="request-topup">Ask ${esc(S.parent.name)} for a top-up</button>` : ""}
    <button class="btn ghost block" style="margin-top:8px" data-action="close-sheet">Back</button>`;
}
async function showOverspend(tot, t) {
  const daysAfter = DAYS_IN_MONTH - S.day;
  const leftNow = S.budget - spentMonth();
  const capNow = daysAfter > 0 ? (leftNow - Math.max(0, t.remaining)) / daysAfter : 0;
  const capAfter = daysAfter > 0 ? (leftNow - tot.total) / daysAfter : 0;
  // Suggest a cheaper swap for the same meal slot.
  const slot = S.cart[0]?.slot || mealUI.slot;
  const alts = await SwiggyMCP.search_menu({ slot, vegOnly: S.vegOnly, maxPrice: Math.max(0, t.remaining - PLATFORM_FEE) });
  alts.sort((a, b) => score(b) - score(a));
  const alt = alts.find((a) => !S.cart.some((c) => c.id === a.id));
  openSheet(`
    <div style="text-align:center"><div style="font-size:40px">🫣</div><h3>Heads up: this goes over today's cap</h3>
    <p class="muted small" style="margin:6px 0 0">${inr(tot.total)} order · ${inr(Math.max(0, t.remaining))} left today</p></div>
    <div class="impact">
      <div><span>Daily cap for the rest of ${MONTH_LABEL}</span><b>${inr(Math.max(0, capNow))}</b><span>if you stay on plan</span></div>
      <div style="font-size:20px">→</div>
      <div><span>Daily cap for the rest of ${MONTH_LABEL}</span><b style="color:var(--red)">${inr(Math.max(0, capAfter))}</b><span>if you order this</span></div>
    </div>
    <p class="small muted" style="margin:0 0 12px">You'll also miss today's 🪙 ${COINS_PER_DAY} Bite Coins and reset your 🔥 ${coinStats().streak}-day streak.</p>
    ${alt ? `<div class="card" style="border:1.5px solid var(--green);box-shadow:none">
        <div class="small muted">Cheaper swap that fits</div>
        <div class="row between" style="margin-top:4px"><div><b>${esc(alt.name)}</b><div class="small muted">${esc(alt.restaurant.name)} · ★ ${alt.restaurant.rating}</div></div><b>${inr(alt.price + alt.restaurant.fee + PLATFORM_FEE)}</b></div>
        <button class="btn green block sm" style="margin-top:10px" data-action="swap" data-id="${alt.id}" data-slot="${slot}">Swap & save ${inr(tot.total - (alt.price + alt.restaurant.fee + PLATFORM_FEE))}</button>
      </div>` : ""}
    <button class="btn ghost block" data-action="force-checkout">Order anyway</button>`);
}
async function placeOrder(tot) {
  const first = MENU_CACHE[S.cart[0].id];
  openSheet(`<h3>Placing your order…</h3><div class="steps" id="steps"></div>`);
  const res = await SwiggyMCP.place_order({ items: S.cart.map((c) => ({ id: c.id, qty: c.qty })), paymentMethod: "FOOD_WALLET" });
  S.txns.push({
    id: res.orderId, day: S.day, type: "order", slot: S.cart[0].slot || mealUI.slot, restaurant: first.restaurant.name,
    items: S.cart.map((c) => ({ name: MENU_CACHE[c.id].name, price: MENU_CACHE[c.id].price, qty: c.qty })), total: tot.total,
  });
  S.cart = [];
  S.coupon = null;
  save();
  const steps = ["Order placed", "Restaurant is preparing", "Out for delivery", "Delivered"];
  $("#sheet h3").textContent = `Order ${res.orderId}`;
  await SwiggyMCP.track_order(res.orderId, (i) => {
    const el = $("#steps");
    if (!el) return;
    el.innerHTML = steps.map((s, j) => `<div class="step ${j < i || i === steps.length - 1 ? "done" : j === i ? "cur" : ""}"><span class="dot">${j < i || i === steps.length - 1 ? "✓" : j + 1}</span>${s}</div>`).join("");
  });
  const t = today();
  const el = $("#sheet");
  if (el.classList.contains("show")) {
    el.insertAdjacentHTML("beforeend", `
      <div class="alert ${t.remaining >= 0 ? "green" : "amber"}"><span class="ai">${t.remaining >= 0 ? "🎉" : "📌"}</span><div>${t.remaining >= 0 ? `Enjoy! ${inr(t.remaining)} left for today.` : `You're ${inr(-t.remaining)} over today's cap. Tomorrow's cap adjusts automatically.`}</div></div>
      <button class="btn block" data-action="done-order">Done</button>`);
  }
}

/* ---------- tracker ---------- */
function renderTracker() {
  const p = pace();
  const W = 340, H = 170, L = 34, R = 8, T = 10, B = 22;
  const x = (d) => L + ((d) / DAYS_IN_MONTH) * (W - L - R);
  const maxY = Math.max(S.budget, p.projected, p.spent) * 1.08;
  const y = (v) => T + (1 - v / maxY) * (H - T - B);
  let cum = 0;
  const actual = [[0, 0]];
  for (let d = 1; d <= S.day; d++) { cum += spentOn(d); actual.push([d, cum]); }
  const path = actual.map(([d, v], i) => `${i ? "L" : "M"}${x(d).toFixed(1)},${y(v).toFixed(1)}`).join("");
  const proj = `M${x(S.day - 1).toFixed(1)},${y(spentBefore(S.day)).toFixed(1)} L${x(DAYS_IN_MONTH).toFixed(1)},${y(p.projected).toFixed(1)}`;
  const ticks = [0, S.budget / 2, S.budget].map((v) => `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" class="gl"/><text x="${L - 4}" y="${y(v) + 3}" font-size="9" text-anchor="end" class="ax">${v >= 1000 ? (v / 1000).toFixed(v % 1000 ? 1 : 0) + "k" : v}</text>`).join("");
  const xt = [1, 8, 15, 22, 29].map((d) => `<text x="${x(d)}" y="${H - 6}" font-size="9" text-anchor="middle" class="ax">${d}</text>`).join("");
  const chart = `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Cumulative spending against budget">
    ${ticks}${xt}
    <line x1="${x(0)}" y1="${y(0)}" x2="${x(DAYS_IN_MONTH)}" y2="${y(S.budget)}" class="pace-l" stroke-dasharray="4 4" stroke-width="1.5"/>
    <path d="${proj}" stroke="${p.projected > S.budget ? "#e23744" : "#1ba672"}" stroke-dasharray="3 3" stroke-width="2" fill="none"/>
    <path class="draw" d="${path}" stroke="#fc8019" stroke-width="2.5" fill="none" stroke-linejoin="round"/>
    <circle cx="${x(S.day)}" cy="${y(cum)}" r="4" fill="#fc8019"/>
  </svg>`;

  // daily bars, last 10 days
  const from = Math.max(1, S.day - 9);
  const days = [];
  for (let d = from; d <= S.day; d++) days.push({ d, s: spentOn(d), c: capFor(d) });
  const bMax = Math.max(...days.map((q) => Math.max(q.s, q.c))) * 1.1 || 1;
  const bw = (W - L - R) / days.length;
  const bars = `<svg class="chart" viewBox="0 0 ${W} 130" role="img" aria-label="Daily spending against daily cap">
    ${days.map((q, i) => {
      const bx = L + i * bw + bw * 0.2, h = (q.s / bMax) * 100, ch = (q.c / bMax) * 100;
      const col = q.d === S.day ? "#fc8019" : q.s <= q.c + 0.5 ? "#1ba672" : "#e23744";
      return `<rect x="${bx}" y="${108 - h}" width="${bw * 0.6}" height="${h}" rx="3" fill="${col}" opacity="${q.d === S.day ? 1 : 0.85}"><title>${q.d} ${MONTH_LABEL}: ${inr(q.s)} of ${inr(q.c)} cap</title></rect>
        <line x1="${bx - 2}" x2="${bx + bw * 0.6 + 2}" y1="${108 - ch}" y2="${108 - ch}" class="capl" stroke-width="1.5"/>
        <text x="${bx + bw * 0.3}" y="122" font-size="9" text-anchor="middle" class="ax">${q.d}</text>`;
    }).join("")}
  </svg>`;

  const bySlot = {};
  for (const t of orders()) bySlot[t.slot] = (bySlot[t.slot] || 0) + t.total;
  const slotMax = Math.max(...Object.values(bySlot), 1);
  const byRest = {};
  for (const t of orders()) byRest[t.restaurant] = (byRest[t.restaurant] || 0) + t.total;
  const topRest = Object.entries(byRest).sort((a, b) => b[1] - a[1]).slice(0, 3);

  const recent = S.txns.slice().sort((a, b) => b.day - a.day).slice(0, 8);
  return `
  <div class="hdr"><div><div class="sub">${MONTH_LABEL} 2026</div><h2>Spending tracker</h2></div></div>
  <div class="tiles" style="grid-template-columns:repeat(auto-fit,minmax(180px,1fr))">
    <div class="tile"><div class="k">SPENT</div><div class="v">${inr(p.spent)}</div><div class="s">of ${inr(S.budget)}</div></div>
    <div class="tile"><div class="k">PROJECTED</div><div class="v" style="color:${p.projected > S.budget ? "var(--red)" : "var(--green)"}">${inr(p.projected)}</div><div class="s">${p.projected > S.budget ? inr(p.projected - S.budget) + " over" : inr(S.budget - p.projected) + " under"}</div></div>
    <div class="tile"><div class="k">TODAY'S CAP</div><div class="v">${inr(capFor(S.day))}</div><div class="s">${inr(spentOn(S.day))} spent today</div></div>
    <div class="tile"><div class="k">AVERAGE PER DAY</div><div class="v">${inr(p.avg)}</div><div class="s">vs ${inr(S.budget / DAYS_IN_MONTH)} planned</div></div>
  </div>
  <div class="grid2">
  <div class="card"><h3>Month so far</h3>${chart}
    <div class="legend"><span><i style="background:#fc8019"></i>Actual</span><span><i style="background:var(--ink-3)"></i>Budget pace</span><span><i style="background:${p.projected > S.budget ? "#e23744" : "#1ba672"}"></i>Projection</span></div></div>
  <div class="card"><h3>Last ${days.length} days vs daily cap</h3>${bars}
    <div class="legend"><span><i style="background:#1ba672"></i>Under cap</span><span><i style="background:#e23744"></i>Over cap</span><span><i style="background:var(--ink)"></i>Cap</span></div></div>
  </div>
  <div class="grid2" style="margin-top:16px">
  <div class="card"><h3>Where it goes</h3>
    ${SLOTS.filter((s) => bySlot[s]).map((s) => `<div class="cat"><div class="row between"><span>${SLOT_EMOJI[s]} ${SLOT_LABEL[s]}</span><b>${inr(bySlot[s])}</b></div><div class="bar"><i style="width:${(bySlot[s] / slotMax) * 100}%"></i></div></div>`).join("")}
    <div class="small muted" style="margin-top:8px">Top spots: ${topRest.map(([n, v]) => `${esc(n)} (${inr(v)})`).join(", ")}</div>
  </div>
  <div class="card"><h3>Recent activity</h3>
    ${recent.map((t) => `<div class="txn"><div><div>${t.type === "topup" ? `💸 Top-up from ${esc(t.from)}` : esc(t.items.map((i) => i.name + (i.qty > 1 ? " ×" + i.qty : "")).join(", "))}</div><div class="small muted">${t.day} ${MONTH_LABEL.slice(0, 3)}${t.type === "order" ? " · " + esc(t.restaurant) : ""}</div></div><div class="amt ${t.type === "topup" ? "in" : ""}">${t.type === "topup" ? "+" : "−"}${inr(t.total)}</div></div>`).join("")}
  </div>
  </div>`;
}

/* ---------- rewards ---------- */
const REWARDS = [
  { kind: "freedel", cost: 100, title: "Free delivery", d: "On your next order" },
  { kind: "off40", cost: 180, title: "₹40 off", d: "On your next order" },
];
function renderRewards() {
  const c = coinStats();
  const res = dayResults().slice(-6);
  const badges = [
    { i: "🌱", t: "First day under cap", ok: c.okDays >= 1 },
    { i: "🔥", t: "3-day streak", ok: c.best >= 3 },
    { i: "⚡", t: "7-day streak", ok: c.best >= 7 },
    { i: "🧠", t: "Used the day planner", ok: !!S.usedPlanner },
    { i: "🛡️", t: "Swapped a splurge", ok: !!S.swapped },
    { i: "👑", t: "Finished a month under budget", ok: false },
  ];
  return `
  <div class="hdr"><div><div class="sub">Stay under your cap, earn coins</div><h2>Rewards</h2></div></div>
  <div class="coins">
    <div class="small" style="opacity:.8">Bite Coins</div>
    <div class="big">🪙 <span data-count="${c.balance}">${c.balance}</span></div>
    <div class="small" style="opacity:.8">+${COINS_PER_DAY} for every day under cap · +${STREAK_BONUS} bonus every 7 days in a row</div>
    <div class="streak">${res.map((r) => `<div class="${r.ok ? "ok" : "miss"}" title="${r.day} ${MONTH_LABEL}: ${inr(r.spent)} of ${inr(r.cap)}">${r.day}</div>`).join("")}<div class="today ${today().remaining >= 0 ? "" : "miss"}">${S.day}</div></div>
    <div class="small" style="margin-top:8px;opacity:.85">🔥 Current streak: <b>${c.streak} day${c.streak === 1 ? "" : "s"}</b> · Best: ${c.best}</div>
  </div>
  <div class="grid2">
  <div class="card"><h3>Redeem</h3>
    ${S.coupon ? `<div class="alert green"><span class="ai">🎟️</span><div><b>${REWARDS.find((r) => r.kind === S.coupon.kind).title}</b> is active and will apply at checkout.</div></div>` : ""}
    ${REWARDS.map((r) => `<div class="redeem"><div><div style="font-weight:700">${r.title}</div><div class="small muted">${r.d} · 🪙 ${r.cost}</div></div><button class="btn sm" data-redeem="${r.kind}" ${c.balance < r.cost || S.coupon ? "disabled" : ""}>Redeem</button></div>`).join("")}
  </div>
  <div class="card"><h3>Badges</h3><div class="badges">${badges.map((b) => `<div class="badge ${b.ok ? "" : "locked"}"><span class="bi">${b.i}</span>${b.t}</div>`).join("")}</div></div>
  </div>`;
}

/* ---------- me / wallet / settings ---------- */
function renderMe() {
  const topups = S.txns.filter((t) => t.type === "topup").slice().reverse();
  const pend = S.requests.filter((r) => r.status === "pending");
  return `
  <div class="hdr"><div><div class="sub">${esc(S.name)} · Hostel Block C</div><h2>Wallet & settings</h2></div></div>
  <div class="grid2"><div class="stack-col">
  <div class="p-hero" style="background:linear-gradient(135deg,#fc8019,#ff5f3a)">
    <div class="small" style="opacity:.9">Food wallet balance</div>
    <div class="big" data-count="${Math.round(walletBalance())}" data-fmt="inr">${inr(walletBalance())}</div>
    <div class="small" style="opacity:.9">Can only be spent on food · Funded by ${esc(S.parent.name)}</div>
    <button class="btn ghost sm" style="margin-top:12px" data-action="request-topup">${pend.length ? "Request pending…" : "Request a top-up"}</button>
  </div>
  <div class="card"><h3>Limits set with ${esc(S.parent.name)}</h3>
    <div class="setting"><div class="grow"><div class="t">Daily wallet limit</div><div class="d">Hard stop on wallet spend per day</div></div><b>${inr(S.parent.dailyLimit)}</b></div>
  </div>
  <div class="card"><h3>What ${esc(S.parent.name)} can see</h3>
    <div class="seg" id="share">${[["totals", "Totals only"], ["categories", "+ Meal types"], ["full", "Every order"]].map(([k, l]) => `<button data-share="${k}" class="${S.shareLevel === k ? "on" : ""}">${l}</button>`).join("")}</div>
    <p class="small muted" style="margin:10px 0 0;line-height:1.45">${{ totals: "They see your balance, total spent and whether you're on track. Never what you ordered or when.", categories: "They also see how much goes on breakfast, lunch, dinner and snacks. Not dishes or restaurants.", full: "They see every order, dish and restaurant." }[S.shareLevel]}</p>
  </div>
  </div><div class="stack-col">
  <div class="card"><h3>My plan</h3>
    <div class="field"><label for="set-budget">Monthly food budget</label><div class="money"><span>₹</span><input class="input" id="set-budget" type="number" min="500" step="100" value="${S.budget}"></div></div>
    <div class="field"><label>Swiggy meals per day</label><div class="seg" id="set-meals">${[1, 2, 3, 4].map((n) => `<button data-n="${n}" class="${S.mealsPerDay === n ? "on" : ""}">${n}</button>`).join("")}</div></div>
    <div class="setting"><div class="grow"><div class="t">Veg only</div></div><label class="switch"><input type="checkbox" id="set-veg" ${S.vegOnly ? "checked" : ""}><i></i></label></div>
  </div>
  <div class="card"><h3>Top-up history</h3>${topups.map((t) => `<div class="txn"><div><div>From ${esc(t.from)}</div><div class="small muted">${t.day} ${MONTH_LABEL.slice(0, 3)} · ${esc(t.note || "")}</div></div><div class="amt in">+${inr(t.total)}</div></div>`).join("")}</div>
  </div></div>`;
}
function requestTopupSheet() {
  const pend = S.requests.find((r) => r.status === "pending");
  if (pend) { openSheet(`<h3>Request pending</h3><p class="muted">You asked ${esc(S.parent.name)} for ${inr(pend.amount)}. Log out and log in as the <b>parent</b> to approve it.</p><button class="btn ghost block" data-action="close-sheet">OK</button>`); return; }
  const t = today();
  const suggested = Math.max(500, Math.ceil((t.cap * (DAYS_IN_MONTH - S.day + 1) - walletBalance()) / 100) * 100);
  openSheet(`
    <h3>Ask ${esc(S.parent.name)} for a top-up</h3>
    <p class="small muted" style="margin:4px 0 12px">Suggested: enough to cover your daily cap until month end.</p>
    <div class="field"><div class="money"><span>₹</span><input class="input" id="req-amt" type="number" min="100" step="100" value="${suggested}"></div></div>
    <div class="field"><label for="req-note">Note (optional)</label><input class="input" id="req-note" placeholder="Exams week, need to order more"></div>
    <button class="btn block" data-action="send-request">Send request</button>`);
}

/* ---------- about ---------- */
function renderAbout() {
  const how = [
    ["1. Set a budget", "Pick a monthly food budget and how many meals you order. It becomes a daily cap that adjusts every day: overspend today and tomorrow's cap shrinks; save and it grows."],
    ["2. Eat within it", "Meals are pulled from Swiggy listings and filtered to what fits the cap, delivery included. “Plan my day” picks the best-rated combination for what's left."],
    ["3. Stay on track", "Warnings fire before an order breaks the cap, with a cheaper swap. Days under cap earn Bite Coins for free delivery and discounts. Parents top up a food-only wallet."],
  ];
  return `
  <div class="about">
    <div class="sub muted">Swiggy Food for Thought 2.0 · concept prototype</div>
    <h1>Eat well all month, not just till the 20th.</h1>
    <p class="lede">Most students run out of food money before the month ends. Budget Bites turns a monthly food budget into a daily cap, suggests Swiggy meals that fit it, warns before overspending, rewards staying on track, and lets parents top up a food wallet without seeing every order.</p>
    <div class="stats">${SURVEY.map((x) => `<div class="stat"><b>${x.v}</b><span>${x.t}</span></div>`).join("")}</div>
    <p class="stats-src">Campus survey of 51 students, December 2026</p>
    <div class="how">${how.map(([h, d]) => `<div class="card"><h3>${h}</h3><p>${d}</p></div>`).join("")}</div>
    <div class="card" style="margin-top:4px"><h3>Why parents see totals only by default</h3><p class="muted" style="margin:0;line-height:1.55">Survey answers on what students would not want parents to see were mostly “what I'm ordering” and “how much I spend on outside food”. So the wallet shares balance and on-track status by default, and the student chooses whether to share meal types or every order.</p></div>
    <button class="btn" data-goto="home" style="margin-top:8px">Open the app →</button>
  </div>`;
}

/* ---------- parent app ---------- */
let parentAmt = 1000;
function renderParent() {
  const p = pace();
  const wallet = walletBalance();
  const pend = S.requests.filter((r) => r.status === "pending");
  const onTrack = p.projected <= S.budget;
  const bySlot = {};
  for (const t of orders()) bySlot[t.slot] = (bySlot[t.slot] || 0) + t.total;
  const lastWeek = orders().filter((t) => t.day > S.day - 7).reduce((a, t) => a + t.total, 0);
  return `
  <div class="hdr"><div><div class="sub">Parent app · Hi ${esc(S.parent.name)}</div><h2>${esc(S.name)}'s food wallet</h2></div></div>
  <div class="grid2"><div class="stack-col">
  <div class="p-hero">
    <div class="small" style="opacity:.85">Wallet balance</div>
    <div class="big" data-count="${Math.round(wallet)}" data-fmt="inr">${inr(wallet)}</div>
    <div class="small" style="opacity:.85">Spendable on food delivery only</div>
  </div>
  ${pend.map((r) => `<div class="req"><div class="row between"><b>🙋 ${esc(S.name)} requested ${inr(r.amount)}</b><span class="small muted">${r.day} ${MONTH_LABEL.slice(0, 3)}</span></div>${r.note ? `<div class="small" style="margin:4px 0 0">“${esc(r.note)}”</div>` : ""}
    <div class="row" style="gap:8px;margin-top:10px"><button class="btn blue sm grow" data-approve="${r.id}">Approve & pay ${inr(r.amount)}</button><button class="btn ghost sm" data-decline="${r.id}">Decline</button></div></div>`).join("")}
  <div class="card"><h3>Add money</h3>
    <div class="amts">${[500, 1000, 2000].map((a) => `<button data-pamt="${a}" class="${parentAmt === a ? "on" : ""}">${inr(a)}</button>`).join("")}</div>
    <div class="money" style="margin-bottom:10px"><span>₹</span><input class="input" id="p-custom" type="number" min="100" step="100" value="${parentAmt}"></div>
    <button class="btn blue block" data-action="parent-topup">Pay via UPI (simulated)</button>
  </div>
  </div><div class="stack-col">
  <div class="card"><h3>This month</h3>
    <div class="row between"><span>${inr(p.spent)} <span class="muted small">of ${inr(S.budget)} budget</span></span><span class="pill ${onTrack ? "green" : "amber"}">${onTrack ? "On track" : "Running ahead"}</span></div>
    <div class="bar ${onTrack ? "green" : ""}" style="margin:10px 0 6px"><i style="width:${clamp((p.spent / S.budget) * 100, 0, 100)}%"></i><span class="pace" style="left:${((S.day - 0.5) / DAYS_IN_MONTH) * 100}%"></span></div>
    <div class="small muted">Last 7 days: ${inr(lastWeek)} · ${coinStats().okDays} of ${S.day - 1} days within daily budget</div>
    ${S.shareLevel !== "totals" ? `<div style="margin-top:12px">${SLOTS.filter((s) => bySlot[s]).map((s) => `<div class="row between small" style="padding:3px 0"><span>${SLOT_EMOJI[s]} ${SLOT_LABEL[s]}</span><b>${inr(bySlot[s])}</b></div>`).join("")}</div>` : ""}
    ${S.shareLevel === "full" ? `<div style="margin-top:10px">${orders().slice(-4).reverse().map((t) => `<div class="txn"><div><div>${esc(t.items[0].name)}</div><div class="small muted">${t.day} ${MONTH_LABEL.slice(0, 3)} · ${esc(t.restaurant)}</div></div><div class="amt">${inr(t.total)}</div></div>`).join("")}</div>` : ""}
    ${S.shareLevel !== "full" ? `<div class="lock" style="margin-top:12px"><span>🔒</span><div>${esc(S.name)} shares ${S.shareLevel === "totals" ? "totals only" : "totals and meal types"}. Dishes, restaurants and order times stay private, so the wallet feels like support, not surveillance.</div></div>` : ""}
  </div>
  <div class="card"><h3>Limits</h3>
    <div class="field" style="margin-bottom:6px"><label>Daily spending limit: <b id="dl-val">${inr(S.parent.dailyLimit)}</b></label>
      <input type="range" id="p-daily" min="150" max="1500" step="50" value="${S.parent.dailyLimit}"></div>
    <div class="setting"><div class="grow"><div class="t">Weekly auto top-up</div><div class="d">${inr(S.parent.autoAmount)} every Monday</div></div><label class="switch"><input type="checkbox" id="p-auto" ${S.parent.autoTopup ? "checked" : ""}><i></i></label></div>
  </div>
  </div></div>`;
}
function parentPay(amount, note, reqId) {
  openSheet(`<div style="text-align:center;padding:16px 0"><div class="spinner" style="width:34px;height:34px"></div><h3>Paying ${inr(amount)} via UPI…</h3><p class="muted small">Simulated payment, no money moves</p></div>`);
  setTimeout(() => {
    S.txns.push({ id: uid(), day: S.day, type: "topup", total: amount, from: S.parent.name, note });
    if (reqId) S.requests.find((r) => r.id === reqId).status = "approved";
    save();
    openSheet(`<div style="text-align:center;padding:10px 0"><div style="font-size:46px">✅</div><h3>${inr(amount)} added</h3><p class="muted">${esc(S.name)}'s wallet now has ${inr(walletBalance())}. They'll get a notification.</p></div><button class="btn blue block" data-action="close-sheet">Done</button>`);
    render();
  }, 1300);
}

/* ---------- claude.ai artifact capabilities (absent elsewhere) ---------- */
// window.claude exists only when the page runs as a claude.ai artifact. use() can take a while
// to answer, so cap the wait; null means "not available here".
const capWait = (p, ms = 8000) => Promise.race([Promise.resolve(p).catch(() => null), new Promise((r) => setTimeout(() => r(null), ms))]);
let sampleP = null;
const sampler = () => sampleP || (sampleP = window.claude?.use ? capWait(window.claude.use("sample")) : Promise.resolve(null));

/* ---------- AI meal planner ---------- */
const AI_EXAMPLES = ["High-protein dinner under ₹200", "Cheapest filling lunch, veg", "Light breakfast near me", "Something besides biryani tonight"];
let aiUI = { busy: false, q: "", res: null, how: "", note: "", claude: null };
function aiCardHTML() {
  return `<div class="ai-card" id="aiCard">
    <div class="row between" style="gap:8px;flex-wrap:wrap"><div class="ai-title"><span class="ai-spark">✦</span> Ask the meal AI</div><span class="pill grey" id="aiBadge">${aiBadge()}</span></div>
    <div class="ai-row"><input class="input" id="aiq" placeholder="Tell it what you feel like, e.g. spicy veg dinner under ₹180" value="${esc(aiUI.q)}" aria-label="What do you feel like eating?"><button class="btn" data-action="ask-ai" ${aiUI.busy ? "disabled" : ""}>${aiUI.busy ? "Thinking…" : "Ask"}</button></div>
    <div class="ai-ex">${AI_EXAMPLES.map((x) => `<button class="chip" data-ai-ex="${esc(x)}">${esc(x)}</button>`).join("")}</div>
    <div id="aiOut">${aiOutHTML()}</div>
  </div>`;
}
function aiBadge() { return aiUI.claude === null ? "Checking for Claude…" : aiUI.claude ? "Powered by Claude" : "Offline smart picks"; }
function aiOutHTML() {
  if (aiUI.busy) return `<div class="loading"><div class="spinner"></div>${aiUI.claude ? "Claude is reading the menu and your budget…" : "Working out picks…"}</div>`;
  if (!aiUI.res) return "";
  const { reply, picks } = aiUI.res;
  return `${aiUI.note ? `<div class="small muted" style="margin:8px 0 0">${esc(aiUI.note)}</div>` : ""}
    <p class="ai-reply">${esc(reply)}</p>
    <div class="ai-picks">${picks.map((p) => `<div class="ai-pick">${p.why ? `<div class="why">💡 ${esc(p.why)}</div>` : ""}${itemHTML(p.m)}</div>`).join("") || ""}</div>
    <div class="small muted">${aiUI.how === "claude" ? "Claude chose from real Swiggy dishes that fit your cap. Check prices before you order." : "Rule-based picks from your words and your cap (Claude is available when this runs as a claude.ai artifact)."}</div>`;
}
function paintAI() {
  const out = $("#aiOut"); if (!out) return;
  out.innerHTML = aiOutHTML();
  const btn = $('[data-action="ask-ai"]'); if (btn) { btn.disabled = aiUI.busy; btn.textContent = aiUI.busy ? "Thinking…" : "Ask"; }
  const g = G(); if (g && aiUI.res && !aiUI.busy) g.from(out.querySelectorAll(".ai-reply, .ai-pick"), { y: 12, autoAlpha: 0, duration: 0.4, stagger: 0.07, ease: "power2.out", clearProps: "transform,opacity,visibility" });
}
function initAI() {
  if (aiUI.claude !== null) return;
  sampler().then((s) => { aiUI.claude = !!s; const b = $("#aiBadge"); if (b) b.textContent = aiBadge(); });
}
async function askAI(q) {
  q = q.trim();
  if (!q || aiUI.busy) return;
  aiUI = { ...aiUI, busy: true, q, note: "" };
  paintAI();
  const t = today();
  const pool = await SwiggyMCP.search_menu({ vegOnly: S.vegOnly, maxPrice: Math.max(0, t.remaining) });
  pool.sort((a, b) => score(b) - score(a));
  let res = null, how = "offline";
  const sample = await sampler();
  aiUI.claude = !!sample;
  if (sample && pool.length) {
    try { res = await claudePicks(sample, q, pool.slice(0, 90), t); how = "claude"; }
    catch (err) {
      if (err?.code === "not_granted") { aiUI.claude = false; aiUI.note = "Claude wasn't allowed on this page, so these are offline picks."; }
      else if (err?.code === "rate_limited") aiUI.note = "Claude is busy right now (rate limited), so these are offline picks. Try again in a minute.";
      else aiUI.note = "Claude couldn't answer that, so these are offline picks.";
    }
  }
  if (!res) res = localPicks(q, pool, t);
  aiUI = { ...aiUI, busy: false, res, how };
  const b = $("#aiBadge"); if (b) b.textContent = aiBadge();
  paintAI();
}
async function claudePicks(sample, q, cands, t) {
  const byId = Object.fromEntries(cands.map((m) => [m.id, m]));
  const lines = cands.map((m) => `${m.id} | ${m.name} | ₹${m.price + m.restaurant.fee} incl. delivery | ${m.restaurant.name} | ★${m.restaurant.rating} | ${m.restaurant.eta} min | ${m.veg ? "veg" : "non-veg"} | ${m.slot.join("/")}`).join("\n");
  const prompt = `You are the meal planner inside Budget Bites, an app that keeps a college student's Swiggy food spending inside a monthly budget.
Student's request: """${q}"""
Budget today: ₹${Math.round(Math.max(0, t.remaining))} left today; ${t.slotsLeft.length} planned meal(s) left (${t.slotsLeft.join(", ") || "none"}); about ₹${Math.round(t.mealCap)} per meal. Current meal slot: ${mealUI.slot}. Veg only: ${S.vegOnly ? "yes" : "no"}.
Candidate dishes, real Swiggy listings near the student's hostel (id | dish | price incl. delivery | restaurant | rating | delivery time | veg | meal slots):
${lines}

Pick up to 4 dishes from the candidates only, that best match the request and keep the student inside today's budget (prefer staying within the per-meal amount unless the student asks for more). Do not invent dishes or prices.
Reply as JSON only: {"reply": "one or two short, friendly sentences to the student, mentioning the budget", "picks": [{"id": "<candidate id>", "why": "under 12 words"}]}`;
  const v = await sample.json(prompt, { modelTier: "default", cache: false });
  const picks = (Array.isArray(v?.picks) ? v.picks : []).filter((p) => byId[String(p?.id)]).slice(0, 4)
    .map((p) => ({ m: byId[String(p.id)], why: String(p.why || "").slice(0, 120) }));
  if (!picks.length) throw new Error("no valid picks");
  return { reply: String(v.reply || "Here are some options that fit.").slice(0, 400), picks };
}
// Offline fallback: read budget, diet, meal and dish words from the request.
function localPicks(q, pool, t) {
  const s = q.toLowerCase();
  const said = [];
  let list = pool.slice();
  const money = s.match(/(?:under|below|less than|within|upto|up to|max)\s*(?:₹|rs\.?|inr)?\s*(\d{2,4})|₹\s*(\d{2,4})/);
  const cap = money ? +(money[1] || money[2]) : null;
  if (cap) { list = list.filter((m) => m.price + m.restaurant.fee <= cap); said.push(`under ${inr(cap)}`); }
  const nonveg = /non[- ]?veg|chicken|egg|meat|mutton/.test(s);
  if (!nonveg && /\bveg\b|vegetarian/.test(s)) { list = list.filter((m) => m.veg); said.push("veg"); }
  const slotW = { breakfast: /breakfast|morning/, lunch: /lunch|afternoon/, snack: /snack|evening|light bite/, dinner: /dinner|tonight|night/ };
  for (const [sl, re] of Object.entries(slotW)) if (re.test(s)) { const l2 = list.filter((m) => m.slot.includes(sl)); if (l2.length) { list = l2; said.push(sl); } break; }
  for (const m of s.matchAll(/(?:no|not|without|besides|except|other than)\s+(\w{3,})/g)) { list = list.filter((x) => !(x.name + " " + x.restaurant.cuisine).toLowerCase().includes(m[1].replace(/s$/, ""))); said.push(`no ${m[1]}`); }
  const STOP = new Set("something want feel like dinner lunch breakfast snack tonight cheap cheapest budget under below within filling light near spicy high protein with without besides except other than food meal some today please give show order best good".split(" "));
  const words = (s.match(/[a-z]{4,}/g) || []).filter((w) => !STOP.has(w) && !/^(non|veg)/.test(w));
  const hits = list.filter((m) => words.some((w) => (m.name + " " + m.restaurant.cuisine).toLowerCase().includes(w.replace(/s$/, ""))));
  if (hits.length) { list = hits; said.push(words.join(", ")); }
  const protein = /protein|gym|muscle/.test(s);
  const cheap = /cheap|cheapest|save|lowest|budget/.test(s);
  const light = /light|small/.test(s);
  const rank = (m) => score(m) + (protein && /chicken|egg|paneer|protein|shawarma/i.test(m.name) ? 40 : 0) + (light && /idli|poha|upma|sandwich|curd/i.test(m.name) ? 25 : 0) + (/spicy/.test(s) && /schezwan|chilli|pepper|andhra|peri/i.test(m.name + m.restaurant.cuisine) ? 25 : 0);
  if (protein) said.push("high protein");
  list.sort(cheap ? (a, b) => a.price + a.restaurant.fee - (b.price + b.restaurant.fee) : (a, b) => rank(b) - rank(a));
  const picks = [], seenR = new Set();
  for (const m of list) { if (seenR.has(m.r)) continue; seenR.add(m.r); picks.push({ m, why: `${inr(m.price + m.restaurant.fee)} with delivery · ★ ${m.restaurant.rating} · ${m.restaurant.eta} min` }); if (picks.length === 4) break; }
  const reply = picks.length
    ? `${picks.length} pick${picks.length > 1 ? "s" : ""}${said.length ? ` for ${said.join(", ")}` : ""}. You have ${inr(Math.max(0, t.remaining))} left today, about ${inr(t.mealCap)} a meal.`
    : `Nothing matches that inside today's ${inr(Math.max(0, t.remaining))}. Try a bigger budget, fewer conditions, or the mess tonight.`;
  return { reply, picks };
}

/* ---------- live Swiggy search (artifact + Swiggy connector only) ---------- */
let liveUI = { avail: null, on: false, addrs: [], addr: "", err: "", busy: false };
function liveBarHTML() {
  if (!liveUI.avail) return "";
  return `<div class="live-bar">
    <div class="grow"><div class="t">📡 Live Swiggy search</div><div class="small muted">Searches Swiggy with your own Swiggy account, read-only. Type a dish above. Nothing is added to your Swiggy cart.</div>
    ${liveUI.err ? `<div class="small" style="color:var(--red);margin-top:4px">${esc(liveUI.err)}</div>` : ""}</div>
    ${liveUI.on && liveUI.addrs.length ? `<select class="input" id="liveAddr" aria-label="Deliver to" style="width:auto;max-width:200px">${liveUI.addrs.map((a) => `<option value="${esc(a.id)}" ${a.id === liveUI.addr ? "selected" : ""}>${esc(a.label)}</option>`).join("")}</select>` : ""}
    <label class="switch" title="Live search"><input type="checkbox" id="liveOn" ${liveUI.on ? "checked" : ""} ${liveUI.busy ? "disabled" : ""}><i></i></label>
  </div>`;
}
function paintLive() { const el = $("#liveBar"); if (el) el.innerHTML = liveBarHTML(); }
function initLive() {
  if (liveUI.avail !== null) { paintLive(); return; }
  if (!window.claude?.use) { liveUI.avail = false; return; }
  capWait(SwiggyMCP.live_available()).then((ok) => { liveUI.avail = !!ok; paintLive(); });
}
async function setLive(on) {
  liveUI.err = "";
  if (on && !liveUI.addrs.length) {
    liveUI.busy = true; paintLive();
    try { liveUI.addrs = await SwiggyMCP.live_addresses(); } catch (err) { liveUI.err = `Couldn't read your Swiggy addresses (${err.code || err.message || "error"}).`; }
    liveUI.busy = false;
    if (!liveUI.addrs.length) { liveUI.on = false; liveUI.err = liveUI.err || "No saved Swiggy address found. Add one in the Swiggy app first."; paintLive(); return; }
    liveUI.addr = liveUI.addrs[0].id;
  }
  liveUI.on = on;
  SwiggyMCP.setLiveAddress(on ? liveUI.addr : null);
  paintLive();
  if (on && mealUI.query.trim().length < 3) toast("Live search is on. Type a dish to search Swiggy.");
  loadMeals();
}

/* ---------- restaurants ---------- */
const CUISINES = ["South Indian", "North Indian", "Biryani", "Chinese", "Pizza", "Burger", "Roll", "Shawarma", "Thali", "Healthy", "Dessert", "Cafe", "Juice"];
let placeUI = { q: "", cuisine: "", veg: false };
let placeOpen = null;
function renderPlaces() {
  return `
  <div class="hdr"><div><div class="sub">Delivering to Hostel Block C</div><h2>Restaurants near you</h2></div><span class="pill">${SwiggyMCP.restaurantCount} places</span></div>
  <div class="search"><span>🔍</span><input id="pq" placeholder="Search restaurants or cuisines" value="${esc(placeUI.q)}"></div>
  <div class="chips">
    <button class="chip ${!placeUI.cuisine ? "on" : ""}" data-cuisine="">All</button>
    ${CUISINES.map((c) => `<button class="chip ${placeUI.cuisine === c ? "on" : ""}" data-cuisine="${c}">${c}</button>`).join("")}
    <button class="chip ${placeUI.veg ? "on" : ""}" data-pveg="1">🟢 Pure veg</button>
  </div>
  <div id="places" class="places"><div class="loading"><div class="spinner"></div>Loading restaurants…</div></div>
  <div class="mcp-tag">${SwiggyMCP.restaurantCount} open Swiggy restaurants within 8 km of the hostel, fetched with Swiggy MCP on 20 Dec 2026 · photos load from Swiggy's image server · delivery fees are estimates</div>
  ${cartBar()}`;
}
let placeReq = 0;
async function loadPlaces() {
  const req = ++placeReq;
  const list = await SwiggyMCP.search_restaurants({ query: placeUI.q, cuisine: placeUI.cuisine, vegOnly: placeUI.veg });
  const box = $("#places");
  if (req !== placeReq || !box || S.tab !== "places") return;
  list.sort((a, b) => (b.dishes > 0) - (a.dishes > 0) || b.rating - a.rating || a.km - b.km);
  box.innerHTML = list.length ? list.map(placeHTML).join("") : `<div class="alert amber"><span class="ai">🔎</span><div>No restaurants match. Try another cuisine or clear the search.</div></div>`;
  animateCards(box, "places|" + placeUI.q + "|" + placeUI.cuisine + "|" + placeUI.veg);
}
function placeHTML(r) {
  return `<button class="place" data-place="${esc(r.id)}">
    ${thumbHTML(r, null, "pimg")}
    <div class="pbody">
      <div class="row between" style="gap:8px;align-items:flex-start"><b class="pn">${esc(r.name)}</b><span class="rate ${r.rating >= 4.3 ? "hi" : ""}">★ ${r.rating}</span></div>
      <div class="small muted pc">${esc(r.cuisine)}</div>
      <div class="small muted">${r.eta} min · ${r.km} km · ~${inr(r.fee)} delivery${r.veg ? ` · <span class="vegtag">Pure veg</span>` : ""}</div>
      ${r.dishes ? `<div class="pd">${r.dishes} dish${r.dishes > 1 ? "es" : ""} in the planner →</div>` : ""}
    </div>
  </button>`;
}
function openPlace(rid, quiet = false) {
  const r = SwiggyMCP.get_restaurant(rid);
  if (!r) return;
  placeOpen = rid;
  const t = today();
  const dishes = SwiggyMCP.restaurant_menu(rid).sort((a, b) => a.price - b.price);
  dishes.forEach((m) => { MENU_CACHE[m.id] = MENU_CACHE[m.id] || m; });
  openSheet(`
    ${thumbHTML(r, null, "phero")}
    <h3 style="margin-top:12px">${esc(r.name)}</h3>
    <div class="small muted">${esc(r.cuisine)} · ★ ${r.rating}${r.eta ? ` · ${r.eta} min · ${r.km} km · ~${inr(r.fee)} delivery` : ""}</div>
    <div style="margin-top:12px">${dishes.length
      ? dishes.map((m) => itemHTML(m, m.price + r.fee + PLATFORM_FEE > Math.max(0, t.remaining))).join("")
      : `<div class="alert amber"><span class="ai">📋</span><div>This restaurant's dishes aren't in the saved snapshot yet${liveUI.avail ? ". Turn on live search on the Meals tab and search for a dish to see current prices." : "."}</div></div>`}</div>
    <button class="btn ghost block" data-action="close-sheet">Close</button>`);
  if (!quiet) { const g = G(); if (g) g.from("#sheet .item", { y: 10, autoAlpha: 0, duration: 0.35, stagger: 0.04, delay: 0.1, clearProps: "transform,opacity,visibility" }); }
}

/* ---------- motion (GSAP) ---------- */
const RM = window.matchMedia ? matchMedia("(prefers-reduced-motion: reduce)") : { matches: false };
const G = () => (window.gsap && !RM.matches ? window.gsap : null);
let lastView = "", cardKeys = {};
// Runs after every render, but only animates when the screen itself changed.
function animateView() {
  const key = !S.loggedIn ? "login:" + loginUI.role + loginUI.step : S.role + ":" + curTab() + ":" + (S.setup ? 1 : 0) + ":" + S.day;
  if (key === lastView) return;
  lastView = key; cardKeys = {};
  const g = G(); if (!g) return;
  const sel = "#screen .hdr, #screen .hero, #screen .card, #screen .tile, #screen .alert, #screen .btn.block, #screen .coins, #screen .p-hero, #screen .stat, #screen .search, #screen .capbox, #screen .meals-top, #screen .chips, #screen .ai-card, #screen .req, #screen .login-card, #screen .login-art > *, #screen .onboard > *, #screen .about > *";
  const all = [...document.querySelectorAll(sel)];
  const els = all.filter((el) => !all.some((o) => o !== el && o.contains(el)));
  g.fromTo(els, { y: 18, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.5, stagger: Math.min(0.045, 0.5 / Math.max(1, els.length)), ease: "power3.out", clearProps: "transform,opacity,visibility" });
  document.querySelectorAll("#screen [data-count]").forEach((el) => {
    const v = +el.dataset.count, o = { v: 0 }, isInr = el.dataset.fmt === "inr";
    g.to(o, { v, duration: 1, delay: 0.15, ease: "power2.out", onUpdate: () => { el.textContent = isInr ? inr(o.v) : Math.round(o.v); } });
  });
  document.querySelectorAll("#screen path.draw").forEach((p) => {
    const L = p.getTotalLength();
    g.fromTo(p, { strokeDasharray: L, strokeDashoffset: L }, { strokeDashoffset: 0, duration: 1.2, delay: 0.2, ease: "power2.inOut", clearProps: "strokeDasharray,strokeDashoffset" });
  });
  const rects = document.querySelectorAll("#screen svg.chart rect");
  if (rects.length) g.from(rects, { scaleY: 0, transformOrigin: "50% 100%", duration: 0.6, stagger: 0.04, delay: 0.2, ease: "back.out(1.6)" });
  const bars = document.querySelectorAll("#screen .bar > i");
  if (bars.length) g.from(bars, { width: 0, duration: 0.9, delay: 0.15, ease: "power2.out" });
  const streak = document.querySelectorAll("#screen .streak > div");
  if (streak.length) g.from(streak, { scale: 0, duration: 0.35, stagger: 0.05, delay: 0.3, ease: "back.out(2)" });
}
// Staggers a freshly loaded list in, once per distinct search.
function animateCards(box, key) {
  if (cardKeys[box.id] === key) return;
  cardKeys[box.id] = key;
  const g = G(); if (!g) return;
  const kids = [...box.children].slice(0, 30);
  g.from(kids, { y: 16, autoAlpha: 0, scale: 0.98, duration: 0.42, stagger: Math.min(0.04, 0.7 / Math.max(1, kids.length)), ease: "power2.out", clearProps: "transform,opacity,visibility" });
}
function coinPop(text) {
  const g = G(); if (!g) return;
  const el = document.createElement("div");
  el.className = "coinpop"; el.textContent = text;
  document.body.appendChild(el);
  g.timeline({ onComplete: () => el.remove() })
    .fromTo(el, { scale: 0.3, autoAlpha: 0, y: 20 }, { scale: 1.15, autoAlpha: 1, y: 0, duration: 0.35, ease: "back.out(2.5)" })
    .to(el, { scale: 1, duration: 0.15 })
    .to(el, { y: -90, autoAlpha: 0, duration: 0.8, delay: 0.5, ease: "power2.in" });
}

/* ---------- events ---------- */
document.addEventListener("click", async (e) => {
  const el = e.target.closest("button, a, [data-action]");
  if (!el) return;
  const d = el.dataset;

  if (d.place) { e.preventDefault(); openPlace(d.place); return; }
  if ("cuisine" in d) { placeUI.cuisine = d.cuisine; render(); return; }
  if (d.pveg) { placeUI.veg = !placeUI.veg; render(); return; }
  if (d.aiEx) { const i = $("#aiq"); if (i) i.value = d.aiEx; askAI(d.aiEx); return; }
  if (d.loginRole) { loginUI = { role: d.loginRole, step: "phone", phone: DEMO_PHONE[d.loginRole], err: "" }; render(); return; }
  if (d.tab) { if (S.role === "parent") S.ptab = d.tab; else S.tab = d.tab; save(); render(); window.scrollTo(0, 0); return; }
  if (d.goto) { if (S.role === "parent") { S.ptab = "pdash"; save(); render(); window.scrollTo(0, 0); return; } S.tab = d.goto; save(); render(); window.scrollTo(0, 0); return; }
  if (d.slot && el.classList.contains("chip")) { mealUI.slot = d.slot; render(); return; }
  if (d.strict) { mealUI.strict = d.strict === "1"; render(); return; }
  if (d.add || d.inc || d.dec) {
    if (d.add) await addToCart(d.add); else changeQty(d.inc || d.dec, d.inc ? 1 : -1);
    render();
    if (placeOpen && $("#sheet").classList.contains("show")) openPlace(placeOpen, true);
    else if (d.add) { const g = G(); const b = document.querySelector(".cartbar"); if (g && b) g.fromTo(b, { scale: 0.94 }, { scale: 1, duration: 0.4, ease: "back.out(3)", clearProps: "transform" }); }
    return;
  }
  if (d.redeem) {
    const r = REWARDS.find((x) => x.kind === d.redeem);
    S.coinsSpent += r.cost; S.coupon = { kind: r.kind }; save(); render(); toast(`🎟️ ${r.title} unlocked for your next order`); return;
  }
  if (d.share) { S.shareLevel = d.share; save(); render(); toast("Privacy setting updated"); return; }
  if (d.n && el.closest("#ob-meals, #set-meals")) {
    S.mealsPerDay = +d.n; save();
    if (!S.setup) { el.parentElement.querySelectorAll("button").forEach((b) => b.classList.toggle("on", b === el)); $("#ob-split").innerHTML = splitHTML(S.budget / DAYS_IN_MONTH); }
    else render();
    return;
  }
  if (d.pamt) { parentAmt = +d.pamt; render(); return; }
  if (d.approve) { const r = S.requests.find((x) => x.id === d.approve); parentPay(r.amount, "Approved request", r.id); return; }
  if (d.decline) { S.requests.find((x) => x.id === d.decline).status = "declined"; save(); render(); toast("Request declined"); return; }

  switch (d.action) {
    case "theme": {
      const next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
      document.documentElement.setAttribute("data-theme", next);
      try { localStorage.setItem("budgetbites.theme", next); } catch (err) { /* storage unavailable */ }
      syncTheme(); break;
    }
    case "send-otp": {
      const digits = ($("#login-phone").value || "").replace(/\D/g, "");
      if (digits.length !== 10) { loginUI.err = "Enter a 10-digit mobile number."; loginUI.phone = $("#login-phone").value; render(); break; }
      loginUI = { ...loginUI, step: "otp", phone: digits.slice(0, 5) + " " + digits.slice(5), err: "" };
      render(); $("#otp0")?.focus(); toast("OTP sent (simulated)"); break;
    }
    case "fill-otp": DEMO_OTP.split("").forEach((c, i) => { $("#otp" + i).value = c; }); $("#otp3").focus(); break;
    case "verify-otp": {
      const code = [0, 1, 2, 3].map((i) => $("#otp" + i).value).join("");
      if (code !== DEMO_OTP) { loginUI.err = `That code didn't match. In this demo it's ${DEMO_OTP}.`; render(); $("#otp0")?.focus(); break; }
      logIn(loginUI.role); break;
    }
    case "change-number": loginUI = { ...loginUI, step: "phone", err: "" }; render(); break;
    case "quick-login": logIn(d.as); break;
    case "logout": S.loggedIn = false; S.cart = []; save(); closeSheet(); loginUI = { role: S.role, step: "phone", phone: DEMO_PHONE[S.role], err: "" }; render(); window.scrollTo(0, 0); break;
    case "finish-setup": {
      S.name = $("#ob-name").value.trim() || "Student";
      S.budget = Math.max(500, +$("#ob-budget").value || 9000);
      S.vegOnly = $("#ob-veg").checked;
      S.setup = true; S.tab = "home"; save(); render(); toast("Budget set. Your daily cap is ready."); break;
    }
    case "ask-ai": askAI($("#aiq")?.value || ""); break;
    case "plan-day": S.usedPlanner = true; save(); planDay(); break;
    case "close-plan": $("#planBox").innerHTML = ""; break;
    case "order-plan-first": {
      S.cart = [];
      await itemById(d.id);
      S.cart.push({ id: d.id, qty: 1, slot: d.slot });
      mealUI.slot = d.slot; save(); render(); openCart(); break;
    }
    case "open-cart": {
      await Promise.all(S.cart.map((c) => itemById(c.id)));
      openCart(); break;
    }
    case "checkout": checkout(false); break;
    case "force-checkout": checkout(true); break;
    case "swap": {
      await itemById(d.id);
      S.cart = [{ id: d.id, qty: 1, slot: d.slot }]; S.swapped = true; save();
      toast("Swapped to a cheaper option 👏"); openCart(); render(); break;
    }
    case "done-order": closeSheet(); S.tab = "home"; save(); render(); break;
    case "close-sheet": closeSheet(); break;
    case "request-topup": e.preventDefault(); requestTopupSheet(); break;
    case "send-request": {
      const amount = Math.max(100, +$("#req-amt").value || 0);
      S.requests.push({ id: uid(), amount, note: $("#req-note").value.trim(), day: S.day, status: "pending" });
      save(); closeSheet(); render(); toast(`Request for ${inr(amount)} sent to ${S.parent.name}. Log in as the parent to approve it.`); break;
    }
    case "parent-topup": {
      const amount = Math.max(100, +$("#p-custom").value || parentAmt);
      parentPay(amount, "Top-up"); break;
    }
    case "next-day": {
      if (S.day >= DAYS_IN_MONTH) { toast("That's the end of the month in this demo. Reset to start again."); break; }
      const t = today();
      const ok = t.spent <= t.cap + 0.5;
      S.day += 1; S.cart = [];
      if (S.parent.autoTopup && S.day % 7 === 0) S.txns.push({ id: uid(), day: S.day, type: "topup", total: S.parent.autoAmount, from: S.parent.name, note: "Weekly auto top-up" });
      mealUI.slot = null; save(); closeSheet(); render();
      toast(ok ? `Day closed under cap: +${COINS_PER_DAY} 🪙` : "Day closed over cap. Streak reset, tomorrow's cap adjusted.");
      if (ok) coinPop(`+${COINS_PER_DAY} 🪙`);
      break;
    }
    case "reset":
      try { localStorage.removeItem(STORE_KEY); } catch (err) { /* storage unavailable */ }
      { const role = S.role, was = S.loggedIn; S = seedState(); S.role = role; S.loggedIn = was; save(); }
      mealUI = { slot: null, query: "", strict: true }; placeUI = { q: "", cuisine: "", veg: false }; aiUI = { ...aiUI, res: null, q: "", note: "" };
      closeSheet(); render(); toast("Demo reset");
      break;
  }
});
$("#backdrop").addEventListener("click", closeSheet);
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") closeSheet();
  if (e.key === "Enter" && e.target.id === "login-phone") $('[data-action="send-otp"]').click();
  if (e.key === "Enter" && e.target.id === "aiq") askAI(e.target.value);
  if (e.key === "Enter" && /^otp\d$/.test(e.target.id)) $('[data-action="verify-otp"]').click();
  if (e.key === "Backspace" && /^otp[1-3]$/.test(e.target.id) && !e.target.value) $("#otp" + (+e.target.id[3] - 1)).focus();
});

document.addEventListener("input", (e) => {
  const id = e.target.id;
  if (/^otp\d$/.test(id)) {
    e.target.value = e.target.value.replace(/\D/g, "").slice(-1);
    const n = +id[3];
    if (e.target.value && n < 3) $("#otp" + (n + 1)).focus();
    return;
  }
  if (id === "ob-range" || id === "ob-budget") {
    const v = +e.target.value || 0;
    S.budget = v;
    if (id === "ob-range") $("#ob-budget").value = v; else $("#ob-range").value = v;
    $("#ob-split").innerHTML = splitHTML(v / DAYS_IN_MONTH);
  }
  if (id === "pq") { placeUI.q = e.target.value; clearTimeout(window._pT); window._pT = setTimeout(loadPlaces, 200); }
  if (id === "q") { mealUI.query = e.target.value; clearTimeout(window._qT); window._qT = setTimeout(loadMeals, liveUI.on ? 700 : 250); }
  if (id === "p-daily") { S.parent.dailyLimit = +e.target.value; $("#dl-val").textContent = inr(S.parent.dailyLimit); save(); }
  if (id === "p-custom") { parentAmt = +e.target.value || 0; document.querySelectorAll("[data-pamt]").forEach((b) => b.classList.toggle("on", +b.dataset.pamt === parentAmt)); }
});
document.addEventListener("change", (e) => {
  const id = e.target.id;
  if (id === "set-budget") { S.budget = Math.max(500, +e.target.value || S.budget); save(); toast(`Budget updated to ${inr(S.budget)}`); }
  if (id === "set-veg") { S.vegOnly = e.target.checked; save(); }
  if (id === "liveOn") setLive(e.target.checked);
  if (id === "liveAddr") { liveUI.addr = e.target.value; SwiggyMCP.setLiveAddress(liveUI.addr); loadMeals(); }
  if (id === "p-auto") { S.parent.autoTopup = e.target.checked; save(); toast(e.target.checked ? "Weekly auto top-up on" : "Auto top-up off"); }
});

/* ---------- boot ---------- */
Promise.all(S.cart.map((c) => itemById(c.id))).then(render);
