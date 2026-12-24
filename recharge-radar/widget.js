// Recharge Radar: the prepaid plan as an old scratch-card recharge coupon on a sunburst.
// The scratched hole shows the days to the plan's end, the tear-off tabs each day of the plan, the stub the price.
// Copy this line, and read values only by it: ctx.settings can be missing.
const settingsOf = ctx => ctx.settings ?? Object.fromEntries(Object.entries(widget.settings).map(([key, s]) => [key, s.default]));

const FULL = { maxWidth: "infinity", maxHeight: "infinity" };
const pin = (...kids) => ZStack({ align: "topLeading", ...FULL, frameAlign: "topLeading" }, kids);
const box = (x, y, w, h, ...kids) => ZStack({ align: "topLeading", width: w, height: h, frameAlign: "topLeading", offset: { x, y } }, kids);
const DAY = 86400000;
const dayAt = (year, month, day) => Date.UTC(year, month - 1, day) / DAY;
const FORMATS = new Map(), formatOf = (locale, options) => { const key = locale + JSON.stringify(options); if (!FORMATS.has(key)) FORMATS.set(key, new Intl.DateTimeFormat(locale, options)); return FORMATS.get(key); };
const dayOf = (when, zone) => {
  if (typeof when === "string" && /^\d{4}-\d{2}-\d{2}([T ][\d:.]+)?$/.test(when)) return dayAt(+when.slice(0, 4), +when.slice(5, 7), +when.slice(8, 10));
  if (typeof when === "number" && Math.abs(when) < 1e7) return when;
  const date = new Date(typeof when === "number" && when >= 1e9 && when < 4e9 ? when * 1000 : when ?? NaN), p = {};
  if (isNaN(date)) return NaN;
  for (const { type, value } of formatOf("en-US", { timeZone: zone, year: "numeric", month: "numeric", day: "numeric" }).formatToParts(date)) p[type] = +value;
  return dayAt(p.year, p.month, p.day);
};
const partsOf = day => { const d = new Date(day * DAY); return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, n: d.getUTCDate(), weekday: d.getUTCDay() }; };
const sayDay = (day, locale, options = { weekday: "short", month: "short", day: "numeric" }) => formatOf(locale, { ...options, timeZone: "UTC" }).format(new Date(day * DAY));
const count = (n, one, many = one + "s") => n + " " + (+n === 1 ? one : many);
const midnights = (now, n = 3) => Array.from({ length: n }, (_, i) => { const d = new Date(now); return { at: new Date(d.getFullYear(), d.getMonth(), d.getDate() + i + 1).getTime() + 1000, state: {} }; });

// Palette: an emerald sunburst that turns brick red when the plan is about to run out, a coral coupon, a peach stub, a silver scratch panel.
const P = (light, dark) => ({ light, dark });
const CALM = { base: P("#0D5E49", "#093F32"), ray: P("#13785C", "#0E5141") }, ALARM = { base: P("#7A2116", "#4E130D"), ray: P("#93301F", "#621A12") };
const CORAL = P("#FF8A70", "#F27D63"), PEACH = P("#FFD8C6", "#F6CDB9"), PAPER = P("#FFEADF", "#F8E0D3"), SILVER = "#C9CED6", HOLE = "#FFF3EC", CREAM = "#FFF3EC";
const INK = "#3D0F08", GRAY = "#3D0F08CC", FAINT = "#3D0F0826", HERO = "#A82814", HOT = "#C8102E";
const LINKS = [[/jio/i, "https://www.jio.com/selfcare/recharge/mobility/"], [/airtel/i, "https://www.airtel.in/recharge-online"], [/\bvi\b|vodafone|idea/i, "https://www.myvi.in/prepaid/online-mobile-recharge"], [/bsnl/i, "https://portal2.bsnl.in/myportal/quickrecharge.do"]];
const money = n => "₹" + new Intl.NumberFormat("en-IN", { maximumFractionDigits: n < 100 ? 2 : 0 }).format(n);
const t = (s, font, weight, color = INK, o = {}) => Text(String(s), { font, weight, color, lineLimit: 1, ...o });

// Everything a size needs about the plan, worked out once.
const planOf = ctx => {
  const s = settingsOf(ctx), V = parseInt(s.option) || 28, today = dayOf(ctx.now, ctx.timeZone);
  const typed = s.date ? dayOf(s.date) : NaN, kept = typeof ctx.state.due === "number" ? ctx.state.due : NaN;
  const due = isNaN(typed) ? kept : isNaN(kept) ? typed : Math.max(typed, kept), has = !isNaN(due), n = has ? due - today : NaN;
  const op = String(s.text ?? "").trim(), price = Math.max(0, +s.number || 0);
  const url = (LINKS.find(([re]) => re.test(op)) ?? [0, "https://www.google.com/search?q=" + encodeURIComponent((op || "prepaid") + " mobile recharge")])[1];
  const used = has ? Math.min(Math.max(V - n, 0), V) : 0, weeks = V > 31, cells = weeks ? Math.ceil(V / 7) : V, usedCells = weeks ? Math.floor(used / 7) : used;
  const log = ctx.state.log ?? [], undo = log.length > 0 && log.at(-1).day === today;
  return { s, V, today, due, has, n, op, price, url, cells, usedCells, undo, alarm: has && n <= 3, date: d => sayDay(d, ctx.locale, { day: "numeric", month: "short", year: "numeric" }) };
};
const heroOf = p => !p.has ? "–" : p.n > 1 ? count(p.n, "day") : p.n === 1 ? "1 day" : p.n === 0 ? "Today" : "Expired";
const labelOf = p => !p.has ? "No end date yet" : p.n < 0 ? "Ended " + p.date(p.due) : "Due " + p.date(p.due);

// The sunburst: rays from a point behind the stub, cut at the widget's edge. One Path for the light rays.
const rays = (W, H, cx, cy, look) => {
  const N = 28, hit = a => { const dx = Math.cos(a), dy = Math.sin(a), ts = [dx > 0 ? (W - cx) / dx : dx < 0 ? -cx / dx : Infinity, dy > 0 ? (H - cy) / dy : dy < 0 ? -cy / dy : Infinity], k = ts[0] < ts[1] ? 0 : 1, tt = ts[k];
    return { x: cx + dx * tt, y: cy + dy * tt, e: k === 0 ? (dx > 0 ? 1 : 3) : (dy > 0 ? 2 : 0) }; };
  const CORNER = { "0,1": [W, 0], "1,2": [W, H], "2,3": [0, H], "3,0": [0, 0] }, d = [];
  for (let i = 0; i < N; i += 2) {
    d.push(["M", cx / W, cy / H]); let last = null;
    for (let j = 0; j <= 4; j++) { const q = hit((i + j / 4) / N * 2 * Math.PI); if (last && last.e !== q.e) { const c = CORNER[last.e + "," + q.e]; if (c) d.push(["L", c[0] / W, c[1] / H]); } d.push(["L", q.x / W, q.y / H]); last = q; }
    d.push(["Z"]);
  }
  return Path({ d, fill: look.ray, width: W, height: H });
};

// The scratched-open hole: a wavy patch of bare card in the silver.
const wave = (d, x0, y0, x1, y1, k, ax, ay) => { for (let j = 1; j <= k; j++) { const s = j % 2 ? 1 : -1, m = (j - 0.5) / k, e = j / k; d.push(["Q", x0 + (x1 - x0) * m + ax * s, y0 + (y1 - y0) * m + ay * s, x0 + (x1 - x0) * e, y0 + (y1 - y0) * e]); } return d; };
const HOLE_D = (() => { const d = [["M", 0.035, 0.1]]; wave(d, 0.035, 0.1, 0.955, 0.08, 9, 0, 0.035); wave(d, 0.955, 0.08, 0.965, 0.92, 4, 0.012, 0); wave(d, 0.965, 0.92, 0.035, 0.9, 9, 0, 0.035); wave(d, 0.035, 0.9, 0.035, 0.1, 3, 0.01, 0); d.push(["Z"]); return d; })();
const panel = (p, w, h, font) => ZStack({ width: w, height: h, align: "leading" },
  RoundedRectangle({ radius: 12, fill: SILVER }),
  p.has ? Path({ d: HOLE_D, fill: HOLE, width: w, height: h }) : null,
  t(heroOf(p), p.n > 99 ? Math.min(font, 28) : font, "bold", p.alarm ? HOT : p.has ? HERO : INK, { minScale: 0.6, accentable: true, contentTransition: "numericText", padding: { leading: 12 }, maxWidth: w * 0.9, frameAlign: "leading" }));

// The tear-off tabs: one for each day of the plan (each week for a long plan); torn ones are faint, today has a ring.
const tabs = (p, w) => { const cols = Math.ceil(p.cells / 2), cs = Math.min(w / cols, 13);
  return Dots({ data: Array.from({ length: p.cells }, (_, i) => (p.has && i >= p.usedCells ? 1 : 0)), columns: cols, gap: 0.3, shape: "rounded", color: CREAM, empty: FAINT, today: p.has && p.n >= 0 ? Math.min(p.usedCells, p.cells - 1) : undefined, width: cs * cols, height: cs * 2, label: p.has ? count(Math.max(p.cells - p.usedCells, 0), p.cells === p.V ? "day" : "week") + " left of the plan" : "Plan not started" }); };

const button = (p, h, o = {}) => Button({ action: p.undo ? "undo" : "recharge" },
  HStack({ spacing: 6, height: h, maxWidth: "infinity", background: INK, clip: "capsule", ...o },
    p.undo ? Icon("arrow-bend-up-left", { font: 13, weight: "semibold", color: PEACH }) : null, t(p.undo ? "Undo" : "Recharged", 13, "semibold", PEACH)));

// The coupon: coral body (a Link to the operator's recharge page) and peach stub, with punched notches and a perforation.
const coupon = (p, look, CW, CH) => {
  const BW = Math.round(CW * 0.64), SW = CW - BW, inner = BW - 24, notch = (y, from) => box(BW - 8, y, 16, 8, Path({ d: [["M", from ? 0 : 1, from], ["A", 0.5, from, 1, from ? 180 : 0, from ? 360 : 180], ["Z"]], fill: look.base, width: 16, height: 8 }));
  return ZStack({ align: "topLeading", width: CW, height: CH },
    HStack({ spacing: 0, width: CW, height: CH, cornerRadius: "concentric" },
      ZStack({ align: "topLeading", width: BW, height: CH }, Rectangle({ fill: CORAL }),
        Link(p.url, VStack({ align: "leading", spacing: 0, padding: 12, width: BW, height: CH, frameAlign: "topLeading" },
          t(labelOf(p), 15, "regular", GRAY, { minScale: 0.87, maxWidth: inner, frameAlign: "leading" }), Spacer({ minLength: 2, maxHeight: 2 }),
          panel(p, inner, 54, 34), Spacer({ minLength: 6 }), tabs(p, inner)))),
      ZStack({ align: "topLeading", width: SW, height: CH }, Rectangle({ fill: PEACH }),
        VStack({ align: "leading", spacing: 1, padding: 10, width: SW, height: CH, frameAlign: "topLeading" },
          t(p.op && p.op.length * 9.5 <= SW - 20 ? p.op : "Prepaid", 15, "regular", GRAY, { maxWidth: SW - 20, frameAlign: "leading" }),
          t(p.price ? money(p.price) : "₹ –", 20, "bold", INK, { minScale: 0.8, maxWidth: SW - 20, frameAlign: "leading" }),
          Spacer({ minLength: 8 }), t(p.V + "-day plan", 15, "regular", GRAY, { minScale: 0.87, maxWidth: SW - 20, frameAlign: "leading" }), Spacer({ minLength: 6, maxHeight: 6 }), button(p, 36)))),
    notch(0, 0), notch(CH - 8, 1),
    box(BW - 1, 10, 2, CH - 20, Path({ d: [["M", 0.5, 0], ["L", 0.5, 1]], stroke: FAINT, lineWidth: 1.5, dash: [4, 4], width: 2, height: CH - 20 })));
};

// The paper slip under the coupon: the next recharge dates, at this plan's length.
const slip = (p, ctx, w, h) => {
  const start = p.has && p.n >= 0 ? p.due : p.today + p.V, rows = Math.max(1, Math.floor((h - 24 - 28) / 36)), pitch = Math.floor((h - 24 - 28) / rows);
  const row = i => { const d = start + i * p.V, k = d - p.today;
    return HStack({ spacing: 8, height: pitch, maxWidth: "infinity" }, Circle({ fill: i ? FAINT : HERO, width: 8, height: 8 }),
      t(sayDay(d, ctx.locale, { weekday: "short", day: "numeric", month: "short", year: "numeric" }), 15, i ? "regular" : "semibold", INK, { maxWidth: "infinity", frameAlign: "leading" }),
      t(k === 0 ? "today" : k === 1 ? "tomorrow" : "in " + count(k, "day"), 13, "regular", GRAY, { fixedSize: true })); };
  return ZStack({ align: "topLeading", width: w, height: h }, RoundedRectangle({ radius: "concentric", fill: PAPER, width: w, height: h }),
    VStack({ align: "leading", spacing: 0, padding: { horizontal: 14, vertical: 12 }, width: w, height: h, frameAlign: "topLeading" },
      HStack({ height: 20, spacing: 8, maxWidth: "infinity" }, t((p.has && p.n >= 0 ? "Next recharges" : "If you recharge today"), 17, "semibold", INK, { maxWidth: "infinity", frameAlign: "leading" }),
        p.price ? t(money(p.price / p.V) + " a day", 13, "regular", GRAY, { fixedSize: true }) : null),
      Spacer({ minLength: 8, maxHeight: 8 }), Array.from({ length: rows }, (_, i) => row(i))));
};

// A year at this plan: how many recharges, what they cost, and in which months they fall.
const year = (p, ctx, w, h) => {
  const first = p.has && p.n >= 0 ? p.due : p.today + p.V, months = Array(12).fill(0), now = partsOf(first);
  let n = 0; for (let d = first; ; d += p.V) { const q = partsOf(d), m = (q.year - now.year) * 12 + q.month - now.month; if (m >= 12) break; months[m]++; n++; }
  const label = m => formatOf(ctx.locale, { month: "narrow", timeZone: "UTC" }).format(new Date(Date.UTC(now.year, now.month - 1 + m, 1)));
  const cw = w - 28, cs = Math.min(cw / 12, (h - 102) / 2);
  return ZStack({ align: "topLeading", width: w, height: h }, RoundedRectangle({ radius: "concentric", fill: PAPER, width: w, height: h }),
    VStack({ align: "leading", spacing: 4, padding: { horizontal: 14, vertical: 12 }, width: w, height: h, frameAlign: "topLeading" },
      t("A year on this plan", 15, "regular", GRAY), t(count(n, "recharge") + (p.price ? " · " + money(n * p.price) : ""), 20, "bold"), Spacer({ minLength: 8 }),
      Dots({ data: [...months.map(c => (c >= 1 ? 1 : 0)), ...months.map(c => (c >= 2 ? 1 : 0))], columns: 12, gap: 0.3, shape: "rounded", color: HERO, empty: FAINT, width: cs * 12, height: cs * 2, label: count(n, "recharge") + " in the next 12 months" }),
      HStack({ spacing: 0, width: cs * 12 }, months.map((_, m) => t(label(m), 13, "regular", GRAY, { maxWidth: "infinity", textAlign: "center" })))));
};

const small = (p, look, W, H) => box(16, 16, W - 32, H - 32, ZStack({ align: "topLeading", width: W - 32, height: H - 32 }, RoundedRectangle({ radius: "concentric", fill: CORAL }),
  VStack({ align: "leading", spacing: 0, padding: 8, width: W - 32, height: H - 32, frameAlign: "topLeading" },
    HStack({ height: 32, spacing: 4, maxWidth: "infinity" }, t(p.has ? "Recharge in" : "No end date", 13, "regular", GRAY, { maxWidth: "infinity", frameAlign: "leading" }),
      Button({ action: p.undo ? "undo" : "recharge" }, Icon(p.undo ? "arrow-bend-up-left" : "lightning", { font: 17, style: p.undo ? undefined : "fill", color: PEACH, width: 32, height: 32, background: INK, clip: "circle", label: p.undo ? "Undo" : "Recharged" }))),
    Spacer({ minLength: 6 }), Link(p.url, panel(p, W - 48, 44, 28)), Spacer({ minLength: 6 }),
    t(p.has ? p.date(p.due) : p.V + "-day plan", 13, "regular", GRAY))));

widget = {
  layout: 2,
  settings: {
    date: { title: "Plan ends on", type: "date", default: null },
    option: { title: "Plan length", type: "list", choices: ["28 days", "30 days", "56 days", "84 days", "90 days", "365 days"], default: "28 days" },
    number: { title: "Plan price (₹)", type: "number", min: 0, max: 9999, step: 1, default: 0 },
    text: { title: "Operator", type: "text", default: "" },
  },
  initialState: { due: null, log: [] },
  refreshMinutes: 720,
  timeline(ctx) { return midnights(ctx.now); },
  relevantNow(ctx) { const p = planOf(ctx); return p.has && p.n <= 2; },
  actions: {
    // A recharge before the end queues the new plan after the old one, as Jio and others do; one queued plan at most.
    recharge(ctx) { const p = planOf(ctx); if (p.undo) return; const base = p.has && p.due >= p.today ? p.due : p.today, due = Math.min(base + p.V, p.today + 2 * p.V);
      ctx.state.log = [...(ctx.state.log ?? []), { day: p.today, prev: ctx.state.due ?? null, due }].slice(-30); ctx.state.due = due; },
    undo(ctx) { const p = planOf(ctx), log = ctx.state.log ?? []; if (!p.undo) return; ctx.state.due = log.at(-1).prev; ctx.state.log = log.slice(0, -1); },
  },
  render(ctx) {
    const f = ctx.family, W = ctx.width, H = ctx.height, p = planOf(ctx), look = p.alarm ? ALARM : CALM;
    const root = { containerBackground: { linear: [look.base, look.base] }, tint: CORAL, color: CREAM, lineGap: 3, fullBleed: true, padding: 0, align: "topLeading", ...FULL };
    if (f === "small") return ZStack(root, rays(W, H, W * 0.5, H * 0.5, look), small(p, look, W, H));
    if (f === "medium") return ZStack(root, rays(W, H, W * 0.8, H * 0.5, look), box(16, 16, W - 32, H - 32, coupon(p, look, W - 32, H - 32)));
    if (f === "extraWide") { const cw = Math.floor((W - 56) / 2);
      return ZStack(root, rays(W, H, W * 0.5, H * 0.3, look), box(16, 16, cw, 140, coupon(p, look, cw, 140)), box(16, 168, cw, H - 184, year(p, ctx, cw, H - 184)), box(40 + cw, 16, W - 56 - cw, H - 32, slip(p, ctx, W - 56 - cw, H - 32))); }
    const CW = W - 32, rest = f === "extraLarge" ? H - 184 - 158 : H - 184;
    return ZStack(root, rays(W, H, W * 0.8, 86, look), box(16, 16, CW, 140, coupon(p, look, CW, 140)), box(16, 168, CW, rest, slip(p, ctx, CW, rest)),
      f === "extraLarge" ? box(16, H - 162, CW, 146, year(p, ctx, CW, 146)) : null);
  },
  extraWide: ctx => widget.render(ctx),
  lockScreen: {
    circular: ctx => { const p = planOf(ctx); return p.has ? Gauge({ value: Math.min(Math.max(p.n, 0), p.V), min: 0, max: p.V, valueLabel: String(Math.max(p.n, 0)), label: "Days", style: "circularCapacity" }) : VStack({ spacing: 0 }, Icon("lightning", { font: 17, label: "Recharge" }), Text("–", { font: 15, lineLimit: 1 })); },
    rectangular: ctx => { const p = planOf(ctx);
      return VStack({ align: "leading", spacing: 0, maxWidth: "infinity", frameAlign: "leading" }, Text("Recharge", { font: 15, weight: "semibold", lineLimit: 1 }),
        Text(p.has ? (p.n < 0 ? "Plan expired" : heroOf(p) === "Today" ? "Due today" : heroOf(p) + " left") : "No end date yet", { font: 15, lineLimit: 1, minScale: 0.6 }),
        p.has ? Progress({ value: Math.min(Math.max(p.n, 0), p.V), total: p.V }) : Text(p.V + "-day plan", { font: 15, lineLimit: 1, color: "secondary" })); },
    inline: ctx => { const p = planOf(ctx); return Text(!p.has ? "Recharge date not set" : p.n < 0 ? "Recharge expired" : p.n === 0 ? "Recharge due today" : "Recharge in " + heroOf(p)); },
  },
};
