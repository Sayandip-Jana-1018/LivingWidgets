// Sky Clock: the time, large, over a living landscape whose sky blends through 8 colour moods of the day, with the sun or moon on its arc. Sunrise and sunset come from where you are.
const settingsOf = ctx => ctx.settings ?? Object.fromEntries(Object.entries(widget.settings).map(([key, s]) => [key, s.default]));
const FULL = { maxWidth: "infinity", maxHeight: "infinity" };
const box = (x, y, w, h, ...kids) => ZStack({ align: "topLeading", width: w, height: h, frameAlign: "topLeading", offset: { x, y } }, kids);   // a part with its own 0...1 room for Paths
const dice = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;                                       // the same chance at each render
const draw = (d, w, h, paint) => Path({ d, width: w, height: h, ...paint });
const clamp = (x, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, x));
const system = ({ ground = { light: "#FFFFFF", dark: "#1F1F1F" }, well = { light: "#F4F4F4", dark: "#2C2C2C" }, ink = { light: "#1A1A1A", dark: "#EFEFEF" }, gray = { light: "#1A1A1AB3", dark: "#EFEFEFB3" }, accent = ink, muted = { light: "#1A1A1A9E", dark: "#EFEFEF8C" } } = {}) => {
  const t = (s, font, weight, o = {}) => Text(String(s), { font, weight, color: ink, lineLimit: 1, ...o }), pill = (label, color, { icon, font = 15, ...o }) => HStack({ spacing: 6, clip: "capsule", ...o }, icon ? Icon(icon, { font: 17, weight: "semibold", color }) : null, t(label, font, "semibold", { color, padding: { trailing: icon ? 4 : 0 } }));
  return { ground, well, ink, gray, accent, muted, t, second: (s, font = 15, o = {}) => t(s, font, "regular", { color: gray, ...o }),
    main: (label, action, args, o) => Button({ action, args, hidden: o?.hidden }, pill(label, ground, { height: 40, padding: { horizontal: 16 }, background: ink, ...o, hidden: undefined })),
    quiet: (label, action, args, o) => Button({ action, args, hidden: o?.hidden }, pill(label, ink, { height: 32, padding: { horizontal: 12 }, border: { color: { color: ink, opacity: 0.2 }, width: 1 }, ...o, hidden: undefined })),
    round: (icon, label, action, args, o) => Button({ action, args, hidden: o?.hidden }, Icon(icon, { label, font: 17, color: gray, width: 32, height: 32, ...o, hidden: undefined })),
    tile: (name, o = {}) => Icon(name, { font: 20, color: accent, width: 36, height: 36, background: well, cornerRadius: 12, ...o }),
    hero: (label, value, font = 34, o = {}) => VStack({ align: "leading", spacing: 2 }, t(label, 15, "regular", { color: gray }), t(value, font, "bold", { contentTransition: "numericText", accentable: true, ...o })),
    pair: (title, line, font = 15, o = {}) => VStack({ align: "leading", spacing: font > 13 ? 6 : 4, maxWidth: "infinity", frameAlign: "leading" }, t(title, font, "semibold", o), line ? t(line, font, "regular", { color: gray, ...o }) : null),
    chip: (value, font = 15, o = {}) => t(value, font, "bold", { color: ground, background: accent, cornerRadius: 10, height: 36, padding: { horizontal: 8 }, ...o }),
    box: (o, ...kids) => VStack({ align: "leading", spacing: 6, padding: 12, background: well, cornerRadius: 16, ...o }, kids),
    root: { containerBackground: { linear: [ground, ground] }, tint: accent, color: ink, lineGap: 3, padding: 4, ...FULL } }; };

// DATES AND THE MOON, from start.js as they are.
const DAY = 86400000;
const dayAt = (year, month, day) => Date.UTC(year, month - 1, day) / DAY;                                           // month: 1 to 12. dayAt(2026, 11, 31) is Dec 1
const FORMATS = new Map(), formatOf = (locale, options) => { const key = locale + JSON.stringify(options); if (!FORMATS.has(key)) FORMATS.set(key, new Intl.DateTimeFormat(locale, options)); return FORMATS.get(key); };   // each format is made 1 time: to make one is slow
const dayOf = (when, zone) => {   // NaN when there is no date: null, "", a text that is no date. Guard it, and show a dash
  if (typeof when === "string" && /^\d{4}-\d{2}-\d{2}([T ][\d:.]+)?$/.test(when)) return dayAt(+when.slice(0, 4), +when.slice(5, 7), +when.slice(8, 10));
  if (typeof when === "number" && Math.abs(when) < 1e7) return when;   // a day already
  const date = new Date(typeof when === "number" && when >= 1e9 && when < 4e9 ? when * 1000 : when ?? NaN), p = {};   // 1e9 to 4e9 are the seconds of 2001 to 2096. As ms they would be 5 weeks of 1970
  if (isNaN(date)) return NaN;
  for (const { type, value } of formatOf("en-US", { timeZone: zone, year: "numeric", month: "numeric", day: "numeric" }).formatToParts(date)) p[type] = +value;
  return dayAt(p.year, p.month, p.day);
};
// The moon (Meeus, Astronomical Algorithms, chapter 49: right to about 3 minutes). moonPhase(k) is the moment in ms of phase k: whole numbers are new moons, + 0.25 the first quarter, + 0.5 the full moon, + 0.75 the last quarter.
const moonPhase = k => {
  const T = k / 1236.85, E = 1 - 0.002516 * T, r = Math.PI / 180, q = Math.round((k % 1 + 1) % 1 * 4);
  const M = (2.5534 + 29.1053567 * k) * r, A = (201.5643 + 385.81693528 * k + 0.0107582 * T * T) * r, F = (160.7108 + 390.67050284 * k - 0.0016118 * T * T) * r, O = (124.7746 - 1.56375588 * k) * r, s = Math.sin, c = Math.cos;
  const fix = q % 2 === 0
    ? (q ? -0.40614 : -0.4072) * s(A) + (q ? 0.17302 : 0.17241) * E * s(M) + (q ? 0.01614 : 0.01608) * s(2 * A) + (q ? 0.01043 : 0.01039) * s(2 * F) + (q ? 0.00734 : 0.00739) * E * s(A - M) - (q ? 0.00515 : 0.00514) * E * s(A + M) + (q ? 0.00209 : 0.00208) * E * E * s(2 * M)
      - 0.00111 * s(A - 2 * F) - 0.00057 * s(A + 2 * F) + 0.00056 * E * s(2 * A + M) - 0.00042 * s(3 * A) + 0.00042 * E * s(M + 2 * F) + 0.00038 * E * s(M - 2 * F) - 0.00024 * E * s(2 * A - M) - 0.00017 * s(O)
    : -0.62801 * s(A) + 0.17172 * E * s(M) - 0.01183 * E * s(A + M) + 0.00862 * s(2 * A) + 0.00804 * s(2 * F) + 0.00454 * E * s(A - M) + 0.00204 * E * E * s(2 * M) - 0.0018 * s(A - 2 * F) - 0.0007 * s(A + 2 * F) - 0.0004 * s(3 * A)
      - 0.00034 * E * s(2 * A - M) + 0.00032 * E * s(M + 2 * F) + 0.00032 * E * s(M - 2 * F) - 0.00028 * E * E * s(A + 2 * M) + 0.00027 * E * s(2 * A + M) - 0.00017 * s(O)
      + (q === 1 ? 1 : -1) * (0.00306 - 0.00038 * E * c(M) + 0.00026 * c(A));
  return (2451550.09766 + 29.530588861 * k + 0.00015437 * T * T + fix - 2440587.5) * DAY - 70000;   // the tables give Terrestrial Time, which is about 70 s ahead of the clocks
};
const MOON_0 = 10962.76, MOON_MONTH = 29.530588861;   // the new moon of k = 0 (Jan 6 2000), in days since 1970, and the mean month in days: only to find the k near a moment
const MOON_NAMES = ["New Moon", "Waxing Crescent", "First Quarter", "Waxing Gibbous", "Full Moon", "Waning Gibbous", "Last Quarter", "Waning Crescent"];
// The next n of the 4 main phases after now: [{ at: ms, name }]. For the date and the count: dayOf(at, zone), daysUntil(at, now, zone).
const nextMoonPhases = (now, n = 4) => { let k = Math.floor((now / DAY - MOON_0) / MOON_MONTH * 4) / 4 - 0.5; while (moonPhase(k) <= now) k += 0.25; return Array.from({ length: n }, (_, i) => ({ at: moonPhase(k + i / 4), name: MOON_NAMES[Math.round(((k + i / 4) % 1 + 1) % 1 * 4) % 4 * 2] })); };
// The moon at a moment. turn: 0 new, 0.25 first quarter, 0.5 full, 0.75 last quarter. lit: the lit share, 0 to 1. waxing: the lit part grows. Seen from the northern half of the Earth it is then on the right. name: the name of a main phase only on the calendar day of that phase, in the zone.
const moonAt = (now, zone) => {
  const next = nextMoonPhases(now, 1)[0], q = MOON_NAMES.indexOf(next.name) / 2, k = Math.round((next.at / DAY - MOON_0) / MOON_MONTH * 4) / 4, before = moonPhase(k - 0.25);
  const turn = (((q - 1 + (now - before) / (next.at - before)) / 4) % 1 + 1) % 1, today = dayOf(now, zone);
  const name = dayOf(next.at, zone) === today ? next.name : dayOf(before, zone) === today ? MOON_NAMES[(q + 3) % 4 * 2] : MOON_NAMES[Math.floor(turn * 4) * 2 + 1];
  return { turn, lit: (1 - Math.cos(turn * 2 * Math.PI)) / 2, waxing: turn < 0.5, name };
};
const moon = (x, y, d, k, lit, shade, waxing = true) => { const c = 0.276, t = (1 - 2 * Math.min(1, Math.max(0, k))) * 0.5, m = v => (waxing ? v : 1 - v);   // k: the lit share. k and waxing come from moonAt, below. The lit part is ONE Path, so that it keeps its form on a tinted or clear Home Screen
  return box(x, y, d, d, Circle({ fill: shade, width: d, height: d }), draw([["M", 0.5, 0], ["C", m(0.5 + c), 0, m(1), 0.5 - c, m(1), 0.5], ["C", m(1), 0.5 + c, m(0.5 + c), 1, 0.5, 1], ["C", m(0.5 + t * 0.5523), 1, m(0.5 + t), 0.5 + c, m(0.5 + t), 0.5], ["C", m(0.5 + t), 0.5 - c, m(0.5 + t * 0.5523), 0, 0.5, 0], ["Z"]], d, d, { fill: lit })); };

// THE SUN: sunrise and sunset of the day around a moment, for a place (after the sun formulas of suncalc). null in a polar day or night.
const RAD = Math.PI / 180, MIN = 60000;
const sunTimes = (ms, lat, lon) => {
  const d = ms / DAY - 10957.5, lw = -lon * RAD, phi = lat * RAD, n = Math.round(d - 0.0009 - lw / (2 * Math.PI)), ds = 0.0009 + lw / (2 * Math.PI) + n;
  const M = RAD * (357.5291 + 0.98560028 * ds), L = M + RAD * (1.9148 * Math.sin(M) + 0.02 * Math.sin(2 * M) + 0.0003 * Math.sin(3 * M)) + RAD * 102.9372 + Math.PI;
  const dec = Math.asin(Math.sin(RAD * 23.4397) * Math.sin(L)), fix = 0.0053 * Math.sin(M) - 0.0069 * Math.sin(2 * L), noon = ds + fix;
  const w = Math.acos((Math.sin(-0.833 * RAD) - Math.sin(phi) * Math.sin(dec)) / (Math.cos(phi) * Math.cos(dec)));
  if (isNaN(w)) return null;
  const set = 0.0009 + (w + lw) / (2 * Math.PI) + n + fix, at = j => (j + 10957.5) * DAY;
  return { rise: at(noon - (set - noon)), set: at(set) };
};
const clockOf = (ms, zone) => { const p = {}; for (const { type, value } of formatOf("en-US", { timeZone: zone, hour: "numeric", minute: "numeric", second: "numeric", hourCycle: "h23" }).formatToParts(new Date(ms))) p[type] = +value; return ((p.hour % 24) * 3600 + p.minute * 60 + p.second) * 1000; };   // ms since local midnight

// SHAPES in points, made into Path steps of a w x h frame. Round things are 4 curves.
const K = 0.5523;
const ell = (x, y, a, c = a) => [["M", x + a, y], ["C", x + a, y + c * K, x + a * K, y + c, x, y + c], ["C", x - a * K, y + c, x - a, y + c * K, x - a, y], ["C", x - a, y - c * K, x - a * K, y - c, x, y - c], ["C", x + a * K, y - c, x + a, y - c * K, x + a, y], ["Z"]];
const rect = (x, y, w, h) => [["M", x, y], ["L", x + w, y], ["L", x + w, y + h], ["L", x, y + h], ["Z"]];
const poly = pts => [...pts.map(([x, y], n) => [n ? "L" : "M", x, y]), ["Z"]];
const shape = (d, w, h, paint, o = {}) => Path({ d: d.map(([op, ...a]) => [op, ...a.map((q, i) => Math.round((i % 2 ? q / h : q / w) * 1e4) / 1e4)]), width: w, height: h, ...paint, ...o });   // 4 places are enough, and keep the pictures small
const PUFFS = [[0.2, 0.6, 0.17], [0.4, 0.42, 0.24], [0.62, 0.38, 0.21], [0.8, 0.61, 0.16], [0.5, 0.57, 0.2]];
const puff = (cw, [lo, body, hi], flip, o = {}) => { const h = cw * 0.84, ps = PUFFS.map(([x, y, r]) => [(flip ? 1 - x : x) * cw, y * cw, r * cw]);   // a cumulus, or a tree's crown: its shade, its body, its lit tops
  const all = dy => [...ps.flatMap(([x, y, r]) => ell(x, y + dy, r)), ...rect(0.2 * cw, 0.58 * cw + dy, 0.6 * cw, 0.19 * cw)];
  return ZStack({ width: cw, height: h, ...o }, shape(all(cw * 0.04), cw, h, { fill: lo }), shape(all(0), cw, h, { fill: body }), shape(ps.slice(0, 4).flatMap(([x, y, r]) => ell(x + r * (flip ? 0.1 : -0.1), y - r * 0.22, r * 0.72)), cw, h, { fill: hi })); };
const TIERS = { 3: [[0, 0.38, 0.15], [0.22, 0.66, 0.23], [0.46, 0.94, 0.32]], 2: [[0, 0.55, 0.19], [0.32, 1, 0.3]] };
const pine = (x, base, h, n = 3) => TIERS[n].flatMap(([a, z, w]) => poly([[x, base - h + h * a], [x + h * w, base - h + h * z], [x - h * w, base - h + h * z]])).concat(n === 3 ? rect(x - h * 0.03, base - h * 0.07, h * 0.06, h * 0.07) : []);
const tri = u => Math.abs((((u % 2) + 2) % 2) - 1);   // 0 to 1 and back: a slow drift that never leaves the picture

// 8 COLOUR MOODS of the day. The sky blends from one to the next as the minutes pass. Each sky's top holds white words at 4.5 to 1.
const KEYS = "top mid low sun cloud shade far far2 sea1 sea2 glint sand1 sand2 palm wall roof win dark ground bar ink hill meadow".split(" ");
const pal = s => Object.fromEntries(s.split(" ").map((c, i) => [KEYS[i], "#" + c]));
const MOODS = {
  night: pal("0A1230 17254F 2E4272 F4EED2 33416E 252F56 0B1129 1A244C 25385F 0B132E F4EED2 3C4464 2B3250 070B1E 414B74 262C4E FFD27A 060A1A 070C1C 5D74AA F7F3E2 13202E 20334A"),
  blue: pal("141E4A 2E3F7A 7A6FA8 F4E6D0 4A4F86 343A6E 12183A 262E5E 34407A 121A40 E8E0F0 4A4A70 343658 0C1024 5A5C88 34304E FFD27A 0A0E20 0B1024 6A7AB8 F7F3FF 1A2A3E 2A3A56"),
  dawn: pal("3B5A8F 9C9DC6 F8C9A6 FFEACB FFE8D9 D7B3B6 3E4C70 7D85A8 BAACC6 3A5482 FFF2E2 EDD5BC CDAF96 2B3550 F6E8DA A85A4E FFE0A0 24304A 1A253A D3A6A6 FFFFFF 586C68 98A68E"),
  morning: pal("1D58A8 5DA4E8 FFD9A8 FFF1C4 FFFFFF D8E2F2 4A7398 8DB2CC 5AB0DA 1D6298 FFF8EC F5E2BC DFC08F 2F6E4A FDF4E6 D46B45 3E5D7C 22374A 0F2B44 7CB8EC FFFFFF 5A9A50 9ACB72"),
  day: pal("1A55A6 4A90DE A8D4F5 FFF3C2 FFFFFF D3E3F2 3B6A88 7FA9C4 4BA6D6 175A92 F4FBFF F3E0B5 DDBB85 2C6A47 FBF3E6 D2653F 3E5D7C 22374A 0E2A40 74B6EA FFFFFF 4E8F4A 8CC269"),
  golden: pal("8E3A2C D9693A F7B66E FFE9A8 FFD3A8 E79466 57291F 8E4A35 E58E56 7A3428 FFEAB8 EEB87D C98A55 3A1C14 F6D2A4 8C3622 FFD98A 2E1510 2A120F E8945A FFF6E8 6B6A2C B0A048"),
  sunset: pal("4A2370 C2407A FF9A5C FFD7A0 FFB3A8 C0628A 3E1F4F 7A3F6E D9607E 5A2A62 FFD3B0 E8A08A B9707A 2A1236 F3C9C0 7A2A44 FFD98A 1E0C26 1C0B24 E07A9A FFF4F0 5A3A5A 8A5A6E"),
  dusk: pal("1F2A55 5A4570 E3906E FFB57C C78A8C 87597A 1E1A36 3A3052 8C5C72 231D40 FFC99C 9C7B7A 785C64 15122A C9A9A8 5A2F3E FFCF7A 120F22 110E20 A86A80 FFF3EA 3A3A50 5C5468"),
};
const WARM = { day: 0.12, golden: 0.5, dusk: 0.4, dawn: 0.45, night: 0.04 }, LAMP = "#FFD27A", BEACON = "#FF6B5B";
const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
const mix = (a, b, t) => "#" + hex(a).map((v, i) => Math.round(v + (hex(b)[i] - v) * t).toString(16).padStart(2, "0")).join("");
// MORE COLOUR: every tone of the scene a little more saturated, and the ground of the words a deep, glowing version of the sky that turns toward violet.
const hslOf = c => { const [r, g, b] = hex(c).map(q => q / 255), mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
  return [d ? 60 * (mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4) : 0, d ? d / (1 - Math.abs(2 * l - 1)) : 0, l]; };
const fromHsl = (h, s, l) => { const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs((h / 60) % 2 - 1)), m = l - c / 2, rgb = [[c, x, 0], [x, c, 0], [0, c, x], [0, x, c], [x, 0, c], [c, 0, x]][Math.floor(h / 60) % 6];
  return "#" + rgb.map(q => Math.round(clamp(q + m) * 255).toString(16).padStart(2, "0")).join(""); };
const lumOf = c => hex(c).map(q => (q /= 255) <= 0.03928 ? q / 12.92 : ((q + 0.055) / 1.055) ** 2.4).reduce((a, q, i) => a + q * [0.2126, 0.7152, 0.0722][i], 0);
const vivid = (c, k = 1.3) => { const [h, s, l] = hslOf(c); return s < 0.06 ? c : fromHsl(h, Math.min(1, s * k), l); };
const VIVID = p => Object.fromEntries(Object.entries(p).map(([key, c]) => [key, key === "ink" ? c : vivid(c)]));
const deep = (c, turn = 0) => { const [h0, s0, l0] = hslOf(c), h = (h0 + turn + 360) % 360, s = s0 < 0.06 ? s0 : Math.min(1, s0 * 1.2 + 0.1); let l = Math.max(l0, 0.2), o = fromHsl(h, s, l);
  while (l > 0.04 && lumOf(o) > 0.1) { l -= 0.02; o = fromHsl(h, s, l); } return o; };   // rich and dark, so that white words read on it
const glow = c => ({ linear: [c, mix(c, "#000000", 0.5)], from: "top", to: "bottom" });   // black panels: the tone of the scene's sky, falling to black
// BLACK AND ONE BRIGHT COLOUR: each tone of the scene becomes a shade of ACCENT by its lightness, on near-black; the sky and the ground of the words go to black.
const ACCENT = "#FFC83D", BASE = "#060505", LIGHT = "#FFF1C2", SKYKEYS = new Set(["top", "mid", "low", "ground", "bar", "dark"]), GAIN = { sun: 1, glint: 1, win: 1, cloud: 0.62, shade: 0.5 };
const DUO = p => Object.fromEntries(Object.entries(p).map(([key, c]) => { if (key === "ink") return [key, "#FFF8EC"]; const L = Math.sqrt(lumOf(c));
  if (SKYKEYS.has(key)) return [key, mix(BASE, ACCENT, Math.min(0.09, L * 0.11))];
  const t = 0.05 + Math.min(1, L ** 1.3) * (GAIN[key] ?? 0.78) * 0.95; return [key, t <= 0.85 ? mix(BASE, ACCENT, t / 0.85) : mix(ACCENT, LIGHT, (t - 0.85) / 0.15 * 0.5)]; }));
for (const key in MOODS) MOODS[key] = DUO(MOODS[key]);
const anchorsOf = (rise, set) => [[rise - 100 * MIN, "night"], [rise - 50 * MIN, "blue"], [rise + 5 * MIN, "dawn"], [rise + 80 * MIN, "morning"], [(rise + set) / 2, "day"], [set - 70 * MIN, "golden"], [set - 5 * MIN, "sunset"], [set + 35 * MIN, "dusk"], [set + 100 * MIN, "night"]];
const moodOf = (t, rise, set) => { const A = anchorsOf(rise, set); if (t <= A[0][0] || t >= A[8][0]) return { ...MOODS.night }; let n = 0; while (A[n + 1][0] <= t) n++;
  const u = (t - A[n][0]) / (A[n + 1][0] - A[n][0]), a = MOODS[A[n][1]], b = MOODS[A[n + 1][1]]; return Object.fromEntries(KEYS.map(key => [key, mix(a[key], b[key], u)])); };
const phaseOf = (t, rise, set) => (t < rise - 45 * MIN ? "night" : t < rise + 45 * MIN ? "dawn" : t < set - 105 * MIN ? "day" : t < set ? "golden" : t < set + 50 * MIN ? "dusk" : "night");

// THE SCENES, as in the weather widget, here always fair: sky, stars, sun or moon, clouds, birds, then the land. k moves the clouds, birds, boats and waves.
const SCENES = ["Seaside", "Mountain lake", "City", "Countryside"], DAILY = [0, 2, 1, 3], HZ = [0.5, 0.56, 0.6, 0.5], LIFT = [0, 0.32, 0.28, 0.14];
const kindOf = ctx => { const n = SCENES.indexOf(settingsOf(ctx).option); return n >= 0 ? n : DAILY[((dayOf(ctx.now, ctx.timeZone) % 4) + 4) % 4]; };   // each day its own scene, the same as the weather widget's
const TOWERS = [[0, 0.1, 0.34, 0], [0.085, 0.08, 0.5, 3], [0.155, 0.11, 0.28, 2], [0.255, 0.07, 0.6, 1], [0.315, 0.1, 0.42, 4], [0.405, 0.09, 0.32, 0], [0.485, 0.1, 0.48, 2], [0.575, 0.08, 0.27, 0], [0.645, 0.07, 0.38, 3]];
const FRONDS = [[-1, 0.3], [-0.8, -0.2], [-0.3, -0.5], [0.3, -0.5], [0.8, -0.15], [1, 0.35], [-0.5, 0.55], [0.5, 0.6]];
const scene = (sw, sh, v, P, kind) => {
  const k = v.i, night = v.phase === "night", b = Math.min(sw * 0.62, sh), hz = Math.round(sh * HZ[kind]), kids = [], add = (...n) => kids.push(...n);
  const at = (d, paint, o) => shape(d, sw, sh, paint, o), disc = (q, fill) => Circle({ fill, width: q * 2, height: q * 2 }), lit = night || v.phase === "dusk" || v.phase === "dawn";
  const stops = [P.top, P.mid, P.low, P.hzn], skyAt = y => { const u = clamp(y / hz) * 3, n = Math.min(2, Math.floor(u)); return mix(stops[n], stops[n + 1], u - n); }, haze = (c, f) => mix(c, P.fog, clamp(f));
  add(Rectangle({ fill: { linear: stops, from: "top", to: "bottom" }, width: sw, height: hz + 2 }));
  if (night) { const rs = dice(5); add(at(Array.from({ length: 30 }, (_, n) => { const x = 8 + rs() * (sw - 16), y = 6 + rs() * (hz * 0.72 - 6), q = n % 6 ? 0.6 + rs() * 0.7 : 1.5 + rs(); return poly([[x, y - q], [x + q * 0.45, y], [x, y + q], [x - q * 0.45, y]]); }).flat(), { fill: mix(P.mid, P.glint, k % 2 ? 0.92 : 0.72) }, { id: "stars", transition: "opacity" }));
    if (k % 3 === 1) { const x = sw * (0.2 + 0.4 * tri(k * 0.3)), y = hz * 0.18; add(at([["M", x, y], ["L", x + b * 0.15, y + b * 0.05]], { stroke: mix(P.mid, P.glint, 0.8), lineWidth: 1.2, lineCap: "round" }, { id: "meteor", transition: "opacity" })); } }
  const r = b * 0.075, top = 2.3 * r + 6, H0 = hz * (1 - LIFT[kind]), arc = p => [sw * (0.15 + 0.7 * clamp(p)), H0 - Math.sin(Math.PI * clamp(p)) * Math.max(0, H0 * 0.92 - top)];
  const sunUp = !night && v.sunP > -0.05 && v.sunP < 1.05, [sx, sy] = arc(sunUp ? v.sunP : v.moonP);
  if (sunUp) add(ZStack({ width: r * 4.6, height: r * 4.6, offset: { x: sx - r * 2.3, y: sy - r * 2.3 }, id: "sun", transition: "opacity" }, disc(r * 2.3, mix(skyAt(sy), P.sun, 0.16)), disc(r * 1.6, mix(skyAt(sy), P.sun, 0.36)), disc(r, P.sun), v.phase === "day" ? disc(r * 0.6, mix(P.sun, "#FFFFFF", 0.6)) : null));
  if (night) { const R = r * 0.9, mm = moonAt(v.t, v.zone);   // the moon in its real phase
    add(ZStack({ width: R * 3.6, height: R * 3.6, offset: { x: sx - R * 1.8, y: sy - R * 1.8 }, id: "moon", transition: "opacity" }, disc(R * 1.8, mix(skyAt(sy), P.sun, 0.1)), moon(0, 0, R * 2, mm.lit, P.sun, mix(skyAt(sy), P.sun, 0.18), mm.waxing),
      mm.lit > 0.92 ? shape([...ell(R * 0.7, R * 0.75, R * 0.24), ...ell(R * 1.25, R * 1.2, R * 0.2), ...ell(R * 0.85, R * 1.35, R * 0.13)], R * 2, R * 2, { fill: mix(P.sun, P.mid, 0.18) }) : null)); }
  const tones = [mix(P.shade, P.far, 0.25), mix(P.cloud, P.shade, 0.3), night ? mix(P.cloud, P.glint, 0.3) : v.phase === "day" ? mix(P.cloud, "#FFFFFF", 0.85) : mix(P.cloud, P.sun, 0.55)];
  const cl = Array.from({ length: night ? 1 : 3 }, (_, j) => { const cw = Math.min(b * (0.4 + 0.12 * (j % 2)), sw * 0.5), x0 = 6 - 0.02 * cw, x1 = sw - 6 - 0.96 * cw;
    let x = x0 + (x1 - x0) * tri(0.23 + j * 0.61 + k * (0.05 + 0.02 * j));
    if (Math.abs(x + 0.5 * cw - sx) < 0.5 * cw + r) { const a1 = Math.max(x0, sx - 1.05 * cw - r), a2 = Math.min(x1, sx + r); x = Math.abs(a1 + 0.5 * cw - sx) > Math.abs(a2 + 0.5 * cw - sx) ? a1 : a2; }   // keep the sun or moon in view
    return [x, clamp(hz * (0.04 + 0.2 * (j % 3)) - cw * 0.12, 6 - 0.17 * cw, hz - 0.5 * cw), cw]; });
  if (!night) for (let j = 0; j < 3; j++) { const s = b * (0.055 - 0.008 * j), up = (k + j) % 2;   // birds, wings up or down, behind the clouds
    add(shape([["M", 0, s * 0.32], ["Q", s * 0.25, up ? 0 : s * 0.16, s * 0.5, s * 0.34], ["Q", s * 0.75, up ? 0 : s * 0.16, s, s * 0.32]], s, s * 0.4, { stroke: mix(P.dark, skyAt(hz * 0.5), 0.3), lineWidth: Math.max(1.2, s * 0.1), lineCap: "round" }, { offset: { x: sw * (0.28 + 0.42 * tri(0.2 + j * 0.33 + k * 0.07)), y: hz * (0.32 + 0.12 * j) }, id: "bird" + j, transition: "opacity" })); }
  cl.forEach(([x, y, cw], j) => add(puff(cw, tones, j % 2 === 1, { offset: { x, y }, id: "cloud" + j, transition: "opacity" })));
  const water = (y0, c1, c2) => add(Rectangle({ fill: { linear: [mix(c1, P.hzn, 0.3), c1, c2], from: "top", to: "bottom" }, width: sw, height: sh - y0, offset: { y: y0 } }), Rectangle({ fill: mix(c1, P.glint, 0.45), width: sw, height: 1, offset: { y: y0 } }));
  const glints = (y0, y1) => { if (sunUp || night) for (let j = 0; j < 7; j++) { const w = r * (0.8 + j * 0.45) * (j % 2 ? 0.7 : 1), y = y0 + 3 + j * (y1 - y0 - 6) / 7; add(Capsule({ fill: mix(P.sea1, night ? P.sun : P.glint, 0.85 - j * 0.08), width: w, height: Math.max(1.5, b * 0.01), offset: { x: sx - w / 2 + ((j * 3 + k) % 3) - 1, y }, id: "gl" + j })); } };
  const waves = (y0, y1, c) => { const rw = dice(21); for (let j = 0; j < 7; j++) { const w = b * (0.05 + 0.06 * rw()), y = y0 + 4 + rw() * (y1 - y0 - 8); add(Capsule({ fill: j % 2 ? mix(c, P.glint, 0.3) : mix(c, P.dark, 0.2), width: w, height: 1.5, offset: { x: 6 + (sw - 12 - w) * tri(rw() * 2 + k * 0.09), y }, id: "wave" + j })); } };
  if (kind === 0) {   // SEASIDE: a far cape, the sea, a lighthouse, a sailing boat, a beach with huts and palms
    add(at([["M", sw * 0.3, hz + 1], ["Q", sw * 0.47, hz - b * 0.08, sw * 0.62, hz - b * 0.03], ["Q", sw * 0.8, hz - b * 0.11, sw, hz - b * 0.06], ["L", sw, hz + 1], ["Z"]], { fill: haze(P.far2, 0.35) }));
    water(hz, P.sea1, P.sea2);
    const sy0 = sh * 0.8, sy1 = sh * 0.7, sy2 = sh * 0.76, shore = x => { const u = x / sw; return (1 - u) ** 2 * sy0 + 2 * u * (1 - u) * sy1 + u * u * sy2; };
    glints(hz, shore(sx)); waves(hz, sh * 0.68, P.sea1);
    const hw = sw * 0.34, hh = b * 0.18, lx = sw * 0.1, ly = hz - hh * 0.92, th = b * 0.22, a = b * 0.028, lt = ly - th;
    add(at([["M", 0, hz - hh], ["Q", hw * 0.55, hz - hh * 1.05, hw, hz + 1], ["L", 0, hz + 1], ["Z"]], { fill: { linear: [haze(P.far, 0.1), mix(P.far, P.dark, 0.2)], from: "top", to: "bottom" } }));
    if (lit) { const s = [-1, 0, 1][k % 3] * b * 0.06, y = lt - th * 0.06; add(at(poly([[lx + a, y], [lx + sw * 0.42, y - b * 0.09 + s], [lx + sw * 0.42, y + b * 0.05 + s]]), { fill: mix(skyAt(y), LAMP, 0.3) }, { id: "beam" })); }
    const half = y => a * (0.7 + 0.3 * (y - lt) / th), trap = (y0, y1) => poly([[lx - half(y0), y0], [lx + half(y0), y0], [lx + half(y1), y1], [lx - half(y1), y1]]);
    add(at(trap(lt, ly + 2), { fill: P.wall }), at([...trap(lt + th * 0.3, lt + th * 0.45), ...trap(lt + th * 0.65, lt + th * 0.8)], { fill: P.roof }),
      Rectangle({ fill: lit ? LAMP : P.glint, width: a * 1.4, height: th * 0.12, offset: { x: lx - a * 0.7, y: lt - th * 0.12 }, id: "lamp" }), at(poly([[lx - a * 1.1, lt - th * 0.11], [lx, lt - th * 0.26], [lx + a * 1.1, lt - th * 0.11]]), { fill: P.dark }));
    const L = b * 0.15, bx = sw * (0.38 + 0.3 * tri(0.4 + k * 0.06)), by = hz + (shore(bx) - hz) * 0.42;   // the boat sails on, and rocks
    add(ZStack({ width: L, height: L, offset: { x: bx - L / 2, y: by - L * 0.8 }, rotation: ((k % 2) * 2 - 1) * 2, id: "boat" },
      shape([...poly([[0, L * 0.8], [L, L * 0.8], [L * 0.85, L * 0.97], [L * 0.15, L * 0.97]]), ...rect(L * 0.48, L * 0.06, Math.max(1, L * 0.04), L * 0.74)], L, L, { fill: P.dark }),
      shape(poly([[L * 0.56, L * 0.08], [L * 0.56, L * 0.74], [L * 0.93, L * 0.74]]), L, L, { fill: P.wall }), shape(poly([[L * 0.45, L * 0.16], [L * 0.45, L * 0.74], [L * 0.14, L * 0.74]]), L, L, { fill: mix(P.wall, P.sea1, 0.25) }),
      lit ? shape(ell(L * 0.5, L * 0.06, L * 0.05), L, L, { fill: LAMP }) : null));
    const lip = b * 0.03;
    add(at([["M", 0, sy0], ["Q", sw * 0.5, sy1, sw, sy2], ["L", sw, sh], ["L", 0, sh], ["Z"]], { fill: { linear: [P.sand1, P.sand1, P.sand2], from: "top", to: "bottom" } }),
      at([["M", 0, sy0], ["Q", sw * 0.5, sy1, sw, sy2], ["L", sw, sy2 + lip], ["Q", sw * 0.5, sy1 + lip, 0, sy0 + lip], ["Z"]], { fill: mix(P.sand1, P.sea2, 0.28) }),
      at([["M", 0, sy0 - b * 0.022], ["Q", sw * 0.5, sy1 - b * 0.03 + (k % 2), sw, sy2 - b * 0.02]], { stroke: mix(P.sea1, P.glint, 0.55), lineWidth: 1 }, { id: "foam2" }),
      at([["M", 0, sy0 - 1.5], ["Q", sw * 0.5, sy1 - 1.5 - (k % 2), sw, sy2 - 1.5]], { stroke: P.glint, lineWidth: 1.5 }, { id: "foam" }));
    const hu = b * 0.12;   // the huts, lit at night
    [[0.27, 1, 1], [0.39, 1.25, 1.2], [0.53, 0.95, 0.9]].forEach(([fx, fw, fh]) => { const w = hu * fw, h = hu * 0.7 * fh, x = sw * fx, base = Math.min(sh - 4, shore(x + w / 2) + hu * 0.55);
      add(at(rect(x, base - h, w, h), { fill: P.wall }), at(rect(x + w * 0.72, base - h, w * 0.28, h), { fill: mix(P.wall, P.dark, 0.15) }), at(poly([[x - w * 0.14, base - h], [x + w / 2, base - h * 1.75], [x + w * 1.14, base - h]]), { fill: P.roof }),
        at(rect(x + w * 0.14, base - h * 0.74, w * 0.24, h * 0.32), { fill: lit ? LAMP : P.win }), at(rect(x + w * 0.5, base - h * 0.5, w * 0.18, h * 0.5), { fill: P.dark })); });
    const trunk = mix(P.palm, P.dark, 0.35), palm = (x0, h) => { const cx = x0 - h * 0.22 + (k % 2 ? 1 : -1) * h * 0.015, cy = sh - h, F = h * 0.55;
      add(at([["M", x0, sh], ["Q", x0 + h * 0.05, sh - h * 0.55, cx, cy]], { stroke: trunk, lineWidth: Math.max(2, h * 0.07), lineCap: "butt" }),
        at(FRONDS.flatMap(([dx, dy]) => { const mx = cx + dx * F * 0.5, my = cy + dy * F * 0.5; return [["M", cx, cy], ["Q", mx, my - F * 0.3, cx + dx * F, cy + dy * F], ["Q", mx, my - F * 0.1, cx, cy], ["Z"]]; }), { fill: P.palm }),
        at(ell(cx - h * 0.015, cy + h * 0.035, h * 0.035), { fill: P.dark })); };
    palm(sw - b * 0.42, b * 0.5); palm(sw - b * 0.08, b * 0.68);
  }
  if (kind === 1) {   // MOUNTAIN LAKE: snowy peaks, a forest shore mirrored in still water, a canoe, a cabin with smoke, a dock, tall pines
    const range = (base, hgt, n, seed, col, caps) => { const rr = dice(seed), pts = [], face = [], cap = [];
      for (let q = 0; q <= n; q++) pts.push([sw * (q + (q % n ? (rr() - 0.5) * 0.6 : 0)) / n, base - hgt * (q % 2 ? 0.62 + 0.38 * rr() : 0.12 + 0.3 * rr())]);
      for (let q = 1; q < n; q += 2) { const [px, py] = pts[q], [lx, ly] = pts[q - 1], [rx, ry] = pts[q + 1];
        face.push(...poly([[px, py], [rx, ry], [rx, base + 1], [px + (rx - px) * 0.35, base + 1]]));   // the shaded side of each peak
        if (caps && base - py > hgt * 0.68) { const f = 0.3, l = [px + (lx - px) * f, py + (ly - py) * f], c = [px + (rx - px) * f, py + (ry - py) * f], lo = Math.max(l[1], c[1]);
          cap.push(...poly([[px, py], l, [l[0] + (c[0] - l[0]) * 0.33, lo - (lo - py) * 0.25], [l[0] + (c[0] - l[0]) * 0.6, lo + (lo - py) * 0.1], c])); } }
      add(at(poly([[0, base + 1], ...pts, [sw, base + 1]]), { fill: { linear: [col, mix(col, P.dark, 0.2)], from: "top", to: "bottom" } }), at(face, { fill: mix(col, P.dark, 0.22) }), cap.length ? at(cap, { fill: mix(P.snow, col, 0.12) }) : null);
      return pts; };
    range(hz - b * 0.04, Math.min(b * 0.42, hz * 0.62), 8, 3, haze(mix(P.far2, P.far, 0.3), 0.45), true);
    const mc = haze(mix(P.far, P.hill, 0.5), 0.18), mp = range(hz, Math.min(b * 0.26, hz * 0.4), 6, 7, mc, false);
    const fc = haze(mix(P.palm, P.hill, 0.35), 0.1), gap = sw / 22, rp = dice(13), row = Array.from({ length: 23 }, (_, n) => [-gap / 2 + n * gap + (rp() - 0.5) * gap * 0.4, b * (0.05 + 0.045 * rp())]);
    add(at([...row.flatMap(([x, h]) => pine(x, hz + 1, h, 2)), ...rect(0, hz - b * 0.018, sw, b * 0.018 + 1)], { fill: fc }));
    const lake = mix(P.sea1, P.hill, 0.22), low = sh * 0.8;
    water(hz, lake, mix(P.sea2, P.palm, 0.2));
    add(at(poly([[0, hz + 1], ...mp.map(([x, y]) => [x, 2 * hz - y]), [sw, hz + 1]]), { fill: mix(lake, mc, 0.42) }), at(row.flatMap(([x, h]) => pine(x, hz + 1, -h * 0.9, 2)), { fill: mix(lake, fc, 0.55) }));
    glints(hz, low); waves(hz + 4, low, lake);
    const L = b * 0.16, cx = sw * (0.42 + 0.28 * tri(0.3 + k * 0.05)), cy = hz + (low - hz) * 0.42;   // a canoe drifts
    add(shape([["M", 0, L * 0.3], ["Q", L * 0.5, L * 0.5, L, L * 0.3], ["Q", L * 0.5, L * 0.38, 0, L * 0.3], ["Z"], ...poly([[L * 0.44, L * 0.33], [L * 0.53, L * 0.33], [L * 0.51, L * 0.18], [L * 0.46, L * 0.18]]), ...ell(L * 0.485, L * 0.13, L * 0.04)], L, L * 0.5, { fill: P.dark }, { offset: { x: cx - L / 2, y: cy - L * 0.3 }, id: "boat" }));
    add(at([["M", 0, sh * 0.78], ["Q", sw * 0.3, sh * 0.74, sw * 0.46, sh], ["L", 0, sh], ["Z"]], { fill: { linear: [P.meadow, P.hill], from: "top", to: "bottom" } }),
      at([["M", sw, sh * 0.74], ["Q", sw * 0.8, sh * 0.78, sw * 0.68, sh], ["L", sw, sh], ["Z"]], { fill: { linear: [P.hill, mix(P.palm, P.dark, 0.2)], from: "top", to: "bottom" } }),
      at([...rect(sw * 0.24, sh * 0.835, sw * 0.26, Math.max(1.5, b * 0.018)), ...[0.3, 0.38, 0.46].flatMap(f => rect(sw * f, sh * 0.835, Math.max(1, b * 0.01), b * 0.04))], { fill: mix(P.roof, P.dark, 0.45) }));
    const cw0 = b * 0.17, ch0 = cw0 * 0.55, cx0 = Math.max(6, sw * 0.05), cb = sh * 0.8 + b * 0.02, chx = cx0 + cw0 * 0.62, chy = cb - ch0 - cw0 * 0.36;
    add(at(rect(cx0, cb - ch0, cw0, ch0), { fill: mix(P.roof, P.dark, 0.35) }), at(rect(chx, chy, cw0 * 0.1, cw0 * 0.2), { fill: mix(P.dark, P.far, 0.3) }),
      at(poly([[cx0 - cw0 * 0.08, cb - ch0], [cx0 + cw0 * 0.5, cb - ch0 - cw0 * 0.38], [cx0 + cw0 * 1.08, cb - ch0]]), { fill: mix(P.dark, P.far, 0.25) }),
      at([...rect(cx0 + cw0 * 0.16, cb - ch0 * 0.72, cw0 * 0.22, ch0 * 0.34), ...rect(cx0 + cw0 * 0.6, cb - ch0 * 0.72, cw0 * 0.22, ch0 * 0.34)], { fill: lit ? LAMP : mix(P.wall, P.far, 0.35) }),
      at([0, 1, 2].flatMap(j => ell(chx + cw0 * 0.05 - j * b * 0.018, chy - b * (0.015 + 0.028 * j), b * (0.009 + 0.006 * j))), { fill: mix(P.cloud, P.shade, night ? 0.7 : 0.35) }, { id: "smoke" }));
    const tc = mix(P.palm, P.dark, 0.2), big = [[sw - b * 0.1, sh * 0.86, b * 0.55], [sw - b * 0.27, sh * 0.93, b * 0.4]];
    add(at(big.flatMap(([x, y, h]) => pine(x, y, h)), { fill: tc }), at(big.flatMap(([x, y, h]) => TIERS[3].flatMap(([a, z, w]) => poly([[x, y - h + h * a], [x - h * w, y - h + h * z], [x - h * w * 0.25, y - h + h * z]]))), { fill: mix(tc, P.meadow, 0.22) }));
  }
  if (kind === 2) {   // CITY: hazy towers far off, a skyline with lit windows and beacons, a bridge, the bay and its reflections, a promenade with lamps and trees
    const s = (hz - 10) / 0.8, rb = dice(17), fb = [];
    for (let x = -2; x < sw && fb.length < 180;) { const w = Math.max(4, b * (0.05 + 0.06 * rb())), h = s * (0.12 + 0.22 * rb()); fb.push(...rect(x, hz - h, w, h + 1)); x += w * 0.9; }
    add(at(fb, { fill: haze(mix(P.far, P.far2, 0.5), 0.45) }));
    const face = night ? mix(P.far, P.dark, 0.35) : haze(mix(P.far2, P.wall, 0.35), 0.08), body = [], side = [], on = [], off = [], beacons = [], rw = dice(29);
    TOWERS.forEach(([fx, fw, hb, tt]) => { const x = fx * sw, w = fw * sw, h = hb * s, y = hz - h;
      body.push(...rect(x, y, w, h + 1)); side.push(...rect(x + w * 0.7, y, w * 0.3, h + 1));
      if (tt === 1) body.push(...poly([[x + w * 0.2, y], [x + w * 0.5, y - 0.18 * s], [x + w * 0.8, y]]));
      if (tt === 2) body.push(...rect(x + w * 0.18, y - 0.07 * s, w * 0.64, 0.07 * s + 1));
      if (tt === 3) { body.push(...rect(x + w * 0.47, y - 0.12 * s, Math.max(1, w * 0.06), 0.12 * s)); beacons.push([x + w * 0.5, y - 0.12 * s]); }
      if (tt === 4) body.push(...poly([[x, y], [x + w, y - 0.08 * s], [x + w, y]]));
      const nc = Math.max(2, Math.round(w / (b * 0.035)));
      for (let c = 0; c < nc; c++) { const cx = x + w * (0.16 + 0.68 * c / (nc - 1)); (lit && rw() < 0.6 ? on : off).push(["M", cx, y + 0.04 * s], ["L", cx, hz - 2]); } });
    const ww = Math.max(1.2, b * 0.014), dash = [ww, ww * 1.2];   // by day bands of glass, by night lit windows
    add(at(body, { fill: { linear: [mix(face, P.hzn, 0.18), face], from: "top", to: "bottom" } }), at(side, { fill: mix(face, P.dark, 0.25) }),
      off.length ? at(off, lit ? { stroke: mix(face, P.sea1, 0.3), lineWidth: ww, dash } : { stroke: mix(face, P.low, 0.3), lineWidth: ww * 1.2 }) : null, on.length ? at(on, { stroke: LAMP, lineWidth: ww, dash }) : null);
    if (lit) beacons.forEach(([x, y], n) => add(Circle({ fill: BEACON, width: 3, height: 3, offset: { x: x - 1.5, y: y - 1.5 }, id: "beacon" + n })));
    const d0 = hz - 0.12 * s, t1 = sw * 0.77, t2 = sw * 0.95, tp = d0 - 0.42 * s, tw = Math.max(2, b * 0.018), bc = night ? mix(P.dark, P.far, 0.35) : mix(P.far, P.dark, 0.35), sag = d0 + (d0 - tp) * 0.9;
    add(at([...rect(t1 - tw / 2, tp, tw, hz - tp), ...rect(t2 - tw / 2, tp, tw, hz - tp), ...rect(sw * 0.68, d0, sw * 0.34, Math.max(2, b * 0.014))], { fill: bc }),
      at([["M", sw * 0.68, d0], ["Q", (sw * 0.68 + t1) / 2, d0, t1, tp], ["Q", (t1 + t2) / 2, sag, t2, tp], ["Q", t2 + (sw - t2) * 0.6, d0 - (d0 - tp) * 0.2, sw + 4, d0 - (d0 - tp) * 0.3],
        ...[0.15, 0.3, 0.45, 0.6, 0.75, 0.9].flatMap(u => { const x = t1 + (t2 - t1) * u, y = (1 - u) ** 2 * tp + 2 * u * (1 - u) * sag + u * u * tp; return [["M", x, y], ["L", x, d0]]; })], { stroke: bc, lineWidth: 1 }));
    if (lit) add(at([["M", sw * 0.68, d0 + 0.5], ["L", sw, d0 + 0.5]], { stroke: LAMP, lineWidth: 1.6, lineCap: "round", dash: [0.1, Math.max(4, b * 0.028)] }));
    const bay = mix(P.sea1, P.far, 0.2), q = sh * 0.86;
    water(hz, bay, P.sea2);
    if (lit) { const refl = []; for (let n = 0; n < on.length; n += 2) refl.push(["M", on[n][1], hz + 3], ["L", on[n][1], Math.min(q - 3, hz + 3 + (hz - on[n][2]) * 0.45)]); if (refl.length) add(at(refl, { stroke: mix(bay, LAMP, 0.5), lineWidth: ww, dash: [2, 2.5] })); }
    else add(at(TOWERS.flatMap(([fx, fw, hb]) => rect(fx * sw, hz + 1, fw * sw, Math.min(q - hz - 3, hb * s * 0.4))), { fill: mix(bay, face, 0.32) }));
    glints(hz, q); waves(hz + 3, q - 2, bay);
    const pv = mix(P.sand2, P.far, 0.45), rl = q - b * 0.05, pg = Math.max(8, b * 0.12);
    add(at(rect(0, q, sw, sh - q), { fill: { linear: [pv, mix(P.sand2, P.dark, 0.45)], from: "top", to: "bottom" } }),
      at([["M", 0, rl], ["L", sw, rl], ...Array.from({ length: Math.ceil(sw / pg) + 1 }, (_, n) => [["M", n * pg, rl], ["L", n * pg, q]]).flat()], { stroke: mix(P.dark, P.far, 0.45), lineWidth: 1 }));
    [0.35, 0.62].forEach((f, n) => { const cw = b * 0.15, x = sw * f; add(at(rect(x - 1, q - b * 0.07, 2, b * 0.07), { fill: P.dark }), puff(cw, [mix(P.palm, P.dark, 0.35), P.palm, mix(P.palm, P.meadow, 0.55)], n === 1, { offset: { x: x - cw / 2, y: q - b * 0.07 - cw * 0.72 } })); });
    [0.18, 0.5, 0.82].forEach(f => { const x = sw * f, hy = q - b * 0.17, hr = Math.max(1.5, b * 0.016);   // street lamps
      add(at(rect(x - 0.6, hy, 1.2, q - hy), { fill: P.dark }), lit ? Circle({ fill: mix(P.sea2, LAMP, 0.3), width: hr * 5, height: hr * 5, offset: { x: x - hr * 2.5, y: hy - hr * 2.5 } }) : null,
        Circle({ fill: lit ? LAMP : mix(P.dark, P.glint, 0.3), width: hr * 2, height: hr * 2, offset: { x: x - hr, y: hy - hr } })); });
  }
  if (kind === 3) {   // COUNTRYSIDE: hazy hills and a far hedgerow, fields in rows, a barn and silo, a lane, a fence, an oak and grazing sheep
    add(at([["M", 0, hz + 1], ["L", 0, hz - b * 0.1], ["Q", sw * 0.25, hz - b * 0.24, sw * 0.5, hz - b * 0.12], ["Q", sw * 0.75, hz - b * 0.01, sw, hz - b * 0.17], ["L", sw, hz + 1], ["Z"]], { fill: haze(P.far2, 0.42) }));
    const rt = dice(23), gap = sw / 28;
    add(at([...Array.from({ length: 28 }, (_, n) => ell(gap * (n + 0.5), hz - b * (0.015 + 0.02 * rt()), gap * (0.55 + 0.25 * rt()), Math.min(b * 0.03, gap * 0.55) * (0.8 + 0.4 * rt()))).flat(), ...rect(0, hz - b * 0.015, sw, b * 0.03)], { fill: haze(mix(P.palm, P.hill, 0.4), 0.28) }));   // a far hedgerow
    add(at([["M", 0, hz + b * 0.04], ["Q", sw * 0.38, hz - b * 0.1, sw * 0.72, hz + b * 0.03], ["Q", sw * 0.88, hz + b * 0.06, sw, hz], ["L", sw, sh], ["L", 0, sh], ["Z"]], { fill: { linear: [haze(P.meadow, 0.12), P.hill], from: "top", to: "bottom" } }));
    [1, 2, 3, 4].forEach(n => { const o = b * 0.055 * n; add(at([["M", 0, hz + b * 0.04 + o], ["Q", sw * 0.38, hz - b * 0.1 + o * 1.15, sw * 0.72, hz + b * 0.03 + o], ["Q", sw * 0.88, hz + b * 0.06 + o, sw, hz + o]], { stroke: n % 2 ? mix(P.meadow, P.sand1, 0.45) : mix(P.hill, P.palm, 0.3), lineWidth: b * 0.024 })); });
    const bw = b * 0.15, bh = bw * 0.6, bx = sw * 0.58, by = hz + b * 0.06;
    add(at(rect(bx + bw * 1.08, by - bh * 1.55, bw * 0.3, bh * 1.55), { fill: mix(P.wall, P.far, 0.35) }), at(ell(bx + bw * 1.23, by - bh * 1.55, bw * 0.15, bw * 0.11), { fill: mix(P.wall, P.dark, 0.25) }),
      at(rect(bx, by - bh, bw, bh), { fill: P.roof }), at(poly([[bx - bw * 0.06, by - bh], [bx + bw * 0.12, by - bh * 1.5], [bx + bw * 0.5, by - bh * 1.8], [bx + bw * 0.88, by - bh * 1.5], [bx + bw * 1.06, by - bh]]), { fill: mix(P.roof, P.dark, 0.5) }),
      at(rect(bx + bw * 0.36, by - bh * 0.64, bw * 0.28, bh * 0.64), { fill: mix(P.roof, P.dark, 0.35) }), at([["M", bx + bw * 0.36, by - bh * 0.64], ["L", bx + bw * 0.64, by], ["M", bx + bw * 0.64, by - bh * 0.64], ["L", bx + bw * 0.36, by]], { stroke: P.wall, lineWidth: Math.max(0.8, b * 0.006) }),
      at(rect(bx + bw * 0.42, by - bh * 1.38, bw * 0.16, bh * 0.24), { fill: lit ? LAMP : P.wall }));
    const near = u => [2 * u * (1 - u) * 0.45 * sw + u * u * sw, sh * ((1 - u) ** 2 * 0.8 + 2 * u * (1 - u) * 0.7 + u * u * 0.82)];
    add(at([["M", 0, sh * 0.8], ["Q", sw * 0.45, sh * 0.7, sw, sh * 0.82], ["L", sw, sh], ["L", 0, sh], ["Z"]], { fill: { linear: [P.meadow, mix(P.hill, P.dark, 0.25)], from: "top", to: "bottom" } }),
      at([["M", sw * 0.37, sh], ["Q", sw * 0.5, sh * 0.8, bx + bw * 0.42, by + 1], ["L", bx + bw * 0.56, by + 1], ["Q", sw * 0.62, sh * 0.8, sw * 0.58, sh], ["Z"]], { fill: mix(P.sand2, P.far, 0.3) }));
    const fence = [0.68, 0.74, 0.8, 0.86, 0.92, 0.95].map(near), rail = dy => fence.map(([x, y], n) => [n ? "L" : "M", x, y - dy]);
    add(at([...fence.flatMap(([x, y]) => [["M", x, y - b * 0.045], ["L", x, y + b * 0.008]]), ...rail(b * 0.036), ...rail(b * 0.018)], { stroke: mix(P.roof, P.dark, 0.55), lineWidth: Math.max(1, b * 0.009) }));
    const cw = b * 0.42, ox = Math.max(sw * 0.12, cw * 0.5 + 6), gy = near(clamp(ox / sw))[1];
    add(at(poly([[ox - b * 0.02, gy + b * 0.01], [ox + b * 0.02, gy + b * 0.01], [ox + b * 0.01, gy - b * 0.22], [ox - b * 0.012, gy - b * 0.22]]), { fill: mix(P.dark, P.roof, 0.25) }),
      puff(cw, [mix(P.palm, P.dark, 0.35), mix(P.palm, P.hill, 0.35), mix(P.hill, v.phase === "day" ? P.meadow : P.sun, 0.45)], false, { offset: { x: ox - cw / 2, y: gy - b * 0.2 - cw * 0.7 }, id: "oak" }));
    const sheep = [0.2, 0.28, 0.34].map(near).map(([x, y], n) => [x + (k % 2 ? 1 : -1) * n, y + b * 0.03]);
    add(at(sheep.flatMap(([x, y]) => ell(x, y, b * 0.022, b * 0.014)), { fill: mix("#FFFFFF", P.far, night ? 0.6 : 0.12) }, { id: "sheep" }), at(sheep.flatMap(([x, y]) => ell(x + b * 0.022, y - b * 0.004, b * 0.008)), { fill: P.dark }, { id: "heads" }));
  }
  return ZStack({ align: "topLeading", frameAlign: "topLeading", width: sw, height: sh, cornerRadius: 1, label: kind === 0 ? "Seaside scene" : kind === 1 ? "Mountain lake scene" : kind === 2 ? "City scene" : "Countryside scene", animation: { curve: "smooth", duration: 1.2, value: k * 4 + kind } }, kids);
};

// WHAT THE CLOCK SHOWS at ctx.now: the day's sunrise and sunset where you are (6:30 and 18:00 while the place is not known), the mood and the part of the day.
const view = ctx => {
  const now = ctx.now, zone = ctx.timeZone, loc = ctx.state.loc, since = clockOf(now, zone), mid = now - since, s0 = loc ? sunTimes(now, loc.lat, loc.lon) : null, known = !!s0;
  const s = s0 ?? { rise: mid + 390 * MIN, set: mid + 1080 * MIN }, tom = loc ? sunTimes(now + DAY, loc.lat, loc.lon) : null, phase = phaseOf(now, s.rise, s.set), P = moodOf(now, s.rise, s.set);
  P.snow = phase === "night" || phase === "dusk" ? "#A9B4C8" : "#F2F6FA"; P.fog = mix(P.low, phase === "night" || phase === "dusk" ? "#5A6478" : "#F2F4F6", 0.35); P.hzn = mix(P.low, P.sun, WARM[phase]);
  const c = since / 36e5, part = now < s.rise - 60 * MIN ? "Night" : now < s.rise + 20 * MIN ? "Dawn" : now < s.set - 70 * MIN ? (c < 12 ? "Morning" : "Afternoon") : now < s.set - 5 * MIN ? "Golden hour" : now < s.set + 30 * MIN ? "Sunset" : now < s.set + 75 * MIN ? "Dusk" : c > 12 && c < 22 ? "Evening" : "Night";
  const day = now >= s.set && tom ? tom : s;   // after sunset the facts are of the coming day, so they agree with "Sunrise ..." in the other sizes
  return { now, zone, since, mid, known, rise: s.rise, set: s.set, nextRise: now < s.rise ? s.rise : tom ? tom.rise : s.rise + DAY, day, P, phase, part, city: loc?.city ?? "",
    i: Math.floor(since / (20 * MIN)), sunP: (now - s.rise) / (s.set - s.rise), moonP: now >= s.set ? (now - s.set) / (s.rise + DAY - s.set) : (now - s.set + DAY) / (s.rise - s.set + DAY), t: now };
};

widget = {
  layout: 2,
  settings: { option: { title: "Scene", type: "list", choices: ["A new one each day", "Seaside", "Mountain lake", "City", "Countryside"], default: "A new one each day" } },
  initialState: { loc: null },
  refreshMinutes: 60,
  async load(ctx) {   // only the place, for the sun's times. Nothing leaves the iPhone
    let here;
    try { here = await location.current({ maxAge: 3600, place: true }); } catch (e) { if (!ctx.state.loc) throw e; ctx.state.loc = null; return; }
    ctx.state.loc = { lat: Math.round(here.latitude * 100) / 100, lon: Math.round(here.longitude * 100) / 100, city: here.place?.city ?? here.place?.name ?? "" };
  },
  timeline(ctx) { const step = 20 * MIN, first = ctx.now + step - clockOf(ctx.now, ctx.timeZone) % step; return Array.from({ length: 7 }, (_, i) => ({ at: first + i * step, state: {} })); },   // the sky moves on every 20 minutes, the date at midnight
  render(ctx) {
    const W = ctx.width, H = ctx.height, f = ctx.family, xl = f === "extraLarge", v = view(ctx), P = v.P, kind = kindOf(ctx), LEFT = { maxWidth: "infinity", frameAlign: "leading" };
    const { t, second, root } = system({ ground: P.ground, ink: P.ink, gray: P.ink + "C0", accent: P.sun, muted: P.ink + "A0" }), is12 = ctx.units?.hours !== 24;
    const page = (bg, ...kids) => VStack({ ...root, design: "rounded", containerBackground: typeof bg === "string" ? { linear: [bg, bg] } : bg, fullBleed: true, padding: 0, spacing: 0, align: "leading" }, kids);
    const fmt = (ms, o) => formatOf(ctx.locale, { ...o, timeZone: v.zone }).format(new Date(ms)).replace(/\s/g, " "), at = ms => fmt(ms, { hour: "numeric", minute: "2-digit", hour12: is12 });
    const hm = (() => { const p = {}; for (const { type, value } of formatOf(ctx.locale, { hour: "numeric", minute: "2-digit", hour12: is12, timeZone: v.zone }).formatToParts(new Date(v.now))) p[type] = value; return p.hour + ":" + p.minute; })();
    const clock = (o = {}) => Text(hm, { liveClock: v.zone, style: "digits", font: 48, weight: "bold", design: "rounded", color: P.ink, lineLimit: 1, minScale: 0.7, monospacedDigit: true, accentable: true, ...o });   // the time, live: iOS writes it each minute
    const date = fmt(v.now, { weekday: "short", month: "short", day: "numeric" }), word = t(v.part, 15, "semibold", { color: P.sun, ...LEFT });
    const nextSun = v.now < v.rise ? "Sunrise " + at(v.rise) : v.now < v.set ? "Sunset " + at(v.set) : "Sunrise " + at(v.nextRise), mm = moonAt(v.now, v.zone), moonName = mm.name[0] + mm.name.slice(1).toLowerCase();
    if (f === "small") return page(P.top, VStack({ align: "leading", spacing: 0, padding: { top: 20, horizontal: 20 }, ...FULL, frameAlign: "topLeading" }, second(date, 15, LEFT), clock(LEFT)), scene(W, 64, v, P, kind));
    if (f === "medium") { const CW = Math.round(W * 0.4);   // the words on the sky's own colour, the scene beside them
      return page(glow(P.top), HStack({ spacing: 0, ...FULL }, VStack({ align: "leading", spacing: 0, padding: { top: 20, leading: 20, trailing: 12, bottom: 20 }, width: CW, maxHeight: "infinity", frameAlign: "topLeading" },
        second(date, 15, LEFT), clock(LEFT), word, Spacer({ minLength: 0 }), second(v.known ? nextSun : moonName, 13, { minScale: 0.85, ...LEFT })), scene(W - CW, H, v, P, kind))); }
    // Large and extra large: the time on the sky, the scene, then the colours of the whole day with now marked, and the sun's times. Extra large adds the moon's coming phases.
    const TH = 104, top = VStack({ align: "leading", spacing: 0, padding: { top: 20, horizontal: 20 }, height: TH, maxWidth: "infinity", frameAlign: "topLeading", background: P.top },
      HStack({ spacing: 12, maxWidth: "infinity" }, second(fmt(v.now, { weekday: "long", month: "short", day: "numeric" }), 15, LEFT), v.city ? second(v.city, 15, { minScale: 0.8 }) : null),
      HStack({ align: "bottom", spacing: 12, maxWidth: "infinity" }, clock({ fixedSize: true, minScale: 1 }), Spacer({ minLength: 0 }), t(v.part, 15, "semibold", { color: P.sun, padding: { bottom: 10 } })));
    const bw = W - 40, cols = Array.from({ length: 25 }, (_, h) => moodOf(v.mid + h * 36e5, v.rise, v.set).cloud), x = clamp(v.since / DAY) * bw;
    const strip = ZStack({ align: "leading", frameAlign: "leading", width: bw, height: 18, label: "The colours of the day, now marked" }, Capsule({ fill: { linear: cols, from: "leading", to: "trailing" }, width: bw, height: 10 }),
      Circle({ fill: BASE, width: 18, height: 18, offset: { x: x - 9 } }), Circle({ fill: P.ink, width: 12, height: 12, offset: { x: x - 6 } }));
    const axis = ZStack({ align: "topLeading", frameAlign: "topLeading", width: bw, height: 16 }, (is12 ? ["12 AM", "6 AM", "Noon", "6 PM"] : ["00:00", "06:00", "12:00", "18:00"]).map((s, n) => second(s, 13, { color: P.ink + "A0", fixedSize: true, offset: { x: n * bw / 4 } })));
    const len = v.day.set - v.day.rise, fact = (label, value) => VStack({ align: "leading", spacing: 2, maxWidth: "infinity" }, second(label, 13), t(value, 15, "semibold", { monospacedDigit: true, minScale: 0.8 }));
    const facts = HStack({ spacing: 8, maxWidth: "infinity", padding: { top: 12 } }, fact("Sunrise", v.known ? at(v.day.rise) : "-"), fact("Sunset", v.known ? at(v.day.set) : "-"), fact("Daylight", v.known ? Math.floor(len / 36e5) + "h " + Math.round(len % 36e5 / MIN) + "m" : "-"));
    const LIT = { "New Moon": 0, "First Quarter": 0.5, "Full Moon": 1, "Last Quarter": 0.5 }, mcw = (bw - 24) / 4, shade = mix(P.ground, P.ink, 0.14);
    const moonCol = (k, waxing, name, line) => VStack({ align: "leading", spacing: 6, width: mcw }, moon(0, 0, 32, k, P.sun, shade, waxing),   // the phase in 2 short lines: "Waning" over "gibbous"
      t(name.replace(" ", "\n"), 13, "semibold", { lineLimit: 2, lineGap: 0, height: 36, frameAlign: "topLeading" }), second(line, 13));
    const today = dayOf(v.now, v.zone), coming = nextMoonPhases(v.now, 4).filter(p => dayOf(p.at, v.zone) !== today).slice(0, 3);   // a phase of today is the moon of now: not twice
    const moons = xl ? HStack({ align: "top", spacing: 8, padding: { top: 16 } }, moonCol(mm.lit, mm.waxing, moonName, "Now"),
      coming.map(p => moonCol(LIT[p.name], p.name !== "Last Quarter", p.name[0] + p.name.slice(1).toLowerCase(), fmt(p.at, { month: "short", day: "numeric" })))) : null;
    const BH = xl ? 236 : 116, band = VStack({ align: "leading", spacing: 0, padding: { top: 12, horizontal: 20, bottom: 20 }, height: BH, maxWidth: "infinity", frameAlign: "top" }, strip, VStack({ padding: { top: 4 } }, axis), facts, moons);
    return page(glow(P.ground), top, scene(W, H - TH - BH, v, P, kind), band);
  },
  lockScreen: {
    circular: ctx => { const v = view(ctx), is12 = ctx.units?.hours !== 24, next = v.now < v.rise ? v.rise : v.now < v.set ? v.set : v.nextRise;
      return VStack({ spacing: 2 }, Icon(v.known ? "sun-horizon" : "moon", { font: 17, label: v.known ? "Next sunrise or sunset" : "Moon" }), Text(v.known ? formatOf(ctx.locale, { hour: "numeric", minute: "2-digit", hour12: is12, timeZone: v.zone }).format(new Date(next)).replace(/\s?[AaPp]\.?[Mm]\.?$/, "") : Math.round(moonAt(v.now, v.zone).lit * 100) + "%", { font: 15, weight: "semibold", lineLimit: 1, minScale: 0.6 })); },
    rectangular: ctx => { const v = view(ctx), is12 = ctx.units?.hours !== 24, at = ms => formatOf(ctx.locale, { hour: "numeric", minute: "2-digit", hour12: is12, timeZone: v.zone }).format(new Date(ms)).replace(/\s/g, " "), mm = moonAt(v.now, v.zone);
      return VStack({ align: "leading", spacing: 0, maxWidth: "infinity", frameAlign: "leading" }, Text(v.part, { font: 15, weight: "semibold", lineLimit: 1, minScale: 0.6 }),
        Text(v.known ? (v.now < v.rise ? "Sunrise " + at(v.rise) : v.now < v.set ? "Sunset " + at(v.set) : "Sunrise " + at(v.nextRise)) : "Sun times need location", { font: 15, lineLimit: 1, minScale: 0.6 }),
        Text(mm.name[0] + mm.name.slice(1).toLowerCase(), { font: 15, lineLimit: 1, minScale: 0.6, color: "secondary" })); },
    inline: ctx => { const v = view(ctx), is12 = ctx.units?.hours !== 24, at = ms => formatOf(ctx.locale, { hour: "numeric", minute: "2-digit", hour12: is12, timeZone: v.zone }).format(new Date(ms)).replace(/\s/g, " "), mm = moonAt(v.now, v.zone);
      return Text(v.known ? (v.now < v.rise ? "Sunrise " + at(v.rise) : v.now < v.set ? "Sunset " + at(v.set) : "Sunrise " + at(v.nextRise)) : mm.name[0] + mm.name.slice(1).toLowerCase(), { lineLimit: 1 }); },
  },
};
