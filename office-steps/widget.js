// Office Steps: which day at Broadridge this is (Day 1, Day 2, ...), counted by each office day you check in. A Bangalore skyline in crimson,
// this week's 7 footprints walking to the office tower, whose windows light up when you are in. The sky follows the hour.
const FULL = { maxWidth: "infinity", maxHeight: "infinity" };
const system = ({ ground = { light: "#FFFFFF", dark: "#1F1F1F" }, well = { light: "#F4F4F4", dark: "#2C2C2C" }, ink = { light: "#1A1A1A", dark: "#EFEFEF" }, gray = { light: "#1A1A1AB3", dark: "#EFEFEFB3" }, accent = ink, muted = { light: "#1A1A1A9E", dark: "#EFEFEF8C" } } = {}) => {
  const t = (s, font, weight, o = {}) => Text(String(s), { font, weight, color: ink, lineLimit: 1, ...o }), pill = (label, color, { icon, font = 15, ...o }) => HStack({ spacing: 6, clip: "capsule", ...o }, icon ? Icon(icon, { font: 17, weight: "semibold", color }) : null, t(label, font, "semibold", { color, padding: { trailing: icon ? 4 : 0 } }));
  return { ground, well, ink, gray, accent, muted, t, second: (s, font = 15, o = {}) => t(s, font, "regular", { color: gray, ...o }),
    main: (label, action, args, o) => Button({ action, args, hidden: o?.hidden }, pill(label, ground, { height: 40, padding: { horizontal: 16 }, background: ink, ...o, hidden: undefined })),
    round: (icon, label, action, args, o) => Button({ action, args, hidden: o?.hidden }, Icon(icon, { label, font: 17, color: gray, width: 32, height: 32, ...o, hidden: undefined })),
    root: { containerBackground: { linear: [ground, ground] }, tint: accent, color: ink, lineGap: 3, padding: 4, ...FULL } }; };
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
const daysFrom = (first, n) => Array.from({ length: n }, (_, i) => first + i);
const weekOf = (day, firstWeekday = 0) => daysFrom(day - (partsOf(day).weekday - firstWeekday + 7) % 7, 7);
const daysInMonth = (year, month) => partsOf(dayAt(year, month + 1, 0)).n;
const weekdayLabels = (locale, firstWeekday = 0, width = "narrow") => daysFrom(3 + firstWeekday, 7).map(day => sayDay(day, locale, { weekday: width }));
const dice = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const settingsOf = ctx => ctx.settings ?? Object.fromEntries(Object.entries(widget.settings).map(([key, s]) => [key, s.default]));
const clockOf = (now, zone) => { const p = {}; for (const { type, value } of formatOf("en-US", { timeZone: zone, hour: "numeric", minute: "numeric", hourCycle: "h23" }).formatToParts(new Date(now))) p[type] = +value; return (p.hour % 24) * 60 + p.minute; };

// The palette: a crimson Bangalore sky by the hour (left side darker, where the words stand), cream footprints and lit windows.
const INK = "#FFF6F0", GRAY = "#FFFFFFD1", MUTED = "#FFFFFF94", DEEP = "#8A0F26", TOWER = "#1A030B", WIN = "#40101C", LIT = "#FFE3C4";
const SKY = {   // never black: even the night is a deep wine sky over a crimson city
  night: { mesh: ["#2A0714", "#330818", "#3D0A1C", "#5A0F26", "#76142E", "#901A36", "#701430", "#A82040", "#C82A48"], far: "#8E1C38", near: "#5C1028", ground: "#2E0712", orb: "#FFE9DE" },
  dawn: { mesh: ["#4A0C1C", "#5A0F22", "#6A1226", "#8A1530", "#B01E3A", "#D02E44", "#A8203A", "#E8443F", "#FF6A50"], far: "#9A2038", near: "#62122A", ground: "#3A0916", orb: "#FFE2C8" },
  day: { mesh: ["#6E1226", "#80162C", "#921A32", "#A41E38", "#C82E42", "#E8464E", "#BE2A40", "#F05A58", "#FF8A72"], far: "#B42A44", near: "#7C1830", ground: "#480C1C", orb: "#FFF4E8" },
  dusk: { mesh: ["#3A0816", "#4A0B1C", "#5A0E20", "#7A1230", "#9E1A38", "#C02440", "#962038", "#D8343F", "#FF4A48"], far: "#8A1A34", near: "#541026", ground: "#33081A", orb: "#FFD8BC" },
};
const phaseOf = m => m < 300 ? "night" : m < 540 ? "dawn" : m < 960 ? "day" : m < 1140 ? "dusk" : "night";
const MARKS = [0, 300, 480, 540, 660, 960, 1140];   // midnight, the 4 skies, and the morning hours when you arrive
const S = system({ ground: DEEP, ink: INK, gray: GRAY, muted: MUTED, accent: LIT });
const { t, second, round, main } = S;

// What the log says, for any day.
const view = ctx => {
  const zone = ctx.timeZone, today = dayOf(ctx.now, zone), s = settingsOf(ctx), log = ctx.state.log ?? [], days = new Map(log.map(e => [e[0], e[1]]));
  const start0 = dayOf(s.startDate || "", zone), first = log.length ? Math.min(...log.map(e => e[0])) : Infinity, start = Math.min(isNaN(start0) ? Infinity : start0, first);
  const goal = Math.max(1, Math.min(7, Math.round(+s.goal || 5))), done = days.has(today), n = log.length, last = n ? Math.max(...log.map(e => e[0])) : NaN;
  const week = weekOf(today, 1).map(d => { const wd = partsOf(d).weekday, rest = wd === 0 || wd === 6;
    return { d, rest, st: days.has(d) ? "done" : d > today || d < start ? "ahead" : d === today ? "today" : rest ? "rest" : "missed" }; });
  let streak = 0;
  for (let d = done ? today : today - 1, k = 0; k < 3660; d--, k++) { if (days.has(d)) streak++; else if (d < start) break; else if (partsOf(d).weekday % 6 === 0) continue; else break; }
  const p = partsOf(today), month = log.filter(e => { const q = partsOf(e[0]); return q.year === p.year && q.month === p.month; }).length;
  const hm = m => formatOf(ctx.locale, { hour: "numeric", minute: "2-digit", hour12: ctx.units.hours !== 24, timeZone: "UTC" }).format(new Date(m * 60000)).replace(/\s/g, " ");
  const gap = today - last, lastWords = !n ? "" : gap === 1 ? "Last: yesterday" : gap < 7 ? "Last: " + sayDay(last, ctx.locale, { weekday: "short" }) : "Last: " + sayDay(last, ctx.locale, { month: "short", day: "numeric" });
  const firstWords = isNaN(start0) || today > start0 ? "Not in yet" : today === start0 ? "Today" : sayDay(start0, ctx.locale, { month: "short", day: "numeric", year: "numeric" });
  return { today, days, done, n, week, goal, streak, month, monthName: sayDay(today, ctx.locale, { month: "long" }), wk: week.filter(w => w.st === "done").length,
    hero: "Day " + Math.max(n, 1), at: done ? "In at " + hm(days.get(today)) : n ? lastWords : firstWords, phase: phaseOf(clockOf(ctx.now, zone)) };
};

// THE SCENE. k: gy ground top, gx where the ground starts, sx where the skyline starts, top the tallest roof, tower tx tw tt, orb [x, y, r], stars box, trail.
const skyline = (seed, k, W, top, lo, hi, fill, dome) => {
  const r = dice(seed), d = [["M", 0, 1]]; let x = 0, i = 0;
  while (x < 0.999) { const w = 0.06 + 0.07 * r(), h = i === dome ? 0.42 : lo + (hi - lo) * r(), x2 = Math.min(1, x + w); d.push(["L", x, 1 - h]);
    d.push(i === dome ? ["Q", (x + x2) / 2, 0.08, x2, 1 - h] : ["L", x2, 1 - h]); x = x2; i++; }   // one block wears the round dome of the old city hall
  d.push(["L", 1, 1], ["Z"]);
  return Path({ d, fill, width: W - k.sx, height: k.gy - top + 1, offset: { x: k.sx, y: top } });
};
const tower = (k, W, H, lit) => {
  const { tx, tw, tt, gy } = k, cols = tw >= 36 ? 3 : 2, g = Math.max(3, Math.round(tw * 0.1)), ww = (tw - g * (cols + 1)) / cols, wh = ww * 1.25, dh = Math.round(tw * 0.34);
  const rows = Math.max(1, Math.min(8, Math.floor((gy - tt - dh - 2 * g) / (wh + g)))), wins = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) wins.push(Rectangle({ fill: lit ? LIT : WIN, width: ww, height: wh, cornerRadius: 1.5, offset: { x: tx + g + c * (ww + g), y: tt + g + r * (wh + g) } }));
  return ZStack({ align: "topLeading", width: W, height: H, frameAlign: "topLeading", label: lit ? "Office, lights on: you are in" : "Office, lights off", animation: { curve: "smooth", duration: 0.9, value: lit } },
    Rectangle({ fill: TOWER, width: 2, height: 12, offset: { x: tx + tw / 2 - 1, y: tt - 20 } }), Rectangle({ fill: TOWER, width: tw * 0.5, height: 9, offset: { x: tx + tw * 0.25, y: tt - 9 } }),
    Rectangle({ fill: TOWER, width: tw, height: gy - tt + 1, offset: { x: tx, y: tt } }), ...wins,
    Rectangle({ fill: lit ? LIT : "#2E0712", width: tw * 0.36, height: dh, cornerRadius: 2, offset: { x: tx + tw * 0.32, y: gy - dh + 1 } }));
};
const LOOK = { done: [1, "fill"], today: [1, "regular"], ahead: [0.38, "regular"], rest: [0.22, "regular"], missed: [0.3, "fill"] };
const SAYS = { done: "in", today: "today, not in yet", ahead: "ahead", rest: "rest day", missed: "missed" };
const trail = (k, v, W, H, ctx) => {   // this week's 7 footprints, Monday nearest, walking to the door
  const { p0, c, p2, s0, s1, letters, row } = k.trail, names = weekdayLabels(ctx.locale, 1), kids = [];
  v.week.forEach((w, i) => { if (row) { const s = w.rest ? 12 : 14, [op, style] = LOOK[w.st], x = row[0] + i * row[2], y = row[1] + (i % 2 ? -3 : 3);   // a straight walk, each step its own room
      kids.push(Icon("footprints", { font: s, style, color: INK, opacity: op, rotation: 90, offset: { x: x - s * 0.6, y: y - s * 0.6 }, effect: w.d === v.today ? { value: v.n } : undefined, transition: "scale" })); return; }
    const u = i / 6, x = (1 - u) ** 2 * p0[0] + 2 * (1 - u) * u * c[0] + u * u * p2[0], y = (1 - u) ** 2 * p0[1] + 2 * (1 - u) * u * c[1] + u * u * p2[1];
    const dx = 2 * (1 - u) * (c[0] - p0[0]) + 2 * u * (p2[0] - c[0]), dy = 2 * (1 - u) * (c[1] - p0[1]) + 2 * u * (p2[1] - c[1]), len = Math.hypot(dx, dy) || 1;
    const s = Math.round(s0 + (s1 - s0) * u) - (w.rest ? 2 : 0), side = (i % 2 ? 1 : -1) * s * 0.22, px = x - dy / len * side, py = y + dx / len * side, [op, style] = LOOK[w.st];
    kids.push(Icon("footprints", { font: s, style, color: INK, opacity: op, rotation: Math.atan2(dy, dx) * 180 / Math.PI + 90, offset: { x: px - s * 0.6, y: py - s * 0.6 },
      effect: w.d === v.today ? { value: v.n } : undefined, transition: "scale" }));
    if (letters) kids.push(t(names[i], 13, w.d === v.today ? "semibold" : "regular", { color: w.d === v.today ? INK : MUTED, fixedSize: true, offset: { x: px - 5, y: py + s * 0.6 + 2 } })); });
  return ZStack({ align: "topLeading", width: W, height: H, frameAlign: "topLeading", animation: { curve: "bouncy", duration: 0.7, value: v.n },
    label: "This week: " + v.week.map((w, i) => sayDay(w.d, ctx.locale, { weekday: "short" }) + " " + SAYS[w.st]).join(", ") }, kids);
};
const scene = (k, v, W, H, ctx) => {
  const P = SKY[v.phase], [ox, oy, orr] = k.orb, kids = [];
  if (v.phase === "night" && k.stars) { const r = dice(11); for (let i = 0; i < 8; i++) kids.push(Circle({ fill: "#FFFFFF", opacity: 0.35 + 0.5 * r(), width: 2.5, height: 2.5, offset: { x: k.stars[0] + r() * (k.stars[1] - k.stars[0]), y: k.stars[2] + r() * (k.stars[3] - k.stars[2]) } })); }
  kids.push(Circle({ fill: P.orb, width: orr * 2, height: orr * 2, offset: { x: ox - orr, y: oy - orr } }));
  kids.push(skyline(7, k, W, k.top, 0.35, 0.95, P.far, 2), skyline(19, k, W, k.top + (k.gy - k.top) * 0.4, 0.3, 0.9, P.near, -1));
  (k.trees ?? []).forEach(([x, d]) => kids.push(Circle({ fill: P.near, width: d, height: d, offset: { x: x - d / 2, y: k.gy - d * 0.8 } })));   // rain trees of the garden city
  kids.push(k.gx > 0 ? Path({ d: [["M", 0, 1], ["L", 0, 0.35], ["Q", 0, 0, 0.14, 0], ["L", 1, 0], ["L", 1, 1], ["Z"]], fill: P.ground, width: W - k.gx, height: H - k.gy, offset: { x: k.gx, y: k.gy } })
    : Rectangle({ fill: P.ground, width: W, height: H - k.gy, offset: { y: k.gy } }));
  kids.push(tower(k, W, H, v.done));
  if (k.trail) kids.push(trail(k, v, W, H, ctx));
  return ZStack({ align: "topLeading", width: W, height: H, frameAlign: "topLeading" }, kids);
};
// The places of the scene in each family, from the size.
const bigK = (W, H, gy, ty, letters) => { const tw = Math.round(W * 0.135), tx = Math.round(W * 0.8), door = tx + tw / 2;
  return { gy, gx: 0, sx: 0, top: 136, tx, tw, tt: 60, orb: [W * 0.56, gy - 34, 22], stars: [W * 0.64, W * 0.76, 58, 140], trees: [[W * 0.06, 22], [W * 0.15, 16], [W * 0.46, 18]],
    trail: { p0: [34, ty], c: [W * 0.44, ty + 20], p2: [door - 10, gy + 8], s0: 24, s1: 14, letters } }; };

widget = {
  layout: 2,
  settings: {
    startDate: { title: "Start date", type: "date", default: "2027-01-11" },   // your first day at Broadridge
    goal: { title: "Goal", type: "number", min: 1, max: 7, step: 1, default: 5 },   // office days a week
  },
  initialState: { log: [] }, refreshMinutes: 720,
  timeline(ctx) { const m = clockOf(ctx.now, ctx.timeZone), from = ctx.now - ctx.now % 60000, out = [];
    for (let k = 0; k < 3; k++) for (const b of MARKS) { const at = from + (k * 1440 + b - m) * 60000 + 1000; if (at > ctx.now) out.push({ at, state: {} }); }
    return out; },
  relevantNow(ctx) { const v = view(ctx), m = clockOf(ctx.now, ctx.timeZone), wd = partsOf(v.today).weekday; return wd % 6 !== 0 && m >= 480 && m < 660 && !v.done && v.week.find(w => w.d === v.today).st === "today"; },
  actions: {
    checkIn(ctx) { const z = ctx.timeZone, d = dayOf(ctx.now, z), log = ctx.state.log ?? []; if (log.some(e => e[0] === d)) return; log.push([d, clockOf(ctx.now, z)]); ctx.state.log = log.slice(-2000); },
    undo(ctx) { const d = dayOf(ctx.now, ctx.timeZone); ctx.state.log = (ctx.state.log ?? []).filter(e => e[0] !== d); },
  },
  control: ctx => { const v = view(ctx); return { title: "Check in", value: v.done ? "In today" : "Not in yet", icon: "briefcase", action: "checkIn" }; },
  extraWide: ctx => widget.render(ctx),
  render(ctx) {
    const v = view(ctx), f = ctx.family, W = ctx.width, H = ctx.height, P = SKY[v.phase];
    const root = { ...S.root, containerBackground: { mesh: P.mesh }, fullBleed: true, padding: 0, design: "rounded" }, LEFT = { maxWidth: "infinity", frameAlign: "leading" };
    const press = (o = {}) => main(v.done ? "In today" : "Check in", "checkIn", {}, { hidden: v.done, icon: v.done ? "check" : "footprints", maxWidth: "infinity", ...o });
    const undo = round("arrow-bend-up-left", "Undo today's check-in", "undo", {}, { hidden: !v.done, color: INK, background: "#FFFFFF26", cornerRadius: 16 });
    const head = label => HStack({ spacing: 8, height: 32, maxWidth: "infinity" }, second(label, 15, LEFT), undo);
    const hero = (size, o = {}) => t(v.hero, size, "bold", { contentTransition: "numericText", accentable: true, ...o });
    const sub = (s, font) => t(s, font, "regular", { color: GRAY, id: v.done ? "in" : "out", transition: "push:bottom", ...LEFT });
    const stat = (label, value, font) => VStack({ align: "leading", spacing: 4, ...LEFT }, second(label, font), t(value, font, "semibold", { contentTransition: "numericText" }));
    const grid = (wide, rowH) => { const p = partsOf(v.today), first = dayAt(p.year, p.month, 1), lead = (partsOf(first).weekday + 6) % 7, data = [...Array(lead).fill(null), ...daysFrom(first, daysInMonth(p.year, p.month)).map(d => v.days.has(d) ? 1 : 0)];
      return VStack({ align: "leading", spacing: 6, width: wide }, HStack({ spacing: 0 }, weekdayLabels(ctx.locale, 1).map(s => t(s, 13, "regular", { color: MUTED, width: wide / 7, textAlign: "center" }))),
        Dots({ data, columns: 7, gap: 0.3, shape: "circle", color: LIT, today: lead + p.n - 1, width: wide, height: rowH * Math.ceil(data.length / 7), label: count(v.month, "office day") + " in " + v.monthName })); };
    const stats = () => HStack({ align: "top", spacing: 12, maxWidth: "infinity" }, stat("Streak", count(v.streak, "day"), 13), stat("This week", v.wk + " of " + v.goal, 13), stat(v.monthName, count(v.month, "day"), 13));
    const month = cell => VStack({ align: "leading", spacing: 12, maxWidth: "infinity" }, HStack({ align: "top", spacing: 16, maxWidth: "infinity" }, grid(cell * 7, cell),
        VStack({ align: "leading", spacing: 8, ...LEFT, padding: { top: 22 } }, t(count(v.month, "day"), 20, "bold", { contentTransition: "numericText" }), second("in " + v.monthName, 15))),
      HStack({ align: "top", spacing: 16, maxWidth: "infinity" }, VStack({ width: cell * 7, align: "leading" }, stat("Streak", count(v.streak, "day"), 13)), stat("This week", v.wk + " of " + v.goal, 13)));
    if (f === "small") {
      const k = { gy: 104, gx: 0, sx: 0, top: 86, tx: 134, tw: 18, tt: 44, orb: [104, 92, 12] };
      return ZStack(root, scene(k, v, W, H, ctx), VStack({ align: "leading", spacing: 0, ...FULL, padding: { top: 16, horizontal: 20, bottom: 16 } },
        second("Broadridge", 15), hero(28, { minScale: 0.8, width: 104, frameAlign: "leading" }), Spacer({ minLength: 0 }),
        HStack({ spacing: 8, margin: { horizontal: -4 } }, main(v.done ? "In today" : "Check in", "checkIn", {}, { hidden: v.done, height: 36, padding: { horizontal: 8 }, maxWidth: "infinity" }), undo)));
    }
    if (f === "medium") {
      const CW = Math.round(W * 0.5), tw = 40, tx = Math.round(W * 0.8), gy = 100;
      const k = { gy, gx: CW + 8, sx: CW, top: 40, tx, tw, tt: 34, orb: [W * 0.63, 66, 17], stars: [CW + 10, W * 0.75, 14, 60], trees: [[CW + 18, 16]],
        trail: { row: [CW + 22, 124, Math.floor((W - 30 - CW - 22) / 6)] } };
      return ZStack(root, scene(k, v, W, H, ctx), HStack({ spacing: 0, ...FULL }, VStack({ align: "leading", spacing: 0, width: CW, maxHeight: "infinity", padding: { top: 14, leading: 20, trailing: 8, bottom: 16 } },
        second("Broadridge", 15, { padding: { top: 6 } }), hero(34, { minScale: 0.8, ...LEFT }), sub(v.n && !v.done ? "Week: " + v.wk + " of " + v.goal : v.at, 15), Spacer({ minLength: 8 }),
        HStack({ spacing: 8, margin: { leading: -4 } }, press({ height: 36, icon: undefined, padding: { horizontal: 8 } }), undo)), Spacer({ minLength: 0 })));
    }
    if (f === "extraWide") {
      const LW = Math.floor(W / 2), k = bigK(LW, H, 210, 266, true);
      return ZStack(root, HStack({ spacing: 0, ...FULL }, ZStack({ align: "topLeading", width: LW, height: H }, scene(k, v, LW, H, ctx),
          VStack({ align: "leading", spacing: 0, ...FULL, padding: { top: 16, horizontal: 20 } }, head("Broadridge · Bangalore"), hero(48), sub(v.at, 15), Spacer({ minLength: 0 }))),
        VStack({ align: "leading", spacing: 0, width: W - LW, maxHeight: "infinity", background: P.ground, padding: { top: 20, horizontal: 20, bottom: 16 } }, month(28), Spacer({ minLength: 0 }), press({ margin: { horizontal: -4 } }))));
    }
    const xl = f === "extraLarge", k = xl ? bigK(W, H, 190, 230, true) : bigK(W, H, 200, 230, false);
    return ZStack(root, scene(k, v, W, H, ctx), VStack({ align: "leading", spacing: 0, ...FULL, padding: { top: 16, horizontal: 20, bottom: 16 } },
      head("Broadridge · Bangalore"), hero(48), sub(v.at, 15), Spacer({ minLength: 0 }),
      xl ? month(24) : stats(),
      Spacer({ minLength: xl ? 16 : 12, maxHeight: xl ? 16 : 12 }), press({ margin: { horizontal: -4 } })));
  },
};
