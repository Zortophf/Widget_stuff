const FULL = { maxWidth: "infinity", maxHeight: "infinity" };
const system = ({ ground = { light: "#FFFFFF", dark: "#1F1F1F" }, well = { light: "#F4F4F4", dark: "#2C2C2C" }, ink = { light: "#1A1A1A", dark: "#EFEFEF" }, gray = { light: "#1A1A1AB3", dark: "#EFEFEFB3" }, accent = ink, muted = { light: "#1A1A1A9E", dark: "#EFEFEF8C" } } = {}) => {
  const t = (s, font, weight, o = {}) => Text(String(s), { font, weight, color: ink, lineLimit: 1, ...o }), pill = (label, color, { icon, font = 15, ...o }) => HStack({ spacing: 6, clip: "capsule", ...o }, icon ? Icon(icon, { font: 17, weight: "semibold", color }) : null, t(label, font, "semibold", { color, padding: { trailing: icon ? 4 : 0 } }));
  return { ground, well, ink, gray, accent, muted, t, second: (s, font = 15, o = {}) => t(s, font, "regular", { color: gray, ...o }),
    main: (label, action, args, o = {}) => Button({ action, args }, pill(label, ground, { height: 40, padding: { horizontal: 16 }, background: ink, ...o })),
    round: (icon, label, action, args, o = {}) => Button({ action, args }, Icon(icon, { label, font: 17, color: gray, width: 32, height: 32, ...o })),
    root: { containerBackground: { linear: [ground, ground] }, tint: accent, color: ink, lineGap: 3, padding: 4, ...FULL } }; };
const LEFT = { maxWidth: "infinity", frameAlign: "leading" };
const GROUND = { light: "#2F6B4F", dark: "#1F4A37" }, WELL = { light: "#3C7A5C", dark: "#2B5C45" }, CHIP = "#CFF2DC", CHIPINK = "#1F4A37", INK = "#FFFFFF";
const { t, second, main, round, root: base } = system({ ground: GROUND, well: WELL, ink: INK, gray: "#FFFFFFB3", accent: CHIP, muted: "#FFFFFF8C" });
const AISLES = [["fruits", "Fruits"], ["pain", "Pain"], ["viande", "Viande"], ["frais", "Frais"], ["epicerie", "Placard"], ["snacks", "Apéro"], ["boissons", "Boisson"], ["surgeles", "Surgelé"], ["maison", "Maison"], ["autre", "Perso"]];
const ORDER = Object.fromEntries(AISLES.map(([k], i) => [k, i])), NAME = Object.fromEntries(AISLES);
// The usual products of each aisle, to tap in "prep" mode
const CAT = {
  fruits: ["Bananes", "Pommes", "Citrons", "Oranges", "Poires", "Tomates", "Salade", "Carottes", "Patates", "Oignons", "Ail", "Poivrons"],
  pain: ["Pain", "Baguette", "Pain de mie", "Croissants", "Brioche", "Biscottes", "Wraps", "Buns", "Pita", "Crêpes", "Muffins", "Gâteau"],
  viande: ["Poulet", "Steaks", "Bœuf", "Porc", "Dinde", "Jambon", "Lardons", "Saucisses", "Saumon", "Thon", "Cabillaud", "Crevettes"],
  frais: ["Lait", "Yaourts", "Œufs", "Beurre", "Crème", "Fromage", "Comté", "Parmesan", "Emmental", "Feta", "Tofu", "Houmous"],
  epicerie: ["Pâtes", "Riz", "Farine", "Sucre", "Sel", "Huile", "Café", "Thé", "Céréales", "Confiture", "Conserves", "Moutarde"],
  snacks: ["Chips", "Pistaches", "Olives", "Biscuits", "Chocolat", "Bonbons", "Crackers", "Noix", "Amandes", "Popcorn", "Saucisson", "Tapenade"],
  boissons: ["Eau", "Eau gazeuse", "Jus de fruit", "Soda", "Bière", "Vin rouge", "Vin blanc", "Sirop", "Limonade", "Cola", "Thé glacé", "Cidre"],
  surgeles: ["Frites", "Pizza", "Glaces", "Épinards", "Petits pois", "Haricots", "Sorbet", "Légumes", "Nuggets", "Glaçons", "Lasagnes", "Gratin"],
  maison: ["Papier WC", "Sopalin", "Lessive", "Éponges", "Savon", "Gel douche", "Dentifrice", "Mouchoirs", "Javel", "Piles", "Coton", "Ampoules"],
  autre: ["Pâtée", "Litière", "Fleurs", "Bougies", "Colle", "Stylos", "Timbres", "Cadeau", "Journal", "Briquet", "Scotch", "Papier alu"],
};
const KNOWN = new Set(Object.values(CAT).flat()), MAX = 40;
// Copy this line, and read values only by it: ctx.settings can be missing.
const settingsOf = ctx => ctx.settings ?? Object.fromEntries(Object.entries(widget.settings).map(([key, s]) => [key, s.default]));
// The person's own products, typed in Edit Widget: "croquettes, piles AA; lessive bébé"
const own = ctx => [...new Set(String(settingsOf(ctx).text || "").split(/[,;\n]+/).map(x => x.trim().replace(/\s+/g, " ")).filter(Boolean).map(x => x.charAt(0).toUpperCase() + x.slice(1)))].slice(0, 12);
const byAisle = list => list.map((i, k) => ({ ...i, k })).sort((a, b) => ORDER[a.aisle] - ORDER[b.aisle] || a.k - b.k).map(({ name, aisle }) => ({ name, aisle }));
const products = (ctx, aisle) => [...new Set([...(aisle === "autre" ? own(ctx) : []), ...(ctx.state.extra || []).filter(i => i.aisle === aisle).map(i => i.name), ...CAT[aisle]])];
const perPage = f => f === "medium" ? 6 : 12;
const pageOf = (ctx, f) => { const s = ctx.state, per = perPage(f), aisle = CAT[s.aisle] ? s.aisle : "fruits", all = products(ctx, aisle); return { per, aisle, all, from: Math.floor(Math.min(s.from || 0, all.length - 1) / per) * per }; };

widget = {
  layout: 2,
  settings: {
    text: { title: "Mes articles", type: "text", default: "" },
  },
  initialState: { items: [], got: [], at: "", mode: "course", mine: [], skip: [], extra: [], aisle: "fruits", from: 0 },
  refreshMinutes: 60,
  async load(ctx) {
    const d = storage.get("data", null), list = Array.isArray(d?.items) ? d.items : [];
    const feed = list.filter(i => i && i.name).slice(0, MAX).map(i => ({ name: String(i.name), aisle: ORDER[i.aisle] !== undefined ? i.aisle : "autre" }));
    const at = String(d?.at || "");
    if (at !== ctx.state.at) ctx.state.skip = []; // a new list from the chat comes whole
    const skip = ctx.state.skip || [], kept = feed.filter(i => !skip.includes(i.name));
    const items = [...kept, ...(ctx.state.mine || []).filter(m => !kept.some(i => i.name === m.name))].slice(0, MAX);
    ctx.state.extra = feed.filter(i => !KNOWN.has(i.name));
    ctx.state.items = byAisle(items);
    ctx.state.got = (ctx.state.got || []).filter(n => items.some(i => i.name === n));
    ctx.state.at = at;
  },
  actions: {
    toggle(ctx, a) { const g = ctx.state.got || []; ctx.state.got = g.includes(a?.name) ? g.filter(n => n !== a.name) : [...g, a.name]; },
    reset(ctx) { ctx.state.got = []; },
    edit(ctx) { ctx.state.mode = "prep"; if (own(ctx).length) { ctx.state.aisle = "autre"; ctx.state.from = 0; } },
    shop(ctx) { ctx.state.mode = "course"; },
    fresh(ctx) { const s = ctx.state; s.skip = [...new Set([...(s.skip || []), ...(s.items || []).map(i => i.name)])]; Object.assign(s, { items: [], got: [], mine: [], mode: "prep", aisle: own(ctx).length ? "autre" : "fruits", from: 0 }); },
    pick(ctx, a) {
      const s = ctx.state, items = s.items || [], mine = (s.mine || []).filter(i => i.name !== a.name), skip = (s.skip || []).filter(n => n !== a.name);
      if (items.some(i => i.name === a.name)) { s.items = items.filter(i => i.name !== a.name); s.got = (s.got || []).filter(n => n !== a.name); s.mine = mine; s.skip = [...skip, a.name]; }
      else if (items.length < MAX) { const it = { name: a.name, aisle: a.aisle }; s.items = byAisle([...items, it]); s.mine = [...mine, it]; s.skip = skip; }
    },
    aisle(ctx, a) { ctx.state.aisle = a.key; ctx.state.from = 0; },
    turn(ctx, a) {
      const { per, aisle, all, from } = pageOf(ctx, ctx.family), to = from + a.by * per;
      if (to >= 0 && to < all.length) { ctx.state.aisle = aisle; ctx.state.from = to; return; }
      const key = AISLES[(ORDER[aisle] + a.by + AISLES.length) % AISLES.length][0];
      ctx.state.aisle = key; ctx.state.from = a.by > 0 ? 0 : Math.floor((products(ctx, key).length - 1) / per) * per;
    },
    async refresh(ctx) { await widget.load(ctx); },
  },
  leftOut: { small: ["edit", "shop", "pick", "turn", "aisle", "fresh"], medium: ["aisle"], large: ["aisle"] },
  extraWide: ctx => widget.render(ctx),
  render(ctx) {
    const f = ctx.family, W = ctx.width, H = ctx.height, items = ctx.state.items || [], got = ctx.state.got || [];
    const open = items.filter(i => !got.includes(i.name)), left = open.length, small = f === "small";
    const root = { ...base, design: "rounded", align: "leading", spacing: 0 };
    const title = small ? "Courses" : left + " à prendre";
    const tools = HStack({ spacing: 8 }, round("pencil-simple", "Préparer la liste", "edit", undefined, { height: 40, color: INK }), round("arrow-clockwise", "Actualiser", "refresh", undefined, { height: 40, frameAlign: "trailing" }));
    const btnText = (label, o = {}) => HStack({ spacing: 6, height: 36, padding: { horizontal: 12 }, clip: "capsule", border: { color: { color: INK, opacity: 0.25 }, width: 1 }, ...o }, t(label, 15, "semibold"));
    if (!small && ctx.state.mode === "prep") return prep(ctx, root);
    if (!items.length)
      return VStack({ ...root, spacing: 8 }, small || f === "medium" ? null : Icon("basket", { font: 28, style: "duotone", color: INK, fill: CHIP, label: "Panier vide" }), t("Liste vide", 17, "semibold"), second("Rien à acheter", 15), Spacer({ minLength: 0 }),
        small ? Button({ action: "refresh" }, btnText("Actualiser", { margin: { leading: -4, bottom: -4 } }))
          : HStack({ spacing: 8, maxWidth: "infinity", margin: { horizontal: -4, bottom: -4 } }, main("Préparer la liste", "edit", undefined, { background: CHIP, maxWidth: "infinity" }), Button({ action: "refresh" }, btnText("Actualiser", { height: 40 }))));
    if (!left)
      return VStack({ ...root, spacing: 8 }, small || f === "medium" ? null : Icon("check-circle", { font: 28, style: "fill", color: CHIP, label: "Tout est pris" }), t(small ? "Tout pris !" : "Tout est pris !", 17, "bold"), second(items.length + (items.length > 1 ? " articles" : " article"), 15), Spacer({ minLength: 0 }),
        small ? main("Recommencer", "reset", undefined, { background: CHIP, height: 36, maxWidth: "infinity", padding: { horizontal: 8 }, margin: { horizontal: -4, bottom: -4 } })
          : HStack({ spacing: 8, maxWidth: "infinity", margin: { horizontal: -4, bottom: -4 } }, main("Nouvelle liste", "fresh", undefined, { background: CHIP, maxWidth: "infinity" }), Button({ action: "reset" }, btnText("Même liste", { height: 40 }))));
    const firsts = new Set(items.filter((i, k) => k === 0 || items[k - 1].aisle !== i.aisle).map(i => i.name));
    const chip = (i, on) => t(NAME[i.aisle], 15, "semibold", { color: CHIPINK, background: CHIP, cornerRadius: 8, padding: { horizontal: 8 }, height: 28, hidden: !on });
    const ring = on => Icon(on ? "check-circle" : "circle", { font: 20, style: on ? "fill" : "regular", color: on ? CHIP : { color: INK, opacity: 0.6 }, label: on ? "Pris" : "À prendre" });
    const row = h => i => { const on = got.includes(i.name);
      return Button({ action: "toggle", args: { name: i.name } }, HStack({ spacing: 12, height: h, maxWidth: "infinity" }, ring(on), on ? second(i.name, 15, LEFT) : t(i.name, 15, "semibold", LEFT), chip(i, firsts.has(i.name)))); };
    if (small) { const next = open[0];
      return VStack({ ...root, spacing: 4 }, second("Courses", 15), t(left + " à prendre", 17, "bold", { minScale: 0.8, contentTransition: "numericText", accentable: true }), second(NAME[next.aisle], 15), Spacer({ minLength: 0 }),
        Button({ action: "toggle", args: { name: next.name } }, HStack({ spacing: 8, height: 40, padding: { horizontal: 12 }, background: WELL, cornerRadius: 16, maxWidth: "infinity", margin: { horizontal: -4, bottom: -4 } }, ring(false), t(next.name, 13, "semibold", { lineLimit: 2, ...LEFT })))); }
    const aisles = AISLES.map(([k, name]) => [k, name, open.filter(i => i.aisle === k).length]).filter(a => a[2] > 0).slice(0, 6);
    const tiles = w => { const tw = (w - 16) / 3;
      const tile = ([k, name, n], j) => VStack({ spacing: 2, width: tw, height: 44, background: j === 0 ? CHIP : WELL, cornerRadius: 10, border: j === 0 ? { color: INK, width: 2 } : undefined }, t(name, 13, "semibold", { color: j === 0 ? CHIPINK : INK }), t(String(n), 15, "bold", { color: j === 0 ? CHIPINK : INK }));
      const r1 = aisles.slice(0, 3), r2 = aisles.slice(3, 6);
      return VStack({ align: "leading", spacing: 8, height: 96 }, HStack({ spacing: 8 }, r1.map(tile)), HStack({ spacing: 8, hidden: !r2.length, height: 44 }, r2.map((a, j) => tile(a, j + 3)))); };
    const listWith = (head, avail, pitch) => { const n = Math.max(2, Math.min(12, Math.floor(avail / pitch)));
      return ZStack({ align: "topTrailing", ...FULL }, List({ id: "courses", spacing: 0 }, Header({ height: 40, align: "center", padding: { trailing: 76 } }, t(head, 20, "bold", { ...LEFT, minScale: 0.8 })), items.map(row(avail / n))), tools); };
    const flat = { ...root, padding: { top: 0, horizontal: 4, bottom: 4 } };
    if (f === "medium") return VStack(flat, listWith(title, H - 76, 43));
    if (f === "large") return VStack(flat, listWith(title, H - 76, 40));
    if (f === "extraLarge") return VStack({ ...root, spacing: 12 }, tiles(W - 40), listWith(title, H - 196, 40));
    return HStack({ ...flat, spacing: 32, align: "top" },
      VStack({ align: "leading", spacing: 12, ...FULL, frameAlign: "topLeading", padding: { top: 4 } },
        VStack({ align: "leading", spacing: 2 }, second("Courses", 15), t(left + " à prendre", 34, "bold", { minScale: 0.8, contentTransition: "numericText", accentable: true })), tiles((W - 40 - 32) / 2), Spacer({ minLength: 0 })),
      listWith("Liste", H - 76, 40));
  },
};

// Prep mode: the usual products, one aisle at a time, the person's own first in "Perso". A tap puts one on the list or takes it off
function prep(ctx, root) {
  const f = ctx.family, W = ctx.width, H = ctx.height, items = ctx.state.items || [], medium = f === "medium", wide = f === "extraWide";
  const { per, aisle, all, from } = pageOf(ctx, f), has = n => items.some(i => i.name === n);
  const w = wide ? (W - 72) / 2 : W - 40, cols = medium ? 3 : 2, gap = 8, cw = (w - gap * (cols - 1)) / cols;
  const product = h => name => { const on = has(name);
    return Button({ action: "pick", args: { name, aisle } }, medium
      ? HStack({ spacing: 4, width: cw, height: h }, Icon(on ? "check-circle" : "circle", { font: 16, style: on ? "fill" : "regular", color: on ? CHIP : { color: INK, opacity: 0.6 }, label: on ? "Sur la liste" : "À ajouter" }), t(name, 13, "semibold", { lineLimit: 2, ...LEFT }))
      : HStack({ spacing: 8, width: cw, height: h, padding: { horizontal: 12 }, background: on ? CHIP : WELL, cornerRadius: 10 }, Icon(on ? "check" : "plus", { font: 15, style: "bold", color: on ? CHIPINK : { color: INK, opacity: 0.7 }, label: on ? "Sur la liste" : "À ajouter" }), t(name, name.length > 10 ? 13 : 15, on ? "bold" : "semibold", { color: on ? CHIPINK : INK, lineLimit: 2, lineGap: 0, ...LEFT }))); };
  const grid = height => { const rows = per / cols, h = (height - gap * (rows - 1)) / rows, shown = all.slice(from, from + per);
    return VStack({ align: "leading", spacing: gap, width: w, height, frameAlign: "topLeading" }, Array.from({ length: rows }, (_, r) => shown.slice(r * cols, r * cols + cols)).filter(r => r.length).map(r => HStack({ spacing: gap }, r.map(product(h))))); };
  const arrow = (icon, label, by) => Button({ action: "turn", args: { by } }, Icon(icon, { label, font: 17, color: INK, width: 32, height: 36, background: WELL, cornerRadius: 10 }));
  const go = main("Mode course", "shop", undefined, { background: CHIP, height: 36, padding: { horizontal: 12 } });
  const bar = HStack({ spacing: 4, width: w, height: 36 }, arrow("caret-left", "Précédent", -1), t(NAME[aisle], 17, "bold", { width: 76, textAlign: "center", minScale: 0.8 }), arrow("caret-right", "Suivant", 1), Spacer({ minLength: 4 }), go);
  const count = items.length >= MAX ? "Liste pleine, 40 articles" : items.length + (items.length > 1 ? " articles" : " article") + " sur la liste";
  const picker = (pw, h) => { const one = ([k, name]) => { const on = k === aisle, n = items.filter(i => i.aisle === k).length;
      return Button({ action: "aisle", args: { key: k } }, HStack({ spacing: 4, width: (pw - gap) / 2, height: h, padding: { horizontal: 12 }, background: on ? CHIP : WELL, cornerRadius: 10 }, t(name, 15, on ? "bold" : "semibold", { color: on ? CHIPINK : INK, ...LEFT }), t(n, 15, "bold", { color: on ? CHIPINK : INK, hidden: !n }), Icon(on ? "caret-down" : "caret-right", { font: 13, color: on ? CHIPINK : INK, label: on ? "Rayon ouvert" : "Ouvrir le rayon" }))); };
    return VStack({ spacing: gap }, [0, 2, 4, 6, 8].map(i => HStack({ spacing: gap }, AISLES.slice(i, i + 2).map(one)))); };
  if (medium) return VStack({ ...root, spacing: 8 }, bar, grid(H - 84));
  if (f === "large") return VStack({ ...root, spacing: 8 }, bar, grid(H - 110), second(count, 15, { height: 18 }));
  if (f === "extraLarge") return VStack({ ...root, spacing: 12 }, picker(w, 32), bar, grid(H - 40 - 192 - 36 - 24));
  return HStack({ ...root, spacing: 32, align: "top" },
    VStack({ align: "leading", spacing: 12, width: w }, VStack({ align: "leading", spacing: 2, height: 62 }, second("Sur la liste", 15), t(items.length + (items.length > 1 ? " articles" : " article"), 34, "bold", { minScale: 0.8, contentTransition: "numericText", accentable: true })), picker(w, (H - 40 - 74 - 32) / 5)),
    VStack({ align: "leading", spacing: 8, width: w }, bar, grid(H - 84)));
}
