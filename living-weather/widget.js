// Living Weather: a living illustrated landscape (seaside, mountain lake, city or countryside) whose sky, light, water and weather follow the hour shown. Tap through the hours and the days.
const settingsOf = ctx => ctx.settings ?? Object.fromEntries(Object.entries(widget.settings).map(([key, s]) => [key, s.default]));
const FULL = { maxWidth: "infinity", maxHeight: "infinity" };
const dice = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;                                       // the same chance at each render
const draw = (d, w, h, paint) => Path({ d, width: w, height: h, ...paint });
const line = (color, lineWidth = 2) => ({ stroke: color, lineWidth, lineCap: "round" });
const clamp = (x, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, x));
const system = ({ ground = { light: "#FFFFFF", dark: "#1F1F1F" }, well = { light: "#F4F4F4", dark: "#2C2C2C" }, ink = { light: "#1A1A1A", dark: "#EFEFEF" }, gray = { light: "#1A1A1AB3", dark: "#EFEFEFB3" }, accent = ink, muted = { light: "#1A1A1A9E", dark: "#EFEFEF8C" } } = {}) => {
  const t = (s, font, weight, o = {}) => Text(String(s), { font, weight, color: ink, lineLimit: 1, ...o }), pill = (label, color, { icon, font = 15, ...o }) => HStack({ spacing: 6, clip: "capsule", ...o }, icon ? Icon(icon, { font: 17, weight: "semibold", color }) : null, t(label, font, "semibold", { color, padding: { trailing: icon ? 4 : 0 } }));
  return { ground, well, ink, gray, accent, muted, t, second: (s, font = 15, o = {}) => t(s, font, "regular", { color: gray, ...o }),
    quiet: (label, action, args, o) => Button({ action, args, hidden: o?.hidden }, pill(label, ink, { height: 32, padding: { horizontal: 12 }, border: { color: { color: ink, opacity: 0.2 }, width: 1 }, ...o, hidden: undefined })),
    round: (icon, label, action, args, o) => Button({ action, args, hidden: o?.hidden }, Icon(icon, { label, font: 17, color: gray, width: 32, height: 32, ...o, hidden: undefined })),
    root: { containerBackground: { linear: [ground, ground] }, tint: accent, color: ink, lineGap: 3, padding: 4, ...FULL } }; };
const FORMATS = new Map(), formatOf = (locale, options) => { const key = locale + JSON.stringify(options); if (!FORMATS.has(key)) FORMATS.set(key, new Intl.DateTimeFormat(locale, options)); return FORMATS.get(key); };

// Weather glyphs of the day cards.
const onGrid = s => s.match(/[A-Z][^A-Z]*/g).map(c => [c[0], ...(c.slice(1).match(/[\d.]+/g) || []).map((v, i) => (c[0] === "A" && i > 2 ? +v : v / 20))]);
const SKY_GLYPHS = { low: "M5 17.4C3.3 17.4 2 16.1 2 14.4C2 12.9 3.1 11.6 4.6 11.4C5.3 9.6 7 8.4 9 8.4C11.4 8.4 13.3 10.1 13.7 12.4C14.9 12.7 15.8 13.7 15.8 14.9C15.8 16.3 14.7 17.4 13.3 17.4Z", mid: "M5.6 15.6C3.7 15.6 2.2 14.1 2.2 12.2C2.2 10.5 3.5 9 5.2 8.8C6 6.4 7.9 4.6 10.2 4.6C12.9 4.6 15.1 6.8 15.5 9.6C16.9 9.9 17.8 11.2 17.8 12.6C17.8 14.3 16.6 15.6 15 15.6Z", high: "M5.6 12.4C3.7 12.4 2.2 10.9 2.2 9C2.2 7.3 3.5 5.8 5.2 5.6C6 3.6 7.9 2.2 10.2 2.2C12.9 2.2 15.1 4.2 15.5 6.8C16.9 7.1 17.8 8.2 17.8 9.6C17.8 11.2 16.6 12.4 15 12.4Z",
  sun: "M9.4 6.8C9.9 5.2 11.4 4.2 13 4.2C15.1 4.2 16.8 5.9 16.8 8C16.8 9.1 16.3 10.1 15.6 10.8C15.3 10.7 15.1 10.6 14.9 10.6C14 8.4 11.9 6.9 9.4 6.8Z", rays: "M13 1L13 2.2M17.9 3.1L17.1 3.9M20 8L18.8 8M8.1 3.1L8.9 3.9", moon: "M10.4 6.9C10.5 4.6 11.9 2.7 13.9 2C13.5 4.9 15.6 7.6 18.6 7.7C18.1 9.3 16.9 10.5 15.4 11C15.2 10.9 15.1 10.8 14.9 10.7C14.1 8.7 12.4 7.3 10.4 6.9Z",
  rain: "M6.4 14.6L5.4 17.8M10.4 14.6L9.4 17.8M14.4 14.6L13.4 17.8", drizzle: "M6 14.8L5.7 15.8M10 16.6L9.7 17.6M14 14.8L13.7 15.8", snow: "M6 15.2L6 15.3M10 15.2L10 15.3M14 15.2L14 15.3M8 17.8L8 17.9M12 17.8L12 17.9", fog: "M4 14.9L14 14.9M6 17.6L16 17.6", storm: "M10.8 13.2L7.6 16.6L9.8 16.6L9 19.4L12.6 15.6L10.2 15.6Z" };
const skyGlyph = (kind, font, cloud, sun, wet = cloud, night = false) => { const s = font * 1.2, fill = (k, c) => draw(onGrid(SKY_GLYPHS[k]), s, s, { fill: c }), rule = (k, c, w = 13) => draw(onGrid(SKY_GLYPHS[k]), s, s, line(c, s / w));
  return kind === "clear" ? Icon(night ? "moon" : "sun", { style: "fill", font, color: sun, label: kind }) : ZStack({ width: s, height: s, label: kind }, kind === "partly" ? [fill("low", cloud), fill(night ? "moon" : "sun", sun), night ? null : rule("rays", sun, 16)] : kind === "cloud" ? fill("mid", cloud) : [fill("high", cloud), kind === "storm" ? fill(kind, sun) : rule(kind, kind === "rain" || kind === "drizzle" ? wet : cloud, kind === "snow" ? 11 : 13)]); };
const GLYPH = { showers: "rain", heavy: "rain", sleet: "drizzle", heavysnow: "snow", hail: "storm" };
const tri = u => Math.abs((((u % 2) + 2) % 2) - 1);   // 0 to 1 and back: a slow drift that never leaves the picture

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
const pine = (x, base, h, n = 3, sc = 1) => TIERS[n].flatMap(([a, z, w]) => poly([[x, base - h + h * a], [x + h * w * sc, base - h + h * (a + (z - a) * sc)], [x - h * w * sc, base - h + h * (a + (z - a) * sc)]])).concat(n === 3 && sc === 1 ? rect(x - h * 0.03, base - h * 0.07, h * 0.06, h * 0.07) : []);
const box = (x, y, w, h, ...kids) => ZStack({ align: "topLeading", width: w, height: h, frameAlign: "topLeading", offset: { x, y } }, kids);   // a part with its own 0...1 room for Paths
const moon = (x, y, d, k, lit, shade, waxing = true) => { const c = 0.276, t = (1 - 2 * Math.min(1, Math.max(0, k))) * 0.5, m = v => (waxing ? v : 1 - v);   // k: the lit share. k and waxing come from moonAt, below. The lit part is ONE Path, so that it keeps its form on a tinted or clear Home Screen
  return box(x, y, d, d, Circle({ fill: shade, width: d, height: d }), draw([["M", 0.5, 0], ["C", m(0.5 + c), 0, m(1), 0.5 - c, m(1), 0.5], ["C", m(1), 0.5 + c, m(0.5 + c), 1, 0.5, 1], ["C", m(0.5 + t * 0.5523), 1, m(0.5 + t), 0.5 + c, m(0.5 + t), 0.5], ["C", m(0.5 + t), 0.5 - c, m(0.5 + t * 0.5523), 0, 0.5, 0], ["Z"]], d, d, { fill: lit })); };
const DAY = 86400000;
const dayAt = (year, month, day) => Date.UTC(year, month - 1, day) / DAY;                                           // month: 1 to 12. dayAt(2026, 11, 31) is Dec 1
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

// PALETTES: 1 for each part of the day, pulled toward grey by clouds and rain, white by snow. The sky's top and the ground hold the ink at 4.5 to 1 or more.
const KEYS = "top mid low sun cloud shade far far2 sea1 sea2 glint sand1 sand2 palm wall roof win dark ground bar ink hill meadow".split(" ");
const pal = s => Object.fromEntries(s.split(" ").map((c, i) => [KEYS[i], "#" + c]));
const PH = {
  day: pal("2A6FC9 5A9EE6 B4DAF7 FFF3C2 FFFFFF D3E3F2 3B6A88 7FA9C4 4BA6D6 175A92 F4FBFF F3E0B5 DDBB85 2C6A47 FBF3E6 D2653F 3E5D7C 22374A 0E2A40 74B6EA FFFFFF 4E8F4A 8CC269"),
  golden: pal("8E3A2C D9693A F7B66E FFE9A8 FFD3A8 E79466 57291F 8E4A35 E58E56 7A3428 FFEAB8 EEB87D C98A55 3A1C14 F6D2A4 8C3622 FFD98A 2E1510 2A120F E8945A FFF6E8 6B6A2C B0A048"),
  dusk: pal("1F2A55 5A4570 E3906E FFB57C C78A8C 87597A 1E1A36 3A3052 8C5C72 231D40 FFC99C 9C7B7A 785C64 15122A C9A9A8 5A2F3E FFCF7A 120F22 110E20 A86A80 FFF3EA 3A3A50 5C5468"),
  dawn: pal("3B5A8F 9C9DC6 F8C9A6 FFEACB FFE8D9 D7B3B6 3E4C70 7D85A8 BAACC6 3A5482 FFF2E2 EDD5BC CDAF96 2B3550 F6E8DA A85A4E FFE0A0 24304A 1A253A D3A6A6 FFFFFF 586C68 98A68E"),
  night: pal("0A1230 17254F 2E4272 F4EED2 33416E 252F56 0B1129 1A244C 25385F 0B132E F4EED2 3C4464 2B3250 070B1E 414B74 262C4E FFD27A 060A1A 070C1C 5D74AA F7F3E2 13202E 20334A"),
};
const GREY = { day: pal("3E4A5A 6E7B8A A9B3BD FFF3C2 C9D0D7 8D97A2 3E4A56 6E7884 6F808F 2F3B48 DCE3EA BDB3A0 9A907E 2E3F38 D9D4CA 7A5046 3E5D7C 1E262F 151B22 8494A4 FFFFFF 4F5A52 7D8A7E"),
  night: pal("141B28 222B3A 37414F F4EED2 4A5462 343D4A 121822 222A36 2A3442 0E141C 9AA4B0 4A4E56 383C44 0A0E14 5A5E66 34282A FFD27A 080B10 0A0E14 5C6A7A F2EFE8 121A1E 1C282E") };
const DIM = { clear: 0, partly: 0.1, showers: 0.3, cloud: 0.5, fog: 0.5, drizzle: 0.55, snow: 0.45, sleet: 0.6, heavysnow: 0.6, rain: 0.65, heavy: 0.75, storm: 0.85, hail: 0.85 };
const WARM = { day: 0.12, golden: 0.5, dusk: 0.4, dawn: 0.45, night: 0.04 };
const LAMP = "#FFD27A", RAIN = "#FFC9A3", BOLT = "#FFF6C8", WET = "#FFE3CF", BEACON = "#FF6B5B";   // rain in pale orange, no blue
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
const ACCENT = "#FF7A2F", BASE = "#060505", LIGHT = "#FFE2CC", SKYKEYS = new Set(["top", "mid", "low", "ground", "dark"]), GAIN = { sun: 1, glint: 1, win: 1, cloud: 0.62, shade: 0.5 };
const DUO = p => Object.fromEntries(Object.entries(p).map(([key, c]) => { if (key === "ink") return [key, "#FFF8EC"]; const L = Math.sqrt(lumOf(c));
  if (SKYKEYS.has(key)) return [key, mix(BASE, ACCENT, Math.min(0.09, L * 0.11))];
  const t = 0.05 + Math.min(1, L ** 1.3) * (GAIN[key] ?? 0.78) * 0.95; return [key, t <= 0.85 ? mix(BASE, ACCENT, t / 0.85) : mix(ACCENT, LIGHT, (t - 0.85) / 0.15 * 0.5)]; }));
for (const key in PH) PH[key] = DUO(PH[key]);
for (const key in GREY) GREY[key] = DUO(GREY[key]);
const SNOWY = new Set(["snow", "heavysnow"]), WETS = new Set(["drizzle", "rain", "heavy", "showers", "storm", "hail", "sleet"]);
const paletteOf = v => { const dark = v.phase === "night" || v.phase === "dusk", a = PH[v.phase], g = GREY[dark ? "night" : "day"], t = DIM[v.type] * 0.7;   // clouds grey the colours less, so they stay bright
  const P = Object.fromEntries(KEYS.map(key => [key, key === "sun" || key === "ink" ? a[key] : mix(a[key], g[key], t)]));
  P.snow = dark ? "#A9B4C8" : "#F2F6FA";
  if (SNOWY.has(v.type)) ["sand1", "sand2", "far", "far2", "hill", "meadow"].forEach((key, n) => { P[key] = mix(P[key], P.snow, n === 2 || n === 3 ? 0.55 : 0.8); });
  P.fog = mix(P.low, dark ? "#5A6478" : "#F2F4F6", 0.35); P.hzn = mix(P.low, P.sun, WARM[v.phase] * (1 - t)); return P; };
const T = { 0: "clear", 1: "clear", 2: "partly", 3: "cloud", 45: "fog", 48: "fog", 51: "drizzle", 53: "drizzle", 55: "drizzle", 56: "sleet", 57: "sleet", 61: "rain", 63: "rain", 65: "heavy", 66: "sleet", 67: "sleet", 71: "snow", 73: "snow", 75: "heavysnow", 77: "snow", 80: "showers", 81: "showers", 82: "heavy", 85: "snow", 86: "heavysnow", 95: "storm", 96: "hail", 99: "hail" };
const WORDS = { 0: "Clear", 1: "Mostly clear", 2: "Partly cloudy", 3: "Overcast", 45: "Fog", 48: "Freezing fog", 51: "Light drizzle", 53: "Drizzle", 55: "Heavy drizzle", 56: "Icy drizzle", 57: "Icy drizzle", 61: "Light rain", 63: "Rain", 65: "Heavy rain", 66: "Freezing rain", 67: "Freezing rain",
  71: "Light snow", 73: "Snow", 75: "Heavy snow", 77: "Snow grains", 80: "Light showers", 81: "Showers", 82: "Heavy showers", 85: "Snow showers", 86: "Snow showers", 95: "Thunderstorm", 96: "Hailstorm", 99: "Hailstorm" };
const typeOf = c => T[c] ?? (c >= 95 ? "storm" : c >= 80 ? "showers" : c >= 70 ? "snow" : c >= 50 ? "rain" : c >= 40 ? "fog" : "cloud");
const word = c => WORDS[c] ?? "Weather", deg = v => (v == null ? "-" : Math.round(v) + "°");

// THE SCENES, sw x sh points, in layers: sky, stars, sun or moon, rainbow, cloud deck, rain curtains, clouds, birds, the land of the scene, then fog, rain, snow, hail and lightning.
// k, the index of the hour shown, moves the clouds, birds, boats, waves and beams: each has an id and its offset, so it glides from 1 hour to the next.
const SCENES = ["Seaside", "Mountain lake", "City", "Countryside"], DAILY = [0, 2, 1, 3], HZ = [0.5, 0.56, 0.6, 0.5], LIFT = [0, 0.32, 0.28, 0.14];
const kindOf = (ctx, v) => { const n = SCENES.indexOf(settingsOf(ctx).option); return n >= 0 ? n : DAILY[((Math.round((v?.d?.at ?? ctx.now) / 864e5) % 4) + 4) % 4]; };   // each day shown gets its own scene
const TOWERS = [[0, 0.1, 0.34, 0], [0.085, 0.08, 0.5, 3], [0.155, 0.11, 0.28, 2], [0.255, 0.07, 0.6, 1], [0.315, 0.1, 0.42, 4], [0.405, 0.09, 0.32, 0], [0.485, 0.1, 0.48, 2], [0.575, 0.08, 0.27, 0], [0.645, 0.07, 0.38, 3]];
const scene = (sw, sh, v, P, kind) => {
  const k = v.i, ty = v.type, night = v.phase === "night", dim = DIM[ty], b = Math.min(sw * 0.62, sh), hz = Math.round(sh * HZ[kind]), kids = [], add = (...n) => kids.push(...n);
  const at = (d, paint, o) => shape(d, sw, sh, paint, o), disc = (q, fill) => Circle({ fill, width: q * 2, height: q * 2 }), snowy = SNOWY.has(ty), clearish = ty === "clear" || ty === "partly";
  const lit = night || v.phase === "dusk" || v.phase === "dawn" || dim >= 0.7, wf = clamp(((v.h?.wind ?? 8) - 12) / 45), calm = dim < 0.7 && wf < 0.75;
  const stops = [P.top, P.mid, P.low, P.hzn], skyAt = y => { const u = clamp(y / hz) * 3, n = Math.min(2, Math.floor(u)); return mix(stops[n], stops[n + 1], u - n); };
  const haze = (c, f) => mix(c, P.fog, clamp(f + (ty === "fog" ? 0.45 : ty === "heavysnow" ? 0.3 : dim >= 0.75 ? 0.15 : 0)));
  add(Rectangle({ fill: { linear: stops, from: "top", to: "bottom" }, width: sw, height: hz + 2 }));
  if (night && clearish) { const rs = dice(5); add(at(Array.from({ length: 26 }, (_, n) => { const x = 8 + rs() * (sw - 16), y = 6 + rs() * (hz * 0.7 - 6), q = n % 6 ? 0.6 + rs() * 0.7 : 1.5 + rs(); return poly([[x, y - q], [x + q * 0.45, y], [x, y + q], [x - q * 0.45, y]]); }).flat(), { fill: mix(P.mid, P.glint, k % 2 ? 0.92 : 0.72) }, { id: "stars", transition: "opacity" }));
    if (ty === "clear" && k % 3 === 1) { const x = sw * (0.2 + 0.4 * tri(k * 0.3)), y = hz * 0.18; add(at([["M", x, y], ["L", x + b * 0.15, y + b * 0.05]], { stroke: mix(P.mid, P.glint, 0.8), lineWidth: 1.2, lineCap: "round" }, { id: "meteor", transition: "opacity" })); } }
  const r = b * 0.075, top = 2.3 * r + 6, H0 = hz * (1 - LIFT[kind]), arc = p => [sw * (0.15 + 0.7 * clamp(p)), H0 - Math.sin(Math.PI * clamp(p)) * Math.max(0, H0 * 0.92 - top)];
  const sunUp = !night && v.sunP > -0.05 && v.sunP < 1.05, sunny = clearish || ty === "showers", moonUp = night && clearish, [sx, sy] = arc(sunUp ? v.sunP : v.moonP);
  if (sunUp && sunny) add(ZStack({ width: r * 4.6, height: r * 4.6, offset: { x: sx - r * 2.3, y: sy - r * 2.3 }, id: "sun", transition: "opacity" }, disc(r * 2.3, mix(skyAt(sy), P.sun, 0.16)), disc(r * 1.6, mix(skyAt(sy), P.sun, 0.36)), disc(r, P.sun), v.phase === "day" ? disc(r * 0.6, mix(P.sun, "#FFFFFF", 0.6)) : null));
  if (moonUp) { const R = r * 0.9, mm = moonAt(v.t ?? 0, v.w?.zone ?? "UTC");   // the moon in its real phase
    add(ZStack({ width: R * 3.6, height: R * 3.6, offset: { x: sx - R * 1.8, y: sy - R * 1.8 }, id: "moon", transition: "opacity" }, disc(R * 1.8, mix(skyAt(sy), P.sun, 0.1)), moon(0, 0, R * 2, mm.lit, P.sun, mix(skyAt(sy), P.sun, 0.18), mm.waxing),
      mm.lit > 0.92 ? shape([...ell(R * 0.7, R * 0.75, R * 0.24), ...ell(R * 1.25, R * 1.2, R * 0.2), ...ell(R * 0.85, R * 1.35, R * 0.13)], R * 2, R * 2, { fill: mix(P.sun, P.mid, 0.18) }) : null)); }
  if (ty === "showers" && sunUp && v.sunP > 0.04 && v.sunP < 0.96) { const cx = sw - sx, R = Math.min(hz * 0.85, sw * 0.42), w = Math.max(1.2, b * 0.011), cy = hz + R * 0.2;   // a rainbow, opposite the sun
    add(ZStack({ width: sw, height: sh, id: "bow", transition: "opacity" }, ["#E0584A", "#EE9A44", "#F2D35A", "#79BC68", "#5A8ED4", "#7E62B6"].map((c, n) => { const q = R - n * w; return at([["M", cx - q, cy], ["C", cx - q, cy - q * K, cx - q * K, cy - q, cx, cy - q], ["C", cx + q * K, cy - q, cx + q, cy - q * K, cx + q, cy]], { stroke: mix(skyAt(hz * 0.45), c, 0.5), lineWidth: w }); }))); }
  const heavyT = dim >= 0.6, flash = (ty === "storm" || ty === "hail") && k % 2 === 0, deckOn = dim >= 0.45;
  const dk = [mix(P.top, heavyT ? P.dark : P.shade, heavyT ? 0.55 : 0.5), mix(P.mid, heavyT ? P.dark : P.shade, heavyT ? 0.5 : 0.45)];
  if (deckOn) [[0.64, dk[1]], [0.38, dk[0]]].forEach(([f, c], j) => { const yb = hz * f, A = hz * 0.08, d = [["M", 0, 0], ["L", sw, 0], ["L", sw, yb]];   // a low deck of cloud
    for (let q = 6; q > 0; q--) d.push(["Q", sw * (q - 0.5) / 6 + ((k * 5 + j * 9) % 11) - 5, yb + A * (0.5 + 0.7 * tri(q * 0.37 + j + k * 0.11)), sw * (q - 1) / 6, yb]);
    add(at([...d, ["Z"]], { fill: flash && j === 0 ? mix(c, BOLT, 0.25) : c }, { id: "deck" + j })); });
  const tones = heavyT ? [mix(P.shade, P.dark, 0.45), mix(P.shade, P.dark, 0.2), flash ? mix(P.shade, BOLT, 0.45) : mix(P.shade, P.cloud, 0.35)] : deckOn ? [mix(P.shade, P.far, 0.35), P.shade, mix(P.shade, P.cloud, 0.5)]
    : [mix(P.shade, P.far, 0.25), mix(P.cloud, P.shade, 0.3), night ? mix(P.cloud, P.glint, 0.3) : v.phase === "day" ? mix(P.cloud, "#FFFFFF", 0.85) : mix(P.cloud, P.sun, 0.55)];
  const cl = Array.from({ length: ty === "clear" ? (night ? 0 : 1) : ty === "fog" ? 0 : 3 }, (_, j) => { const cw = Math.min(b * (ty === "clear" ? 0.32 : 0.4 + 0.12 * (j % 2)), sw * 0.5), x0 = 6 - 0.02 * cw, x1 = sw - 6 - 0.96 * cw;
    let x = x0 + (x1 - x0) * tri(0.23 + j * 0.61 + k * (0.05 + 0.02 * j));
    if ((sunUp && sunny || moonUp) && Math.abs(x + 0.5 * cw - sx) < 0.5 * cw + r) { const a1 = Math.max(x0, sx - 1.05 * cw - r), a2 = Math.min(x1, sx + r); x = Math.abs(a1 + 0.5 * cw - sx) > Math.abs(a2 + 0.5 * cw - sx) ? a1 : a2; }   // keep the sun or moon in view
    return [x, clamp(hz * (0.04 + 0.2 * (j % 3)) - cw * 0.12, 6 - 0.17 * cw, hz - 0.5 * cw), cw]; });
  if (ty === "showers" || dim >= 0.75) cl.slice(0, ty === "showers" ? 1 : 3).forEach(([x, y, cw], j) => { const s = b * 0.06 * (0.3 + wf), yb = y + cw * 0.74;   // the grey veil of rain under a cloud
    add(at(poly([[x + cw * 0.25, yb], [x + cw * 0.75, yb], [x + cw * 0.7 - s, hz + 1], [x + cw * 0.3 - s, hz + 1]]), { fill: { linear: [mix(tones[1], skyAt(yb), 0.25), skyAt(hz)], from: "top", to: "bottom" } }, { id: "veil" + j, transition: "opacity" })); });
  if (!night && (clearish || ty === "cloud") && wf < 0.8) for (let j = 0; j < 3; j++) { const s = b * (0.055 - 0.008 * j), up = (k + j) % 2;   // birds, wings up or down, behind the clouds
    add(shape([["M", 0, s * 0.32], ["Q", s * 0.25, up ? 0 : s * 0.16, s * 0.5, s * 0.34], ["Q", s * 0.75, up ? 0 : s * 0.16, s, s * 0.32]], s, s * 0.4, { stroke: mix(P.dark, skyAt(hz * 0.5), 0.3), lineWidth: Math.max(1.2, s * 0.1), lineCap: "round" }, { offset: { x: sw * (0.28 + 0.42 * tri(0.2 + j * 0.33 + k * 0.07)), y: hz * (0.32 + 0.12 * j) }, id: "bird" + j, transition: "opacity" })); }
  cl.forEach(([x, y, cw], j) => add(puff(cw, tones, j % 2 === 1, { offset: { x, y }, id: "cloud" + j, transition: "opacity" })));
  if (sunUp && !sunny && v.phase === "day" && (ty === "cloud" || ty === "fog" || ty === "drizzle" || ty === "snow")) { const base = !deckOn ? skyAt(sy) : sy < hz * 0.38 ? dk[0] : sy < hz * 0.64 ? dk[1] : skyAt(sy);   // the sun through the cloud
    add(ZStack({ width: r * 3, height: r * 3, offset: { x: sx - r * 1.5, y: sy - r * 1.5 }, id: "sun", transition: "opacity" }, disc(r * 1.5, mix(base, "#FFFFFF", 0.14)), disc(r * 0.95, mix(base, "#FFFFFF", 0.42)))); }
  const water = (y0, c1, c2) => add(Rectangle({ fill: { linear: [mix(c1, P.hzn, 0.3), c1, c2], from: "top", to: "bottom" }, width: sw, height: sh - y0, offset: { y: y0 } }), Rectangle({ fill: mix(c1, P.glint, 0.45), width: sw, height: 1, offset: { y: y0 } }));
  const glints = (y0, y1) => { if (sunUp && sunny || moonUp) for (let j = 0; j < 7; j++) { const w = r * (0.8 + j * 0.45) * (j % 2 ? 0.7 : 1), y = y0 + 3 + j * (y1 - y0 - 6) / 7; add(Capsule({ fill: mix(P.sea1, moonUp ? P.sun : P.glint, 0.85 - j * 0.08), width: w, height: Math.max(1.5, b * 0.01), offset: { x: sx - w / 2 + ((j * 3 + k) % 3) - 1, y }, id: "gl" + j })); } };
  const waves = (y0, y1, c) => { const rw = dice(21); for (let j = 0; j < 7; j++) { const w = b * (0.05 + 0.06 * rw()), y = y0 + 4 + rw() * (y1 - y0 - 8); add(Capsule({ fill: j % 2 ? mix(c, P.glint, 0.3) : mix(c, P.dark, 0.2), width: w, height: 1.5, offset: { x: 6 + (sw - 12 - w) * tri(rw() * 2 + k * 0.09), y }, id: "wave" + j })); }
    for (let j = 0; j < Math.round(Math.max(0, wf - 0.25) * 12); j++) { const w = b * 0.035, y = y0 + 6 + rw() * (y1 - y0 - 10); add(Capsule({ fill: mix(c, "#FFFFFF", 0.75), width: w, height: 2, offset: { x: 6 + (sw - 12 - w) * tri(rw() * 2 + k * 0.13), y }, id: "cap" + j })); } };   // white caps in the wind
  const ripples = (y0, y1, c) => { if (WETS.has(ty)) { const rr = dice(51 + k); add(at(Array.from({ length: ty === "drizzle" ? 6 : 12 }, () => ell(8 + rr() * (sw - 16), y0 + 4 + rr() * (y1 - y0 - 8), b * 0.025, b * 0.006)).flat(), { stroke: mix(c, P.glint, 0.45), lineWidth: 1 }, { id: "ripples", transition: "opacity" })); } };
  if (kind === 0) {   // SEASIDE: a far cape, the sea, a lighthouse, a sailing boat, a beach with huts and palms
    add(at([["M", sw * 0.3, hz + 1], ["Q", sw * 0.47, hz - b * 0.08, sw * 0.62, hz - b * 0.03], ["Q", sw * 0.8, hz - b * 0.11, sw, hz - b * 0.06], ["L", sw, hz + 1], ["Z"]], { fill: haze(P.far2, 0.35) }));
    water(hz, P.sea1, P.sea2);
    const sy0 = sh * 0.8, sy1 = sh * 0.7, sy2 = sh * 0.76, shore = x => { const u = x / sw; return (1 - u) ** 2 * sy0 + 2 * u * (1 - u) * sy1 + u * u * sy2; };
    glints(hz, shore(sx)); waves(hz, sh * 0.68, P.sea1); ripples(hz, sh * 0.68, P.sea1);
    const hw = sw * 0.34, hh = b * 0.18, lx = sw * 0.1, ly = hz - hh * 0.92, th = b * 0.22, a = b * 0.028, lt = ly - th;
    add(at([["M", 0, hz - hh], ["Q", hw * 0.55, hz - hh * 1.05, hw, hz + 1], ["L", 0, hz + 1], ["Z"]], { fill: { linear: [haze(P.far, 0.1), mix(P.far, P.dark, 0.2)], from: "top", to: "bottom" } }));
    if (lit) { const s = [-1, 0, 1][k % 3] * b * 0.06, y = lt - th * 0.06; add(at(poly([[lx + a, y], [lx + sw * 0.42, y - b * 0.09 + s], [lx + sw * 0.42, y + b * 0.05 + s]]), { fill: mix(skyAt(y), LAMP, 0.3) }, { id: "beam" })); }
    const half = y => a * (0.7 + 0.3 * (y - lt) / th), trap = (y0, y1) => poly([[lx - half(y0), y0], [lx + half(y0), y0], [lx + half(y1), y1], [lx - half(y1), y1]]);
    add(at(trap(lt, ly + 2), { fill: P.wall }), at([...trap(lt + th * 0.3, lt + th * 0.45), ...trap(lt + th * 0.65, lt + th * 0.8)], { fill: P.roof }),
      Rectangle({ fill: lit ? LAMP : P.glint, width: a * 1.4, height: th * 0.12, offset: { x: lx - a * 0.7, y: lt - th * 0.12 }, id: "lamp" }), at(poly([[lx - a * 1.1, lt - th * 0.11], [lx, lt - th * 0.26], [lx + a * 1.1, lt - th * 0.11]]), { fill: snowy ? P.snow : P.dark }));
    if (calm) { const L = b * 0.15, bx = sw * (0.38 + 0.3 * tri(0.4 + k * 0.06)), by = hz + (shore(bx) - hz) * 0.42;   // the boat sails on, and rocks
      add(ZStack({ width: L, height: L, offset: { x: bx - L / 2, y: by - L * 0.8 }, rotation: ((k % 2) * 2 - 1) * (2 + wf * 5), id: "boat", transition: "opacity" },
        shape([...poly([[0, L * 0.8], [L, L * 0.8], [L * 0.85, L * 0.97], [L * 0.15, L * 0.97]]), ...rect(L * 0.48, L * 0.06, Math.max(1, L * 0.04), L * 0.74)], L, L, { fill: P.dark }),
        shape(poly([[L * 0.56, L * 0.08], [L * 0.56, L * 0.74], [L * 0.93, L * 0.74]]), L, L, { fill: P.wall }), shape(poly([[L * 0.45, L * 0.16], [L * 0.45, L * 0.74], [L * 0.14, L * 0.74]]), L, L, { fill: mix(P.wall, P.sea1, 0.25) }),
        lit ? shape(ell(L * 0.5, L * 0.06, L * 0.05), L, L, { fill: LAMP }) : null)); }
    const lip = b * 0.03;
    add(at([["M", 0, sy0], ["Q", sw * 0.5, sy1, sw, sy2], ["L", sw, sh], ["L", 0, sh], ["Z"]], { fill: { linear: [P.sand1, P.sand1, P.sand2], from: "top", to: "bottom" } }),
      at([["M", 0, sy0], ["Q", sw * 0.5, sy1, sw, sy2], ["L", sw, sy2 + lip], ["Q", sw * 0.5, sy1 + lip, 0, sy0 + lip], ["Z"]], { fill: mix(P.sand1, P.sea2, snowy ? 0.12 : 0.28) }),
      at([["M", 0, sy0 - b * 0.022], ["Q", sw * 0.5, sy1 - b * 0.03 + (k % 2), sw, sy2 - b * 0.02]], { stroke: mix(P.sea1, P.glint, 0.55), lineWidth: 1 }, { id: "foam2" }),
      at([["M", 0, sy0 - 1.5], ["Q", sw * 0.5, sy1 - 1.5 - (k % 2), sw, sy2 - 1.5]], { stroke: P.glint, lineWidth: 1.5 }, { id: "foam" }));
    const hu = b * 0.12;   // the huts, lit at night, white with snow
    [[0.27, 1, 1], [0.39, 1.25, 1.2], [0.53, 0.95, 0.9]].forEach(([fx, fw, fh]) => { const w = hu * fw, h = hu * 0.7 * fh, x = sw * fx, base = Math.min(sh - 4, shore(x + w / 2) + hu * 0.55), rf = [[x - w * 0.14, base - h], [x + w / 2, base - h * 1.75], [x + w * 1.14, base - h]];
      add(at(rect(x, base - h, w, h), { fill: P.wall }), at(rect(x + w * 0.72, base - h, w * 0.28, h), { fill: mix(P.wall, P.dark, 0.15) }), at(poly(rf), { fill: P.roof }), snowy ? at(poly([rf[1], [x + w * 0.12, base - h * 1.32], [x + w * 0.88, base - h * 1.32]]), { fill: P.snow }) : null,
        at(rect(x + w * 0.14, base - h * 0.74, w * 0.24, h * 0.32), { fill: lit ? LAMP : P.win }), at(rect(x + w * 0.5, base - h * 0.5, w * 0.18, h * 0.5), { fill: P.dark })); });
    const trunk = mix(P.palm, P.dark, 0.35), palm = (x0, h) => { const cx = x0 - h * (0.22 + 0.12 * wf) + (k % 2 ? 1 : -1) * h * 0.015, cy = sh - h, F = h * 0.55;   // palms bend in the wind
      add(at([["M", x0, sh], ["Q", x0 + h * 0.05, sh - h * 0.55, cx, cy]], { stroke: trunk, lineWidth: Math.max(2, h * 0.07), lineCap: "butt" }),
        at(FRONDS.flatMap(([dx, dy]) => { const ex = dx * (1 - 0.3 * wf) - 0.6 * wf, ey = dy + 0.3 * wf * Math.abs(dx), mx = cx + ex * F * 0.5, my = cy + ey * F * 0.5; return [["M", cx, cy], ["Q", mx, my - F * 0.3, cx + ex * F, cy + ey * F], ["Q", mx, my - F * 0.1, cx, cy], ["Z"]]; }), { fill: P.palm }),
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
    const mc = haze(mix(P.far, P.hill, 0.5), 0.18), mp = range(hz, Math.min(b * 0.26, hz * 0.4), 6, 7, mc, snowy);
    const fc = haze(mix(P.palm, P.hill, 0.35), 0.1), gap = sw / 22, rp = dice(13), row = Array.from({ length: 23 }, (_, n) => [-gap / 2 + n * gap + (rp() - 0.5) * gap * 0.4, b * (0.05 + 0.045 * rp())]);
    add(at([...row.flatMap(([x, h]) => pine(x, hz + 1, h, 2)), ...rect(0, hz - b * 0.018, sw, b * 0.018 + 1)], { fill: fc }));
    const lake = mix(P.sea1, P.hill, 0.22), low = sh * 0.8;
    water(hz, lake, mix(P.sea2, P.palm, 0.2));
    add(at(poly([[0, hz + 1], ...mp.map(([x, y]) => [x, 2 * hz - y]), [sw, hz + 1]]), { fill: mix(lake, mc, 0.42) }), at(row.flatMap(([x, h]) => pine(x, hz + 1, -h * 0.9, 2)), { fill: mix(lake, fc, 0.55) }));
    glints(hz, low); waves(hz + 4, low, lake); ripples(hz, low, lake);
    if (calm) { const L = b * 0.16, x = sw * (0.42 + 0.28 * tri(0.3 + k * 0.05)), y = hz + (low - hz) * 0.42;   // a canoe drifts
      add(shape([["M", 0, L * 0.3], ["Q", L * 0.5, L * 0.5, L, L * 0.3], ["Q", L * 0.5, L * 0.38, 0, L * 0.3], ["Z"], ...poly([[L * 0.44, L * 0.33], [L * 0.53, L * 0.33], [L * 0.51, L * 0.18], [L * 0.46, L * 0.18]]), ...ell(L * 0.485, L * 0.13, L * 0.04)], L, L * 0.5, { fill: P.dark }, { offset: { x: x - L / 2, y: y - L * 0.3 }, id: "boat", transition: "opacity" })); }
    add(at([["M", 0, sh * 0.78], ["Q", sw * 0.3, sh * 0.74, sw * 0.46, sh], ["L", 0, sh], ["Z"]], { fill: { linear: [P.meadow, P.hill], from: "top", to: "bottom" } }),
      at([["M", sw, sh * 0.74], ["Q", sw * 0.8, sh * 0.78, sw * 0.68, sh], ["L", sw, sh], ["Z"]], { fill: { linear: [P.hill, mix(P.palm, P.dark, 0.2)], from: "top", to: "bottom" } }),
      at([...rect(sw * 0.24, sh * 0.835, sw * 0.26, Math.max(1.5, b * 0.018)), ...[0.3, 0.38, 0.46].flatMap(f => rect(sw * f, sh * 0.835, Math.max(1, b * 0.01), b * 0.04))], { fill: mix(P.roof, P.dark, 0.45) }));
    const cw0 = b * 0.17, ch0 = cw0 * 0.55, cx0 = Math.max(6, sw * 0.05), cb = sh * 0.8 + b * 0.02, chx = cx0 + cw0 * 0.62, chy = cb - ch0 - cw0 * 0.36;
    add(at(rect(cx0, cb - ch0, cw0, ch0), { fill: mix(P.roof, P.dark, 0.35) }), at(rect(chx, chy, cw0 * 0.1, cw0 * 0.2), { fill: mix(P.dark, P.far, 0.3) }),
      at(poly([[cx0 - cw0 * 0.08, cb - ch0], [cx0 + cw0 * 0.5, cb - ch0 - cw0 * 0.38], [cx0 + cw0 * 1.08, cb - ch0]]), { fill: snowy ? P.snow : mix(P.dark, P.far, 0.25) }),
      at([...rect(cx0 + cw0 * 0.16, cb - ch0 * 0.72, cw0 * 0.22, ch0 * 0.34), ...rect(cx0 + cw0 * 0.6, cb - ch0 * 0.72, cw0 * 0.22, ch0 * 0.34)], { fill: lit ? LAMP : mix(P.wall, P.far, 0.35) }),
      at([0, 1, 2].flatMap(j => ell(chx + cw0 * 0.05 - j * b * 0.018 * (1 + 2 * wf), chy - b * (0.015 + 0.028 * j), b * (0.009 + 0.006 * j))), { fill: mix(P.cloud, P.shade, night ? 0.7 : 0.35) }, { id: "smoke" }));
    const tc = mix(P.palm, P.dark, 0.2), big = [[sw - b * 0.1, sh * 0.86, b * 0.55], [sw - b * 0.27, sh * 0.93, b * 0.4]];
    add(at(big.flatMap(([x, y, h]) => pine(x, y, h)), { fill: tc }), at(big.flatMap(([x, y, h]) => TIERS[3].flatMap(([a, z, w]) => poly([[x, y - h + h * a], [x - h * w, y - h + h * z], [x - h * w * 0.25, y - h + h * z]]))), { fill: mix(tc, P.meadow, 0.22) }),
      snowy ? at(big.flatMap(([x, y, h]) => pine(x, y, h, 3, 0.35)), { fill: P.snow }) : null);
  }
  if (kind === 2) {   // CITY: hazy towers far off, a skyline with lit windows and beacons, a bridge, the bay and its reflections, a promenade with lamps and trees
    const s = (hz - 10) / 0.8, rb = dice(17), fb = [];
    for (let x = -2; x < sw && fb.length < 180;) { const w = Math.max(4, b * (0.05 + 0.06 * rb())), h = s * (0.12 + 0.22 * rb()); fb.push(...rect(x, hz - h, w, h + 1)); x += w * 0.9; }
    add(at(fb, { fill: haze(mix(P.far, P.far2, 0.5), 0.45) }));
    const face = night ? mix(P.far, P.dark, 0.35) : haze(mix(P.far2, P.wall, 0.35), 0.08), body = [], side = [], caps = [], on = [], off = [], beacons = [], rw = dice(29);
    TOWERS.forEach(([fx, fw, hb, tt]) => { const x = fx * sw, w = fw * sw, h = hb * s, y = hz - h;
      body.push(...rect(x, y, w, h + 1)); side.push(...rect(x + w * 0.7, y, w * 0.3, h + 1));
      if (tt === 1) body.push(...poly([[x + w * 0.2, y], [x + w * 0.5, y - 0.18 * s], [x + w * 0.8, y]]));
      if (tt === 2) body.push(...rect(x + w * 0.18, y - 0.07 * s, w * 0.64, 0.07 * s + 1));
      if (tt === 3) { body.push(...rect(x + w * 0.47, y - 0.12 * s, Math.max(1, w * 0.06), 0.12 * s)); beacons.push([x + w * 0.5, y - 0.12 * s]); }
      if (tt === 4) body.push(...poly([[x, y], [x + w, y - 0.08 * s], [x + w, y]]));
      if (snowy && tt !== 1 && tt !== 4) caps.push(...rect(x, y - 1.5, w, 2.5));
      const nc = Math.max(2, Math.round(w / (b * 0.035)));
      for (let c = 0; c < nc; c++) { const cx = x + w * (0.16 + 0.68 * c / (nc - 1)); (lit && rw() < 0.6 ? on : off).push(["M", cx, y + 0.04 * s], ["L", cx, hz - 2]); } });
    const ww = Math.max(1.2, b * 0.014), dash = [ww, ww * 1.2];   // by day bands of glass, by night lit windows
    add(at(body, { fill: { linear: [mix(face, P.hzn, 0.18), face], from: "top", to: "bottom" } }), at(side, { fill: mix(face, P.dark, 0.25) }), caps.length ? at(caps, { fill: P.snow }) : null,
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
    glints(hz, q); waves(hz + 3, q - 2, bay); ripples(hz, q - 2, bay);
    const pv = mix(P.sand2, P.far, 0.45), rl = q - b * 0.05, pg = Math.max(8, b * 0.12);
    add(at(rect(0, q, sw, sh - q), { fill: { linear: [pv, mix(P.sand2, P.dark, 0.45)], from: "top", to: "bottom" } }),
      at([["M", 0, rl], ["L", sw, rl], ...Array.from({ length: Math.ceil(sw / pg) + 1 }, (_, n) => [["M", n * pg, rl], ["L", n * pg, q]]).flat()], { stroke: mix(P.dark, P.far, 0.45), lineWidth: 1 }));
    [0.35, 0.62].forEach((f, n) => { const cw = b * 0.15, x = sw * f; add(at(rect(x - 1, q - b * 0.07, 2, b * 0.07), { fill: P.dark }), puff(cw, [mix(P.palm, P.dark, 0.35), P.palm, snowy ? P.snow : mix(P.palm, P.meadow, 0.55)], n === 1, { offset: { x: x - cw / 2, y: q - b * 0.07 - cw * 0.72 } })); });
    [0.18, 0.5, 0.82].forEach(f => { const x = sw * f, hy = q - b * 0.17, hr = Math.max(1.5, b * 0.016);   // street lamps, and their light on the wet stones
      add(at(rect(x - 0.6, hy, 1.2, q - hy), { fill: P.dark }), lit ? Circle({ fill: mix(P.sea2, LAMP, 0.3), width: hr * 5, height: hr * 5, offset: { x: x - hr * 2.5, y: hy - hr * 2.5 } }) : null,
        Circle({ fill: lit ? LAMP : mix(P.dark, P.glint, 0.3), width: hr * 2, height: hr * 2, offset: { x: x - hr, y: hy - hr } }), lit && WETS.has(ty) ? Capsule({ fill: mix(pv, LAMP, 0.4), width: 1.5, height: (sh - q) * 0.6, offset: { x: x - 0.75, y: q + 2 } }) : null); });
  }
  if (kind === 3) {   // COUNTRYSIDE: hazy hills and a far tree line, fields in rows, a barn and silo, a lane, a fence, an oak and grazing sheep
    add(at([["M", 0, hz + 1], ["L", 0, hz - b * 0.1], ["Q", sw * 0.25, hz - b * 0.24, sw * 0.5, hz - b * 0.12], ["Q", sw * 0.75, hz - b * 0.01, sw, hz - b * 0.17], ["L", sw, hz + 1], ["Z"]], { fill: haze(P.far2, 0.42) }));
    const rt = dice(23), gap = sw / 28;
    add(at([...Array.from({ length: 28 }, (_, n) => ell(gap * (n + 0.5), hz - b * (0.015 + 0.02 * rt()), gap * (0.55 + 0.25 * rt()), Math.min(b * 0.03, gap * 0.55) * (0.8 + 0.4 * rt()))).flat(), ...rect(0, hz - b * 0.015, sw, b * 0.03)], { fill: haze(mix(P.palm, P.hill, 0.4), 0.28) }));   // a far hedgerow
    add(at([["M", 0, hz + b * 0.04], ["Q", sw * 0.38, hz - b * 0.1, sw * 0.72, hz + b * 0.03], ["Q", sw * 0.88, hz + b * 0.06, sw, hz], ["L", sw, sh], ["L", 0, sh], ["Z"]], { fill: { linear: [haze(P.meadow, 0.12), P.hill], from: "top", to: "bottom" } }));
    [1, 2, 3, 4].forEach(n => { const o = b * 0.055 * n; add(at([["M", 0, hz + b * 0.04 + o], ["Q", sw * 0.38, hz - b * 0.1 + o * 1.15, sw * 0.72, hz + b * 0.03 + o], ["Q", sw * 0.88, hz + b * 0.06 + o, sw, hz + o]], { stroke: n % 2 ? mix(P.meadow, P.sand1, 0.45) : mix(P.hill, P.palm, 0.3), lineWidth: b * 0.024 })); });
    const bw = b * 0.15, bh = bw * 0.6, bx = sw * 0.58, by = hz + b * 0.06;
    add(at(rect(bx + bw * 1.08, by - bh * 1.55, bw * 0.3, bh * 1.55), { fill: mix(P.wall, P.far, 0.35) }), at(ell(bx + bw * 1.23, by - bh * 1.55, bw * 0.15, bw * 0.11), { fill: snowy ? P.snow : mix(P.wall, P.dark, 0.25) }),
      at(rect(bx, by - bh, bw, bh), { fill: P.roof }), at(poly([[bx - bw * 0.06, by - bh], [bx + bw * 0.12, by - bh * 1.5], [bx + bw * 0.5, by - bh * 1.8], [bx + bw * 0.88, by - bh * 1.5], [bx + bw * 1.06, by - bh]]), { fill: snowy ? P.snow : mix(P.roof, P.dark, 0.5) }),
      at(rect(bx + bw * 0.36, by - bh * 0.64, bw * 0.28, bh * 0.64), { fill: mix(P.roof, P.dark, 0.35) }), at([["M", bx + bw * 0.36, by - bh * 0.64], ["L", bx + bw * 0.64, by], ["M", bx + bw * 0.64, by - bh * 0.64], ["L", bx + bw * 0.36, by]], { stroke: P.wall, lineWidth: Math.max(0.8, b * 0.006) }),
      at(rect(bx + bw * 0.42, by - bh * 1.38, bw * 0.16, bh * 0.24), { fill: lit ? LAMP : P.wall }));
    const near = u => [2 * u * (1 - u) * 0.45 * sw + u * u * sw, sh * ((1 - u) ** 2 * 0.8 + 2 * u * (1 - u) * 0.7 + u * u * 0.82)];
    add(at([["M", 0, sh * 0.8], ["Q", sw * 0.45, sh * 0.7, sw, sh * 0.82], ["L", sw, sh], ["L", 0, sh], ["Z"]], { fill: { linear: [P.meadow, mix(P.hill, P.dark, 0.25)], from: "top", to: "bottom" } }),
      at([["M", sw * 0.37, sh], ["Q", sw * 0.5, sh * 0.8, bx + bw * 0.42, by + 1], ["L", bx + bw * 0.56, by + 1], ["Q", sw * 0.62, sh * 0.8, sw * 0.58, sh], ["Z"]], { fill: mix(P.sand2, P.far, 0.3) }));
    const fence = [0.68, 0.74, 0.8, 0.86, 0.92, 0.95].map(near), rail = dy => fence.map(([x, y], n) => [n ? "L" : "M", x, y - dy]);
    add(at([...fence.flatMap(([x, y]) => [["M", x, y - b * 0.045], ["L", x, y + b * 0.008]]), ...rail(b * 0.036), ...rail(b * 0.018)], { stroke: mix(P.roof, P.dark, 0.55), lineWidth: Math.max(1, b * 0.009) }));
    const cw = b * 0.42, ox = Math.max(sw * 0.12, cw * 0.5 + 6), gy = near(clamp(ox / sw))[1], lean = wf * b * 0.03;
    add(at(poly([[ox - b * 0.02, gy + b * 0.01], [ox + b * 0.02, gy + b * 0.01], [ox + b * 0.01 - lean, gy - b * 0.22], [ox - b * 0.012 - lean, gy - b * 0.22]]), { fill: mix(P.dark, P.roof, 0.25) }),
      puff(cw, [mix(P.palm, P.dark, 0.35), mix(P.palm, P.hill, 0.35), snowy ? P.snow : mix(P.hill, v.phase === "day" ? P.meadow : P.sun, 0.45)], false, { offset: { x: ox - cw / 2 - lean, y: gy - b * 0.2 - cw * 0.7 }, id: "oak" }));
    if (!snowy && !WETS.has(ty)) { const sheep = [0.2, 0.28, 0.34].map(near).map(([x, y], n) => [x + (k % 2 ? 1 : -1) * n, y + b * 0.03]);
      add(at(sheep.flatMap(([x, y]) => ell(x, y, b * 0.022, b * 0.014)), { fill: mix("#FFFFFF", P.far, night ? 0.6 : 0.12) }, { id: "sheep" }), at(sheep.flatMap(([x, y]) => ell(x + b * 0.022, y - b * 0.004, b * 0.008)), { fill: P.dark }, { id: "heads" })); }
  }
  if (ty === "fog") [[hz - b * 0.05, 0.09], [sh * 0.72, 0.07]].forEach(([y, hh], j) => { const A = b * 0.02, s = (k % 3) * sw * 0.04, e = y + b * hh;   // banks of mist
    add(at([["M", 0, y], ["Q", sw * 0.25 + s, y - A, sw * 0.5, y], ["Q", sw * 0.75 + s, y + A, sw, y], ["L", sw, e], ["Q", sw * 0.6 - s, e + A, sw * 0.3, e], ["Q", sw * 0.15, e - A, 0, e], ["Z"]], { fill: mix(P.fog, P.low, 0.15) }, { id: "mist" + j, transition: "opacity" })); });
  if (WETS.has(ty)) { const m = { drizzle: 18, showers: 24, rain: 38, sleet: 22, heavy: 60, storm: 54, hail: 30 }[ty], len = b * (ty === "drizzle" ? 0.035 : dim >= 0.75 ? 0.09 : 0.07), sl = 0.2 + 0.7 * wf, rr = dice(31 + k);   // rain slants with the wind
    const streaks = (cnt, c, wd, id) => at(Array.from({ length: cnt }, () => { const x = 8 + len * sl + rr() * (sw - 16 - len * sl), y = 4 + rr() * (sh - 10 - len); return [["M", x, y], ["L", x - len * sl, y + len]]; }).flat(), { stroke: c, lineWidth: wd, lineCap: "round" }, { id, transition: "opacity" });
    add(streaks(Math.round(m * 0.6), mix(RAIN, skyAt(hz * 0.6), 0.5), 0.8, "rain0"), streaks(m, RAIN, ty === "drizzle" ? 0.9 : 1.3, "rain1")); }
  if (snowy || ty === "sleet") { const rr = dice(41 + k); add(at(Array.from({ length: ty === "heavysnow" ? 32 : ty === "sleet" ? 14 : 24 }, (_, n) => ell(8 + rr() * (sw - 16), 6 + rr() * (sh - 14), n % 3 ? 0.8 + rr() * 0.6 : 1.5 + rr() * 0.8)).flat(), { fill: night ? "#DCE4F0" : "#FFFFFF" }, { id: "snow", transition: "opacity" })); }
  if (ty === "hail") { const rr = dice(61 + k); add(at(Array.from({ length: 24 }, (_, n) => ell(8 + rr() * (sw - 16), n < 16 ? 6 + rr() * sh * 0.8 : sh * 0.92 + rr() * Math.max(1, sh * 0.06 - 2), 1.3)).flat(), { fill: "#F4F8FC" }, { id: "hail", transition: "opacity" })); }
  if (flash) { const x = sw * (0.35 + 0.3 * tri(k * 0.37)), y = hz * 0.3, h = hz * 0.62;   // lightning, on every other hour of a storm
    add(at([...poly([[x, y], [x - b * 0.05, y + h * 0.48], [x + b * 0.005, y + h * 0.5], [x - b * 0.035, y + h], [x + b * 0.06, y + h * 0.4], [x + b * 0.01, y + h * 0.38]]), ...poly([[x - b * 0.028, y + h * 0.3], [x - b * 0.09, y + h * 0.56], [x - b * 0.034, y + h * 0.36]])], { fill: BOLT }, { id: "bolt", transition: "opacity" })); }
  return ZStack({ align: "topLeading", frameAlign: "topLeading", width: sw, height: sh, cornerRadius: 1, label: kind === 0 ? "Seaside scene" : kind === 1 ? "Mountain lake scene" : kind === 2 ? "City scene" : "Countryside scene", animation: { curve: "smooth", duration: 1.2, value: k * 4 + kind } }, kids);
};
const FRONDS = [[-1, 0.3], [-0.8, -0.2], [-0.3, -0.5], [0.3, -0.5], [0.8, -0.15], [1, 0.35], [-0.5, 0.55], [0.5, 0.6]];

// What a family shows: the hour picked in it, or now. Hours run from midnight of today, 24 to a day.
const view = ctx => {
  const w = ctx.state.w;
  if (!w?.hours?.length || !w.days?.length) return null;
  const hs = w.hours; let nowI = 0; hs.forEach((h, n) => { if (h.at <= ctx.now) nowI = n; });
  const pick = (ctx.state.pick ?? {})[ctx.family], found = pick == null ? -1 : hs.findIndex(h => h.at === pick), i = found < 0 ? nowI : found;
  const live = i === nowI && ctx.now - (w.loaded ?? 0) < 3600000, h = live ? { temp: w.temp, code: w.code, wind: w.wind } : hs[i], t = i === nowI ? ctx.now : hs[i].at + 1800000;
  const d = w.days[Math.min(w.days.length - 1, Math.floor(i / 24))], rise = d.rise ?? d.at + 216e5, set = d.set ?? d.at + 648e5, M = 60000, D = 864e5, start = Math.floor(i / 24) * 24;
  const phase = t < rise - 45 * M ? "night" : t < rise + 45 * M ? "dawn" : t < set - 105 * M ? "day" : t < set ? "golden" : t < set + 50 * M ? "dusk" : "night";
  return { w, i, nowI, h, t, d, rise, set, phase, type: typeOf(h.code), sunP: (t - rise) / (set - rise), moonP: t >= set ? (t - set) / (rise + D - set) : (t - set + D) / (rise - set + D),
    dayHours: hs.slice(start, start + 24), last: hs.length - 1, place: ctx.state.place || "Here", lo: Math.min(d.lo, h.temp), hi: Math.max(d.hi, h.temp) };
};
const pickAt = (ctx, v, i) => { ctx.state.pick = { ...(ctx.state.pick ?? {}), [ctx.family]: i === v.nowI ? null : v.w.hours[i].at }; };

widget = {
  layout: 2,
  settings: { option: { title: "Scene", type: "list", choices: ["A new one each day", "Seaside", "Mountain lake", "City", "Countryside"], default: "A new one each day" } },
  initialState: { w: null, place: "", err: "", pick: {} },
  refreshMinutes: 30,
  async load(ctx) {
    let here;
    try { here = await location.current({ maxAge: 600, place: true }); } catch (e) { if (!ctx.state.w) throw e; ctx.state.w = null; ctx.state.place = ""; ctx.state.err = "location"; return; }
    const r = await fetch("https://api.open-meteo.com/v1/forecast?latitude=" + here.latitude.toFixed(2) + "&longitude=" + here.longitude.toFixed(2)
      + "&current=temperature_2m,weather_code,is_day,wind_speed_10m&hourly=temperature_2m,weather_code,wind_speed_10m&daily=temperature_2m_max,temperature_2m_min,weather_code,sunrise,sunset"
      + "&forecast_days=3&timezone=auto&timeformat=unixtime&wind_speed_unit=kmh&temperature_unit=" + ctx.units.temperature);
    if (!r.ok) throw new Error("HTTP " + r.status + " for forecast: " + (await r.text()).slice(0, 200));
    const d = await r.json(), y = d.daily;
    ctx.state.w = { zone: d.timezone, loaded: ctx.now, temp: d.current.temperature_2m, code: d.current.weather_code, wind: d.current.wind_speed_10m ?? null, day: d.current.is_day === 1,
      hours: d.hourly.time.map((t, i) => ({ at: t * 1000, temp: d.hourly.temperature_2m[i], code: d.hourly.weather_code[i], wind: d.hourly.wind_speed_10m?.[i] ?? null })),
      days: y.time.map((t, i) => ({ at: t * 1000, hi: y.temperature_2m_max[i], lo: y.temperature_2m_min[i], code: y.weather_code[i], rise: y.sunrise[i] * 1000, set: y.sunset[i] * 1000 })) };
    ctx.state.place = here.place?.city ?? here.place?.name ?? ""; ctx.state.err = ""; ctx.state.pick = {};
  },
  actions: {
    async step(ctx, a) { const v = view(ctx); if (v) pickAt(ctx, v, Math.min(v.last, Math.max(0, v.i + (a?.by ?? 1)))); },
    async now(ctx) { ctx.state.pick = { ...(ctx.state.pick ?? {}), [ctx.family]: null }; },
    async day(ctx, a) { const v = view(ctx); if (v) pickAt(ctx, v, Math.min(v.last, (a?.i ?? 0) * 24 + v.i % 24)); },
    async refresh(ctx) { await widget.load(ctx); },
  },
  leftOut: { small: ["step", "now", "day", "refresh"], medium: ["day", "refresh"], large: ["day"] },
  timeline(ctx) { const next = Math.ceil((ctx.now + 1000) / 3600000) * 3600000; return Array.from({ length: 6 }, (_, i) => ({ at: next + i * 3600000, state: {} })); },   // the sky moves on with the hour
  render(ctx) {
    const W = ctx.width, H = ctx.height, f = ctx.family, v = view(ctx), xl = f === "extraLarge", LEFT = { maxWidth: "infinity", frameAlign: "leading" };
    const s = v ?? { i: 3, phase: "day", type: "partly", sunP: 0.35, moonP: 0.5, t: ctx.now, h: { wind: 8 } }, P = paletteOf(s), kind = kindOf(ctx, v);
    const { t, second, round, quiet, root } = system({ ground: P.ground, ink: P.ink, gray: P.ink + "C0", accent: P.sun, muted: P.ink + "A0" });
    const page = (bg, ...kids) => VStack({ ...root, containerBackground: typeof bg === "string" ? { linear: [bg, bg] } : bg, fullBleed: true, padding: 0, spacing: 0, align: "leading" }, kids);
    const muted = (x, font, o) => t(x, font, "regular", { color: P.ink + "A0", ...o }), refresh = round("arrow-clockwise", "Refresh", "refresh", {});
    const L = ctx.units?.temperature === "fahrenheit" ? "F" : "C", hot = (size, o = {}) => t((v && v.h.temp != null ? Math.round(v.h.temp) : "-") + "°" + L, size, "bold", { contentTransition: "numericText", accentable: true, fixedSize: true, ...o });
    const MX = W - Math.round(W * 0.45), MCOL = { align: "leading", spacing: 0, padding: { top: 20, leading: 12, trailing: 20, bottom: 16 }, ...FULL, frameAlign: "topLeading" };   // medium: the scene takes 60%, the facts 40%, the mirror of the clock
    if (!v) {   // before the first load: the scene on a calm day, and what it waits for
      const head = VStack({ align: "leading", spacing: 2, ...LEFT }, second("Weather", 15), t(ctx.state.err ? "Location off" : "Finding you", 17, "semibold", LEFT));
      if (f === "small") return page(P.top, VStack({ padding: { top: 20, horizontal: 20 }, ...FULL, frameAlign: "topLeading" }, head), scene(W, 56, s, P, kind));
      if (f === "medium") return page(glow(P.top), HStack({ spacing: 0, ...FULL }, scene(MX, H, s, P, kind), VStack(MCOL, second("Weather", 15, LEFT), t(ctx.state.err ? "Location off" : "Finding you", 17, "semibold", { lineLimit: 2, color: P.sun, ...LEFT }))));
      return page(P.ground, HStack({ align: "center", padding: { horizontal: 20 }, height: 84, maxWidth: "infinity", background: P.top }, head), scene(W, H - 136, s, P, kind), HStack({ padding: { horizontal: 20 }, ...FULL }, Spacer({ minLength: 0 }), refresh));
    }
    const tz = v.w.zone ?? ctx.timeZone, is12 = ctx.units?.hours !== 24, at = v.w.hours[v.i].at;
    const hourName = ms => formatOf(is12 ? ctx.locale : "en-GB", is12 ? { hour: "numeric", hour12: true, timeZone: tz } : { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: tz }).format(new Date(ms)).replace(/\s/g, " ");
    const dayName = ms => formatOf(ctx.locale, { weekday: "short", timeZone: tz }).format(new Date(ms)), clock = ms => formatOf(ctx.locale, { hour: "numeric", minute: "2-digit", hour12: is12, timeZone: tz }).format(new Date(ms)).replace(/\s/g, " ");
    const lab = (Math.floor(v.i / 24) === Math.floor(v.nowI / 24) ? "" : dayName(at) + " ") + hourName(at);
    const label = font => v.i === v.nowI ? t("Now", font, "semibold", { height: 32 }) : quiet(lab, "now", {}, { font });   // tap the hour to go back to now
    const prev = round("caret-left", "Earlier", "step", { by: -1 }, { hidden: v.i <= 0, color: P.ink, background: P.ink + "1F", cornerRadius: 16 });
    const next = round("caret-right", "Later", "step", { by: 1 }, { hidden: v.i >= v.last, color: P.ink, background: P.ink + "1F", cornerRadius: 16 });
    const place = second(v.place, 15, { minScale: 0.87, ...LEFT }), sky = t(word(v.h.code) + ((v.h.wind ?? 0) >= 38 ? ", windy" : ""), 15, "semibold", { minScale: 0.8, ...LEFT });
    if (f === "small") return page(P.top, VStack({ align: "leading", spacing: 4, padding: { top: 20, horizontal: 20 }, ...FULL, frameAlign: "topLeading" }, VStack({ align: "leading", spacing: 2, ...LEFT }, place, hot(34)), t(word(v.h.code), 15, "semibold", { minScale: 0.8, ...LEFT })), scene(W, 56, s, P, kind));   // small: the word alone, so "windy" never cuts it short
    const back = Button({ action: "now", hidden: v.i === v.nowI }, Icon("arrow-counter-clockwise", { label: "Back to now", font: 17, color: P.ink, width: 32, height: 32, background: mix(P.ground, P.ink, 0.12), cornerRadius: 16 }));   // resets to the weather now, when another hour is shown
    if (f === "medium") return page(glow(P.top), HStack({ spacing: 0, ...FULL }, scene(MX, H, s, P, kind), VStack(MCOL,   // the top line names the place, or the hour shown when it is not now; the day's high and low are the layer small has not
      v.i === v.nowI ? second(v.place, 15, { minScale: 0.87, ...LEFT }) : t(lab, 15, "semibold", { color: P.sun, minScale: 0.87, ...LEFT }), hot(34, { fixedSize: false, minScale: 0.6, ...LEFT }),
      t(word(v.h.code), 15, "semibold", { color: P.sun, minScale: 0.87, ...LEFT }), muted("H " + deg(v.hi) + "  L " + deg(v.lo), 15, { monospacedDigit: true, lineLimit: 1, minScale: 0.87, ...LEFT }), Spacer({ minLength: 0 }),
      HStack({ spacing: 8 }, prev, next, back))));
    // Large and extra large: the sky band of words, the scene, then the day's hours as bars with the shown hour marked. Extra large adds the 3 days as keys.
    const nd = v.w.days[Math.floor(v.i / 24) + 1], sunLine = v.t < v.rise ? "Sunrise " + clock(v.rise) : v.t < v.set ? "Sunset " + clock(v.set) : "Sunrise " + clock(nd?.rise ?? v.rise + 864e5);
    const TH = xl ? 108 : 84, top = HStack({ align: "center", spacing: 12, padding: { horizontal: 20 }, height: TH, maxWidth: "infinity", background: P.top }, VStack({ align: "leading", spacing: 8, ...LEFT }, place, sky, xl ? second(sunLine, 13) : null), hot(48));
    const bw = W - 40, s24 = bw / 24, hs = v.dayHours, lo = Math.min(...hs.map(h => h.temp)), hi = Math.max(...hs.map(h => h.temp)), bh = h => 4 + 24 * (h.temp - lo) / Math.max(1, hi - lo), j = v.i % 24;
    const bars = ZStack({ align: "bottomLeading", frameAlign: "bottomLeading", width: bw, height: 36, label: "Temperature by hour", animation: { curve: "smooth", duration: 0.8, value: v.i } },
      hs.map((h, n) => Capsule({ fill: WETS.has(typeOf(h.code)) ? WET : P.bar, opacity: h.at + 36e5 <= ctx.now ? 0.45 : 1, width: s24 * 0.55, height: bh(h), offset: { x: n * s24 + s24 * 0.22 } })),
      hs[j] ? Circle({ fill: P.sun, width: 14, height: 14, offset: { x: j * s24 + s24 / 2 - 7, y: 7 - bh(hs[j]) }, id: "mark" }) : null);
    const axis = ZStack({ align: "topLeading", frameAlign: "topLeading", width: bw, height: 16 }, (is12 ? ["12 AM", "6 AM", "Noon", "6 PM"] : ["00:00", "06:00", "12:00", "18:00"]).map((x, n) => muted(x, 13, { fixedSize: true, offset: { x: n * 6 * s24 } })));
    const cw = (bw - 16) / 3, card = (d, n) => { const on = Math.floor(v.i / 24) === n; return Button({ action: "day", args: { i: n } }, VStack({ align: "center", spacing: 6, width: cw, height: 106, background: P.ink + (on ? "29" : "12"), cornerRadius: 10 },
      Capsule({ fill: on ? P.sun : P.ink + "2E", width: 18, height: 4, label: on ? "Shown" : "Not shown" }), t(n === 0 ? "Today" : dayName(d.at + 432e5), 15, "semibold"), ZStack({ height: 34 }, skyGlyph(GLYPH[typeOf(d.code)] ?? typeOf(d.code), 28, P.ink, P.sun, WET)), t(deg(d.hi) + " / " + deg(d.lo), 15, "semibold", { monospacedDigit: true }))); };
    const band = VStack({ align: "leading", spacing: 0, padding: { top: 10, horizontal: 20, bottom: 20 }, ...FULL, frameAlign: "top" },
      HStack({ spacing: 8, height: 32, maxWidth: "infinity" }, HStack({ ...LEFT }, label(15)), prev, next, refresh),
      VStack({ align: "leading", spacing: 4, padding: { top: 8 } }, bars, axis), xl ? HStack({ spacing: 8, padding: { top: 16 } }, v.w.days.slice(0, 3).map(card)) : null);
    return page(glow(P.ground), top, scene(W, H - TH - (xl ? 248 : 126), s, P, kind), band);
  },
  lockScreen: {
    circular: ctx => { const v = view(ctx); return v ? Gauge({ value: Math.min(Math.max(v.h.temp, v.lo), v.hi), min: v.lo, max: Math.max(v.hi, v.lo + 1), valueLabel: deg(v.h.temp), label: "Now", style: "circular" }) : Icon("cloud-sun", { font: 24, label: "Weather" }); },
    rectangular: ctx => { const v = view(ctx); return VStack({ align: "leading", spacing: 0, maxWidth: "infinity", frameAlign: "leading" },
      Text(v ? v.place : "Weather", { font: 15, weight: "semibold", lineLimit: 1, minScale: 0.6 }),
      Text(v ? deg(v.h.temp) + " " + word(v.h.code) : "Finding you", { font: 15, lineLimit: 1, minScale: 0.6 }),
      v ? Text("H:" + deg(v.hi) + " L:" + deg(v.lo), { font: 15, lineLimit: 1, minScale: 0.6, color: "secondary" }) : null); },
    inline: ctx => { const v = view(ctx); return Text(v ? deg(v.h.temp) + " " + word(v.h.code) : "Weather", { lineLimit: 1 }); },
  },
};
