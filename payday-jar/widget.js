// Payday Jar: a risograph coin jar that fills with one coin per day of the pay cycle, full on payday.
// A no-spend day turns that day's coin gold; the lid carries their count (the day of the cycle before the first). Days to come are faint slots.
// Copy this line, and read values only by it: ctx.settings can be missing.
const settingsOf = ctx => ctx.settings ?? Object.fromEntries(Object.entries(widget.settings).map(([key, s]) => [key, s.default]));

const FULL = { maxWidth: "infinity", maxHeight: "infinity" }, LEFT = { maxWidth: "infinity", frameAlign: "leading" };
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
const misprint = (make, dx, dy, inkA, inkB, strength = 0.76) => ZStack({ align: "topLeading" }, Group({ offset: { x: dx, y: dy } }, make(inkA)), Group({ opacity: strength }, make(inkB)));

// Riso inks: deep cobalt paper (navy at night), sunflower gold, coral pink, cream; the glass is white laid thin.
const P = (light, dark) => ({ light, dark });
const GROUND = P("#2340C8", "#0F1B5C"), INK = "#FFFFFF", SOFT = P("#FFFFFFCC", "#FFFFFFB3"), GLASS = P("#FFFFFF2E", "#FFFFFF24"), SLOT = P("#FFFFFF38", "#FFFFFF2E");
const GOLD = "#FFC83D", CREAM = "#FFF3DC", PINK = "#FF5C8A", NAVY = "#0F1B5C";
const t = (s, font, weight, color = INK, o = {}) => Text(String(s), { font, weight, color, lineLimit: 1, ...o });

// When pay comes: the last working day, the last day, or a day of the month (the 31st is the last day in shorter months).
const ord = n => n + (n % 10 === 1 && n !== 11 ? "st" : n % 10 === 2 && n !== 12 ? "nd" : n % 10 === 3 && n !== 13 ? "rd" : "th");
const RULES = ["Last working day", "Last day of month", ...Array.from({ length: 31 }, (_, i) => ord(i + 1))];
const paydayIn = (year, month, rule) => { const last = dayAt(year, month + 1, 0);
  if (rule === RULES[1]) return last;
  if (rule === RULES[0]) { let d = last; while (partsOf(d).weekday === 0 || partsOf(d).weekday === 6) d--; return d; }
  return Math.min(dayAt(year, month, parseInt(rule, 10) || 1), last); };

// The pay cycle runs from the day after the last payday to the next payday, which is its last coin.
const cycleOf = ctx => {
  const choice = settingsOf(ctx).option, rule = RULES.includes(choice) ? choice : RULES[0], today = dayOf(ctx.now, ctx.timeZone), { year, month } = partsOf(today);
  const pay = m => paydayIn(year, m, rule), mm = pay(month) >= today ? month : month + 1, next = pay(mm), prev = pay(mm - 1);
  const spare = (ctx.state.spare ?? []).filter(Number.isFinite), on = d => spare.includes(d), saved = spare.filter(d => d > prev && d <= today).length;
  const past = Array.from({ length: 6 }, (_, j) => { const e = pay(mm - j), s = pay(mm - j - 1); return { x: sayDay(e, ctx.locale, { month: "short" }), y: spare.filter(d => d > s && d <= Math.min(e, today)).length }; }).reverse();
  return { today, next, prev, N: next - prev, left: next - today, day: today - prev, logged: on(today), on, saved, past, history: past.slice(0, -1).some(p => p.y > 0), ahead: n => Array.from({ length: n }, (_, i) => pay(mm + i)) };
};
const away = n => (n === 0 ? "Today" : n === 1 ? "Tomorrow" : "In " + count(n, "day"));

// The jar: a coral lid, one glass Path (neck, shoulders, body), and coins packed in rows from the bottom, one per day.
const GLASS_D = [["M", 0.24, 0], ["L", 0.76, 0], ["L", 0.76, 0.05], ["Q", 1, 0.07, 1, 0.2], ["L", 1, 0.9], ["Q", 1, 1, 0.86, 1], ["L", 0.14, 1], ["Q", 0, 1, 0, 0.9], ["L", 0, 0.2], ["Q", 0, 0.07, 0.24, 0.05], ["Z"]];
const pack = (N, iw, ih) => { let best = null;
  for (let cols = 3; cols <= 9; cols++) { let r = 1; while (Math.ceil(r / 2) * cols + Math.floor(r / 2) * (cols - 1) < N) r++;
    const d = Math.min(iw / cols, ih / (1 + (r - 1) * 0.866)); if (!best || d > best.d) best = { cols, d }; }
  const at = [], ox = (iw - best.cols * best.d) / 2;
  for (let row = 0; at.length < N; row++) { const n = row % 2 ? best.cols - 1 : best.cols, x0 = ox + (row % 2 ? best.d : best.d / 2);
    for (let j = 0; j < n && at.length < N; j++) at.push({ x: x0 + j * best.d, y: ih - best.d / 2 - row * 0.866 * best.d }); }
  return { d: best.d, at };
};
const jar = (c, w, h, lid) => {
  const lidH = Math.round(Math.min(30, Math.max(22, h * 0.14))), gh = h - lidH, pad = Math.max(4, w * 0.08), top = lidH + gh * 0.2, iw = w - 2 * pad, ih = h - top - pad;
  const { d, at } = pack(c.N, iw, ih), r = d * 0.44, m = Math.min(w, h), ink = { gold: [], cream: [], pink: [], slot: [] };
  at.forEach((p, k) => { const day = c.prev + 1 + k, x = pad + p.x, y = top + p.y;
    ink[day > c.today ? "slot" : c.on(day) ? "gold" : day === c.today ? "pink" : "cream"].push(["M", (x + r) / w, y / h], ["A", x / w, y / h, r / m, 0, 360], ["Z"]); });
  const paint = (d, fill) => (d.length ? Path({ d, fill, width: w, height: h }) : null), lw = w * 0.76, paid = c.left === 0;
  return ZStack({ align: "topLeading", width: w, height: h, label: "Day " + c.day + " of " + c.N + " in the jar, " + count(c.saved, "no-spend day") },
    box(0, lidH, w, gh, Path({ d: GLASS_D, fill: GLASS, width: w, height: gh })),
    paint(ink.slot, SLOT), paint(ink.cream, CREAM), paint(ink.pink, PINK),
    ink.gold.length ? misprint(color => Path({ d: ink.gold, fill: color, width: w, height: h }), Math.max(1, d * 0.07), Math.max(1, d * 0.07), PINK, GOLD, 0.94) : null,
    box((w - lw) / 2, 0, lw, lidH, ZStack({ width: lw, height: lidH }, RoundedRectangle({ radius: Math.round(lidH * 0.3), fill: paid ? GOLD : PINK, width: lw, height: lidH }),
      lid && lw >= 80 ? t(paid ? "Payday" : lid, 13, "semibold", NAVY, { minScale: 0.8, width: lw - 12, textAlign: "center" }) : null)));
};

const heroOf = (c, font) => t(c.left ? count(c.left, "day") : "Today", font, "bold", INK, { contentTransition: "numericText", accentable: true, minScale: 0.8 });
const button = (c, h, label, o = {}) => Button({ action: "spend", args: { on: !c.logged } },
  HStack({ spacing: 6, height: h, padding: { horizontal: 12 }, background: c.logged ? GLASS : GOLD, clip: "capsule", ...o },
    label.icon ? Icon(c.logged ? "check-circle" : "coins", { font: 17, weight: "semibold", style: c.logged ? "fill" : undefined, color: c.logged ? INK : NAVY, label: c.logged ? "Logged today" : "Not logged today" }) : null,
    t(label.text, 15, "semibold", c.logged ? INK : NAVY, { minScale: 0.85, padding: { trailing: label.icon ? 4 : 0 } })));
// The hero block: what it counts, the days, the date, the button.
const block = (c, ctx, w) => VStack({ align: "leading", spacing: 0, width: w, height: 122, frameAlign: "topLeading" },
  t(c.left ? "Payday in" : "Payday", 15, "regular", SOFT), heroOf(c, 34), t(c.left ? sayDay(c.next, ctx.locale) : count(c.saved, "no-spend day"), 15, "regular", SOFT, { minScale: 0.87 }),
  Spacer({ minLength: 8 }), button(c, 36, { text: "No-spend day", icon: true }, { maxWidth: "infinity" }));
const rows = (c, ctx, w, n, pitch) => VStack({ align: "leading", spacing: 0, width: w },
  t("Next paydays", 17, "semibold", INK, { height: 28, frameAlign: "topLeading" }),
  c.ahead(n).map((p, i) => HStack({ spacing: 12, height: pitch, width: w }, Circle({ fill: i ? SLOT : GOLD, width: 12, height: 12 }),
    t(sayDay(p, ctx.locale, { weekday: "short", month: "short", day: "numeric", year: "numeric" }), 15, i ? "regular" : "semibold", INK, LEFT), t(away(p - c.today), 15, "regular", SOFT, { fixedSize: true }))));
const legend = (w, h, cols = 2) => { const key = (fill, text) => HStack({ spacing: 10, width: w / cols - 8 }, Circle({ fill, width: 16, height: 16 }), t(text, 15, "regular", INK, { ...LEFT, lineLimit: 2 }));
  const keys = [key(GOLD, "A no-spend day"), key(CREAM, "A day gone by"), key(PINK, "Today, still open"), key(SLOT, "Days until payday")];
  return VStack({ align: "leading", spacing: 12, width: w, height: h }, t("How the jar fills", 17, "semibold"),
    cols === 2 ? VStack({ align: "leading", spacing: 12 }, HStack({ spacing: 16 }, keys[0], keys[1]), HStack({ spacing: 16 }, keys[2], keys[3])) : VStack({ align: "leading", spacing: 14 }, keys)); };
const pastJars = (c, w, h) => VStack({ align: "leading", spacing: 8, width: w, height: h },
  w >= 280 ? HStack({ spacing: 8, width: w }, t("No-spend days", 17, "semibold"), Spacer({ minLength: 0 }), t("by pay cycle", 15, "regular", SOFT))
    : VStack({ align: "leading", spacing: 8, width: w }, t("No-spend days", 17, "semibold", INK, { minScale: 0.85 }), t("by pay cycle", 15, "regular", SOFT)),
  Chart({ type: "bar", data: c.past, color: GOLD, highlight: -1, barRadius: 6, yAxis: false, axisColor: SOFT, maxWidth: "infinity", maxHeight: "infinity", label: "No-spend days in the last 6 pay cycles" }));

widget = {
  layout: 2,
  settings: {
    option: { title: "Payday", type: "list", choices: RULES, default: "Last working day" },
  },
  initialState: { spare: [] },
  refreshMinutes: 720,
  timeline(ctx) { return midnights(ctx.now); },
  actions: {
    // on: true logs today as a no-spend day, false takes it back. The control only logs.
    spend(ctx, a) { const today = dayOf(ctx.now, ctx.timeZone), rest = (ctx.state.spare ?? []).filter(d => d !== today); ctx.state.spare = (a?.on === false ? rest : [...rest, today]).slice(-400); },
  },
  render(ctx) {
    const f = ctx.family, W = ctx.width, H = ctx.height, c = cycleOf(ctx), lid = c.saved ? c.saved + " no-spend" : "Day " + c.day + " of " + c.N;
    const root = { containerBackground: { linear: [GROUND, GROUND] }, tint: GOLD, color: INK, design: "rounded", fullBleed: true, padding: 0, lineGap: 3, align: "topLeading", ...FULL, frameAlign: "topLeading" };
    if (f === "small") return ZStack(root, box(20, 20, W - 40, H - 40, VStack({ align: "leading", spacing: 0, width: W - 40, height: H - 40 },
      t(c.left ? "Payday in" : "Payday", 15, "regular", SOFT), heroOf(c, 28), t(c.left ? sayDay(c.next, ctx.locale, { month: "short", day: "numeric" }) : count(c.saved, "no-spend"), 15, "regular", SOFT, { minScale: 0.87 }),
      Spacer({ minLength: 6 }), button(c, 36, { text: "No-spend day" }, { maxWidth: "infinity", margin: { horizontal: -4, bottom: -4 } }))));
    if (f === "medium") return ZStack(root, box(20, 20, 170, H - 40, block(c, ctx, 170)), box(W - 142, 18, 126, H - 34, jar(c, 126, H - 34, lid)));
    if (f === "extraWide") { const half = Math.floor(W / 2), jw = 140, kw = W - half - jw - 52;
      return ZStack(root, box(20, 20, half - 40, 122, block(c, ctx, half - 40)), box(20, 162, half - 40, H - 182, rows(c, ctx, half - 40, 4, 32)),
        box(half + 16, 18, jw, H - 34, jar(c, jw, H - 34, lid)), box(half + jw + 36, 20, kw, H - 40, c.history ? pastJars(c, kw, H - 40) : legend(kw, H - 40, 1))); }
    if (f === "large") return ZStack(root, box(20, 20, 170, 122, block(c, ctx, 170)), box(W - 142, 18, 126, 150, jar(c, 126, 150, lid)), box(20, 182, W - 40, H - 202, rows(c, ctx, W - 40, 4, 32)));
    return ZStack(root, box(20, 20, 170, 122, block(c, ctx, 170)), box(W - 142, 18, 126, 182, jar(c, 126, 182, lid)), box(20, 214, W - 40, 188, rows(c, ctx, W - 40, 5, 32)),
      box(20, 420, W - 40, H - 440, c.history ? pastJars(c, W - 40, H - 440) : legend(W - 40, H - 440)));
  },
  extraWide: ctx => widget.render(ctx),
  lockScreen: {
    circular: ctx => { const c = cycleOf(ctx); return Gauge({ value: c.day, min: 0, max: c.N, valueLabel: c.left ? String(c.left) : "Pay", label: "Days", style: "circularCapacity" }); },
    rectangular: ctx => { const c = cycleOf(ctx);
      return VStack({ align: "leading", spacing: 0, maxWidth: "infinity", frameAlign: "leading" }, Text("Payday", { font: 15, weight: "semibold", lineLimit: 1 }),
        Text(c.left ? count(c.left, "day") + " · " + sayDay(c.next, ctx.locale, { month: "short", day: "numeric" }) : "Today", { font: 15, lineLimit: 1, minScale: 0.6 }),
        Progress({ value: c.day, total: c.N })); },
    inline: ctx => { const c = cycleOf(ctx); return Text(c.left ? "Payday in " + count(c.left, "day") : "Payday today"); },
  },
  control: ctx => { const c = cycleOf(ctx); return { title: "No-spend day", value: c.saved + " no-spend", icon: "coins", action: "spend", args: { on: true } }; },
};
