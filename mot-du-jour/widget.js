const FULL = { maxWidth: "infinity", maxHeight: "infinity" };
const system = ({ ground = { light: "#FFFFFF", dark: "#1F1F1F" }, well = { light: "#F4F4F4", dark: "#2C2C2C" }, ink = { light: "#1A1A1A", dark: "#EFEFEF" }, gray = { light: "#1A1A1AB3", dark: "#EFEFEFB3" }, accent = ink, muted = { light: "#1A1A1A9E", dark: "#EFEFEF8C" } } = {}) => {
  const t = (s, font, weight, o = {}) => Text(String(s), { font, weight, color: ink, lineLimit: 1, ...o }), pill = (label, color, { icon, font = 15, ...o }) => HStack({ spacing: 6, clip: "capsule", ...o }, icon ? Icon(icon, { font: 17, weight: "semibold", color }) : null, t(label, font, "semibold", { color, padding: { trailing: icon ? 4 : 0 } }));
  return { ground, well, ink, gray, accent, muted, t, second: (s, font = 15, o = {}) => t(s, font, "regular", { color: gray, ...o }),
    quiet: (label, action, args, o) => Button({ action, args, hidden: o?.hidden }, pill(label, ink, { height: 32, padding: { horizontal: 12 }, border: { color: { color: ink, opacity: 0.2 }, width: 1 }, ...o, hidden: undefined })),
    pair: (title, line, font = 15, o = {}) => VStack({ align: "leading", spacing: font > 13 ? 6 : 4, maxWidth: "infinity", frameAlign: "leading" }, t(title, font, "semibold", o), line ? t(line, font, "regular", { color: gray, ...o }) : null),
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

const P = (light, dark) => ({ light, dark }), LEFT = { maxWidth: "infinity", frameAlign: "leading" };
const GROUND = P("#6B2AA0", "#451B69"), WELL = P("#571F84", "#331150"), INK = "#FFFFFF", PINK = "#FFC9E1", DEEP = "#3A0F5C";
const { t, second, quiet, pair, root: base } = system({ ground: GROUND, well: WELL, ink: P(INK, INK), gray: P("#FFFFFFC7", "#FFFFFFB8"), accent: P(PINK, PINK), muted: P("#FFFFFFBF", "#FFFFFF9E") });
// Spare words, used only when Claude cannot answer: [word, translation, example, translated example, type]
const SPARE = {
  en: [["thorough", "minutieux", "She did a thorough check.", "Elle a tout vérifié avec soin.", "adjectif"], ["to cope with", "faire face à", "He copes with stress well.", "Il gère bien le stress.", "verbe"],
    ["reliable", "fiable", "My old car is still reliable.", "Ma vieille voiture reste fiable.", "adjectif"], ["to postpone", "reporter", "They postponed the meeting.", "Ils ont reporté la réunion.", "verbe"],
    ["outcome", "issue, résultat", "Nobody knew the outcome.", "Personne ne connaissait l'issue.", "nom"], ["to struggle", "avoir du mal", "I struggle to wake up early.", "J'ai du mal à me lever tôt.", "verbe"],
    ["awkward", "gênant", "That was an awkward silence.", "C'était un silence gênant.", "adjectif"], ["eventually", "finalement", "We eventually found it.", "Nous l'avons finalement trouvé.", "adverbe"]],
  fr: [["se débrouiller", "to manage", "Elle se débrouille bien.", "She manages well.", "verbe"], ["un malentendu", "a misunderstanding", "C'était un malentendu.", "It was a misunderstanding.", "nom"],
    ["épanouissant", "fulfilling", "Un travail épanouissant.", "A fulfilling job.", "adjectif"], ["davantage", "more", "Il faut lire davantage.", "You should read more.", "adverbe"],
    ["avoir la flemme", "to feel lazy", "J'ai la flemme de sortir.", "I can't be bothered to go out.", "expression"], ["rattraper", "to catch up", "Je dois rattraper mon retard.", "I need to catch up.", "verbe"],
    ["un aperçu", "an overview", "Voici un aperçu du projet.", "Here is an overview of the project.", "nom"], ["bouleverser", "to upset", "Cette nouvelle l'a bouleversé.", "This news upset him.", "verbe"]],
};
const NAMES = { en: "Anglais", fr: "Français" }, MODES = ["en", "fr", "both"], MODE_LABEL = { en: "EN", fr: "FR", both: "EN + FR" };
const morning = ctx => dayOf(ctx.now - 6 * 3600000, ctx.timeZone);   // the new word comes at 6:00
const langFor = (mode, day) => (mode === "both" ? (day % 2 ? "fr" : "en") : mode);
const spareFor = (lang, day) => { const s = SPARE[lang][((day % 8) + 8) % 8]; return { day, w: s[0], tr: s[1], ex: s[2], exTr: s[3], type: s[4] }; };
const clean = (v, max) => (typeof v === "string" && v.trim() && v.trim().length <= max ? v.trim() : null);

const LEVELS = ["facile", "moyen", "difficile"], LEVEL_LABEL = { facile: "Facile", moyen: "Moyen", difficile: "Difficile" };
const CEFR = { facile: "beginner level (CEFR A2)", moyen: "intermediate level (CEFR B1-B2)", difficile: "advanced level (CEFR C1)" };
const CEFR_FR = { facile: "niveau débutant (A2)", moyen: "niveau intermédiaire (B1-B2)", difficile: "niveau avancé (C1)" };
const levelOf = (s, lang) => s.level?.[lang] || "moyen";

async function fetchWord(lang, lvl, used) {
  const avoid = used.slice(-400).join(", ") || "none";
  const prompt = lang === "en"
    ? 'Give one English word or short expression, ' + CEFR[lvl] + ', useful in daily life, for a French speaker. It must not be any of these: ' + avoid + '. Reply with JSON only: {"w": "the word, max 20 characters", "type": "nom, verbe, adjectif, adverbe or expression", "tr": "French translation, max 18 characters", "ex": "a short English example sentence, max 30 characters", "exTr": "French translation of the example"}'
    : 'Donne un mot ou une courte expression en français, ' + CEFR_FR[lvl] + ', utile au quotidien. Il ne doit être aucun de ceux-ci : ' + avoid + '. Réponds uniquement en JSON : {"w": "le mot, 20 caractères au plus", "type": "nom, verbe, adjectif, adverbe ou expression", "tr": "traduction anglaise, 18 caractères au plus", "ex": "une courte phrase d\'exemple en français, 30 caractères au plus", "exTr": "traduction anglaise de la phrase"}';
  const text = await claude.ask(prompt, { system: "You reply with one valid JSON object and nothing else.", maxTokens: 200 });
  const j = JSON.parse(text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1));
  const e = { w: clean(j.w, 22), tr: clean(j.tr, 22), ex: clean(j.ex, 40), exTr: clean(j.exTr, 60) || "", type: clean(j.type, 12) || "" };
  if (!e.w || !e.tr || !e.ex) throw new Error("bad shape");
  if (used.includes(e.w.toLowerCase())) throw new Error("bad: repeated word");
  return e;
}

widget = {
  layout: 2,
  initialState: { mode: "en", lang: "en", today: {}, shown: "", recent: { en: [], fr: [] }, level: { en: "moyen", fr: "moyen" }, seen: { en: 0, fr: 0 } },
  refreshMinutes: 60,
  leftOut: { small: ["mode", "level"] },
  async load(ctx) {
    const s = ctx.state, day = morning(ctx), lang = langFor(s.mode || "en", day), lvl = levelOf(s, lang);
    s.today = s.today || {}; s.recent = s.recent || { en: [], fr: [] }; s.seen = s.seen || { en: 0, fr: 0 }; s.lang = lang;
    if (s.today[lang]?.day === day && (s.today[lang].lvl || "moyen") === lvl) return;
    const key = "used_" + lang, used = storage.get(key, []);
    let entry = null;
    for (let k = 0; k < 2 && !entry; k++) { try { entry = { day, lvl, ...(await fetchWord(lang, lvl, used)) }; } catch (e) { if (!/^bad/.test(e.message)) break; } }
    if (!entry) { const free = SPARE[lang].find(x => !used.includes(x[0].toLowerCase())); entry = { ...(free ? { day, w: free[0], tr: free[1], ex: free[2], exTr: free[3], type: free[4] } : spareFor(lang, day)), lvl }; }
    storage.set(key, [...used, entry.w.toLowerCase()].slice(-2000));
    s.seen[lang] = (s.seen[lang] || 0) + 1;
    const old = s.today[lang];
    if (old && old.w !== entry.w) s.recent[lang] = [{ w: old.w, tr: old.tr }, ...(s.recent[lang] || [])].slice(0, 6);
    s.today[lang] = entry;
  },
  actions: {
    reveal(ctx, a) { ctx.state.shown = ctx.state.shown === a?.key ? "" : a?.key || ""; },
    async mode(ctx) { const s = ctx.state; s.mode = MODES[(MODES.indexOf(s.mode || "en") + 1) % MODES.length]; await widget.load(ctx); },
    async level(ctx) { const s = ctx.state, lang = s.lang || "en"; s.level = { ...(s.level || {}), [lang]: LEVELS[(LEVELS.indexOf(levelOf(s, lang)) + 1) % LEVELS.length] }; await widget.load(ctx); },
  },
  extraWide: ctx => widget.render(ctx),
  render(ctx) {
    const f = ctx.family, s = ctx.state, day = morning(ctx);
    const lang = s.lang || langFor(s.mode || "en", day), e = s.today?.[lang] || spareFor(lang, day), key = lang + "-" + e.day + "-" + e.w, open = s.shown === key, lvl = levelOf(s, lang);
    const root = { ...base, design: "rounded", align: "leading", spacing: 0 };
    const trName = lang === "en" ? "Traduction" : "Translation";
    const modeBtn = (o = {}) => quiet(MODE_LABEL[s.mode || "en"], "mode", undefined, { width: 96, ...o });
    const levelBtn = (o = {}) => quiet(LEVEL_LABEL[lvl], "level", undefined, { width: 108, ...o });
    const word = (font, o = {}) => t(e.w, font, "bold", { minScale: 0.5, accentable: true, ...LEFT, ...o });
    const reveal = (h, font, lines = 1, o = {}) => Button({ action: "reveal", args: { key } }, ZStack({ height: h, maxWidth: "infinity", background: open ? WELL : PINK, cornerRadius: 16, ...o },
      open ? t(e.tr, font, "bold", { lineLimit: lines, minScale: 0.6, textAlign: "center", padding: { horizontal: 8 } })
        : HStack({ spacing: 6 }, Icon("eye", { font: 17, weight: "bold", color: DEEP, label: "Afficher la traduction" }), t(f === "medium" ? "Voir" : trName, 15, "semibold", { color: DEEP, padding: { trailing: 4 } }))));
    if (f === "small")
      return VStack({ ...root, spacing: 4 },
        word(e.w.length > 9 ? 20 : 28, { height: 34 }),
        second(e.ex, 13, { lineLimit: 2, height: 36, ...LEFT, frameAlign: "topLeading" }), Spacer({ minLength: 4 }),
        reveal(40, 15, 1, { margin: { horizontal: -4, bottom: -4 } }));
    if (f === "medium")
      return HStack({ ...root, spacing: 12 },
        VStack({ align: "leading", spacing: 4, ...FULL, frameAlign: "topLeading" }, second(NAMES[lang] + (e.type ? " · " + e.type : ""), 15, { minScale: 0.8, ...LEFT }), word(28, { height: 34 }), Spacer({ minLength: 0 }), VStack({ height: 56, padding: { horizontal: 12 }, background: WELL, cornerRadius: 16, maxWidth: "infinity", margin: { leading: -4, bottom: -4 } }, t(e.ex, 15, "regular", { lineLimit: 2, ...LEFT }))),
        VStack({ spacing: 8, width: 124, maxHeight: "infinity", margin: { vertical: -4, trailing: -4 } }, modeBtn({ width: 124 }), levelBtn({ width: 124 }), Spacer({ minLength: 0 }), reveal(40, 15, 2)));
    const past = s.recent?.[lang] || [];
    const big = f === "extraLarge" || f === "extraWide";
    const top = VStack({ align: "leading", spacing: 12, maxWidth: "infinity" },
      HStack({ spacing: 8, height: 32, maxWidth: "infinity", margin: { trailing: -4 } }, second(NAMES[lang], 15, LEFT), levelBtn(), modeBtn()),
      VStack({ align: "leading", spacing: 2, maxWidth: "infinity" }, word(big ? 48 : 34, { height: big ? 58 : 41 }), second(e.type || " ", 15)),
      VStack({ align: "leading", spacing: 6, height: big ? 96 : 76, padding: { horizontal: 12 }, background: WELL, cornerRadius: 16, maxWidth: "infinity", margin: { horizontal: -4 } },
        t("« " + e.ex + " »", 17, "semibold", { lineLimit: 2, ...LEFT }), second(e.exTr, 15, { hidden: !open, minScale: 0.8, ...LEFT })),
      reveal(big ? 56 : 48, 20, 1, { margin: { horizontal: -4 } }));
    const facts = [["Niveau", LEVEL_LABEL[lvl]], ["Déjà vus", (s.seen?.[lang] || 1) + ((s.seen?.[lang] || 1) > 1 ? " mots" : " mot")], ["Prochain", "Demain 6 h"]];
    const factRow = HStack({ spacing: 12, maxWidth: "infinity" }, facts.map(([a, b]) => VStack({ align: "leading", spacing: 2, ...LEFT }, second(a, 13), t(b, 15, "semibold", { minScale: 0.8 }))));
    const prev = n => VStack({ align: "leading", spacing: 12, maxWidth: "infinity", height: 24 + n * 56, frameAlign: "top" }, t(past.length ? "Mots précédents" : "Le principe", 17, "semibold"),
      past.length ? past.slice(0, n).map(p => pair(p.w, p.tr)) : [pair("Un mot chaque matin", "Jamais deux fois le même"), pair("Trois niveaux par langue", "Facile, Moyen ou Difficile"), pair("Deux langues", "Anglais, français ou les deux")].slice(0, n));
    if (f === "large")
      return VStack({ ...root, spacing: 16 }, top, past.length ? second("Hier : " + past[0].w + " — " + past[0].tr, 15, { minScale: 0.8, ...LEFT }) : second("Un nouveau mot chaque matin", 15), Spacer({ minLength: 0 }));
    if (f === "extraWide")
      return HStack({ ...root, spacing: 32, align: "top" }, VStack({ ...FULL, frameAlign: "top" }, top, Spacer({ minLength: 0 })),
        VStack({ align: "leading", spacing: 16, ...FULL, frameAlign: "top" }, VStack({ align: "leading", spacing: 12 }, facts.map(([a, b]) => pair(b, a))), prev(2), Spacer({ minLength: 0 })));
    return VStack({ ...root, spacing: 20 }, top, prev(2), Spacer({ minLength: 0 }));
  },
};
