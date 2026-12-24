// Money Month: your pay for the month as one violet salary bar, split into what you spent, what you saved and what is free, with a marker where spending should be by today. 20% of the pay is the savings goal, the rest is the spending limit, shared out over the days left as today's allowance. Taps log a spend or a saving, undo takes the last one back; the piggy bank bounces at each saving. Larger sizes add the month day by day and the plan of the pay.
const settingsOf = ctx => ctx.settings ?? Object.fromEntries(Object.entries(widget.settings).map(([key, s]) => [key, s.default]));
const FULL = { maxWidth: "infinity", maxHeight: "infinity" };
const system = ({ ground = { light: "#FFFFFF", dark: "#1F1F1F" }, well = { light: "#F4F4F4", dark: "#2C2C2C" }, ink = { light: "#1A1A1A", dark: "#EFEFEF" }, gray = { light: "#1A1A1AB3", dark: "#EFEFEFB3" }, accent = ink, muted = { light: "#1A1A1A9E", dark: "#EFEFEF8C" } } = {}) => {
  const t = (s, font, weight, o = {}) => Text(String(s), { font, weight, color: ink, lineLimit: 1, ...o }), pill = (label, color, { icon, font = 15, ...o }) => HStack({ spacing: 6, clip: "capsule", ...o }, icon ? Icon(icon, { font: 17, weight: "semibold", color }) : null, t(label, font, "semibold", { color, padding: { trailing: icon ? 4 : 0 } }));
  return { ground, well, ink, gray, accent, muted, t, second: (s, font = 15, o = {}) => t(s, font, "regular", { color: gray, ...o }),
    main: (label, action, args, o) => Button({ action, args, hidden: o?.hidden }, pill(label, ground, { height: 40, padding: { horizontal: 16 }, background: ink, ...o, hidden: undefined })),
    quiet: (label, action, args, o) => Button({ action, args, hidden: o?.hidden }, pill(label, ink, { height: 32, padding: { horizontal: 12 }, border: { color: { color: ink, opacity: 0.2 }, width: 1 }, ...o, hidden: undefined })),
    round: (icon, label, action, args, o) => Button({ action, args, hidden: o?.hidden }, Icon(icon, { label, font: 17, color: gray, width: 32, height: 32, ...o, hidden: undefined })),
    root: { containerBackground: { linear: [ground, ground] }, tint: accent, color: ink, lineGap: 3, padding: 4, ...FULL } }; };
// DATES, from start.js as they are.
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
const daysInMonth = (year, month) => partsOf(dayAt(year, month + 1, 0)).n;
const midnights = (now, n = 3) => Array.from({ length: n }, (_, i) => { const d = new Date(now); return { at: new Date(d.getFullYear(), d.getMonth(), d.getDate() + i + 1).getTime() + 1000, state: {} }; });

// THE LOOK: black and electric violet. Spent is violet, saved is lavender, free is the dark track.
const BLACK = "#06050A", INK = "#F4EEFF", SOFT = "#E9DDFFB8", FAINT = "#E9DDFF8C", VIOLET = "#A66BFF", LAV = "#DCCBFF", DIM = "#A66BFF61", TRACK = "#FFFFFF1F", PLUM = "#3A2560";
const { t, second, main, quiet, round, root } = system({ ground: BLACK, ink: INK, gray: SOFT, accent: VIOLET, muted: FAINT });
const LEFT = { maxWidth: "infinity", frameAlign: "leading" };
const SAVE_SHARE = 0.2;   // the savings goal: 20% of the pay
const fit = v => (Math.abs(v) >= 1e5 ? short(v) : money(v));   // a hero keeps its room with big sums
const money = v => (v < 0 ? "−" : "") + "₹" + Math.round(Math.abs(v)).toLocaleString("en-IN");
const short = v => (v < 0 ? "−" : "") + "₹" + ((a => (a >= 1e5 ? (a / 1e5).toFixed(1).replace(/\.0$/, "") + "L" : a >= 1000 ? (a / 1000).toFixed(1).replace(/\.0$/, "") + "K" : String(Math.round(a))))(Math.abs(v)));

// The month as numbers, by ctx.now: the limit, what was spent and saved, what is left for today.
const monthOf = ctx => {
  const { budget }= settingsOf(ctx), today = dayOf(ctx.now, ctx.timeZone), p = partsOf(today), first = dayAt(p.year, p.month, 1), dim = daysInMonth(p.year, p.month), left = first + dim - today, log = ctx.state.log || [];
  // The first month of use counts from its first day: the pay and the goal are shared out over the days that remain.
  const start = log.length && log[0][0] < first ? first : Math.max(first, Math.min(today, log.length ? log[0][0] : today)), frac = (first + dim - start) / dim;
  const mine = log.filter(e => e[0] >= first && e[0] <= today), of = (k, test = () => true) => mine.filter(e => e[1] === k && test(e)).reduce((a, e) => a + e[2], 0);
  const pay = Math.round(budget * frac), goal = Math.round(pay * SAVE_SHARE), limit = pay - goal, spent = of(0), saved = of(1), spentToday = of(0, e => e[0] === today);
  const allowance = Math.max(0, (limit - (spent - spentToday)) / left);
  return { budget, pay, frac, start, today, first, dim, left, goal, limit, spent, saved, spentToday, allowance, leftToday: allowance - spentToday, leftMonth: limit - spent, mine, p };
};

widget = {
  layout: 2,
  settings: {
    budget: { title: "Budget", type: "number", min: 5000, max: 2000000, step: 1000, default: 50000 },
    quickAddAmount: { title: "Quick add amount", type: "number", min: 10, max: 100000, step: 10, default: 200 },
  },
  initialState: { log: [] },
  refreshMinutes: 720,
  timeline(ctx) { return midnights(ctx.now); },
  actions: {
    spend(ctx, args) { ctx.state.log.push([dayOf(ctx.now, ctx.timeZone), 0, Math.max(1, +args?.amount || 200)]); while (ctx.state.log.length > 300) ctx.state.log.shift(); },
    save(ctx, args) { ctx.state.log.push([dayOf(ctx.now, ctx.timeZone), 1, Math.max(1, +args?.amount || 1000)]); while (ctx.state.log.length > 300) ctx.state.log.shift(); },
    undo(ctx) { ctx.state.log.pop(); },
  },
  leftOut: { small: ["save", "undo"], medium: ["undo"] },
  control: ctx => { const q = settingsOf(ctx).quickAddAmount, m = monthOf(ctx); return { title: "Spent " + short(q), value: short(Math.max(0, m.leftToday)) + " today", icon: "coins", action: "spend", args: { amount: q }, privacy: true }; },
  extraWide: ctx => widget.render(ctx),
  render(ctx) {
    const f = ctx.family, W = ctx.width, H = ctx.height, m = monthOf(ctx), q = settingsOf(ctx).quickAddAmount, big = Math.max(500, q * 5), wide = f === "extraWide", xl = f === "extraLarge";
    const canUndo = (ctx.state.log || []).length > 0, monthName = sayDay(m.today, ctx.locale, { month: "long" });
    const todayWord = m.leftToday >= 0 ? fit(m.leftToday) + " left today" : fit(-m.leftToday) + " over today";
    const pig = size => Icon("piggy-bank", { font: size, style: "duotone", color: VIOLET, fill: PLUM, label: "Saved " + Math.min(100, Math.floor(m.saved / m.goal * 100)) + " percent of the goal", effect: { value: m.saved } });
    // THE MOTIF: the salary bar. Spent, saved and free in rupees of the pay; the tick is where spending should be by today.
    const bar = (wd, h) => { const k = v => Math.max(0, Math.min(wd, wd * v / m.pay)), s1 = k(m.spent), s2 = Math.min(wd - s1, k(m.saved)), pace = k(m.limit * (m.today - m.start + 1) / (m.first + m.dim - m.start));
      return ZStack({ align: "leading", width: wd, height: h + 8, label: "Pay: " + short(m.spent) + " spent, " + short(m.saved) + " saved", privacy: true },
        Capsule({ fill: TRACK, width: wd, height: h }),
        HStack({ spacing: 0, clip: "capsule", width: wd, height: h, frameAlign: "leading" }, Rectangle({ fill: VIOLET, width: s1, animation: { curve: "spring", value: m.spent } }), Rectangle({ fill: LAV, width: s2, animation: { curve: "spring", value: m.saved } }), Spacer({ minLength: 0 })),
        Capsule({ fill: INK, width: 3, height: h + 8, offset: { x: Math.max(0, Math.min(wd - 3, pace - 1.5)) } })); };
    const legend = (font, wd) => HStack({ spacing: 12, width: wd }, [[VIOLET, short(m.spent) + " spent"], [LAV, short(m.saved) + " saved"], [TRACK, short(Math.max(0, m.pay - m.spent - m.saved)) + " free"]].map(([c, s]) =>
      HStack({ spacing: 6 }, Circle({ fill: c, width: 8, height: 8 }), second(s, font, { privacy: true, fixedSize: true }))));
    const spendBtn = (label, o = {}) => main("− " + label, "spend", { amount: q }, { background: VIOLET, ...o });
    const base = { ...root, design: "rounded", spacing: 0, align: "leading" };
    if (f === "small") return VStack({ ...base, spacing: 0 },
      HStack({ spacing: 8, align: "top", ...LEFT }, VStack({ align: "leading", spacing: 0, ...LEFT }, second(m.leftToday >= 0 ? "Left today" : "Over today", 15), t(fit(Math.abs(m.leftToday)), 20, "bold", { minScale: 0.8, contentTransition: "numericText", privacy: true, ...LEFT })), pig(28)),
      Spacer({ minLength: 8 }), bar(122, 10), Spacer({ minLength: 8 }), spendBtn(short(q), { height: 36, maxWidth: "infinity", margin: { horizontal: -4, bottom: -4 } }));
    if (f === "medium") { const lw = W - 40 - 108;
      return HStack({ ...base, spacing: 12, align: "bottom" },
        VStack({ align: "leading", spacing: 0, width: lw, maxHeight: "infinity" }, HStack({ spacing: 10, ...LEFT }, pig(36), VStack({ align: "leading", spacing: 0, ...LEFT }, second("Left to spend", 15, LEFT),
          t(fit(m.leftMonth), 28, "bold", { minScale: 0.8, contentTransition: "numericText", privacy: true, ...LEFT }))),
          second(todayWord, 15, { privacy: true, padding: { top: 4 }, ...LEFT }), Spacer({ minLength: 6 }), bar(lw, 12)),
        VStack({ spacing: 8, width: 96, margin: { trailing: -4, bottom: -4 } }, spendBtn(short(q), { height: 36, maxWidth: "infinity" }), quiet("Save " + short(big), "save", { amount: big }, { font: 13, height: 32, maxWidth: "infinity" }))); }
    // The month: what is left to spend, day by day (violet), against the even pace down to zero (dashed). It starts full on the first day.
    const days = (wd, h) => { const si = m.start - m.first, ti = m.today - m.first, x = i => (m.dim - 1 > si ? (i - si) / (m.dim - 1 - si) : 0), y = v => 0.06 + 0.88 * (1 - Math.max(0, Math.min(1, v / Math.max(1, m.limit))));
      let c = 0; const pts = []; for (let i = si; i <= ti; i++) { c += m.mine.filter(e => e[1] === 0 && e[0] === m.first + i).reduce((a, e) => a + e[2], 0); pts.push([x(i), y(m.limit - c)]); }
      const line = [["M", x(si), y(m.limit)], ...pts.map(([px, py]) => ["L", px, py])], last = pts[pts.length - 1] ?? [x(si), y(m.limit)];
      return VStack({ align: "leading", spacing: 8, width: wd }, t(money(m.leftMonth) + " left of " + money(m.limit), 15, "semibold", { minScale: 0.85, privacy: true, ...LEFT }),
        ZStack({ align: "topLeading", width: wd, height: h, label: "Left to spend through the month", privacy: true },
          Path({ d: [["M", 0, 1], ["L", 1, 1]], stroke: TRACK, lineWidth: 1, width: wd, height: h }),
          Path({ d: [["M", x(si), y(m.limit)], ["L", 1, y(0)]], stroke: SOFT, lineWidth: 1.5, dash: [4, 4], width: wd, height: h }),
          Path({ d: line, stroke: VIOLET, lineWidth: 3, lineCap: "round", lineJoin: "round", width: wd, height: h, animation: { curve: "spring", value: m.spent } }),
          Circle({ fill: VIOLET, width: 10, height: 10, offset: { x: last[0] * wd - 5, y: last[1] * h - 5 }, animation: { curve: "spring", value: m.spent } })),
        HStack({ spacing: 0, width: wd }, second(sayDay(m.start, ctx.locale, { month: "short", day: "numeric" }), 13), Spacer({ minLength: 0 }), second("dashed: even pace", 13), Spacer({ minLength: 0 }), second(sayDay(m.first + m.dim - 1, ctx.locale, { month: "short", day: "numeric" }), 13))); };
    // The plan of the pay: what comes in, what may go, what stays.
    const plan = wd => VStack({ align: "leading", spacing: 0, width: wd }, t(m.frac < 1 ? "Plan from " + sayDay(m.start, ctx.locale, { month: "short", day: "numeric" }) + " · " + money(m.budget) + " a month" : "Plan for " + money(m.pay) + " a month", 15, "semibold", { privacy: true, padding: { bottom: 4 }, ...LEFT }),
      [[VIOLET, "Spend up to " + money(m.limit), short(m.spent) + " spent"], [LAV, "Save " + money(m.goal), short(m.saved) + " saved"]].map(([c, a, b]) =>
        HStack({ spacing: 10, height: 34, maxWidth: "infinity" }, Circle({ fill: c, width: 10, height: 10 }), second(a, 15, { privacy: true, ...LEFT }), t(b, 15, "semibold", { privacy: true }))));
    const col = wide ? (W - 40 - 32) / 2 : W - 40;
    const hero = HStack({ spacing: 14, align: "center", width: col }, pig(64), VStack({ align: "leading", spacing: 2, ...LEFT }, second("Left to spend", 15, LEFT),
      t(fit(m.leftMonth), 34, "bold", { minScale: 0.8, contentTransition: "numericText", privacy: true, ...LEFT }), second(todayWord + " · " + m.left + (m.left === 1 ? " day" : " days") + " to go", 15, { minScale: 0.8, privacy: true, padding: { top: 2 }, ...LEFT })));
    const salary = VStack({ align: "leading", spacing: 8, width: col }, bar(col, 14), legend(13, col));
    const controls = HStack({ spacing: 8, width: col + 8, margin: { horizontal: -4 } }, spendBtn(short(q), { maxWidth: "infinity" }),
      quiet("Save " + short(big), "save", { amount: big }), round("arrow-bend-up-left", "Undo", "undo", null, { hidden: !canUndo, color: INK, width: 40, height: 40, border: { color: { color: INK, opacity: 0.3 }, width: 1 }, clip: "circle" }));
    if (wide) return HStack({ ...base, spacing: 32, align: "top" }, VStack({ align: "leading", spacing: 14, width: col }, hero, salary, controls, plan(col)), days(col, H - 40 - 60));
    return VStack({ ...base, spacing: 14 }, hero, salary, controls, xl ? plan(col) : null, days(col, xl ? H - 40 - 318 - 106 + 50 : 50));
  },
  lockScreen: {
    circular: ctx => { const m = monthOf(ctx); return Gauge({ value: Math.min(m.saved, m.goal), min: 0, max: m.goal, valueLabel: Math.min(100, Math.floor(m.saved / m.goal * 100)) + "%", label: "Saved", style: "circularCapacity", privacy: true }); },
    rectangular: ctx => { const m = monthOf(ctx);
      return VStack({ align: "leading", spacing: 0, maxWidth: "infinity", frameAlign: "leading" }, Text("Money today", { font: 15, weight: "semibold", lineLimit: 1 }),
        Text(m.leftToday >= 0 ? short(m.leftToday) + " left to spend" : short(-m.leftToday) + " over", { font: 15, lineLimit: 1, minScale: 0.6, privacy: true }),
        Text(short(m.saved) + " of " + short(m.goal) + " saved", { font: 15, lineLimit: 1, minScale: 0.6, color: "secondary", privacy: true })); },
    inline: ctx => { const m = monthOf(ctx); return Text(m.leftToday >= 0 ? short(m.leftToday) + " left today" : short(-m.leftToday) + " over today"); },
  },
};
