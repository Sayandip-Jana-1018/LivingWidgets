// Maa Line: staying in touch with Maa back home, drawn as a white alpana lotus on a red-oxide floor.
// The 7 petals are the last 7 days (today at the top, the days before it clockwise from the right): a filled petal is a day you talked.
// Copy this line, and read values only by it: ctx.settings can be missing.
const settingsOf = ctx => ctx.settings ?? Object.fromEntries(Object.entries(widget.settings).map(([key, s]) => [key, s.default]));

const box = (x, y, w, h, ...kids) => ZStack({ align: "topLeading", width: w, height: h, frameAlign: "topLeading", offset: { x, y } }, kids);
const draw = (d, w, h, paint) => Path({ d, width: w, height: h, ...paint });
const line = (color, lineWidth = 2) => ({ stroke: color, lineWidth, lineCap: "round" });
const onGrid = s => s.match(/[A-Z][^A-Z]*/g).map(c => [c[0], ...(c.slice(1).match(/[\d.]+/g) || []).map((v, i) => (c[0] === "A" && i > 2 ? +v : v / 20))]);
const SKY_GLYPHS = { low: "M5 17.4C3.3 17.4 2 16.1 2 14.4C2 12.9 3.1 11.6 4.6 11.4C5.3 9.6 7 8.4 9 8.4C11.4 8.4 13.3 10.1 13.7 12.4C14.9 12.7 15.8 13.7 15.8 14.9C15.8 16.3 14.7 17.4 13.3 17.4Z", mid: "M5.6 15.6C3.7 15.6 2.2 14.1 2.2 12.2C2.2 10.5 3.5 9 5.2 8.8C6 6.4 7.9 4.6 10.2 4.6C12.9 4.6 15.1 6.8 15.5 9.6C16.9 9.9 17.8 11.2 17.8 12.6C17.8 14.3 16.6 15.6 15 15.6Z", high: "M5.6 12.4C3.7 12.4 2.2 10.9 2.2 9C2.2 7.3 3.5 5.8 5.2 5.6C6 3.6 7.9 2.2 10.2 2.2C12.9 2.2 15.1 4.2 15.5 6.8C16.9 7.1 17.8 8.2 17.8 9.6C17.8 11.2 16.6 12.4 15 12.4Z",
  sun: "M9.4 6.8C9.9 5.2 11.4 4.2 13 4.2C15.1 4.2 16.8 5.9 16.8 8C16.8 9.1 16.3 10.1 15.6 10.8C15.3 10.7 15.1 10.6 14.9 10.6C14 8.4 11.9 6.9 9.4 6.8Z", rays: "M13 1L13 2.2M17.9 3.1L17.1 3.9M20 8L18.8 8M8.1 3.1L8.9 3.9", moon: "M10.4 6.9C10.5 4.6 11.9 2.7 13.9 2C13.5 4.9 15.6 7.6 18.6 7.7C18.1 9.3 16.9 10.5 15.4 11C15.2 10.9 15.1 10.8 14.9 10.7C14.1 8.7 12.4 7.3 10.4 6.9Z",
  rain: "M6.4 14.6L5.4 17.8M10.4 14.6L9.4 17.8M14.4 14.6L13.4 17.8", drizzle: "M6 14.8L5.7 15.8M10 16.6L9.7 17.6M14 14.8L13.7 15.8", snow: "M6 15.2L6 15.3M10 15.2L10 15.3M14 15.2L14 15.3M8 17.8L8 17.9M12 17.8L12 17.9", fog: "M4 14.9L14 14.9M6 17.6L16 17.6", storm: "M10.8 13.2L7.6 16.6L9.8 16.6L9 19.4L12.6 15.6L10.2 15.6Z" };
const skyGlyph = (kind, font, cloud, sun, wet = cloud, night = false) => { const s = font * 1.2, fill = (k, c) => draw(onGrid(SKY_GLYPHS[k]), s, s, { fill: c }), rule = (k, c, w = 13) => draw(onGrid(SKY_GLYPHS[k]), s, s, line(c, s / w));
  return kind === "clear" ? Icon(night ? "moon" : "sun", { style: "fill", font, color: sun, label: kind }) : ZStack({ width: s, height: s, label: kind }, kind === "partly" ? [fill("low", cloud), fill(night ? "moon" : "sun", sun), night ? null : rule("rays", sun, 16)] : kind === "cloud" ? fill("mid", cloud) : [fill("high", cloud), kind === "storm" ? fill(kind, sun) : rule(kind, kind === "rain" || kind === "drizzle" ? wet : cloud, kind === "snow" ? 11 : 13)]); };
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
const monthGrid = (year, month, firstWeekday = 0) => { const first = weekOf(dayAt(year, month, 1), firstWeekday)[0], weeks = Math.ceil((dayAt(year, month + 1, 1) - first) / 7); return Array.from({ length: weeks }, (_, w) => daysFrom(first + w * 7, 7).map(day => ({ day, n: partsOf(day).n, inMonth: partsOf(day).month === (month + 11) % 12 + 1 }))); };
const weekdayLabels = (locale, firstWeekday = 0, width = "narrow") => daysFrom(3 + firstWeekday, 7).map(day => sayDay(day, locale, { weekday: width }));
const streak = (markOf, today) => { if (markOf(today) === false) return 0; let n = 0; for (let day = markOf(today) ? today : today - 1; markOf(day) && n < 3660; day--) n++; return n; };
const bestStreak = (markOf, first, today) => { let best = 0, run = 0; for (let day = first; day <= today; day++) { run = markOf(day) ? run + 1 : 0; best = Math.max(best, run); } return best; };

// Palette: a red-oxide floor (deeper at night and in dark mode), white rice-paste lines, a turmeric accent.
const P = (light, dark) => ({ light, dark });
const FLOOR = P("#9E3420", "#5E1E12"), CREAM = "#FFF4E6", SOFT = "#FFF4E6CC", FAINT = "#FFF4E640", TURMERIC = "#F2B33D", MAROON = "#4A1006";
const white = c => (c >= 71 && c <= 77) || c === 85 || c === 86;
const skyOf = (c, day, size) => skyGlyph(c === 0 ? "clear" : c <= 2 ? "partly" : c === 3 ? "cloud" : c <= 48 ? "fog" : c <= 57 ? "drizzle" : white(c) ? "snow" : c >= 95 ? "storm" : "rain", size, CREAM, TURMERIC, "#FFD9A8", !day);
const word = c => (c === 0 ? "Clear" : c === 1 ? "Mostly clear" : c === 2 ? "Partly cloudy" : c === 3 ? "Overcast" : c <= 48 ? "Fog" : c <= 57 ? "Drizzle" : c <= 67 ? "Rain" : c <= 77 ? "Snow" : c <= 82 ? "Showers" : c <= 86 ? "Snow showers" : "Thunderstorm");
const deg = v => Math.round(v) + "°";
const t = (s, font, weight, color = CREAM, o = {}) => Text(String(s), { font, weight, color, lineLimit: 1, ...o });

// The alpana: 7 teardrop petals round a disc, 7 dots between them, all in 0...1 of a square.
const petal = (a, r0 = 0.17, r1 = 0.47, w = 0.13) => { const u = [Math.cos(a), Math.sin(a)], v = [-u[1], u[0]], at = (r, s) => [0.5 + u[0] * r + v[0] * s, 0.5 + u[1] * r + v[1] * s], k = r1 - r0;
  return [["M", ...at(r0, 0)], ["C", ...at(r0 + k * 0.3, w), ...at(r1 - k * 0.25, w * 0.6), ...at(r1, 0)], ["C", ...at(r1 - k * 0.25, -w * 0.6), ...at(r0 + k * 0.3, -w), ...at(r0, 0)], ["Z"]]; };
const angle = i => (-90 + (i + 1) * 360 / 7) * Math.PI / 180;   // i = 0 is 6 days ago, at the right of the top; i = 6 is today, at the top
const lotus = (L, marks, todayOpen, center) => {
  const full = [], open = [], dots = [];
  marks.forEach((m, i) => (m ? full : open).push(...petal(angle(i))));
  for (let i = 0; i < 7; i++) { const a = angle(i) + Math.PI / 7, x = 0.5 + Math.cos(a) * 0.4, y = 0.5 + Math.sin(a) * 0.4; dots.push(["M", x + 0.02, y], ["A", x, y, 0.02, 0, 360], ["Z"]); }
  return ZStack({ width: L, height: L, label: count(marks.filter(Boolean).length, "day") + " of the last 7 talked to Maa" },
    draw(dots, L, L, { fill: SOFT }),
    open.length ? draw(open, L, L, { stroke: SOFT, lineWidth: L > 80 ? 2 : 1.5 }) : null,
    full.length ? draw(full, L, L, { fill: CREAM }) : null,
    todayOpen ? draw(petal(angle(6), 0.2, 0.43, 0.08), L, L, { stroke: TURMERIC, lineWidth: 2, dash: [3, 3] }) : null,
    Circle({ fill: CREAM, width: L * 0.3, height: L * 0.3 }),
    center ? t("Maa", 15, "semibold", MAROON) : null);
};
// The border of an alpana: a wave with a dot over each dip.
const border = (W, y) => { const n = Math.max(6, Math.round(W / 28)), d = [["M", 0, 0.5]], dots = [];
  for (let i = 0; i < n; i++) { d.push(["Q", (i + 0.5) / n, i % 2 ? 0.95 : 0.05, (i + 1) / n, 0.5]); if (i % 2) dots.push(["M", (i + 0.5) / n + 0.006, 0.1], ["A", (i + 0.5) / n, 0.1, 0.12, 0, 360], ["Z"]); }
  return box(0, y, W, 12, draw(d, W, 12, { stroke: FAINT, lineWidth: 1.5 }), draw(dots, W, 12, { fill: FAINT })); };

// What a size needs, worked out once.
const stateOf = ctx => {
  const s = settingsOf(ctx), today = dayOf(ctx.now, ctx.timeZone), log = ctx.state.log ?? [], has = d => log.includes(d), last = log.length ? Math.max(...log.filter(d => d <= today)) : NaN;
  const n = isFinite(last) ? today - last : NaN, digits = String(s.text ?? "").replace(/\D/g, ""), phone = digits.length === 10 ? "91" + digits : digits;
  return { s, today, log, has, n, talked: has(today), week: daysFrom(today - 6, 7).map(has), url: phone.length >= 8 ? "https://wa.me/" + phone : null, w: ctx.state.w, town: String(s.location ?? "").trim() };
};
const heroOf = (p, small) => !isFinite(p.n) ? (small ? "–" : "Not yet") : p.n === 0 ? "Today" : p.n === 1 && !small ? "Yesterday" : count(p.n, "day");
const labelOf = p => (isFinite(p.n) && p.n >= 2 ? "Since you talked" : "Talked to Maa");
const weatherLine = (p, font) => { const w = p.w;
  if (!p.town) return t("Add her town", font, "regular", SOFT);
  if (!w || w.missing) return t(w?.missing ? "No such town" : "Home weather", font, "regular", SOFT);
  const place = w.place.length <= 12 ? w.place : "Home";
  return HStack({ spacing: 6 }, skyOf(w.code, w.day, font), t(place + " · " + deg(w.temp), font, "regular", SOFT, { contentTransition: "numericText" })); };
const talked = (p, h, o = {}) => Button({ action: "toggle" }, HStack({ spacing: 6, height: h, padding: { horizontal: 16 }, background: p.talked ? CREAM : TURMERIC, clip: "capsule", ...o },
  Icon(p.talked ? "check-circle" : "check", { font: 17, weight: "semibold", style: p.talked ? "fill" : undefined, color: MAROON, label: p.talked ? "Done" : "Not done" }), t("Talked", 15, "semibold", MAROON, { padding: { trailing: 4 } })));
const chat = (p, d) => Link(p.url ?? "https://wa.me/", Icon("phone", { font: 17, weight: "semibold", color: CREAM, width: d, height: d, border: { color: SOFT, width: 1.5 }, clip: "circle", label: "WhatsApp Maa", hidden: !p.url }));

// The hero, the weather at home and the 2 buttons: the same block in medium, large and both extra large sizes.
const block = (p, w, again) => VStack({ align: "leading", spacing: 0, width: w, maxHeight: "infinity", frameAlign: "topLeading" },
  again ? HStack({ spacing: 8, height: 32, width: w }, t(labelOf(p), 15, "regular", SOFT), Spacer({ minLength: 0 }), Button({ action: "refresh" }, Icon("arrow-clockwise", { font: 17, color: SOFT, width: 32, height: 32, frameAlign: "topTrailing", label: "Refresh weather" })))
    : t(labelOf(p), 15, "regular", SOFT), t(heroOf(p), isFinite(p.n) && p.n !== 1 && p.n < 100 ? 34 : 28, "bold", CREAM, { minScale: 0.8, accentable: true, contentTransition: "numericText" }),
  weatherLine(p, 15),
  Spacer({ minLength: 6 }), HStack({ spacing: 8 }, talked(p, 36), chat(p, 36)));

const month = (p, ctx, w, h, tall) => {
  const q = partsOf(p.today), grid = monthGrid(q.year, q.month, 1), cs = tall ? Math.min(Math.floor(w / 7), Math.floor((h - 112) / grid.length)) : Math.min(Math.floor((h - 48) / grid.length), 22), inMonth = grid.flat().filter(c => c.inMonth);
  const talkedDays = inMonth.filter(c => c.day <= p.today && p.has(c.day)).length, best = bestStreak(p.has, inMonth[0].day, p.today), now = streak(d => p.has(d) || undefined, p.today);
  const stat = (label, value) => VStack({ align: "leading", spacing: 0, maxWidth: tall ? "infinity" : undefined }, t(label, 15, "regular", SOFT), t(value, 20, "bold"));
  const stats = [stat("This month", count(talkedDays, "day")), stat("In a row", count(now, "day")), stat("Best run", count(best, "day"))];
  return (tall ? VStack : HStack)({ align: tall ? "leading" : "top", spacing: 16, width: w, height: h },
    VStack({ align: "leading", spacing: 4 }, t(sayDay(p.today, ctx.locale, { month: "long", year: "numeric" }), 15, "semibold", CREAM, { padding: { bottom: 4 } }),
      HStack({ spacing: 0, width: cs * 7 }, weekdayLabels(ctx.locale, 1).map(l => t(l, 13, "regular", SOFT, { maxWidth: "infinity", textAlign: "center" }))),
      Dots({ data: grid.flat().map(c => (!c.inMonth ? null : c.day <= p.today && p.has(c.day) ? 1 : 0)), columns: 7, gap: 0.3, shape: "circle", color: CREAM, empty: FAINT, today: grid.flat().findIndex(c => c.day === p.today), width: cs * 7, height: cs * grid.length, label: count(talkedDays, "day") + " talked this month" })),
    tall ? HStack({ spacing: 12, width: w }, stats) : VStack({ align: "leading", spacing: 12, maxWidth: "infinity", frameAlign: "topLeading" }, stats));
};
const forecast = (p, ctx, w) => { const ds = p.w && !p.w.missing ? p.w.days.slice(0, 3) : [];
  return VStack({ align: "leading", spacing: 8, width: w }, t(p.w?.place && !p.w.missing ? "Weather in " + p.w.place : "Weather at home", 15, "semibold", CREAM, { minScale: 0.87 }),
    ds.length ? HStack({ align: "top", spacing: 8, width: w }, ds.map((d, i) => VStack({ align: "leading", spacing: 8, maxWidth: "infinity" },
      t(i === 0 ? "Today" : sayDay(dayOf(d.at, p.w.zone), ctx.locale, { weekday: "short" }), 15, "regular", SOFT), skyOf(d.code, true, 28), t(deg(d.hi) + " / " + deg(d.lo), 15, "semibold"), t(word(d.code), 15, "regular", SOFT, { lineLimit: 2 }))))
      : t(p.town ? "Loads with the next refresh" : "Add Maa's town in Edit Widget", 13, "regular", SOFT)); };

widget = {
  layout: 2,
  settings: {
    location: { title: "Location", type: "text", default: "Kolkata", reload: true },
    text: { title: "Maa's WhatsApp number", type: "text", default: "" },
  },
  perSettings: ["w"],
  initialState: { log: [], w: null },
  refreshMinutes: 60,
  async load(ctx) {
    const town = String(settingsOf(ctx).location ?? "").trim();
    if (!town) { ctx.state.w = null; return; }
    const g = await fetch("https://geocoding-api.open-meteo.com/v1/search?count=1&language=en&format=json&name=" + encodeURIComponent(town));
    if (!g.ok) throw new Error("HTTP " + g.status + " for the town lookup: " + (await g.text()).slice(0, 200));
    const hit = (await g.json()).results?.[0];
    if (!hit) { ctx.state.w = { missing: true }; return; }
    const r = await fetch("https://api.open-meteo.com/v1/forecast?latitude=" + hit.latitude.toFixed(2) + "&longitude=" + hit.longitude.toFixed(2)
      + "&current=temperature_2m,weather_code,is_day&daily=temperature_2m_max,temperature_2m_min,weather_code&forecast_days=3&timezone=auto&timeformat=unixtime&temperature_unit=" + ctx.units.temperature);
    if (!r.ok) throw new Error("HTTP " + r.status + " for the weather at home: " + (await r.text()).slice(0, 200));
    const d = await r.json();
    ctx.state.w = { place: hit.name, zone: d.timezone, temp: d.current.temperature_2m, code: d.current.weather_code, day: d.current.is_day === 1,
      days: d.daily.time.map((at, i) => ({ at: at * 1000, hi: d.daily.temperature_2m_max[i], lo: d.daily.temperature_2m_min[i], code: d.daily.weather_code[i] })) };
  },
  // Evenings, from 7 to 10 pm, are a good time to call: then the widget may rise in a Smart Stack, until you talk.
  relevantNow(ctx) { const p = stateOf(ctx), h = new Date(ctx.now).getHours(); return !p.talked && h >= 19 && h < 22; },
  timeline(ctx) { const d = new Date(ctx.now), at = (day, hour) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + day, hour).getTime() + 1000;
    return [at(0, 19), at(0, 22), at(1, 0), at(1, 19), at(1, 22), at(2, 0), at(3, 0)].filter(x => x > ctx.now).map(x => ({ at: x, state: {} })); },
  actions: {
    toggle(ctx) { const p = stateOf(ctx); ctx.state.log = p.talked ? p.log.filter(d => d !== p.today) : [...p.log, p.today].slice(-400); },
    log(ctx) { const p = stateOf(ctx); if (!p.talked) ctx.state.log = [...p.log, p.today].slice(-400); },
    async refresh(ctx) { await widget.load(ctx); },
  },
  leftOut: { small: ["refresh"], medium: ["refresh"] },
  render(ctx) {
    const f = ctx.family, W = ctx.width, H = ctx.height, p = stateOf(ctx);
    const root = { containerBackground: { linear: [FLOOR, FLOOR] }, tint: TURMERIC, color: CREAM, design: "rounded", fullBleed: true, padding: 0, align: "topLeading", maxWidth: "infinity", maxHeight: "infinity", frameAlign: "topLeading" };
    const flower = (L, x, y, center = true) => box(x, y, L, L, lotus(L, p.week, !p.talked, center));
    if (f === "small") return ZStack(root, flower(40, W - 58, 14, false),
      box(20, 20, W - 40, H - 40, VStack({ align: "leading", spacing: 0, width: W - 40, height: H - 40 },
        t("Maa", 17, "semibold", CREAM, { height: 26, frameAlign: "leading" }), t(heroOf(p, true), 28, "bold", CREAM, { minScale: 0.8, accentable: true, contentTransition: "numericText" }),
        t(!isFinite(p.n) ? "no talk logged" : p.n === 0 ? "you talked" : "since last talk", 13, "regular", SOFT), Spacer({ minLength: 6 }), talked(p, 36, { maxWidth: "infinity" }))));
    if (f === "medium") { const L = H - 30; return ZStack(root, border(W, 4), flower(L, W - L - 10, 15), box(20, 20, W - L - 42, H - 40, block(p, W - L - 42))); }
    const top = 150, L = 140, colW = f === "extraWide" ? Math.floor((W - 64) / 2) : W - 40;
    const head = x => [flower(L, x - 8, 14), box(x + L, 20, W - 20 - x - L, top - 12, block(p, W - 20 - x - L, true))];
    if (f === "extraWide") { const x0 = 44 + colW;
      return ZStack(root, border(W, 4), ...head(x0), box(x0, top + 24, colW, H - top - 44, forecast(p, ctx, colW)), box(20, 20, colW, H - 40, month(p, ctx, colW, H - 40, true))); }
    const xl = f === "extraLarge", mh = xl ? 168 : H - top - 60;
    return ZStack(root, border(W, 4), border(W, top + 14), ...head(20), box(20, top + 36, colW, mh, month(p, ctx, colW, mh)),
      xl ? border(W, top + 36 + mh + 10) : null, xl ? box(20, top + 36 + mh + 32, colW, H - top - mh - 88, forecast(p, ctx, colW)) : null);
  },
  extraWide: ctx => widget.render(ctx),
  lockScreen: {
    circular: ctx => { const p = stateOf(ctx); return VStack({ spacing: 0 }, Icon("heart", { font: 17, style: p.talked ? "fill" : undefined, label: p.talked ? "Talked today" : "Not yet today" }), Text(!isFinite(p.n) ? "–" : p.n === 0 ? "Today" : p.n + "d", { font: 15, weight: "semibold", lineLimit: 1, minScale: 0.6 })); },
    rectangular: ctx => { const p = stateOf(ctx);
      return VStack({ align: "leading", spacing: 0, maxWidth: "infinity", frameAlign: "leading" }, Text("Maa", { font: 15, weight: "semibold", lineLimit: 1 }),
        Text(!isFinite(p.n) ? "No talk logged yet" : p.n === 0 ? "Talked today" : p.n === 1 ? "Talked yesterday" : "Talked " + p.n + " days ago", { font: 15, lineLimit: 1, minScale: 0.6 }),
        Text(p.w && !p.w.missing ? p.w.place + " " + deg(p.w.temp) + ", " + word(p.w.code).toLowerCase() : "Weather at home", { font: 15, lineLimit: 1, minScale: 0.6, color: "secondary" })); },
    inline: ctx => { const p = stateOf(ctx); return Text(!isFinite(p.n) ? "Maa · not logged yet" : p.n === 0 ? "Maa · talked today" : "Maa · " + count(p.n, "day") + " ago"); },
  },
  control: ctx => { const p = stateOf(ctx); return { title: "Talked to Maa", value: p.talked ? "Done today" : "Not yet today", icon: "heart", action: "log" }; },
};
