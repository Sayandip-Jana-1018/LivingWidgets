// Contest Radar: the next coding contests on Codeforces, LeetCode, AtCoder and CodeChef as a night departure board. The next one leads with a live countdown, the rest follow as rows that open their pages, and the larger sizes add the next contest on each platform and today's LeetCode daily problem.
const settingsOf = ctx => ctx.settings ?? Object.fromEntries(Object.entries(widget.settings).map(([key, s]) => [key, s.default]));
const FULL = { maxWidth: "infinity", maxHeight: "infinity" };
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
const daysUntil = (when, now, zone) => dayOf(when, zone) - dayOf(now, zone);

// THE BOARD: night blue, amber digits, a coloured tag for each platform.
const NAVY = "#070408", WELL = "#1C0A17", FLAP = "#2E0921", FLAP_TOP = "#3A0C2A", SEAM = "#070408", AMBER = "#FF3D9E", LIVE = "#FF5A5F", GRAY = "#FFE3F0B8", LEFT = { maxWidth: "infinity", frameAlign: "leading" };
const { t, second, chip, round, root } = system({ ground: NAVY, well: WELL, ink: "#FFFFFF", gray: GRAY, accent: AMBER, muted: "#FFE3F08C" });
const PL = { CF: { name: "Codeforces", code: "CF", fill: "#8B4DFF", ink: "#FFFFFF" }, LC: { name: "LeetCode", code: "LC", fill: "#FFA116", ink: "#1F1300" }, AC: { name: "AtCoder", code: "AC", fill: "#FFF0F5", ink: "#3A0624" }, CC: { name: "CodeChef", code: "CC", fill: "#FF7A5C", ink: "#2A0606" } };
const ORDER = ["CF", "LC", "AC", "CC"], SOURCES = ["All platforms", "Codeforces", "LeetCode", "AtCoder", "CodeChef"];
const DIFF = { Easy: "#5CF2A8", Medium: "#FFC93C", Hard: "#FF3D9E" }, DOT = { CF: "#A77BFF", LC: "#FFA116", AC: "#FFF0F5", CC: "#FF8A6E" };
const CF_URL = "https://codeforces.com/api/contest.list?gym=false";
const LC_URL = "https://leetcode.com/graphql?query=" + encodeURIComponent("{topTwoContests{title titleSlug startTime duration} activeDailyCodingChallengeQuestion{date link question{questionFrontendId title difficulty}}}");
const AC_URL = "https://atcoder.jp/contests/?lang=en";
const CC_URL = "https://www.codechef.com/api/list/contests/all?sort_by=START&sorting_order=asc&offset=0&mode=all";

// Names short enough for a row: "Div 3 · #1131", "Edu Round 196", "Weekly 534", "ABC 490", "Starters 271".
const unent = s => String(s).replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#0?39;|&#x27;/g, "'").trim();
const short = c => {
  if (c.p === "AC") { const m = /^(abc|arc|agc|ahc)(\d+)$/.exec(c.id); return m ? m[1].toUpperCase() + " " + m[2] : c.name; }
  if (c.p === "LC") return c.name.replace(" Contest", "");
  if (c.p === "CF") { const n = c.name, num = (/Round (\d+)/.exec(n) || [])[1], div = /Div\. ?1 \+ Div\. ?2/.test(n) ? "1+2" : (/Div\. ?(\d)/.exec(n) || [])[1];
    if (/^Educational/.test(n)) return "Edu Round " + (num || ""); if (/^Codeforces Round/.test(n) && div) return "Div " + div + (num ? " · #" + num : " Round");
    return n.replace(/Codeforces /g, "").replace(/: Episode/, "").replace(/\s*\(.*\)$/, ""); }
  return c.name;
};
const full = c => { if (c.p === "AC") return (/[(（](AtCoder [^)）]+)[)）]/.exec(c.name) || [])[1] || c.name;
  if (c.p !== "CF") return c.name; const n = c.name, num = (/Round (\d+)/.exec(n) || [])[1], div = /Div\. ?1 \+ Div\. ?2/.test(n) ? "1 + 2" : (/Div\. ?(\d)/.exec(n) || [])[1];
  if (/^Educational/.test(n)) return "Edu Round " + (num || "") + (div ? " · Div " + div : ""); if (/^Codeforces Round/.test(n)) return (num ? "Round " + num : "Codeforces Round") + (div ? " · Div " + div : "");
  return n.replace(/\s*\(.*\)$/, ""); };

// AtCoder has no API: its contest page, read row by row. Only rows with a time to come are kept.
const atcoder = (html, now) => {
  const a = html.indexOf("contest-table-upcoming"), b = a >= 0 ? html.indexOf("contest-table-recent", a) : -1, part = a >= 0 ? html.slice(a, b > a ? b : undefined) : html, out = [];
  for (const row of part.split(/<tr[\s>]/).slice(1)) {
    const at = /(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2}):\d{2}\+0900/.exec(row), link = /href=["']\/contests\/([A-Za-z0-9_-]+)["'][^>]*>([^<]+)<\/a>/.exec(row), len = /<td[^>]*>\s*(\d{1,3}):(\d{2})\s*<\/td>/.exec(row);
    if (!at || !link) continue;
    const start = Date.UTC(+at[1], +at[2] - 1, +at[3], +at[4] - 9, +at[5]), dur = len ? (+len[1] * 60 + +len[2]) * 60000 : 6000000;
    if (start + dur > now && dur <= DAY) out.push({ p: "AC", id: link[1], name: unent(link[2]), start, end: start + dur, url: "https://atcoder.jp/contests/" + link[1] });
  }
  return out;
};

const upcoming = ctx => { const src = settingsOf(ctx).source, only = ORDER.find(p => PL[p].name === src), by = ctx.state.by || {};
  return (only ? [only] : ORDER).flatMap(p => by[p] || []).filter(c => c.end > ctx.now).sort((a, b) => a.start - b.start || a.p.localeCompare(b.p)).slice(0, 16); };
const phase = (c, now) => (now >= c.start ? "live" : c.start - now <= 3600000 ? "boarding" : c.start - now < DAY ? "soon" : "far");
const LABEL = { live: "Live · ends in", boarding: "Boarding in", soon: "Starts in", far: "Starts in" };
const away = (ms) => { const d = Math.floor(ms / DAY), h = Math.floor((ms % DAY) / 3600000); return d + "d " + h + "h"; };

widget = {
  layout: 2,
  settings: { source: { title: "Source", type: "list", choices: SOURCES, default: "All platforms" } },
  initialState: { by: {}, daily: null, at: 0 },
  refreshMinutes: 180,
  async load(ctx) {
    const get = async (url, name, text) => { const r = await fetch(url); if (!r.ok) throw new Error("HTTP " + r.status + " for " + name + ": " + (await r.text()).slice(0, 200)); return text ? r.text() : r.json(); };
    const [cf, lc, ac, cc] = await Promise.allSettled([get(CF_URL, "Codeforces contests"), get(LC_URL, "LeetCode contests"), get(AC_URL, "AtCoder contests", true), get(CC_URL, "CodeChef contests")]);
    const now = ctx.now, soon = now + 45 * DAY, by = { ...(ctx.state.by || {}) }, keep = list => list.filter(c => c.end > now && c.start < soon && c.end - c.start <= DAY).sort((a, b) => a.start - b.start).slice(0, 10);
    let ok = 0;   // a platform that fails keeps its last list; only when all 4 fail does the load fail
    if (cf.status === "fulfilled" && cf.value?.status === "OK") { ok++; by.CF = keep((cf.value.result || []).filter(c => (c.phase === "BEFORE" || c.phase === "CODING") && c.startTimeSeconds).map(c => ({ p: "CF", id: String(c.id), name: unent(c.name), start: c.startTimeSeconds * 1000, end: (c.startTimeSeconds + c.durationSeconds) * 1000, url: "https://codeforces.com/contests/" + c.id }))); }
    if (lc.status === "fulfilled" && lc.value?.data) { ok++; const d = lc.value.data, q = d.activeDailyCodingChallengeQuestion;
      by.LC = keep((d.topTwoContests || []).map(c => ({ p: "LC", id: c.titleSlug, name: c.title, start: c.startTime * 1000, end: (c.startTime + c.duration) * 1000, url: "https://leetcode.com/contest/" + c.titleSlug })));
      if (q?.question) ctx.state.daily = { date: q.date, n: q.question.questionFrontendId, title: q.question.title, diff: q.question.difficulty, url: "https://leetcode.com" + q.link }; }
    if (ac.status === "fulfilled" && typeof ac.value === "string") { ok++; by.AC = keep(atcoder(ac.value, now)); }
    if (cc.status === "fulfilled" && cc.value?.status === "success") { ok++; by.CC = keep([...(cc.value.present_contests || []), ...(cc.value.future_contests || [])].map(c => { const start = Date.parse(c.contest_start_date_iso);
      return { p: "CC", id: c.contest_code, name: c.contest_name, start, end: Date.parse(c.contest_end_date_iso) || start + (+c.contest_duration || 120) * 60000, url: "https://www.codechef.com/" + c.contest_code }; }).filter(c => c.start > 0)); }
    if (!ok) throw [cf, lc, ac, cc].find(r => r.status === "rejected")?.reason ?? new Error("No contest list could be read");
    ctx.state.by = by; ctx.state.at = now;
  },
  actions: { async refresh(ctx) { await widget.load(ctx); } },
  leftOut: { small: ["refresh"] },
  timeline(ctx) {   // the hour flap of the next countdown turns as each hour runs out; boarding, start and end get their own picture
    const now = ctx.now, at = new Set(), list = upcoming(ctx);
    for (const [i, c] of list.slice(0, 4).entries()) {
      if (i === 0) for (let x = c.start - Math.ceil((c.start - now) / 3600000) * 3600000 + 3600000, n = 0; n < 12 && x < c.start; x += 3600000, n++) if (x > now) at.add(x + 1000);
      for (const x of [c.start - 3600000, c.start, c.end]) if (x > now && x < now + 12 * 3600000) at.add(x + 1000);
    }
    return [...at].sort((a, b) => a - b).slice(0, 24).map(a => ({ at: a, state: {} }));
  },
  relevantNow(ctx) { const c = upcoming(ctx)[0]; return !!c && ctx.now >= c.start - 3600000 && ctx.now < c.end; },
  extraWide: ctx => widget.render(ctx),
  render(ctx) {
    const W = ctx.width, H = ctx.height, f = ctx.family, now = ctx.now, zone = ctx.timeZone, xl = f === "extraLarge", wide = f === "extraWide";
    const list = upcoming(ctx), next = list[0], rest = list.slice(1), src = settingsOf(ctx).source, h12 = ctx.units?.hours !== 24, daily = ctx.state.daily;
    const clock = ms => formatOf(ctx.locale, { hour: "numeric", minute: "2-digit", hour12: h12, timeZone: zone }).format(new Date(ms)).replace(/\s/g, " ");
    const when = (ms, hero) => { const n = daysUntil(ms, now, zone); if (hero && n <= 1 && ms - now < DAY) return clock(ms); if (n === 0) return "Today " + clock(ms);
      return formatOf(ctx.locale, n < 7 ? { weekday: "short", timeZone: zone } : { month: "short", day: "numeric", timeZone: zone }).format(new Date(ms)) + " " + clock(ms); };
    const status = c => { const ph = phase(c, now); return ph === "live" ? ["Live", LIVE] : ph === "boarding" ? ["Boarding", AMBER] : ph === "soon" ? [daysUntil(c.start, now, zone) === 0 ? "Today" : "Tomorrow", AMBER] : ["Upcoming", GRAY]; };
    const tag = (p, s = 32, font = 15) => Text(PL[p].code, { font, weight: "bold", color: PL[p].ink, width: s, height: s, background: PL[p].fill, cornerRadius: s / 3.5, textAlign: "center", lineLimit: 1 });
    // THE SPLIT FLAP: amber digits on dark tiles with the seam across the middle, as on a station board.
    const flapBox = (kid, h, w) => ZStack({ height: h, ...(w ? { width: w } : { maxWidth: "infinity" }), cornerRadius: 8 },
      VStack({ spacing: 0 }, Rectangle({ fill: FLAP_TOP }), Rectangle({ fill: SEAM, height: 1.5 }), Rectangle({ fill: FLAP })), kid);
    const flap = (s, font, h) => flapBox(Text(s, { font, weight: "bold", color: AMBER, lineLimit: 1, contentTransition: "numericText", accentable: true }), h, Math.round(s.length * 0.62 * font + font * 0.45));
    const count = (c, font, h, w) => { const ph = phase(c, now), ms = c.start - now;
      if (ph === "far") return HStack({ spacing: 6 }, flap(Math.floor(ms / DAY) + "d", font, h), flap(String(Math.floor((ms % DAY) / 3600000)).padStart(2, "0") + "h", font, h));
      return flapBox(Text({ date: ph === "live" ? c.end : c.start, style: "timer" }, { font, weight: "bold", color: AMBER, lineLimit: 1, minScale: 0.7, textAlign: "center", accentable: true, padding: { horizontal: 6 } }), h, w); };
    const none = (o, small) => VStack({ align: "leading", spacing: 6, padding: 12, background: WELL, cornerRadius: "concentric", ...o }, Icon("trophy", { font: small ? 20 : 28, style: "duotone", color: "#FFFFFF", fill: AMBER, label: "No contest" }),
      t(ctx.state.at ? "No contests ahead" : "Loading contests", 15, "semibold", { lineLimit: 2, ...LEFT }), second(src, 15, LEFT));
    // The gate sign: the contest that leads the board, its countdown on flaps.
    const hero = c => { const [word, tone] = status(c);
      return Link(c.url, VStack({ align: "leading", spacing: 0, background: WELL, cornerRadius: "concentric", maxWidth: "infinity", id: "lead" + c.p + c.id, transition: "push:top" },
        HStack({ spacing: 10, padding: { top: 12, horizontal: 12 } }, tag(c.p, 28), t(full(c), 17, "semibold", { minScale: 0.75, ...LEFT })),
        HStack({ spacing: 0, height: 18, maxWidth: "infinity" }, Circle({ fill: NAVY, width: 14, height: 14, offset: { x: -7 } }),
          Path({ d: [["M", 0, 0.5], ["L", 1, 0.5]], stroke: "#FFFFFF40", lineWidth: 1.5, dash: [4, 4], height: 2, maxWidth: "infinity" }), Circle({ fill: NAVY, width: 14, height: 14, offset: { x: 7 } })),
        HStack({ spacing: 12, padding: { bottom: 12, horizontal: 12 } }, count(c, 28, 48, 136), VStack({ align: "leading", spacing: 8, ...LEFT }, t(word, 15, "bold", { color: tone, ...LEFT }),
          second(phase(c, now) === "live" ? "ends " + clock(c.end) : when(c.start, true), 15, LEFT))))); };
    const row = (c, h) => { const live = phase(c, now) === "live";
      return Link(c.url, HStack({ spacing: 10, height: h, maxWidth: "infinity", id: c.p + c.id, transition: "push:bottom" }, tag(c.p, 26),
        t(short(c), 15, "semibold", LEFT), t(live ? "Live" : when(c.start), 15, "semibold", { color: live ? LIVE : AMBER, monospacedDigit: true }))); };
    const row2 = (c, h) => { const ph = phase(c, now), ms = c.start - now;
      return Link(c.url, HStack({ spacing: 10, height: h, maxWidth: "infinity", id: c.p + c.id, transition: "push:bottom" }, tag(c.p, 28, 13),
        VStack({ align: "leading", spacing: 4, ...LEFT }, t(short(c), 13, "semibold", LEFT), second(ph === "live" ? "Live · ends " + clock(c.end) : when(c.start), 13, LEFT)),
        flapBox(ph === "far" ? Text(Math.floor(ms / DAY) + "d " + String(Math.floor((ms % DAY) / 3600000)).padStart(2, "0") + "h", { font: 13, weight: "bold", color: AMBER, lineLimit: 1 })
          : Text({ date: ph === "live" ? c.end : c.start, style: "timer" }, { font: 13, weight: "bold", color: ph === "live" ? LIVE : AMBER, lineLimit: 1, textAlign: "center" }), 30, 74))); };
    const board = (title, font, rows) => rows.length ? ZStack({ align: "topTrailing", ...FULL }, List({ id: "contests", spacing: 0 }, Header({ height: 32, padding: { trailing: 36 } }, t(title, font, "semibold", { minScale: 0.8, ...LEFT })), rows),
      round("arrow-clockwise", "Refresh", "refresh", null, { frameAlign: "trailing" })) : VStack({ spacing: 6, ...FULL }, Icon("calendar-blank", { font: 20, color: GRAY, label: "Nothing after it" }), second("Nothing after it yet", 15));
    const pitch = (room, min) => room / Math.max(1, Math.floor(room / min));
    // The week ahead: 7 days, a dot in the platform's colour for each contest on that day.
    const week = (o = {}, big) => { const d0 = dayOf(now, zone);
      return HStack({ spacing: 4, maxWidth: "infinity", ...o }, Array.from({ length: 7 }, (_, i) => { const dd = d0 + i, cs = list.filter(c => dayOf(c.start, zone) === dd), on = i === 0;
        const marks = !cs.length ? Circle({ fill: "#FFFFFF2E", width: 8, height: 8, label: "No contest" }) : big ? VStack({ spacing: 4 }, cs.slice(0, 3).map(c => Text(PL[c.p].code, { font: 13, weight: "bold", color: PL[c.p].ink, width: 30, height: 22, background: PL[c.p].fill, cornerRadius: 6, textAlign: "center", lineLimit: 1 })))
          : HStack({ spacing: 3, height: 8 }, cs.slice(0, 3).map(c => Circle({ fill: DOT[c.p], width: 8, height: 8, label: PL[c.p].name + " contest" })));
        return VStack({ spacing: 8, maxWidth: "infinity", maxHeight: "infinity", frameAlign: big ? "top" : "center" },
          t(formatOf(ctx.locale, { weekday: "short", timeZone: "UTC" }).format(new Date(dd * DAY)), 13, on ? "bold" : "regular", { color: on ? AMBER : GRAY }), marks); })); };
    // Today's LeetCode daily problem, with its difficulty.
    const dailyBox = h => daily ? Link(daily.url, HStack({ spacing: 12, height: h, padding: { horizontal: 12 }, background: WELL, cornerRadius: 14, maxWidth: "infinity" }, tag("LC", 32),
      VStack({ align: "leading", spacing: 8, ...LEFT }, HStack({ spacing: 6 }, second("Daily problem", 15), t(daily.diff, 15, "bold", { color: DIFF[daily.diff] || AMBER })), t(daily.n + ". " + daily.title, 15, "semibold", { lineLimit: 2, ...LEFT })))) :
      HStack({ spacing: 12, height: h, padding: { horizontal: 12 }, background: WELL, cornerRadius: 14, maxWidth: "infinity" }, tag("LC", 32), second("The daily problem comes with the contests", 15, { lineLimit: 2, ...LEFT }));
    const base = { ...root, design: "rounded", spacing: 0, align: "leading" };
    if (f === "small") return VStack(base, next ? List({ id: "contests", spacing: 0 }, Header({ height: 32 }, t("Next", 15, "semibold", LEFT)),
      list.map(c => { const [word, tone] = status(c); return VStack({ align: "leading", spacing: 4, height: H - 72, maxWidth: "infinity", frameAlign: "topLeading", id: "s" + c.p + c.id, transition: "push:top" },
        HStack({ spacing: 8 }, tag(c.p, 26), t(word, 15, "bold", { color: tone, minScale: 0.8, ...LEFT })), count(c, 20, 36), t(short(c), 15, "semibold", { minScale: 0.8, ...LEFT })); })) : none({ ...FULL }, true));
    if (f === "medium") return VStack(base, next ? board("Next contests", 15, list.map(c => row2(c, (H - 72) / 2))) : none({ ...FULL }, true));
    const top = 118, gap = 12, WEEK = 52, DAILY = 76;
    if (wide) { const half = (W - 40 - 32) / 2;
      return HStack({ ...base, spacing: 32, align: "top" }, VStack({ spacing: gap, width: half, maxHeight: "infinity", align: "leading" }, next ? hero(next) : none({ maxWidth: "infinity", height: top }), week({ padding: { top: 4 } }, true), dailyBox(DAILY)),
        VStack({ width: half, maxHeight: "infinity" }, board("Then", 17, rest.map(c => row(c, pitch(H - 72, 44)))))); }
    const room = H - 40 - top - gap - 32 - (xl ? WEEK + DAILY + 2 * gap : 0);
    return VStack({ ...base, spacing: gap }, next ? hero(next) : none({ maxWidth: "infinity", height: top }), xl ? week({ height: WEEK }) : null, xl ? dailyBox(DAILY) : null, board("Then", 17, rest.map(c => row(c, pitch(room, 38)))));
  },
  lockScreen: {
    circular: ctx => { const c = upcoming(ctx)[0], now = ctx.now; if (!c) return VStack({ spacing: 0 }, Icon("trophy", { font: 17, label: "No contest" }), Text("None", { font: 13, lineLimit: 1 }));
      const ph = phase(c, now); return VStack({ spacing: 0 }, Icon("trophy", { font: 15, label: ph === "live" ? "Contest live" : "Next contest" }),
        ph === "far" ? Text(Math.floor((c.start - now) / DAY) + "d", { font: 17, weight: "semibold", lineLimit: 1, minScale: 0.6 }) : Text({ date: ph === "live" ? c.end : c.start, style: "timer" }, { font: 13, weight: "semibold", lineLimit: 1, minScale: 0.6, monospacedDigit: true })); },
    rectangular: ctx => { const c = upcoming(ctx)[0], now = ctx.now, h12 = ctx.units?.hours !== 24;
      if (!c) return VStack({ align: "leading", spacing: 0, maxWidth: "infinity", frameAlign: "leading" }, Text("Contests", { font: 15, weight: "semibold" }), Text("None ahead", { font: 15, lineLimit: 1 }));
      const ph = phase(c, now), when = formatOf(ctx.locale, { weekday: "short", hour: "numeric", minute: "2-digit", hour12: h12, timeZone: ctx.timeZone }).format(new Date(c.start)).replace(/\s/g, " ");
      return VStack({ align: "leading", spacing: 0, maxWidth: "infinity", frameAlign: "leading" }, Text(ph === "live" ? "Contest live" : "Next contest", { font: 15, weight: "semibold", lineLimit: 1 }),
        Text(PL[c.p].code + " · " + short(c), { font: 15, lineLimit: 1, minScale: 0.6 }),
        ph === "far" ? Text(when + " · in " + away(c.start - now), { font: 15, lineLimit: 1, minScale: 0.6, color: "secondary" }) : HStack({ spacing: 4 }, Text(ph === "live" ? "Ends in" : "Starts in", { font: 15, color: "secondary" }), Text({ date: ph === "live" ? c.end : c.start, style: "timer" }, { font: 15, color: "secondary", monospacedDigit: true, fixedSize: true }))); },
    inline: ctx => { const c = upcoming(ctx)[0], now = ctx.now; if (!c) return Text("No contests ahead");
      const ph = phase(c, now), at = formatOf(ctx.locale, { weekday: "short", hour: "numeric", minute: "2-digit", hour12: ctx.units?.hours !== 24, timeZone: ctx.timeZone }).format(new Date(c.start)).replace(/\s/g, " ");
      return Text(short(c) + (ph === "live" ? " · live now" : ph === "far" ? " in " + away(c.start - now) : " · " + at)); },
  },
};
