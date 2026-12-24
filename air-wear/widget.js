// Air & Wear: what to wear right now, drawn as the garment on a hanger, with the air quality and whether to mask. The ground warms from violet to sunflower with how cold it feels, white haze veils the garment as the air gets worse, a sun or moon hangs behind, and rain falls on it when it rains. Larger sizes add how the outfit changes later today, and the air for the next 12 hours.
const settingsOf = ctx => ctx.settings ?? Object.fromEntries(Object.entries(widget.settings).map(([key, s]) => [key, s.default]));
const FULL = { maxWidth: "infinity", maxHeight: "infinity" };
const draw = (d, w, h, paint) => Path({ d, width: w, height: h, ...paint });
const line = (color, lineWidth = 2) => ({ stroke: color, lineWidth, lineCap: "round" });
const system = ({ ground = { light: "#FFFFFF", dark: "#1F1F1F" }, well = { light: "#F4F4F4", dark: "#2C2C2C" }, ink = { light: "#1A1A1A", dark: "#EFEFEF" }, gray = { light: "#1A1A1AB3", dark: "#EFEFEFB3" }, accent = ink, muted = { light: "#1A1A1A9E", dark: "#EFEFEF8C" } } = {}) => {
  const t = (s, font, weight, o = {}) => Text(String(s), { font, weight, color: ink, lineLimit: 1, ...o });
  return { ground, well, ink, gray, accent, muted, t, second: (s, font = 15, o = {}) => t(s, font, "regular", { color: gray, ...o }),
    round: (icon, label, action, args, o) => Button({ action, args, hidden: o?.hidden }, Icon(icon, { label, font: 17, color: gray, width: 32, height: 32, ...o, hidden: undefined })),
    root: { containerBackground: { linear: [ground, ground] }, tint: accent, color: ink, lineGap: 3, padding: 4, ...FULL } }; };
const FORMATS = new Map(), formatOf = (locale, options) => { const key = locale + JSON.stringify(options); if (!FORMATS.has(key)) FORMATS.set(key, new Intl.DateTimeFormat(locale, options)); return FORMATS.get(key); };

// THE LOOK: neon on black. The garment is a dark green cut lit by a neon outline and seams, the sun or moon is lime, the hero glows in neon green. The same in both modes.
const D = (light, dark) => ({ light, dark }), alpha = (c, hex) => (typeof c === "string" ? c + hex : D(c.light + hex, c.dark + hex));
const NEON = "#39FF6A";
const LOOKS = [{ to: 999, ground: "#040806", ink: "#E6FFEF", cloth: "#0E2A17", stitch: NEON, sun: "#C6FF3D", hood: "#0A1F11" }];
const lookOf = () => LOOKS[0];
const NAMES = ["T-shirt", "Long sleeve", "Sweater", "Jacket", "Warm coat"];
const levelOf = f => (f >= 24 ? 0 : f >= 18 ? 1 : f >= 12 ? 2 : f >= 5 ? 3 : 4);
// US AQI bands, with a short word, a chip colour and what to do.
const AIR = [
  { to: 50, word: "Good", fill: "#39FF6A", ink: "#03200B", tip: "Air is clean" },
  { to: 100, word: "Moderate", fill: "#E8FF3D", ink: "#2A2E00", tip: "Fine for most" },
  { to: 150, word: "Poor", fill: "#FFB020", ink: "#3A2000", tip: "Mask if sensitive" },
  { to: 200, word: "Unhealthy", fill: "#FF4D6A", ink: "#3A0610", tip: "Wear a mask outside" },
  { to: 300, word: "Very poor", fill: "#C26BFF", ink: "#22073A", tip: "Mask, stay in more" },
  { to: 9999, word: "Hazardous", fill: "#B3204A", ink: "#FFFFFF", tip: "Stay indoors" },
];
const airOf = v => (v == null ? null : AIR[AIR.findIndex(x => v <= x.to)]);
const wet = c => (c >= 51 && c <= 67) || (c >= 80 && c <= 82) || c >= 95;
const GEO = "https://geocoding-api.open-meteo.com/v1/search?count=1&name=";

// THE DRAWINGS, in a 0...1 room. Garments hang from the shoulders at the top.
const P = s => s.split(" ").map(c => { const [k, ...v] = c.split(","); return [k, ...v.map(Number)]; });
const SHAPES = {
  tee: P("M,.36,.08 L,.14,.16 L,.02,.38 L,.17,.46 L,.25,.35 L,.25,.96 L,.75,.96 L,.75,.35 L,.83,.46 L,.98,.38 L,.86,.16 L,.64,.08 Q,.5,.2,.36,.08 Z"),
  long: P("M,.36,.08 L,.14,.16 L,.03,.86 L,.15,.89 L,.25,.42 L,.25,.96 L,.75,.96 L,.75,.42 L,.85,.89 L,.97,.86 L,.86,.16 L,.64,.08 Q,.5,.2,.36,.08 Z"),
  coat: P("M,.36,.07 L,.12,.15 L,.01,.88 L,.15,.92 L,.24,.44 L,.22,.99 L,.78,.99 L,.76,.44 L,.85,.92 L,.99,.88 L,.88,.15 L,.64,.07 Q,.5,.18,.36,.07 Z"),
};
const SEAMS = [
  P("M,.27,.55 L,.73,.55 M,.27,.68 L,.73,.68 M,.27,.81 L,.73,.81 M,.39,.11 Q,.5,.18,.61,.11"),                       // a striped tee
  P("M,.06,.8 L,.17,.83 M,.94,.8 L,.83,.83 M,.39,.11 Q,.5,.18,.61,.11 M,.27,.9 L,.73,.9"),                          // long sleeve: cuffs, neck, hem
  P("M,.06,.8 L,.17,.83 M,.94,.8 L,.83,.83 M,.27,.89 L,.73,.89 M,.39,.11 Q,.5,.18,.61,.11 M,.28,.54 L,.33,.48 L,.39,.54 L,.45,.48 L,.5,.54 L,.55,.48 L,.61,.54 L,.67,.48 L,.72,.54"),   // a knit sweater
  P("M,.5,.15 L,.5,.95 M,.36,.08 L,.44,.21 L,.5,.15 L,.56,.21 L,.64,.08 M,.31,.7 L,.41,.7 M,.59,.7 L,.69,.7 M,.06,.8 L,.17,.83 M,.94,.8 L,.83,.83"),   // a zip jacket
  P("M,.5,.14 L,.5,.97 M,.25,.34 L,.75,.34 M,.24,.54 L,.76,.54 M,.23,.74 L,.77,.74 M,.07,.5 L,.2,.53 M,.93,.5 L,.8,.53 M,.04,.72 L,.17,.75 M,.96,.72 L,.83,.75"),   // a quilted puffer
];
const HOOD = P("M,.3,.13 Q,.5,-.02,.7,.13 L,.62,.1 Q,.5,.16,.38,.1 Z");
const HOOK = P("M,.5,1 L,.5,.62 A,.5,.36,.26,90,330");
const BAR = P("M,.15,.17 L,.5,.03 L,.85,.17");
const MOON = P("M,.4,0 C,.15,.08,0,.3,0,.52 C,0,.8,.22,1,.5,1 C,.72,1,.92,.86,1,.62 C,.6,.76,.26,.42,.4,0 Z");
const RAIN = P("M,.12,.18 L,.08,.3 M,.3,.08 L,.26,.2 M,.86,.5 L,.82,.62 M,.1,.62 L,.06,.74 M,.92,.2 L,.88,.32 M,.22,.86 L,.18,.98 M,.78,.84 L,.74,.96");

widget = {
  layout: 2,
  settings: { location: { title: "Location", type: "text", default: "", reload: true } },
  perSettings: ["w", "aq", "place", "miss", "err", "at"],
  initialState: { w: null, aq: null, place: "", miss: "", err: "", at: 0 },
  refreshMinutes: 60,
  async load(ctx) {
    const typed = String(settingsOf(ctx).location || "").trim();
    const get = async (url, name) => { const r = await fetch(url); if (!r.ok) throw new Error("HTTP " + r.status + " for " + name + ": " + (await r.text()).slice(0, 200)); return r.json(); };
    let lat, lon, place;
    if (typed) {
      const find = async q => (await get(GEO + encodeURIComponent(q), "city lookup")).results?.[0];
      let hit = await find(typed);
      if (!hit && !typed.includes(",")) { const p = typed.split(/\s+/), tries = [];
        if (p.length > 1) tries.push(p.slice(0, -1).join(" ") + ", " + p.slice(-1)); if (p.length > 2) tries.push(p.slice(0, -2).join(" ") + ", " + p.slice(-2).join(" "));
        hit = (await Promise.all(tries.map(find))).find(Boolean); }
      if (!hit) { Object.assign(ctx.state, { w: null, aq: null, place: "", miss: typed, err: "" }); return; }
      lat = hit.latitude; lon = hit.longitude; place = hit.name + (["US", "CA", "AU"].includes(hit.country_code) ? (hit.admin1 ? ", " + hit.admin1 : "") : hit.country ? ", " + hit.country : "");
    } else {
      let here;
      try { here = await location.current({ maxAge: 900, place: true }); } catch (e) { if (!ctx.state.w) throw e; Object.assign(ctx.state, { w: null, aq: null, place: "", miss: "", err: "location" }); return; }
      lat = here.latitude; lon = here.longitude; place = here.place?.city ?? here.place?.name ?? "";
    }
    const at = "latitude=" + lat.toFixed(2) + "&longitude=" + lon.toFixed(2) + "&forecast_days=2&timezone=auto&timeformat=unixtime";
    const [fc, air] = await Promise.allSettled([get("https://api.open-meteo.com/v1/forecast?" + at + "&hourly=apparent_temperature,precipitation_probability,weather_code,uv_index,is_day", "forecast"),
      get("https://air-quality-api.open-meteo.com/v1/air-quality?" + at + "&hourly=us_aqi", "air quality")]);
    if (fc.status === "rejected") throw fc.reason;
    const h = fc.value.hourly, r = (a, k = 1) => (a || []).map(v => (v == null ? null : Math.round(v * k) / k));
    ctx.state.w = { zone: fc.value.timezone, t0: h.time[0], f: r(h.apparent_temperature, 10), p: r(h.precipitation_probability), c: r(h.weather_code), u: r(h.uv_index, 10), n: r(h.is_day) };
    if (air.status === "fulfilled" && air.value.hourly?.time?.length) ctx.state.aq = { t0: air.value.hourly.time[0], v: r(air.value.hourly.us_aqi) };
    Object.assign(ctx.state, { place, miss: "", err: "", at: ctx.now });
  },
  actions: { async refresh(ctx) { await widget.load(ctx); } },
  leftOut: { small: ["refresh"] },
  timeline(ctx) { const w = ctx.state.w; if (!w) return []; const base = w.t0 * 1000, next = base + Math.ceil((ctx.now + 1000 - base) / 3600000) * 3600000; return Array.from({ length: 12 }, (_, i) => ({ at: next + i * 3600000 + 1000, state: {} })); },
  extraWide: ctx => widget.render(ctx),
  render(ctx) {
    const W = ctx.width, H = ctx.height, f = ctx.family, s = ctx.state, w = s.w, xl = f === "extraLarge", wide = f === "extraWide", LEFT = { maxWidth: "infinity", frameAlign: "leading" };
    const at = k => (w ? { f: w.f[k], p: w.p[k] ?? 0, c: w.c[k] ?? 0, u: w.u[k] ?? 0, day: w.n[k] === 1, t: (w.t0 + k * 3600) * 1000, aqi: s.aq ? s.aq.v[Math.round((w.t0 + k * 3600 - s.aq.t0) / 3600)] ?? null : null } : null);
    const idx = w ? Math.max(0, Math.min(w.f.length - 1, Math.floor((ctx.now - w.t0 * 1000) / 3600000))) : 0, now = at(idx);
    const L = LOOKS[0], lvl = now && now.f != null ? levelOf(now.f) : 2, air = airOf(now?.aqi);
    const { t, second, round, root } = system({ ground: L.ground, ink: L.ink, gray: alpha(L.ink, "C7"), accent: L.sun, muted: alpha(L.ink, "99") });
    const deg = v => (v == null ? "–" : Math.round(ctx.units.temperature === "fahrenheit" ? v * 9 / 5 + 32 : v) + "°");
    const hour = ms => formatOf(ctx.locale, ctx.units.hours === 24 ? { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: w?.zone ?? ctx.timeZone } : { hour: "numeric", hour12: true, timeZone: w?.zone ?? ctx.timeZone }).format(new Date(ms)).replace(/\s/g, " ");
    const extras = x => [x.aqi > 100 ? ["face-mask", "mask"] : null, x.p >= 40 || wet(x.c) ? ["umbrella", "umbrella"] : null, x.day && x.u >= 6 ? ["sunglasses", "sunglasses"] : null].filter(Boolean);
    const soon = w ? Array.from({ length: 6 }, (_, k) => at(Math.min(w.f.length - 1, idx + k))) : [];
    const take = now ? [now.aqi > 100 ? "mask" : null, soon.some(x => x.p >= 40 || wet(x.c)) ? "umbrella" : null, soon.slice(0, 3).some(x => x.day && x.u >= 6) ? "sunglasses" : null].filter(Boolean) : [];
    const takeWords = take.length ? "Take " + (take[0] === "umbrella" ? "an " : "a ") + take.join(", ") : "Nothing extra to take";
    // THE MOTIF: the garment on its hanger, a sun or moon behind, rain on it, haze before it.
    const garment = (lv, g, hang) => ZStack({ width: g, height: g }, lv === 4 ? [draw(HOOD, g, g, { fill: L.hood }), draw(HOOD, g, g, line(L.stitch, Math.max(1.2, g / 55)))] : null, hang ? draw(BAR, g, g, line(L.ink, Math.max(1.5, g / 45))) : null,
      draw(lv === 0 ? SHAPES.tee : lv === 4 ? SHAPES.coat : SHAPES.long, g, g, { fill: L.cloth }), draw(lv === 0 ? SHAPES.tee : lv === 4 ? SHAPES.coat : SHAPES.long, g, g, { ...line(L.stitch, Math.max(1.5, g / 40)), lineJoin: "round" }), draw(SEAMS[lv], g, g, line(alpha(L.stitch, "B3"), Math.max(1.2, g / 55))));
    const scene = (z, o = {}) => { const g = z * 0.7, haze = !now || now.aqi == null ? 0 : now.aqi <= 50 ? 0 : now.aqi <= 100 ? 0.16 : now.aqi <= 150 ? 0.26 : now.aqi <= 200 ? 0.36 : 0.46, orb = z * 0.3;
      return ZStack({ width: z, height: z, label: !w ? "Empty hanger" : lvl === 0 ? "T-shirt on a hanger" : lvl === 1 ? "Long sleeve on a hanger" : lvl === 2 ? "Sweater on a hanger" : lvl === 3 ? "Jacket on a hanger" : "Warm coat on a hanger", ...o },
        ZStack({ width: z, height: z, align: "topTrailing" }, now && !now.day ? draw(MOON, orb, orb, { fill: L.sun }) : Circle({ fill: L.sun, width: orb, height: orb })),
        VStack({ spacing: 0 }, draw(HOOK, g, g * 0.22, line(L.ink, Math.max(1.5, g / 45))), w ? garment(lvl, g, true) : draw(BAR, g, g, line(L.ink, Math.max(1.5, g / 45)))),
        now && wet(now.c) ? draw(RAIN, z, z, line(alpha(L.ink, "A6"), Math.max(1.4, z / 70))) : null,
        haze ? ZStack({ width: z, height: z, align: "bottom", opacity: haze }, VStack({ spacing: z * 0.07, padding: { bottom: z * 0.06 } }, [0.95, 0.7, 0.85].map((k, i) => Capsule({ fill: "#9DFFC0", width: z * k, height: z * 0.075, offset: { x: (i - 1) * z * 0.06 } })))) : null); };
    const chip = (font, h) => t(air ? "AQI " + now.aqi : "AQI –", font, "bold", { color: air ? air.ink : L.ground, background: air ? air.fill : alpha(L.ink, "B3"), cornerRadius: 8, height: h, padding: { horizontal: 8 }, fixedSize: true });
    const again = round("arrow-clockwise", "Refresh", "refresh", {}, { frameAlign: "topTrailing" });
    const base = { ...root, design: "rounded", spacing: 0, align: "leading" };
    const msg = s.miss ? "City not found" : s.err ? "Location is off" : ctx.loadError ? "No forecast yet" : "Finding you";
    if (!w) return f === "small" ? VStack({ ...base, spacing: 8 }, scene(72), t(msg, 15, "semibold", LEFT), s.miss ? second(s.miss, 13, { minScale: 0.8, ...LEFT }) : null)
      : HStack({ ...base, spacing: 16, align: "center" }, scene(Math.min(122, H - 40)), VStack({ align: "leading", spacing: 6, ...LEFT }, t(msg, 20, "bold", LEFT), second(s.miss ? s.miss + ": add a state or country" : "Air & what to wear", 15, { lineLimit: 2, ...LEFT })));
    // The air: the chip, its word, and its place on the scale of the 6 bands.
    const scale = wd => { const k = air ? AIR.indexOf(air) : 0, lo = k ? AIR[k - 1].to : 0, part = air ? Math.min(1, (now.aqi - lo) / (Math.min(AIR[k].to, 500) - lo)) : 0, seg = (wd - 10) / 6;
      return ZStack({ align: "leading", width: wd, height: 18 }, HStack({ spacing: 2 }, AIR.map(a => Capsule({ fill: a.fill, width: seg - 2 + 2 / 6, height: 6 }))),
        air ? ZStack({ width: 18, height: 18, offset: { x: Math.min(wd - 18, Math.max(0, (k + part) * seg - 9)) }, label: "Air on the scale" }, Circle({ fill: L.ground, width: 18, height: 18 }), Circle({ fill: L.ink, width: 12, height: 12 })) : null); };
    const airRow = (wd, btn) => VStack({ align: "leading", spacing: 8, width: wd }, HStack({ spacing: 10 }, chip(15, 32), VStack({ align: "leading", spacing: 6, ...LEFT }, t(air ? air.word : "No air data", 15, "semibold", LEFT), second(air ? air.tip : "Check again later", 15, LEFT)), btn ? again : null), scale(wd));
    // The day: now and the next 3 of morning, noon, evening and late, each a tiny garment.
    const slots = () => { const out = [{ k: idx, label: "Now" }]; for (let k = idx + 1; k < w.f.length && out.length < 4; k++) { const x = at(k), hr = +formatOf("en-GB", { hour: "2-digit", hourCycle: "h23", timeZone: w.zone ?? ctx.timeZone }).format(new Date(x.t));
      if ([8, 13, 18, 22].includes(hr) && k - out[out.length - 1].k >= 2 && x.f != null) out.push({ k, label: hour(x.t) }); } return out; };
    const strip = wd => HStack({ spacing: 0, width: wd }, slots().map(({ k, label }) => { const x = at(k), ex = extras(x);
      return VStack({ spacing: 4, maxWidth: "infinity" }, second(label, 13, { fixedSize: true }), garment(levelOf(x.f), 32, false), t(deg(x.f), 15, "semibold", { contentTransition: "numericText" }),
        HStack({ spacing: 2, height: 20 }, ex.length ? ex.map(([ic, wd2]) => Icon(ic, { font: 17, style: "fill", color: L.ink, label: wd2 })) : Icon("check", { font: 17, color: alpha(L.ink, "80"), label: "Nothing extra" }))); }));
    // The air, the next 12 hours: 1 bar each, in its band's colour; the cleanest hour named.
    const next12 = Array.from({ length: 12 }, (_, k) => at(Math.min(w.f.length - 1, idx + k))).filter(x => x.aqi != null);
    const airBars = (wd, hBars, pad = 0) => { if (!next12.length) return VStack({ spacing: 6, width: wd }, t("Air, next 12 hours", 17, "semibold", LEFT), second("No air forecast", 15, LEFT));
      const best = next12.reduce((a, b) => (b.aqi < a.aqi ? b : a)), top = Math.max(150, ...next12.map(x => x.aqi)), cw = (wd - 11 * 6) / 12;
      return VStack({ align: "leading", spacing: 10, width: wd }, t("Cleanest air " + (best === next12[0] ? "now" : "at " + hour(best.t)) + " · AQI " + best.aqi, 17, "semibold", { minScale: 0.8, padding: { trailing: pad }, ...LEFT }),
        HStack({ spacing: 6, align: "bottom", height: hBars }, next12.map(x => VStack({ spacing: 0, width: cw, height: hBars }, Spacer({ minLength: 0 }), Capsule({ fill: airOf(x.aqi).fill, width: cw, height: Math.max(cw, hBars * x.aqi / top), opacity: x === best ? 1 : 0.8 })))),
        HStack({ spacing: 0, width: wd }, [0, 3, 6, 9].map(k => next12[k] ? second(k ? hour(next12[k].t) : "Now", 13, { width: wd / 4, frameAlign: "leading" }) : null))); };
    const place = s.place || "Here";
    if (f === "small") return VStack({ ...base, spacing: 6 }, HStack({ align: "top", spacing: 4, ...LEFT }, VStack({ align: "leading", spacing: 0, ...LEFT }, second("Feels like", 13), t(deg(now.f), 34, "bold", { color: NEON, contentTransition: "numericText" })), scene(56)),
      t(NAMES[lvl], 15, "semibold", LEFT), HStack({ spacing: 6, ...LEFT }, chip(13, 22), ...take.filter(x => x !== "mask").slice(0, 2).map(x => Icon(x, { font: 17, style: "fill", color: L.ink, label: x }))));
    if (f === "medium") return ZStack({ ...base, align: "topTrailing" }, HStack({ spacing: 12, align: "center", ...FULL }, scene(104),
      VStack({ align: "leading", spacing: 6, ...LEFT }, t(NAMES[lvl], 28, "bold", { color: NEON, minScale: 0.75, padding: { trailing: 36 }, contentTransition: "interpolate", ...LEFT }), second("Feels like " + deg(now.f), 15, LEFT),
        HStack({ spacing: 6, padding: { top: 4 } }, chip(13, 22), t(air ? air.word : "", 13, "semibold")), second(takeWords, 13, { minScale: 0.85, ...LEFT }))), again);
    const col = wide ? (W - 40 - 32) / 2 : W - 40, z = 120;
    const hero = HStack({ spacing: 12, align: "center", width: col }, VStack({ align: "leading", spacing: 2, ...LEFT }, second("Feels like", 15), t(deg(now.f), 48, "bold", { color: NEON, contentTransition: "numericText" }),
      t(NAMES[lvl], 20, "bold", { padding: { top: 2 }, ...LEFT }), second(place, 15, { minScale: 0.87, padding: { top: 4 }, ...LEFT })), scene(z));
    const left = VStack({ spacing: 10, align: "leading", width: col }, hero, airRow(col, !wide), strip(col));
    if (wide) return HStack({ ...base, spacing: 32, align: "top" }, left, ZStack({ align: "topTrailing", width: col }, airBars(col, H - 40 - 64, 36), again));
    return VStack({ ...base, spacing: 16 }, left, xl ? airBars(col, H - 40 - 312 - 16 - 66) : null);
  },
  lockScreen: {
    circular: ctx => { const w = ctx.state.w, aq = ctx.state.aq; if (!w || !aq) return VStack({ spacing: 0 }, Icon("t-shirt", { font: 17, label: "Air" }), Text("–", { font: 15 }));
      const v = aq.v[Math.max(0, Math.min(aq.v.length - 1, Math.floor((ctx.now / 1000 - aq.t0) / 3600)))] ?? 0;
      return Gauge({ value: Math.min(v, 300), min: 0, max: 300, valueLabel: String(v), label: "AQI", style: "circularCapacity" }); },
    rectangular: ctx => { const w = ctx.state.w, aq = ctx.state.aq, top = { align: "leading", spacing: 0, maxWidth: "infinity", frameAlign: "leading" };
      if (!w) return VStack(top, Text("What to wear", { font: 15, weight: "semibold", lineLimit: 1 }), Text("Finding you", { font: 15, lineLimit: 1 }));
      const k = Math.max(0, Math.min(w.f.length - 1, Math.floor((ctx.now / 1000 - w.t0) / 3600))), fe = w.f[k] ?? 15, v = aq ? aq.v[Math.round((w.t0 + k * 3600 - aq.t0) / 3600)] : null, a = airOf(v);
      const temp = Math.round(ctx.units.temperature === "fahrenheit" ? fe * 9 / 5 + 32 : fe) + "°";
      return VStack(top, Text(NAMES[levelOf(fe)] + " · " + temp, { font: 15, weight: "semibold", lineLimit: 1, minScale: 0.6 }), Text(a ? "AQI " + v + " · " + a.word : "AQI –", { font: 15, lineLimit: 1, minScale: 0.6 }),
        Text(v > 100 ? "Take a mask" : (w.p[k] ?? 0) >= 40 ? "Take an umbrella" : "Nothing extra", { font: 15, lineLimit: 1, minScale: 0.6, color: "secondary" })); },
    inline: ctx => { const w = ctx.state.w, aq = ctx.state.aq; if (!w) return Text("What to wear");
      const k = Math.max(0, Math.min(w.f.length - 1, Math.floor((ctx.now / 1000 - w.t0) / 3600))), v = aq ? aq.v[Math.round((w.t0 + k * 3600 - aq.t0) / 3600)] : null;
      return Text(NAMES[levelOf(w.f[k] ?? 15)] + (v != null ? " · AQI " + v : "")); },
  },
};
