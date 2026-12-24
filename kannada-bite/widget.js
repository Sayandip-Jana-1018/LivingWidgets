// Kannada Bite: one Kannada phrase a day for life in Bangalore, on a flat Channapatna lacquer toy.
// The ring stacker is this week: Monday's ring at the bottom, Sunday's at the top, in lacquer colour on each day a bite was learned.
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
const daysFrom = (first, n) => Array.from({ length: n }, (_, i) => first + i);
const weekOf = (day, firstWeekday = 0) => daysFrom(day - (partsOf(day).weekday - firstWeekday + 7) % 7, 7);
const midnights = (now, n = 3) => Array.from({ length: n }, (_, i) => { const d = new Date(now); return { at: new Date(d.getFullYear(), d.getMonth(), d.getDate() + i + 1).getTime() + 1000, state: {} }; });

// Kannada, how to say it, what it means, the topic. Everyday spoken Kannada as heard in Bangalore.
const TOPICS = ["Basics", "Getting around", "Food and shops"];
const PHRASES = [
  ["ನಮಸ್ಕಾರ", "Namaskāra", "Hello", 0], ["ಹೇಗಿದ್ದೀರಾ?", "Hēgiddīrā?", "How are you?", 0], ["ಚೆನ್ನಾಗಿದ್ದೀನಿ", "Chennāgiddīni", "I'm fine", 0],
  ["ಧನ್ಯವಾದಗಳು", "Dhanyavādagaḷu", "Thank you", 0], ["ಹೌದು", "Haudu", "Yes", 0], ["ಇಲ್ಲ", "Illa", "No", 0], ["ಸರಿ", "Sari", "Okay", 0],
  ["ಗೊತ್ತಿಲ್ಲ", "Gottilla", "I don't know", 0], ["ಗೊತ್ತಾಯ್ತು", "Gottāytu", "Got it, understood", 0], ["ಅರ್ಥ ಆಗಲಿಲ್ಲ", "Artha āgalilla", "I didn't understand", 0],
  ["ಕ್ಷಮಿಸಿ", "Kshamisi", "Sorry, excuse me", 0], ["ನಿಮ್ಮ ಹೆಸರೇನು?", "Nimma hesarēnu?", "What's your name?", 0], ["ಸ್ವಲ್ಪ ಕನ್ನಡ ಬರುತ್ತೆ", "Swalpa Kannada barutte", "I know a little Kannada", 0],
  ["ಮತ್ತೆ ಸಿಗೋಣ", "Matte sigōṇa", "See you again", 0], ["ಬನ್ನಿ", "Banni", "Please come in", 0], ["ಏನು?", "Ēnu?", "What?", 0],
  ["ಎಲ್ಲಿ?", "Elli?", "Where?", 1], ["ಬಲಕ್ಕೆ ಹೋಗಿ", "Balakke hōgi", "Go right", 1], ["ಎಡಕ್ಕೆ ಹೋಗಿ", "Edakke hōgi", "Go left", 1],
  ["ನೇರವಾಗಿ ಹೋಗಿ", "Nēravāgi hōgi", "Go straight", 1], ["ಇಲ್ಲೇ ನಿಲ್ಲಿಸಿ", "Illē nillisi", "Stop right here", 1], ["ಮೀಟರ್ ಹಾಕಿ", "Mīṭar hāki", "Put the meter on", 1],
  ["ಸ್ವಲ್ಪ ನಿಧಾನ", "Swalpa nidhāna", "A bit slower", 1], ["ಎಷ್ಟು ಹೊತ್ತು?", "Eshtu hottu?", "How long will it take?", 1], ["ಎಷ್ಟು ಆಗುತ್ತೆ?", "Eshtu āgutte?", "How much will it be?", 1],
  ["ಎಷ್ಟು?", "Eshtu?", "How much?", 2], ["ಬೇಕು", "Bēku", "I want it", 2], ["ಬೇಡ", "Bēḍa", "I don't want it", 2], ["ನೀರು", "Nīru", "Water", 2],
  ["ಊಟ ಆಯ್ತಾ?", "Ūṭa āytā?", "Had your meal?", 2], ["ಒಂದು ಕಾಫಿ ಕೊಡಿ", "Ondu kāphi koḍi", "One coffee, please", 2], ["ಬಿಲ್ ಕೊಡಿ", "Bil koḍi", "The bill, please", 2],
  ["ಚೆನ್ನಾಗಿದೆ", "Chennāgide", "It's good", 2], ["ಸ್ವಲ್ಪ ಖಾರ ಕಡಿಮೆ", "Swalpa khāra kaḍime", "A little less spicy", 2], ["ಕೂತ್ಕೊಳ್ಳಿ", "Kūtkoḷḷi", "Please sit down", 2],
];

// Lacquer inks on turmeric (deep umber at night): the ink is a dark brown, the rings take Channapatna's toy colours.
const P = (light, dark) => ({ light, dark });
const GROUND = P("#F2B200", "#2E2300"), INK = P("#2A1700", "#FFF1C7"), SOFT = P("#2A1700CC", "#FFF1C7CC"), FAINT = P("#2A170026", "#FFF1C72E"), DIM = P("#2A170047", "#FFF1C752");
const LACQUER = ["#D62839", "#0F8A4F", "#1E4FD8", "#7B2CBF", "#C2185B", "#00838F", "#B23A00"];
const t = (s, font, weight, color = INK, o = {}) => Text(String(s), { font, weight, color, lineLimit: 1, ...o });

const biteOf = ctx => {
  const topic = TOPICS.indexOf(settingsOf(ctx).category), pool = topic < 0 ? PHRASES : PHRASES.filter(p => p[3] === topic), today = dayOf(ctx.now, ctx.timeZone);
  const extra = ctx.state.extra && ctx.state.extra.d === today ? ctx.state.extra.n : 0, pick = (day, n = 0) => pool[(((day * 11 + n * 7) % pool.length) + pool.length) % pool.length];
  const p = pick(today, extra), log = (ctx.state.log ?? []).filter(e => e && typeof e.k === "string"), week = weekOf(today, 1);
  const known = new Set(log.map(e => e.k)), done = week.map(d => log.some(e => e.d === d));
  return { today, p, pick, extra, log, week, done, todayIdx: week.indexOf(today), known, on: log.some(e => e.d === today && e.k === p[0]), weekCount: done.filter(Boolean).length };
};

// The ring stacker: a dark peg and base, a red knob, 7 rings narrowing upward, Monday at the bottom.
const stacker = (b, w, h) => {
  const knob = Math.round(w * 0.2), base = Math.max(8, Math.round(h * 0.08)), gap = 2, rh = (h - knob - base - gap * 7) / 7, peg = Math.max(4, Math.round(w * 0.1));
  return ZStack({ align: "topLeading", width: w, height: h, label: "Learned on " + b.weekCount + " of 7 days this week" },
    box((w - peg) / 2, knob / 2, peg, h - base - knob / 2, Capsule({ fill: INK, width: peg, height: h - base - knob / 2 })),
    box((w - knob) / 2, 0, knob, knob, Circle({ fill: LACQUER[0], width: knob, height: knob })),
    b.done.map((on, i) => { const rw = w * (0.96 - i * 0.07), y = h - base - (i + 1) * (rh + gap);
      return box((w - rw) / 2, y, rw, rh, Capsule({ fill: on ? LACQUER[i] : i === b.todayIdx ? DIM : FAINT, width: rw, height: rh })); }),
    box(0, h - base, w, base, RoundedRectangle({ radius: base / 2, fill: INK, width: w, height: base })));
};

const gotIt = (b, h, o = {}) => Button({ action: "got" }, HStack({ spacing: 6, height: h, padding: { horizontal: 14 }, background: b.on ? FAINT : INK, clip: "capsule", ...o },
  Icon(b.on ? "check-circle" : "check", { font: 17, weight: "semibold", style: b.on ? "fill" : undefined, color: b.on ? INK : GROUND, label: b.on ? "Learned today" : "Not learned yet" }),
  t("Got it", 15, "semibold", b.on ? INK : GROUND, { padding: { trailing: 4 } })));
const next = () => Button({ action: "next" }, HStack({ spacing: 6, height: 32, padding: { horizontal: 12 }, border: { color: DIM, width: 1 }, clip: "capsule" },
  t("Next", 15, "semibold"), Icon("arrow-right", { font: 17, weight: "semibold", color: INK, padding: { trailing: 4 } })));

// The bite: what it means as the label, the Kannada as the hero, how to say it under it, then the buttons.
const bite = (b, w, h) => VStack({ align: "leading", spacing: 0, width: w, height: h, frameAlign: "topLeading" },
  t(b.p[2], 15, "regular", SOFT, { minScale: 0.8, ...LEFT }), t(b.p[0], 28, "bold", INK, { minScale: 0.5, height: 34, accentable: true, ...LEFT }),
  t(b.p[1], 15, "semibold", INK, { minScale: 0.8, padding: { top: 8 }, ...LEFT }), Spacer({ minLength: 8 }), HStack({ spacing: 8, align: "center" }, gotIt(b, 36), next()));
const toy = (b, w, h, label) => VStack({ align: "center", spacing: 8, width: w, height: h }, t(label, 15, "semibold", INK, { minScale: 0.8 }), stacker(b, Math.min(w - 8, 84), h - 28));
const coming = (b, ctx, w, n, pitch) => VStack({ align: "leading", spacing: 0, width: w },
  t("Coming up", 17, "semibold", INK, { height: 24, frameAlign: "topLeading" }),
  daysFrom(b.today + 1, n).map(d => { const p = b.pick(d);
    return VStack({ align: "leading", spacing: 6, height: pitch, width: w, frameAlign: "leading" }, t(p[2], 15, "semibold", INK, { minScale: 0.85, ...LEFT }),
      HStack({ spacing: 8, width: w }, t(p[1], 15, "regular", SOFT, { minScale: 0.85, ...LEFT }), t(b.known.has(p[0]) ? sayDay(d, ctx.locale, { weekday: "short" }) + " · learned" : sayDay(d, ctx.locale, { weekday: "short" }), 15, "regular", SOFT, { fixedSize: true }))); }));
const topics = (b, w, h) => VStack({ align: "leading", spacing: 0, width: w, height: h },
  t("Learned by topic", 17, "semibold", INK, { height: 28, frameAlign: "topLeading" }),
  TOPICS.map((name, i) => { const all = PHRASES.filter(p => p[3] === i), k = all.filter(p => b.known.has(p[0])).length;
    return HStack({ spacing: 12, height: Math.floor((h - 28) / 3), width: w }, t(name, 15, "regular", INK, { width: 124, frameAlign: "leading", minScale: 0.85 }),
      ZStack({ align: "leading", height: 10, ...LEFT }, Capsule({ fill: FAINT, height: 10, maxWidth: "infinity" }), Capsule({ fill: LACQUER[i + 1], height: 10, width: Math.max(10, (w - 208) * k / all.length), hidden: k === 0 })),
      t(k + " of " + all.length, 15, "regular", SOFT, { fixedSize: true, width: 60, frameAlign: "trailing" })); }));

widget = {
  layout: 2,
  settings: {
    category: { title: "Category", type: "list", choices: ["All", ...TOPICS], default: "All" },
  },
  initialState: { log: [], extra: null },
  leftOut: { small: ["next"] },
  refreshMinutes: 720,
  timeline(ctx) { return midnights(ctx.now); },
  actions: {
    // Got it marks today's bite as learned, and a second tap takes that back.
    got(ctx) { const b = biteOf(ctx); ctx.state.log = (b.on ? b.log.filter(e => !(e.d === b.today && e.k === b.p[0])) : [...b.log, { d: b.today, k: b.p[0] }]).slice(-500); },
    next(ctx) { const b = biteOf(ctx); ctx.state.extra = { d: b.today, n: b.extra + 1 }; },
  },
  render(ctx) {
    const f = ctx.family, W = ctx.width, H = ctx.height, b = biteOf(ctx);
    const root = { containerBackground: { linear: [GROUND, GROUND] }, tint: LACQUER[0], color: INK, design: "rounded", fullBleed: true, padding: 0, lineGap: 3, align: "topLeading", ...FULL, frameAlign: "topLeading" };
    if (f === "small") return ZStack(root, box(20, 20, W - 40, H - 40, VStack({ align: "leading", spacing: 0, width: W - 40, height: H - 40 },
      // The script leads when the bite is short enough to show it whole beside its sound and meaning.
      b.p[0].length <= 12 && b.p[1].length <= 13 && b.p[2].length <= 13 ? t(b.p[0], 17, "bold", INK, { minScale: 0.8, height: 22, padding: { bottom: 8 }, ...LEFT }) : null,
      t(b.p[1], 15, "semibold", INK, { lineLimit: 2, minScale: 0.87, accentable: true, ...LEFT }), t(b.p[2], 15, "regular", SOFT, { lineLimit: 2, minScale: 0.87, padding: { top: 6 }, ...LEFT }), Spacer({ minLength: 8 }), gotIt(b, 36, { maxWidth: "infinity", margin: { horizontal: -4, bottom: -4 } }))));
    const cw = 92, bw = W - cw - 52;
    const top = [box(20, 20, bw, 122, bite(b, bw, 122)), box(W - cw - 20, 20, cw, 122, toy(b, cw, 122, "Kannada"))];
    if (f === "medium") return ZStack(root, top);
    if (f === "extraWide") { const half = Math.floor(W / 2), lw = half - 40, lb = lw - cw - 12;
      return ZStack(root, box(20, 20, lb, 122, bite(b, lb, 122)), box(20 + lb + 12, 20, cw, 122, toy(b, cw, 122, "This week")),
        box(20, 186, lw, H - 206, topics(b, lw, H - 206)), box(half + 16, 20, W - half - 36, H - 40, coming(b, ctx, W - half - 36, 5, 56))); }
    if (f === "large") return ZStack(root, top, box(20, 150, W - 40, H - 170, coming(b, ctx, W - 40, 3, 56)));
    return ZStack(root, top, box(20, 154, W - 40, 248, coming(b, ctx, W - 40, 4, 56)), box(20, 414, W - 40, H - 434, topics(b, W - 40, H - 434)));
  },
  extraWide: ctx => widget.render(ctx),
  lockScreen: {
    circular: ctx => { const b = biteOf(ctx); return Gauge({ value: b.weekCount, min: 0, max: 7, valueLabel: String(b.weekCount), label: "Week", style: "circularCapacity" }); },
    rectangular: ctx => { const b = biteOf(ctx);
      return VStack({ align: "leading", spacing: 0, maxWidth: "infinity", frameAlign: "leading" }, Text(b.p[0], { font: 15, weight: "semibold", lineLimit: 1, minScale: 0.6 }),
        Text(b.p[1], { font: 15, lineLimit: 1, minScale: 0.6 }), Text(b.p[2], { font: 15, color: "secondary", lineLimit: 1, minScale: 0.6 })); },
    inline: ctx => { const b = biteOf(ctx), s = "Kannada: " + b.p[1]; return Text(s.length <= 24 ? s : b.p[1].length <= 24 ? b.p[1] : "Kannada bite of the day", { lineLimit: 1 }); },
  },
};
