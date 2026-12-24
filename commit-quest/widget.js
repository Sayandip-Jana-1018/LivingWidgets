// Commit Quest: the GitHub contribution graph as a lively 8-bit game screen. A pixel robot stands on a brick ledge over stepped hills,
// a coin floats for each of today's contributions, the score is the year's total in chunky pixel digits, and the squares of the graph are the level.
const FULL = { maxWidth: "infinity", maxHeight: "infinity" };
const system = ({ ground = { light: "#FFFFFF", dark: "#1F1F1F" }, well = { light: "#F4F4F4", dark: "#2C2C2C" }, ink = { light: "#1A1A1A", dark: "#EFEFEF" }, gray = { light: "#1A1A1AB3", dark: "#EFEFEFB3" }, accent = ink, muted = { light: "#1A1A1A9E", dark: "#EFEFEF8C" } } = {}) => {
  const t = (s, font, weight, o = {}) => Text(String(s), { font, weight, color: ink, lineLimit: 1, ...o });
  return { ground, well, ink, gray, accent, muted, t, second: (s, font = 15, o = {}) => t(s, font, "regular", { color: gray, ...o }),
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
const streak = (markOf, today) => { if (markOf(today) === false) return 0; let n = 0; for (let day = markOf(today) ? today : today - 1; markOf(day) && n < 3660; day--) n++; return n; };
const F35 = { 0: "75557", 1: "26227", 2: "71747", 3: "71717", 4: "55711", 5: "74717", 6: "74757", 7: "71111", 8: "75757", 9: "75717", ":": "02020", "-": "00700" };
const pixels = (text, { on = 1, off = null, shadow = null, fine = shadow ? 2 : 1 } = {}) => { const cs = (String(text) || " ").split("").map(c => F35[c] || "00000"), e = shadow ? 1 : 0, own = Math.max(0, cs.length * 4 - 1) * fine, data = [];
  const lit = (r, i) => { const y = Math.floor(r / fine), x = Math.floor(i / fine); return r >= 0 && y < 5 && i >= 0 && i < own && x % 4 < 3 && (+cs[Math.floor(x / 4)][y] >> (2 - x % 4) & 1) === 1; };
  for (let r = 0; r < 5 * fine + e; r++) for (let i = 0; i < own + e; i++) data.push(lit(r, i) ? on : shadow && lit(r - 1, i - 1) ? shadow : off);
  return { data, columns: own + e, rows: 5 * fine + e }; };
const dice = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const settingsOf = ctx => ctx.settings ?? Object.fromEntries(Object.entries(widget.settings).map(([key, s]) => [key, s.default]));

// A lively 8-bit palette: a deep royal-blue sky, green hills, red bricks, yellow coins and score, the squares in a green ramp. The same in both modes.
const SKY = "#1C47B0", SKY2 = "#2858C4", SKY3 = "#3468D6", INK = "#FFFFFF", GRAY = "#FFFFFFC9", NAVY = "#0B1B57", GOLD = "#FFD43B", CLOUDC = "#FFFFFF", FAR = "#43B66E", NEAR = "#1F8F4C", BRICK = "#E4572E", MORTAR = "#8E2A12", EMPTY = "#2D5BCB";
const S = system({ ground: SKY, well: SKY2, ink: INK, gray: GRAY, accent: GOLD, muted: GRAY }), { t, second, round } = S;
const GREENS = [EMPTY, "#1F8F4C", "#2FBF66", "#63E58F", "#C2FFCF"];   // GitHub's 5 levels as a green ramp on the blue

// PIXEL ART. A sprite is rows of text: each run of the same letter becomes 1 rectangle of a Path, 1 Path per color.
const sprite = (rows, ch, P, fill, x, y) => { const d = [], W = rows[0].length, H = rows.length;
  rows.forEach((r, j) => { for (let i = 0; i < W;) { if (r[i] !== ch) { i++; continue; } let k = i; while (k < W && r[k] === ch) k++; d.push(["M", i / W, j / H], ["L", k / W, j / H], ["L", k / W, (j + 1) / H], ["L", i / W, (j + 1) / H], ["Z"]); i = k; } });
  return d.length ? Path({ d, fill, width: W * P, height: H * P, offset: { x, y } }) : null; };
const ROBOT = [".....##.....", "..########..", "..#o#oo#o#..", "..#oooooo#..", "..#oooooo#..", "..#oo##oo#..", "..########..", "....####....", ".##########.", ".#.######.#.", "...##..##...", "..###..###.."];
const HAPPY = ROBOT.map((r, j) => j === 4 ? "..#o#oo#o#.." : r);   // the corners of the mouth go up: a smile on a day with commits
const SUN = ["..###..", ".#####.", "#######", "#######", "#######", ".#####.", "..###.."], CLOUD = ["..####....", ".######.##", "##########"], COIN = [".##.", "####", "#..#", "####", ".##."];
const hills = (w, h, cols, seed, lo, hi, fill, P) => { const r = dice(seed), d = [["M", 0, 1]]; let lv = (lo + hi) / 2;
  for (let i = 0; i < cols; i++) { lv = Math.min(hi, Math.max(lo, lv + (r() - 0.5) * 0.5)); const q = Math.round(lv * h / P) * P / h; d.push(["L", i / cols, 1 - q], ["L", (i + 1) / cols, 1 - q]); }
  d.push(["L", 1, 1], ["Z"]); return Path({ d, fill, width: w, height: h, offset: { x: 0, y: 0 } }); };
const bricks = (w, y, P, row) => { const bw = P * 5, n = Math.ceil(w / bw) + 1, d = [], bh = P * 1.6;
  for (let i = 0; i < n; i++) { const x0 = i * bw - (row % 2 ? bw / 2 : 0) + P * 0.3, x1 = Math.min(w, x0 + bw - P * 0.6), a = Math.max(0, x0); if (x1 - a > P) d.push(["M", a / w, 0], ["L", x1 / w, 0], ["L", x1 / w, 1], ["L", a / w, 1], ["Z"]); }
  return Path({ d, fill: BRICK, width: w, height: bh, offset: { x: 0, y } }); };
// The scene: sky, sun, a cloud, 2 rows of stepped hills, a brick ledge, the robot, and coins for today's contributions.
const scene = (w, h, P, v, o = {}) => {
  const ledge = h - P * 3.4, rw = 12 * P, rx = o.rx ?? w - rw - 20, coins = Math.min(v.today, 5), kids = [];
  [[0.5, SKY2], [0.72, SKY3]].forEach(([f, c]) => kids.push(Rectangle({ fill: c, width: w, height: ledge * (1 - f) + 1, offset: { y: ledge * f } })));   // the sky in pixel bands, lighter to the horizon
  kids.push(o.noSun ? null : sprite(SUN, "#", P, GOLD, o.sunX ?? w * 0.08, P * 2), o.noSun ? null : sprite(CLOUD, "#", P, CLOUDC, o.cloudX ?? w * 0.34, P * 3));
  kids.push(ZStack({ align: "topLeading", width: w, height: h, frameAlign: "topLeading" }, hills(w, ledge, Math.round(w / (P * 4)), 5, 0.25, 0.7, FAR, P)));
  kids.push(ZStack({ align: "topLeading", width: w, height: h, frameAlign: "topLeading" }, hills(w, ledge, Math.round(w / (P * 3)), 9, 0.08, 0.38, NEAR, P)));
  kids.push(Rectangle({ fill: MORTAR, width: w, height: h - ledge, offset: { y: ledge } }), bricks(w, ledge, P, 0), bricks(w, ledge + P * 1.8, P, 1));
  const face = v.today > 0 ? HAPPY : ROBOT, ry = ledge - 12 * P;
  kids.push(ZStack({ align: "topLeading", width: w, height: h, frameAlign: "topLeading", animation: { curve: "bouncy", duration: 0.6, value: v.today }, label: v.today > 0 ? "Pixel robot, happy: " + count(v.today, "contribution") + " today" : "Pixel robot, waiting for today's first contribution" },
    sprite(face, "o", P, "#FFFFFF", rx, ry), sprite(face, "#", P, NAVY, rx, ry),
    ...Array.from({ length: coins }, (_, i) => sprite(COIN, "#", P, GOLD, rx - (i + 1) * P * 6, ry + P * (i % 2 ? 1 : -1) - P * 2))));
  if (o.tally && v.today > 0) kids.push(t("×" + v.today, 13, "bold", { color: GOLD, fixedSize: true, offset: { x: rx - (coins + 1) * P * 6 - 26, y: ry - P * 2 } }));
  return ZStack({ align: "topLeading", width: w, height: h, frameAlign: "topLeading" }, kids);
};

const view = ctx => {
  const s = ctx.state, zone = ctx.timeZone, today = dayOf(ctx.now, zone), first = dayOf(s.first ?? "", zone), cnt = s.cnt ?? [], lv = s.lv ?? "";
  const at = day => { const i = day - first; return i >= 0 && i < cnt.length ? i : -1; }, countOf = day => at(day) < 0 ? 0 : cnt[at(day)], levelOf = day => at(day) < 0 ? 0 : +lv[at(day)] || 0;
  let best = 0, bestDay = NaN; cnt.forEach((c, i) => { if (c > best) { best = c; bestDay = first + i; } });
  return { today: countOf(today), day: today, countOf, levelOf, total: s.total ?? 0, has: cnt.length > 0, missing: s.missing, user: (settingsOf(ctx).name || "").trim(),
    streak: streak(d => countOf(d) > 0 ? true : d === today ? undefined : false, today), best, bestDay };
};
// The level: weeks as columns from Sunday, the strength of each square by GitHub's level, the months over them.
const grid = (v, weeks, cell, ctx, back = 0, months = true) => {
  const end = v.day - partsOf(v.day).weekday + 6 - back * 7, start = end - weeks * 7 + 1, data = [], tags = [];
  for (let i = 0; i < weeks * 7; i++) { const d = start + i; data.push(d > v.day || !v.levelOf(d) ? 0 : GREENS[v.levelOf(d)]); }
  let last = -99; for (let w = 0; w < weeks; w++) { const d = start + w * 7 + 6, x = w * cell; if (partsOf(d).n <= 7 && x - last >= 30 && x + 26 <= weeks * cell) { tags.push(t(sayDay(d, ctx.locale, { month: "short" }), 13, "regular", { color: GRAY, fixedSize: true, offset: { x } })); last = x; } }
  const on = data.filter(x => x).length;
  return VStack({ align: "leading", spacing: 4 }, months ? ZStack({ align: "topLeading", width: weeks * cell, height: 16, frameAlign: "topLeading" }, tags) : null,
    Dots({ data, rows: 7, gap: 0.22, shape: "square", color: GOLD, empty: EMPTY, today: v.day >= start && v.day <= end ? v.day - start : undefined, width: weeks * cell, height: 7 * cell,
      label: weeks + " weeks of contributions, " + on + " active days", animation: { curve: "smooth", duration: 0.6, value: v.total } }));
};

widget = {
  layout: 2,
  settings: { name: { title: "Name", type: "text", default: "Sayandip-Jana-1018", reload: true } },   // the GitHub username
  perSettings: ["first", "cnt", "lv", "total", "missing", "at"],
  initialState: { first: null, cnt: [], lv: "", total: 0, missing: null, at: 0 }, refreshMinutes: 60,
  async load(ctx) {
    const user = (settingsOf(ctx).name || "").trim(), s = ctx.state;
    if (!user) { Object.assign(s, { first: null, cnt: [], lv: "", total: 0, missing: null }); return; }
    const r = await fetch("https://github-contributions-api.jogruber.de/v4/" + encodeURIComponent(user) + "?y=last");
    if (r.status === 404) { Object.assign(s, { first: null, cnt: [], lv: "", total: 0, missing: user }); return; }
    if (!r.ok) throw new Error("HTTP " + r.status + " for contributions: " + (await r.text()).slice(0, 200));
    const j = await r.json(), days = (j.contributions ?? []).slice().sort((a, b) => a.date < b.date ? -1 : 1);
    if (!days.length) throw new Error("No contributions in the reply");
    Object.assign(s, { first: days[0].date, cnt: days.map(d => +d.count || 0), lv: days.map(d => Math.min(4, Math.max(0, +d.level || 0))).join(""),
      total: +(j.total?.lastYear ?? days.reduce((a, d) => a + (+d.count || 0), 0)), missing: null, at: ctx.now });
  },
  actions: { async refresh(ctx) { await widget.load(ctx); } },
  leftOut: { small: ["refresh"] },
  timeline(ctx) { const d = new Date(ctx.now); return [1, 2, 3].map(i => ({ at: new Date(d.getFullYear(), d.getMonth(), d.getDate() + i).getTime() + 1000, state: {} })); },
  extraWide: ctx => widget.render(ctx),
  render(ctx) {
    const v = view(ctx), f = ctx.family, W = ctx.width, LEFT = { maxWidth: "infinity", frameAlign: "leading" };
    const root = { ...S.root, fullBleed: true, padding: 0, spacing: 0, align: "leading" }, refresh = round("arrow-clockwise", "Refresh", "refresh", {}, { color: GRAY });
    const score = h => { const m = pixels(v.has ? String(v.total) : "----", { on: GOLD, shadow: NAVY }), c = h / m.rows;
      return Dots({ data: m.data, columns: m.columns, gap: 0, shape: "square", empty: "clear", width: c * m.columns, height: h, accentable: true, label: v.has ? v.total + " contributions in the last year" : "Waiting for GitHub" }); };
    const caption = (s, font) => second(v.missing ? "User not found" : !v.user ? "Add your username" : s, font, LEFT);
    const stat = (label, value) => VStack({ align: "leading", spacing: 4, ...LEFT }, second(label, 13), t(value, 13, "semibold", { contentTransition: "numericText" }));
    const stats = () => HStack({ align: "top", spacing: 12, maxWidth: "infinity", padding: { horizontal: 20 } }, stat("Streak", count(v.streak, "day")), stat("Today", String(v.today)),
      stat("Best day", v.best ? v.best + " · " + sayDay(v.bestDay, ctx.locale, { month: "short", day: "numeric" }) : "-"));
    const head = (label, button = true) => HStack({ spacing: 8, height: 32, maxWidth: "infinity", padding: { leading: 20, trailing: 16 } }, second(label, 15, { minScale: 0.8, ...LEFT }), button ? refresh : null);
    const link = node => v.user ? Link("https://github.com/" + encodeURIComponent(v.user), node) : node;
    if (f === "small") return VStack({ ...root, padding: { top: 16, horizontal: 20, bottom: 16 } },
      second("GitHub · 1 yr", 15), Spacer({ minLength: 6, maxHeight: 6 }),
      HStack({ align: "bottom", spacing: 0, ...LEFT }, score(30), Spacer({ minLength: 8 }), ZStack({ align: "topLeading", width: 27, height: 27 }, sprite(v.today > 0 ? HAPPY : ROBOT, "o", 2.25, "#FFFFFF", 0, 0), sprite(v.today > 0 ? HAPPY : ROBOT, "#", 2.25, NAVY, 0, 0))),
      Spacer({ minLength: 8 }), grid(v, 12, 9.6, ctx, 0, false));
    if (f === "medium") { const RW = W - 20 - 16 - 128 - 12, cell = RW / 16;
      return HStack({ ...root, align: "top", spacing: 12, padding: { top: 16, leading: 20, trailing: 16, bottom: 16 } },
        VStack({ align: "leading", spacing: 0, width: 128, maxHeight: "infinity" }, second("GitHub", 15), Spacer({ minLength: 6, maxHeight: 6 }), score(34), Spacer({ minLength: 6, maxHeight: 6 }),
          caption("past 12 months", 13), Spacer({ minLength: 0 }), t(v.streak ? v.streak + "-day streak" : "No streak yet", 13, "semibold", { padding: { bottom: 4 }, ...LEFT })),
        VStack({ align: "leading", spacing: 6 }, ZStack({ align: "topTrailing", width: RW, height: 46 }, scene(RW, 46, 2.3, v, { noSun: true, cloudX: RW * 0.42, rx: RW - 12 * 2.3 - 44, tally: true }), refresh), link(grid(v, 16, cell, ctx, 0, false)))); }
    const xl = f === "extraLarge", wide = f === "extraWide", LW = wide ? Math.floor(W / 2) : W, top = VStack({ align: "leading", spacing: 4, padding: { horizontal: 20 } }, score(xl || wide ? 48 : 40), caption("contributions in the last year", 15));
    if (wide) { const cw = W - LW - 40, cell = Math.min(cw / 26, 12.6);
      return HStack({ ...root, spacing: 0 }, VStack({ align: "leading", spacing: 0, width: LW, maxHeight: "infinity", padding: { top: 16, bottom: 16 } }, head("GitHub · " + v.user, false), top, Spacer({ minLength: 12 }), scene(LW, 196, 3.6, v)),
        VStack({ align: "leading", spacing: 8, width: W - LW, maxHeight: "infinity", padding: { top: 16, bottom: 20 } }, HStack({ height: 32, maxWidth: "infinity", padding: { trailing: 16 } }, Spacer({ minLength: 0 }), refresh), VStack({ align: "leading", spacing: 8, padding: { horizontal: 20 } }, link(grid(v, 26, cell, ctx, 26)), link(grid(v, 26, cell, ctx, 0))), Spacer({ minLength: 0 }), stats())); }
    const cell = Math.min((W - 40) / 26, 11.6);
    return VStack({ ...root, padding: { top: 16, bottom: 20 } }, head("GitHub · " + v.user), top, Spacer({ minLength: 8 }), scene(W, xl ? 136 : 64, xl ? 3.4 : 2.6, v), Spacer({ minLength: 8 }),
      VStack({ align: "leading", spacing: 8, padding: { horizontal: 20 } }, xl ? link(grid(v, 26, cell, ctx, 26)) : null, link(grid(v, 26, cell, ctx, 0))), Spacer({ minLength: 10 }), stats());
  },
};
