// Solve Poster: LeetCode as a Bauhaus poster on deep yellow. A blue circle, a red square and a black triangle are sized by Easy, Medium and Hard solved,
// a heavy black total leads, the submission graph is a field of dots, and a black strip holds today's daily problem.
const FULL = { maxWidth: "infinity", maxHeight: "infinity" };
const system = ({ ground = { light: "#FFFFFF", dark: "#1F1F1F" }, well = { light: "#F4F4F4", dark: "#2C2C2C" }, ink = { light: "#1A1A1A", dark: "#EFEFEF" }, gray = { light: "#1A1A1AB3", dark: "#EFEFEFB3" }, accent = ink, muted = { light: "#1A1A1A9E", dark: "#EFEFEF8C" } } = {}) => {
  const t = (s, font, weight, o = {}) => Text(String(s), { font, weight, color: ink, lineLimit: 1, ...o });
  return { ground, well, ink, gray, accent, muted, t, second: (s, font = 15, o = {}) => t(s, font, "regular", { color: gray, ...o }),
    round: (icon, label, action, args, o) => Button({ action, args, hidden: o?.hidden }, Icon(icon, { label, font: 17, color: gray, width: 32, height: 32, ...o, hidden: undefined })),
    root: { containerBackground: { linear: [ground, ground] }, tint: accent, color: ink, lineGap: 3, padding: 4, ...FULL } }; };
const DAY = 86400000;
const FORMATS = new Map(), formatOf = (locale, options) => { const key = locale + JSON.stringify(options); if (!FORMATS.has(key)) FORMATS.set(key, new Intl.DateTimeFormat(locale, options)); return FORMATS.get(key); };
const partsOf = day => { const d = new Date(day * DAY); return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, n: d.getUTCDate(), weekday: d.getUTCDay() }; };
const sayDay = (day, locale, options = { weekday: "short", month: "short", day: "numeric" }) => formatOf(locale, { ...options, timeZone: "UTC" }).format(new Date(day * DAY));
const count = (n, one, many = one + "s") => n + " " + (+n === 1 ? one : many);
const streak = (markOf, today) => { if (markOf(today) === false) return 0; let n = 0; for (let day = markOf(today) ? today : today - 1; markOf(day) && n < 3660; day--) n++; return n; };
const settingsOf = ctx => ctx.settings ?? Object.fromEntries(Object.entries(widget.settings).map(([key, s]) => [key, s.default]));

// Bauhaus on deep yellow; in dark mode the poster is warm black and the shapes keep their colors.
const P2 = (light, dark) => ({ light, dark });
const GROUND = P2("#F2B705", "#17140E"), INK = P2("#141414", "#F6EEDC"), GRAY = P2("#141414BD", "#F6EEDCBD"), BLUE = P2("#1F4FBF", "#4B7BF0"), RED = P2("#D7263D", "#E5484D"), TRI = P2("#141414", "#F2B705");
const ON_TRI = P2("#F6EEDC", "#141414"), STRIP = P2("#141414", "#F2B705"), ON_STRIP = P2("#F6EEDC", "#141414"), CREAM = "#F6EEDC";
const S = system({ ground: GROUND, well: GROUND, ink: INK, gray: GRAY, accent: INK, muted: GRAY }), { t, second, round } = S;
const KINDS = [["Easy", BLUE, CREAM, "circle"], ["Medium", RED, CREAM, "square"], ["Hard", TRI, ON_TRI, "half"]];   // circle, square and half-disc, as on a Bauhaus print
const SHAPE = { Easy: 0, Medium: 1, Hard: 2 };
const STRENGTH = c => c <= 0 ? 0 : c === 1 ? 0.35 : c <= 3 ? 0.6 : c <= 6 ? 0.8 : 1;   // submissions in a day as the fill of its dot

// 1 Bauhaus shape, with words wholly inside it. The half-disc is d wide and d / 2 tall, its flat side down.
const shape = (kind, d, ...kids) => { const [, fill0, , form] = KINDS[kind], h = form === "half" ? d / 2 : d, fill = shape.fill ?? fill0;
  const body = form === "circle" ? Circle({ fill, width: d, height: d }) : form === "square" ? Rectangle({ fill, width: d, height: d }) : Path({ d: [["M", 0, 1], ["A", 0.5, 1, 0.5, 180, 360], ["Z"]], fill, width: d, height: h });
  return ZStack({ align: form === "half" ? "bottom" : "center", width: d, height: h }, body, VStack({ spacing: 0, padding: form === "half" ? { bottom: h * 0.12 } : 0 }, kids)); };
const mini = (kind, d = 14, fill) => { const half = KINDS[kind][3] === "half", w = half ? Math.round(d * 1.5) : d; shape.fill = fill; const node = ZStack({ width: w, height: d, align: half ? "bottom" : "center" }, shape(kind, w)); shape.fill = undefined; return node; };   // the half-disc is drawn wider, so that it weighs as much as the others

const view = ctx => {
  const s = ctx.state, today = Math.floor(ctx.now / DAY), cal = s.cal ?? {}, user = (settingsOf(ctx).name || "").trim(), has = !!user && !s.missing && s.solved != null;
  const countOf = day => cal[day] ?? 0;
  return { user, has, missing: s.missing, today, countOf, now: countOf(today), solved: s.solved ?? null, by: s.by ?? [0, 0, 0], bank: s.bank ?? [0, 0, 0], all: s.all ?? 0, active: s.active ?? 0,
    streak: has ? streak(d => countOf(d) > 0 ? true : d === today ? undefined : false, today) : 0, daily: s.daily };
};
const query = user => "{allQuestionsCount{difficulty count} activeDailyCodingChallengeQuestion{date link question{questionFrontendId title difficulty}}" +
  (user ? " matchedUser(username:" + JSON.stringify(user) + "){submitStatsGlobal{acSubmissionNum{difficulty count}} userCalendar{totalActiveDays submissionCalendar}}" : "") + "}";

widget = {
  layout: 2,
  settings: { name: { title: "Name", type: "text", default: "", reload: true } },   // the LeetCode username
  perSettings: ["cal", "solved", "by", "active", "missing", "at", "bank", "all", "daily"],
  initialState: { cal: {}, solved: null, by: [0, 0, 0], bank: [0, 0, 0], all: 0, active: 0, missing: null, daily: null, at: 0 }, refreshMinutes: 60,
  async load(ctx) {
    const user = (settingsOf(ctx).name || "").trim(), s = ctx.state;
    const r = await fetch("https://leetcode.com/graphql?query=" + encodeURIComponent(query(user)));
    if (!r.ok) throw new Error("HTTP " + r.status + " for leetcode: " + (await r.text()).slice(0, 200));
    const j = await r.json(), d = j.data ?? {}, q = d.activeDailyCodingChallengeQuestion, pick = (list, k) => +(list?.find(x => x.difficulty === k)?.count ?? 0);
    if (!d.allQuestionsCount && !q) throw new Error("No data in the LeetCode reply");
    s.bank = ["Easy", "Medium", "Hard"].map(k => pick(d.allQuestionsCount, k)); s.all = pick(d.allQuestionsCount, "All");
    s.daily = q ? { id: q.question?.questionFrontendId ?? "", title: q.question?.title ?? "", level: q.question?.difficulty ?? "Medium", link: q.link ?? "/problemset/" } : null;
    if (!user) { Object.assign(s, { cal: {}, solved: null, by: [0, 0, 0], active: 0, missing: null, at: ctx.now }); return; }
    const m = d.matchedUser;
    if (!m) { Object.assign(s, { cal: {}, solved: null, by: [0, 0, 0], active: 0, missing: user, at: ctx.now }); return; }
    const ac = m.submitStatsGlobal?.acSubmissionNum, raw = JSON.parse(m.userCalendar?.submissionCalendar || "{}"), cal = {}, from = Math.floor(ctx.now / DAY) - 370;
    for (const [ts, n] of Object.entries(raw)) { const day = Math.floor(+ts / 86400); if (day >= from) cal[day] = +n || 0; }   // LeetCode's days begin at midnight UTC
    Object.assign(s, { cal, solved: pick(ac, "All"), by: ["Easy", "Medium", "Hard"].map(k => pick(ac, k)), active: +(m.userCalendar?.totalActiveDays ?? 0), missing: null, at: ctx.now });
  },
  actions: { async refresh(ctx) { await widget.load(ctx); } },
  leftOut: { small: ["refresh"] },
  timeline(ctx) { const next = (Math.floor(ctx.now / DAY) + 1) * DAY; return [0, 1, 2].map(i => ({ at: next + i * DAY + 1000, state: {} })); },   // a new LeetCode day at midnight UTC
  extraWide: ctx => widget.render(ctx),
  render(ctx) {
    const v = view(ctx), f = ctx.family, W = ctx.width, LEFT = { maxWidth: "infinity", frameAlign: "leading" };
    const root = { ...S.root, padding: 0, fullBleed: true, spacing: 0, align: "leading" }, refresh = round("arrow-clockwise", "Refresh", "refresh", {}, { color: GRAY });
    const counts = v.has ? v.by : v.bank, total = v.has ? v.solved : v.all, big = Math.max(1, ...counts);
    const heroWords = v.has ? "problems solved" : v.missing ? "User not found" : "problems in all";
    const sub = v.has ? (v.streak ? v.streak + "-day streak" : "No streak today") : "Add your username";
    const hero = size => t(total ?? "-", size, "bold", { contentTransition: "numericText", accentable: true, minScale: 0.7 });
    // The submission graph: weeks as columns from Sunday, a dot a day.
    const field = (weeks, cell, back = 0, months = false) => { const end = v.today - partsOf(v.today).weekday + 6 - back * 7, start = end - weeks * 7 + 1, data = [], tags = []; let last = -99;
      for (let i = 0; i < weeks * 7; i++) { const d = start + i; data.push(d > v.today ? 0 : STRENGTH(v.countOf(d))); }
      for (let w = 0; w < weeks; w++) { const d = start + w * 7 + 6, x = w * cell; if (partsOf(d).n <= 7 && x - last >= 30 && x + 26 <= weeks * cell) { tags.push(t(sayDay(d, ctx.locale, { month: "short" }), 13, "regular", { color: GRAY, fixedSize: true, offset: { x } })); last = x; } }
      return VStack({ align: "leading", spacing: 4 }, months ? ZStack({ align: "topLeading", width: weeks * cell, height: 16, frameAlign: "topLeading" }, tags) : null,
        Dots({ data, rows: 7, gap: 0.28, shape: "circle", color: INK, today: v.today >= start && v.today <= end ? v.today - start : undefined, width: weeks * cell, height: 7 * cell,
          label: v.has ? weeks + " weeks of submissions, " + data.filter(x => x > 0).length + " active days" : "Submission graph, empty until you add your username" })); };
    // The poster: a circle, a square and a half-disc, each sized by its count, overlapping as on a Bauhaus print. Pure shapes: the numbers stand in the legend.
    const poster = (w, h) => { const top = Math.min(h * 0.7, w * 0.56), sz = i => Math.round(top * (0.45 + 0.55 * Math.sqrt(counts[i] / big))), [a, b, c] = [0, 1, 2].map(sz);
      return ZStack({ align: "topLeading", width: w, height: h, frameAlign: "topLeading", label: "Poster: " + KINDS.map((k, i) => counts[i] + " " + k[0]).join(", ") },
        ZStack({ width: a, height: a, offset: { x: 0, y: 0 } }, shape(0, a)), ZStack({ width: b, height: b, offset: { x: w - b, y: h * 0.08 } }, shape(1, b)),
        ZStack({ width: c, height: c / 2, offset: { x: (w - c) / 2, y: h - c / 2 } }, shape(2, c))); };
    const key = (i, font = 13) => VStack({ align: "leading", spacing: 4, ...LEFT }, HStack({ spacing: 6 }, mini(i, 12), second(KINDS[i][0], font)),
      t(v.has ? counts[i] + " / " + v.bank[i] : String(counts[i]), font, "semibold", { contentTransition: "numericText", minScale: 0.8 }));
    const keys = () => HStack({ align: "top", spacing: 12, maxWidth: "infinity", padding: { horizontal: 20 } }, [0, 1, 2].map(i => key(i)));
    const note = () => t(v.has ? sub + " · " + count(v.now, "submission") + " today" : sub, 13, "semibold", LEFT);
    // The strip: today's daily problem, its difficulty as a small shape, a link to it.
    const strip = () => { const q = v.daily, inner = HStack({ spacing: 10, minHeight: 44, maxWidth: "infinity", padding: { horizontal: 12, vertical: 8 }, background: STRIP },
        q ? mini(SHAPE[q.level] ?? 1, 14, q.level === "Hard" ? ON_STRIP : undefined) : null, t("Daily", 13, "semibold", { color: ON_STRIP, fixedSize: true }),
        t(q ? (q.id ? q.id + ". " : "") + q.title : "Daily problem loading", 13, "semibold", { color: ON_STRIP, lineLimit: 2, ...LEFT }), Icon("arrow-up-right", { font: 17, color: ON_STRIP, label: "Open the problem" }));
      return q ? Link("https://leetcode.com" + (q.link.startsWith("/") ? q.link : "/" + q.link), inner) : inner; };
    if (f === "small") return VStack({ ...root, padding: { top: 16, horizontal: 20, bottom: 20 } }, second("LeetCode", 15),
      HStack({ align: "center", spacing: 0, ...LEFT }, hero(34), Spacer({ minLength: 8 }), poster(50, 42)), second(heroWords, 13), Spacer({ minLength: 4 }), t(v.has ? sub : "Add username", 13, "semibold", LEFT));
    if (f === "medium") { const CW = 146, RW = W - 20 - 16 - CW - 12, cell = RW / 16;
      const legend = HStack({ spacing: 8 }, [0, 1, 2].map(i => HStack({ spacing: 3 }, mini(i, 10), t(counts[i], 13, "semibold", { contentTransition: "numericText", fixedSize: true }))));
      return HStack({ ...root, align: "top", spacing: 12, padding: { top: 16, leading: 20, trailing: 16, bottom: 16 } },
        VStack({ align: "leading", spacing: 0, width: CW, maxHeight: "infinity" }, second("LeetCode", 15), hero(34), second(v.has ? "solved" : "problems", 15), Spacer({ minLength: 6 }),
          t(sub, 13, "semibold", LEFT), Spacer({ minLength: 6, maxHeight: 6 }), v.has ? legend : null),
        ZStack({ align: "topTrailing", width: RW, maxHeight: "infinity" }, VStack({ align: "leading", spacing: 0, width: RW, maxHeight: "infinity" }, poster(RW - 44, 50), Spacer({ minLength: 6 }), field(16, cell)), refresh)); }
    const xl = f === "extraLarge", wide = f === "extraWide", LW = wide ? Math.floor(W / 2) : W, cell = Math.min((LW - 40) / 26, 11);
    const head = HStack({ spacing: 8, height: 32, maxWidth: "infinity", padding: { leading: 20, trailing: 16 } }, second(v.has ? "LeetCode · " + v.user : "LeetCode", 15, { minScale: 0.8, ...LEFT }), wide ? null : refresh);
    const PH = xl || wide ? 116 : 76, top = HStack({ align: "top", spacing: 12, padding: { horizontal: 20 } }, VStack({ align: "leading", spacing: 4, ...LEFT }, hero(48), second(heroWords, 15)), poster(xl || wide ? 150 : 120, PH));
    // How much of each difficulty: of the problems there are once you are signed in, else each difficulty's share of all problems.
    const bars = () => VStack({ align: "leading", spacing: 8, padding: { horizontal: 20 } }, [0, 1, 2].map(i => { const part = v.has ? v.by[i] : v.bank[i], whole = v.has ? v.bank[i] : v.all, share = whole ? Math.min(1, part / whole) : 0, bw = W - 40 - 64 - 76 - 20;
      return HStack({ spacing: 10, height: 20, ...LEFT }, t(KINDS[i][0], 13, "semibold", { width: 64, frameAlign: "leading" }), ZStack({ align: "leading", width: bw, height: 12 }, Rectangle({ fill: { color: INK, opacity: 0.15 }, width: bw, height: 12 }),
        Rectangle({ fill: KINDS[i][1], width: Math.max(part ? 3 : 0, bw * share), height: 12 })), second(Math.round(share * 100) + "%" + (v.has ? " done" : " of all"), 13, { width: 76, frameAlign: "trailing", textAlign: "trailing" })); }));
    if (wide) { const rc = Math.min((W - LW - 40) / 26, 12.6);
      return HStack({ ...root, spacing: 0 }, VStack({ align: "leading", spacing: 0, width: LW, maxHeight: "infinity", padding: { top: 16, bottom: 16 } }, head, Spacer({ minLength: 6, maxHeight: 6 }), top, Spacer({ minLength: 10 }), keys(), Spacer({ minLength: 12 }),
          VStack({ padding: { horizontal: 16 } }, strip())), VStack({ align: "leading", spacing: 8, width: W - LW, maxHeight: "infinity", padding: { top: 16, horizontal: 20, bottom: 20 } },
          HStack({ height: 32, maxWidth: "infinity", margin: { trailing: -4 } }, note(), refresh), field(26, rc, 26, true), field(26, rc, 0, true))); }
    return VStack({ ...root, padding: { top: 16, bottom: 16 } }, head, Spacer({ minLength: 6, maxHeight: 6 }), top, Spacer({ minLength: 8 }), keys(), Spacer({ minLength: 10 }),
      VStack({ align: "leading", spacing: 4, padding: { horizontal: 20 } }, note(), field(26, cell, 0, xl)), xl ? Spacer({ minLength: 12, maxHeight: 12 }) : null, xl ? bars() : null,
      Spacer({ minLength: 10 }), VStack({ padding: { horizontal: 16 } }, strip()));
  },
};
