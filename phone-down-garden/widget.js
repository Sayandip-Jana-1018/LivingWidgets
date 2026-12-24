// Phone-Down Garden: time with the phone put down grows a garden of Matisse paper cut-out leaves.
// Each leaf is one phone-down session, as tall as it lasted; a session as long as the focus length earns a tangerine blossom.
// Copy this line, and read values only by it: ctx.settings can be missing.
const settingsOf = ctx => ctx.settings ?? Object.fromEntries(Object.entries(widget.settings).map(([key, s]) => [key, s.default]));

const box = (x, y, w, h, ...kids) => ZStack({ align: "topLeading", width: w, height: h, frameAlign: "topLeading", offset: { x, y } }, kids);
const DAY = 86400000;
const dayAt = (year, month, day) => Date.UTC(year, month - 1, day) / DAY;
const FORMATS = new Map(), formatOf = (locale, options) => { const key = locale + JSON.stringify(options); if (!FORMATS.has(key)) FORMATS.set(key, new Intl.DateTimeFormat(locale, options)); return FORMATS.get(key); };
const dayOf = (when, zone) => {
  if (typeof when === "number" && Math.abs(when) < 1e7) return when;
  const date = new Date(when ?? NaN), p = {};
  if (isNaN(date)) return NaN;
  for (const { type, value } of formatOf("en-US", { timeZone: zone, year: "numeric", month: "numeric", day: "numeric" }).formatToParts(date)) p[type] = +value;
  return dayAt(p.year, p.month, p.day);
};
const sayDay = (day, locale, options = { weekday: "short", month: "short", day: "numeric" }) => formatOf(locale, { ...options, timeZone: "UTC" }).format(new Date(day * DAY));
const count = (n, one, many = one + "s") => n + " " + (+n === 1 ? one : many);
const daysFrom = (first, n) => Array.from({ length: n }, (_, i) => first + i);
const clock = (ms, ctx) => formatOf(ctx.locale, { hour: "numeric", minute: "2-digit", hour12: ctx.units.hours === 12, timeZone: ctx.timeZone }).format(new Date(ms));
const span = m => (m < 60 ? Math.round(m) + "m" : Math.floor(m / 60) + "h" + (Math.round(m % 60) ? " " + Math.round(m % 60) + "m" : ""));

// Palette: a bubblegum ground (deep plum at night), Matisse greens, a tangerine blossom with a sun-yellow heart.
const P = (light, dark) => ({ light, dark });
const GROUND = P("#FF7FAE", "#2A0A1E"), INK = P("#06261D", "#FFF1E6"), SOFT = P("#06261DCC", "#FFF1E6CC"), GHOST = P("#06261D1F", "#FFF1E626");
const LEAF = P("#1F7A4D", "#34A86C"), DEEP = P("#0E5A3A", "#1F7A4D"), FRESH = P("#B4E33D", "#B4E33D"), TANGERINE = "#FF9F1C", SUN = "#FFE066";
const t = (s, font, weight, color = INK, o = {}) => Text(String(s), { font, weight, color, lineLimit: 1, ...o });

// A Matisse leaf in 0...1 of its box: three pointed lobes a side, the right ones higher than the left.
const LEAF_D = [["M", 0.5, 1], ["Q", 0.25, 0.95, 0.06, 0.8], ["Q", 0.3, 0.8, 0.4, 0.68], ["Q", 0.18, 0.62, 0.1, 0.48], ["Q", 0.32, 0.5, 0.42, 0.4], ["Q", 0.24, 0.32, 0.22, 0.18], ["Q", 0.38, 0.12, 0.5, 0], ["Q", 0.66, 0.14, 0.8, 0.3], ["Q", 0.66, 0.36, 0.58, 0.46], ["Q", 0.84, 0.5, 0.92, 0.62], ["Q", 0.7, 0.66, 0.6, 0.74], ["Q", 0.82, 0.8, 0.9, 0.9], ["Q", 0.7, 0.96, 0.5, 1], ["Z"]];
// A blossom: 6 round petals round a yellow heart.
const PETALS_D = Array.from({ length: 6 }, (_, i) => { const a = i * Math.PI / 3, x = 0.5 + Math.cos(a) * 0.27, y = 0.5 + Math.sin(a) * 0.27; return [["M", x + 0.22, y], ["A", x, y, 0.22, 0, 360], ["Z"]]; }).flat();
const HEART_D = [["M", 0.68, 0.5], ["A", 0.5, 0.5, 0.18, 0, 360], ["Z"]];
const blossom = s => ZStack({ width: s, height: s }, Path({ d: PETALS_D, fill: TANGERINE, width: s, height: s }), Path({ d: HEART_D, fill: SUN, width: s, height: s }));

// What every size needs, worked out once.
const gardenOf = ctx => {
  const s = settingsOf(ctx), focus = Math.max(5, +s.focusLength || 25), goal = Math.max(10, +s.dailyGoal || 120), today = dayOf(ctx.now, ctx.timeZone);
  const log = ctx.state.log ?? [], run = typeof ctx.state.run === "number" ? ctx.state.run : null, on = run !== null;
  const minsOf = d => log.filter(x => x.d === d).reduce((a, x) => a + x.m, 0), done = minsOf(today), elapsed = on ? Math.max(0, (ctx.now - run) / 60000) : 0;
  return { s, focus, goal, today, log, run, on, done, elapsed, minsOf, todays: log.filter(x => x.d === today) };
};

// The bouquet: one leaf per session of today, fanned from a point under the bottom edge, as long as the session lasted.
// A session as long as the focus length wears a blossom at its tip; the live session is a lime leaf that grows by steps.
const leafD = (bx, by, L, wd, th, w, h) => { const c = Math.cos(th), s = Math.sin(th);
  return LEAF_D.map(([k, ...v]) => { const out = [k]; for (let i = 0; i < v.length; i += 2) { const lx = (v[i] - 0.5) * wd, ly = (v[i + 1] - 1) * L; out.push((bx + lx * c - ly * s) / w, (by + lx * s + ly * c) / h); } return out; }); };
const bouquet = (g, w, h, n, base = 0.6) => {
  const items = g.todays.slice(-(g.on ? n - 1 : n)).map(x => ({ m: x.m, live: false }));
  if (g.on) items.push({ m: g.elapsed, live: true });
  const bx = w * base, by = h + 6, Lmax = h * 0.8, groups = { a: [], b: [], live: [], ghost: [] }, buds = [], R = 180 / Math.PI;
  const left = -Math.min(34, R * Math.asin(Math.min(1, Math.max(0, bx - 22 - Lmax * 0.08) / Lmax))), right = Math.min(20, R * Math.asin(Math.min(1, Math.max(0, w - bx - 30) / Lmax)));
  // Before the first session: the shape of a full leaf, faint, over a seedling of two small leaves.
  if (!items.length) { const mid = (left + right) / 2 / R; groups.ghost.push(...leafD(bx, by, Lmax, Lmax * 0.55, mid, w, h)); [-24, 22].forEach((a, i) => groups[i ? "b" : "a"].push(...leafD(bx, by, Lmax * 0.3, Lmax * 0.2, mid + a / R, w, h))); }
  items.forEach((it, i) => {
    const th = (items.length === 1 ? (left + right) / 2 : left + (right - left) * i / (items.length - 1)) / R, L = Lmax * (0.45 + 0.55 * Math.min(1, it.m / (2 * g.focus)));
    groups[it.live ? "live" : i % 2 ? "b" : "a"].push(...leafD(bx, by, L, L * 0.55, th, w, h));
    if (it.m >= g.focus) { const bs = Math.min(34, L * 0.32); buds.push(box(bx + L * Math.sin(th) - bs / 2, by - L * Math.cos(th) - bs / 2, bs, bs, blossom(bs))); }
  });
  const paint = (d, fill) => (d.length ? Path({ d, fill, width: w, height: h }) : null);
  return ZStack({ align: "topLeading", width: w, height: h, label: count(g.todays.length, "session") + " today" + (g.on ? ", one growing now" : "") },
    paint(groups.ghost, GHOST), paint(groups.a, LEAF), paint(groups.b, DEEP), paint(groups.live, FRESH), buds);
};
const legend = (g, w, h) => { const row = (art, text) => HStack({ spacing: 12, width: w }, ZStack({ width: 28, height: 36, align: "leading", frameAlign: "leading" }, art), t(text, 15, "regular", INK, { lineLimit: 2, maxWidth: "infinity", frameAlign: "leading" }));
  return VStack({ align: "leading", spacing: 0, width: w, height: h }, t("How it grows", 15, "semibold"), Spacer({ minLength: 8 }),
    row(Path({ d: LEAF_D, fill: LEAF, width: 22, height: 36 }), "A leaf each time it is down"), Spacer({ minLength: 8 }),
    row(blossom(28), "A blossom after " + span(g.focus)), Spacer({ minLength: 8 }),
    row(Icon("flag", { font: 17, style: "fill", color: DEEP }), "Goal " + span(g.goal) + " a day")); };

const heroFace = (g, font) => (g.on
  ? Text({ date: g.run, style: "timer", font: Math.min(font, 28), weight: "bold", color: INK, monospacedDigit: true, fixedSize: true, accentable: true })
  : t(span(g.done), font, "bold", INK, { contentTransition: "numericText", accentable: true }));
const labelOf = g => (g.on ? "Phone down for" : "Phone down today");
const quietOf = (g, ctx) => (g.on ? (g.elapsed < g.focus ? "Blooms at " + clock(g.run + g.focus * 60000, ctx) : "In bloom")
  : g.done >= g.goal ? "Goal of " + span(g.goal) + " met" : span(g.goal - g.done) + " to go of " + span(g.goal));
const button = (g, h, o = {}) => Button({ action: g.on ? "stop" : "start" },
  HStack({ spacing: 6, height: h, padding: { horizontal: 16 }, background: INK, clip: "capsule", ...o },
    Icon(g.on ? "hand-grabbing" : "plant", { font: 17, weight: "semibold", color: GROUND, label: g.on ? "Growing" : "Resting" }), t(g.on ? "Picked up" : "Put down", 15, "semibold", GROUND, { padding: { trailing: 4 } })));

// The hero block: label, today's total or the live timer, what comes next, the button.
const block = (g, ctx, w) => VStack({ align: "leading", spacing: 0, width: w, maxHeight: "infinity", frameAlign: "topLeading" },
  t(labelOf(g), 15, "regular", SOFT), heroFace(g, 34), t(quietOf(g, ctx), 15, "regular", SOFT, { minScale: 0.87 }), Spacer({ minLength: 6 }), button(g, 36));

const week = (g, ctx, w, h) => {
  const days = daysFrom(g.today - 6, 7), data = days.map(d => ({ x: sayDay(d, ctx.locale, { weekday: "short" }), y: Math.round(g.minsOf(d) + (d === g.today ? g.elapsed : 0)) }));
  return VStack({ align: "leading", spacing: 6, width: w, height: h },
    HStack({ spacing: 8, width: w }, t("This week", 15, "semibold"), Spacer({ minLength: 0 }), t("Goal " + span(g.goal), 15, "regular", SOFT)),
    Chart({ type: "bar", data, color: LEAF, goal: g.goal, highlight: 6, barRadius: 6, yAxis: false, axisColor: SOFT, maxWidth: "infinity", maxHeight: "infinity", label: "Minutes with the phone down, last 7 days" }));
};
widget = {
  layout: 2,
  settings: {
    focusLength: { title: "Focus (minutes)", type: "number", min: 5, max: 180, step: 5, default: 25 },
    dailyGoal: { title: "Daily goal (minutes)", type: "number", min: 10, max: 720, step: 10, default: 120 },
  },
  initialState: { run: null, log: [] },
  refreshMinutes: 60,
  // While the phone is down the leaf grows in steps, and the line under the timer turns at the blossom; days turn at midnight.
  timeline(ctx) {
    const g = gardenOf(ctx), d = new Date(ctx.now), marks = [1, 2, 3].map(i => new Date(d.getFullYear(), d.getMonth(), d.getDate() + i).getTime() + 1000);
    if (g.on) [0.25, 0.5, 0.75, 1, 1.5, 2, 3, 4].forEach(k => marks.push(g.run + k * g.focus * 60000 + 1000));
    return marks.filter(x => x > ctx.now).sort((a, b) => a - b).slice(0, 12).map(at => ({ at, state: {} }));
  },
  actions: {
    start(ctx) { if (typeof ctx.state.run !== "number") ctx.state.run = ctx.now; },
    stop(ctx) { const g = gardenOf(ctx); if (!g.on) return; const m = Math.round(g.elapsed);
      if (m >= 1) ctx.state.log = [...g.log, { d: dayOf(g.run, ctx.timeZone), m, s: g.run }].slice(-300); ctx.state.run = null; },
  },
  render(ctx) {
    const f = ctx.family, W = ctx.width, H = ctx.height, g = gardenOf(ctx);
    const root = { containerBackground: { linear: [GROUND, GROUND] }, tint: LEAF, color: INK, design: "rounded", fullBleed: true, padding: 0, align: "topLeading", maxWidth: "infinity", maxHeight: "infinity", frameAlign: "topLeading" };
    const history = daysFrom(g.today - 6, 7).some(d => g.minsOf(d) > 0);
    if (f === "small") return ZStack(root, box(20, 20, W - 40, H - 40, VStack({ align: "leading", spacing: 0, width: W - 40, height: H - 40 },
      t(g.on ? "Down for" : "Phone down", 15, "regular", SOFT), heroFace(g, 28), t(g.on ? span(g.done) + " today" : g.done >= g.goal ? "Goal met" : span(g.goal - g.done) + " to go", 15, "regular", SOFT),
      Spacer({ minLength: 6 }), Button({ action: g.on ? "stop" : "start" }, HStack({ height: 36, maxWidth: "infinity", background: INK, clip: "capsule" }, t(g.on ? "Picked up" : "Put down", 15, "semibold", GROUND))))));
    if (f === "medium") { const gw = Math.round(W * 0.46); return ZStack(root, box(W - gw - 6, 0, gw, H, bouquet(g, gw, H, 5)), box(20, 20, W - gw - 40, H - 40, block(g, ctx, W - gw - 40))); }
    if (f === "extraWide") { const half = Math.floor(W / 2);
      return ZStack(root, box(half - 30, 0, W - half + 30, H, bouquet(g, W - half + 30, H, 7, 0.62)), box(20, 20, half - 60, 140, block(g, ctx, half - 60)),
        box(20, 180, half - 60, H - 200, history ? week(g, ctx, half - 60, H - 200) : legend(g, half - 60, H - 200))); }
    if (f === "large") { const cw = 176, gw = W - cw - 28;
      return ZStack(root, box(cw + 28, 0, gw, H, bouquet(g, gw, H, 6, 0.5)), box(20, 20, cw, 130, block(g, ctx, cw)),
        box(20, 172, cw, H - 192, history ? week(g, ctx, cw, H - 192) : legend(g, cw, H - 192))); }
    const cw = 176, gw = W - cw - 28, d = Math.min(128, gw - 24), frac = Math.min(1, g.done / g.goal);
    const ring = ZStack({ width: d, height: d, label: span(g.done) + " of the " + span(g.goal) + " goal today" }, Circle({ stroke: GHOST, lineWidth: 14, width: d - 14, height: d - 14 }),
      Circle({ stroke: LEAF, lineWidth: 14, lineCap: "round", trim: [0, Math.max(0.001, frac)], rotation: -90, width: d - 14, height: d - 14, hidden: frac === 0 }),
      VStack({ spacing: 8 }, t(span(g.done), 20, "bold", INK, { contentTransition: "numericText", minScale: 0.7, width: d - 46, textAlign: "center" }), t("of " + span(g.goal), 15, "regular", SOFT, { minScale: 0.87, width: d - 46, textAlign: "center" })));
    return ZStack(root, box(cw + 28, 200, gw, H - 200, bouquet(g, gw, H - 200, 7, 0.5)), box(20, 20, cw, 130, block(g, ctx, cw)),
      box(20, 172, cw, history ? 190 : 220, history ? week(g, ctx, cw, 190) : legend(g, cw, 220)), history ? box(20, 378, cw, H - 398, legend(g, cw, H - 398)) : null, box(cw + 28, 20, gw - 20, d + 30, VStack({ align: "center", spacing: 8, width: gw - 20 }, t("Today's goal", 15, "semibold"), ring)));
  },
  extraWide: ctx => widget.render(ctx),
  lockScreen: {
    circular: ctx => { const g = gardenOf(ctx); return Gauge({ value: Math.min(g.done, g.goal), min: 0, max: g.goal, valueLabel: span(g.done), label: "Down", style: "circularCapacity" }); },
    rectangular: ctx => { const g = gardenOf(ctx);
      return VStack({ align: "leading", spacing: 0, maxWidth: "infinity", frameAlign: "leading" }, Text("Phone down", { font: 15, weight: "semibold", lineLimit: 1 }),
        g.on ? HStack({ spacing: 4 }, Text("For", { font: 15 }), Text({ date: g.run, style: "timer", font: 15, monospacedDigit: true })) : Text(span(g.done) + " of " + span(g.goal) + " today", { font: 15, lineLimit: 1, minScale: 0.6 }),
        Progress({ value: Math.min(g.done, g.goal), total: g.goal })); },
    inline: ctx => { const g = gardenOf(ctx); return g.on ? HStack(Text("Phone down "), Text({ date: g.run, style: "timer" })) : Text("Phone down " + span(g.done) + " today"); },
  },
  control: ctx => { const g = gardenOf(ctx); return g.on ? { title: "Picked up", value: "Growing", icon: "stop", action: "stop" } : { title: "Phone down", value: span(g.done) + " today", icon: "plant", action: "start" }; },
};
