const FULL = { maxWidth: "infinity", maxHeight: "infinity" };
const system = ({ ground = { light: "#FFFFFF", dark: "#1F1F1F" }, well = { light: "#F4F4F4", dark: "#2C2C2C" }, ink = { light: "#1A1A1A", dark: "#EFEFEF" }, gray = { light: "#1A1A1AB3", dark: "#EFEFEFB3" }, accent = ink, muted = { light: "#1A1A1A9E", dark: "#EFEFEF8C" } } = {}) => {
  const t = (s, font, weight, o = {}) => Text(String(s), { font, weight, color: ink, lineLimit: 1, ...o }), pill = (label, color, { icon, font = 15, ...o }) => HStack({ spacing: 6, clip: "capsule", ...o }, icon ? Icon(icon, { font: 17, weight: "semibold", color }) : null, t(label, font, "semibold", { color, padding: { trailing: icon ? 4 : 0 } }));
  return { ground, well, ink, gray, accent, muted, t, second: (s, font = 15, o = {}) => t(s, font, "regular", { color: gray, ...o }),
    main: (label, action, args, o = {}) => Button({ action, args }, pill(label, ground, { height: 40, padding: { horizontal: 16 }, background: ink, ...o })),
    quiet: (label, action, args, o = {}) => Button({ action, args }, pill(label, ink, { height: 32, padding: { horizontal: 12 }, border: { color: { color: ink, opacity: 0.2 }, width: 1 }, ...o })),
    root: { containerBackground: { linear: [ground, ground] }, tint: accent, color: ink, lineGap: 3, padding: 4, ...FULL } }; };
const LEFT = { maxWidth: "infinity", frameAlign: "leading" };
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
const sayDay = (day, locale, options = { weekday: "short", month: "short", day: "numeric" }) => formatOf(locale, { ...options, timeZone: "UTC" }).format(new Date(day * DAY));
const daysFrom = (first, n) => Array.from({ length: n }, (_, i) => first + i);

const GROUND = "#18241A", LIME = "#C8E89A", INK = "#E8F2DC", WELL = "#2A3A2C";
const { t, second, main, quiet, root: base } = system({ ground: GROUND, well: WELL, ink: INK, gray: "#E8F2DCB3", accent: LIME, muted: "#E8F2DC8C" });
const DECAY = { food: 12 * 3600000, joy: 10 * 3600000, clean: 24 * 3600000 };
const START = { food: 0.75, joy: 0.75, clean: 1 };
const KEYS = [["food", "Repas", "feed", "Nourrir", "bowl-food"], ["joy", "Joie", "play", "Jouer", "tennis-ball"], ["clean", "Propreté", "wash", "Laver", "bathtub"]];
const FACES = { happy: ["..#....#..", ".#.#..#.#.", "..#....#..", "...####..."], fine: ["..##..##..", "..##..##..", "..........", "...####..."], sad: ["..##..##..", "..##..##..", "...####...", "..#....#.."], sleep: ["..........", ".###..###.", "..........", "....##...."] };
const petRows = mood => ["...######...", ".##......##.", "#..........#", ...FACES[mood].map(r => "#" + r + "#"), "#..........#", ".#........#.", "..########..", "..##....##.."];
const pet = (mood, cell) => { const rows = petRows(mood); return Dots({ data: rows.join("").split("").map(c => (c === "#" ? 1 : 0)), columns: 12, gap: 0.1, shape: "square", color: LIME, empty: "clear", width: 12 * cell, height: rows.length * cell, label: "Animal, " + mood }); };
const meterDots = (v, n, w) => Dots({ data: Array.from({ length: n }, (_, i) => (i < Math.round(v * n) ? 1 : 0)), columns: n, gap: 0.35, shape: "square", color: LIME, empty: { color: INK, opacity: 0.18 }, width: w, height: Math.floor(w / n) });
const levelOf = (s, k, now) => { const m = s.m?.[k]; if (!m || !s.born) return START[k]; return Math.max(0, Math.min(1, m.v - (now - m.at) / DECAY[k])); };
const hourOf = ctx => Number(formatOf("en-US", { timeZone: ctx.timeZone, hour: "numeric", hourCycle: "h23" }).format(new Date(ctx.now)));
const hatch = ctx => { const s = ctx.state; if (!s.born) { s.born = ctx.now; s.m = {}; for (const k in START) s.m[k] = { v: START[k], at: ctx.now }; s.days = {}; s.say = ""; s.sayAt = 0; } };
const care = (ctx, k, say) => { hatch(ctx); const s = ctx.state, v = levelOf(s, k, ctx.now), today = dayOf(ctx.now, ctx.timeZone);
  s.m[k] = { v: Math.min(1, v + 0.25), at: ctx.now }; s.days[today] = (s.days[today] || 0) + 1;
  for (const d of Object.keys(s.days)) if (+d < today - 13) delete s.days[d];
  s.say = v >= 0.99 ? "Repu !" : say; s.sayAt = ctx.now; };

widget = {
  layout: 2,
  initialState: { born: 0, m: {}, days: {}, say: "", sayAt: 0, view: {} },
  refreshMinutes: 360,
  leftOut: { medium: ["more"], large: ["more"], extraLarge: ["more"] },
  async load(ctx) { hatch(ctx); },
  timeline(ctx) { const d = new Date(ctx.now), out = [];
    for (let i = 1; i <= 12; i++) out.push(ctx.now + i * 3600000);
    out.push(new Date(d.getFullYear(), d.getMonth(), d.getDate(), 22).getTime() + 1000, new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1, 7).getTime() + 1000, new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1).getTime() + 1000);
    if (ctx.state.sayAt) out.push(ctx.state.sayAt + 61000);
    return [...new Set(out)].filter(at => at > ctx.now).sort((a, b) => a - b).map(at => ({ at, state: {} })); },
  actions: {
    feed(ctx) { care(ctx, "food", "Miam !"); ctx.state.view = {}; },
    play(ctx) { care(ctx, "joy", "Youpi !"); ctx.state.view = {}; },
    wash(ctx) { care(ctx, "clean", "Propre !"); ctx.state.view = {}; },
    newEgg(ctx) { const view = ctx.state.view; ctx.state.born = 0; hatch(ctx); ctx.state.view = {}; ctx.state.say = "Éclos !"; ctx.state.sayAt = ctx.now; },
    more(ctx) { ctx.state.view = { ...(ctx.state.view || {}), [ctx.family]: ctx.state.view?.[ctx.family] ? 0 : 1 }; },
  },
  extraWide: ctx => widget.render(ctx),
  render(ctx) {
    const f = ctx.family, W = ctx.width, H = ctx.height, s = ctx.state, now = ctx.now;
    const lv = Object.fromEntries(KEYS.map(([k]) => [k, levelOf(s, k, now)]));
    const low = KEYS.reduce((a, b) => (lv[b[0]] < lv[a[0]] ? b : a))[0], min = lv[low], hr = hourOf(ctx), night = hr >= 22 || hr < 7;
    const fresh = s.say && now - s.sayAt < 60000;
    const state = night && !fresh ? "sleep" : min >= 0.6 ? "happy" : min >= 0.35 ? "fine" : low;
    const mood = { sleep: "sleep", happy: "happy", fine: "fine", food: "sad", joy: "sad", clean: "sad" }[state];
    const word = fresh ? s.say : { sleep: "Dodo", happy: "Coucou !", fine: "Ça va", food: "Faim !", joy: "Ennui", clean: "Tout sale" }[state];
    const line = { sleep: "Dort jusqu'au matin", happy: "Content de te voir", fine: "Tout va bien", food: "Veut manger", joy: "Veut jouer", clean: "Veut un bain" }[state];
    const today = dayOf(now, ctx.timeZone), born = s.born ? dayOf(s.born, ctx.timeZone) : today, age = today - born + 1;
    const ageText = "Jour " + age + " · " + (age <= 3 ? "Bébé" : age <= 14 ? "Petit" : "Grand");
    const week = daysFrom(today - 6, 7), cares = d => s.days?.[d] || 0, good = week.filter(d => cares(d) >= 3).length;
    const weekDots = (w, h) => Dots({ data: week.map(d => (cares(d) >= 3 ? 1 : cares(d) > 0 ? 0.45 : 0)), columns: 7, gap: 1.4, shape: "circle", color: LIME, empty: { color: INK, opacity: 0.18 }, today: 6, width: w, height: h });
    const goodText = good === 0 ? "Aucun bon jour" : good + (good > 1 ? " bons jours" : " bon jour");
    const root = { ...base, design: "rounded" };
    const EGG = [null, null, "newEgg", "Nouvel œuf", "egg"], MORE = [null, null, "more", "Plus de soins", "dots-three"];
    const key = ([, , action, label, icon], d) => Button({ action }, ZStack({ width: d, height: d }, action === "feed" ? Circle({ fill: LIME }) : Circle({ stroke: { color: INK, opacity: 0.3 }, lineWidth: 1 }), Icon(icon, { label, font: 17, weight: "bold", style: action === "feed" ? "fill" : undefined, color: action === "feed" ? GROUND : INK })));
    const pct = v => Math.round(v * 100) + " %";
    const meterRow = ([k, label], font, lw, w) => HStack({ spacing: 8, height: Math.round(font * 1.3), maxWidth: "infinity" }, second(label, font, { width: lw, frameAlign: "leading" }), meterDots(lv[k], 16, w), t(pct(lv[k]), font, "regular", { color: "#E8F2DCB3", monospacedDigit: true, width: 48, frameAlign: "trailing" }));
    const iconRow = ([k, label, , , icon], w) => HStack({ spacing: 8, height: 18, maxWidth: "infinity" }, Icon(icon, { font: 17, color: "#E8F2DCB3", label, width: 20 }), meterDots(lv[k], 10, w));

    if (f === "small") {
      const alt = !!s.view?.small, back = [null, null, "more", alt ? "Retour" : "Plus de soins", alt ? "x" : "dots-three"];
      const bottom = HStack({ spacing: 8, height: 36, margin: { horizontal: -4, bottom: -4 } },
        alt ? quiet("Jouer", "play", undefined, { height: 36, maxWidth: "infinity" }) : main("Nourrir", "feed", undefined, { background: LIME, height: 36, maxWidth: "infinity", padding: { horizontal: 8 } }), key(back, 36));
      if (alt) {
        const tw = (W - 32 - 8) / 2, th = H - 32 - 36 - 8;
        const tileBtn = ([, , action, label, icon]) => Button({ action }, VStack({ spacing: 4, width: tw, height: th, background: WELL, cornerRadius: 16 }, Icon(icon, { font: 20, color: LIME }), t(label, 13, "semibold")));
        return VStack({ ...root, spacing: 8 }, HStack({ spacing: 8, margin: { horizontal: -4, top: -4 } }, tileBtn(KEYS[2]), tileBtn([null, null, "newEgg", "Œuf", "egg"])), bottom);
      }
      const cell = Math.floor((H - 32 - 18 - 8 - 36 - 8) / 11);
      return VStack({ ...root, spacing: 8 },
        HStack({ height: 18, spacing: 4, maxWidth: "infinity" }, t(word, 15, "semibold", { ...LEFT, minScale: 0.87 }), second("J" + age, 13, { fixedSize: true })),
        VStack({ ...FULL }, pet(mood, cell)),
        bottom);
    }
    if (f === "medium") {
      const cell = 8, mw = W - 40 - 12 * cell - 16 - 16 - 76 - 28;
      return HStack({ ...root, spacing: 16 },
        pet(mood, cell),
        VStack({ align: "leading", spacing: 0, ...FULL, frameAlign: "leading" },
          VStack({ align: "leading", spacing: 8, maxWidth: "infinity" }, t(word, 20, "bold", { minScale: 0.75, ...LEFT }), second(ageText, 15, { minScale: 0.7, ...LEFT })), Spacer({ minLength: 0 }),
          VStack({ spacing: 4, maxWidth: "infinity" }, KEYS.map(k => iconRow(k, mw)))),
        VStack({ spacing: 8, width: 80, margin: { trailing: -4 } }, HStack({ spacing: 8 }, key(KEYS[0], 36), key(KEYS[1], 36)), HStack({ spacing: 8 }, key(KEYS[2], 36), key(EGG, 36))));
    }
    const cell = 9, top = 11 * cell;
    const hero = HStack({ spacing: 16, height: top, maxWidth: "infinity", align: "top" }, pet(mood, cell),
      VStack({ align: "leading", spacing: 8, ...LEFT, maxHeight: "infinity" }, t(word, 28, "bold", { minScale: 0.7, contentTransition: "numericText", accentable: true }), VStack({ align: "leading", spacing: 6 }, second(ageText, 15), second(line, 15))),
      f === "large" ? VStack({ margin: { trailing: -4, top: -4 } }, key(EGG, 32)) : null);
    const meters = VStack({ spacing: 8, maxWidth: "infinity" }, KEYS.map(k => meterRow(k, 15, 76, (f === "extraWide" ? (W - 72) / 2 : W - 40) - 76 - 48 - 16)));
    const buttons = HStack({ spacing: 8, height: 40, margin: { horizontal: -4 } }, main("Nourrir", "feed", undefined, { icon: "bowl-food", background: LIME, maxWidth: "infinity" }), quiet("Jouer", "play"), quiet("Laver", "wash"));
    const weekHead = HStack({ spacing: 8, height: 18, maxWidth: "infinity" }, t("Soins de la semaine", 15, "semibold", LEFT), second(goodText, 15, { fixedSize: true }));
    const labels = w => HStack({ spacing: 0, width: w }, week.map(d => second(sayDay(d, ctx.locale, { weekday: "narrow" }), 13, { maxWidth: "infinity", textAlign: "center" })));
    const ww = f === "extraWide" ? (W - 72) / 2 : W - 40, wh = Math.floor(ww / 7);
    const egg = HStack({ spacing: 8, height: 32, maxWidth: "infinity", margin: { trailing: -4 } }, second("Recommencer", 15, LEFT), quiet("Nouvel œuf", "newEgg", undefined, { icon: "egg" }));
    if (f === "large")
      return VStack({ ...root, spacing: 16 }, hero, meters, buttons,
        VStack({ spacing: 8, maxWidth: "infinity" }, weekHead, weekDots(W - 40, 12)), Spacer({ minLength: 0 }));
    if (f === "extraWide")
      return HStack({ ...root, spacing: 32, align: "top" },
        VStack({ spacing: 16, ...FULL, frameAlign: "top" }, hero, meters, Spacer({ minLength: 0 })),
        VStack({ spacing: 16, ...FULL, frameAlign: "top" }, buttons,
          VStack({ spacing: 8, maxWidth: "infinity" }, weekHead, weekDots(ww, wh), labels(ww)),
          Spacer({ minLength: 0 }), egg));
    return VStack({ ...root, spacing: 16 }, hero, meters, buttons,
      VStack({ spacing: 8, maxWidth: "infinity" }, weekHead, weekDots(ww, wh), labels(ww), second("3 soins dans la journée font un bon jour", 13, { maxWidth: "infinity", textAlign: "center" })),
      Spacer({ minLength: 0 }), egg);
  },
};
