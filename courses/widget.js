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
const AISLES = [["fruits", "Fruits"], ["pain", "Pain"], ["viande", "Viande"], ["frais", "Frais"], ["epicerie", "Placard"], ["snacks", "Apéro"], ["boissons", "Boisson"], ["surgeles", "Surgelé"], ["maison", "Maison"], ["autre", "Autre"]];
const ORDER = Object.fromEntries(AISLES.map(([k], i) => [k, i])), NAME = Object.fromEntries(AISLES);

widget = {
  layout: 2,
  initialState: { items: [], got: [], at: "" },
  refreshMinutes: 60,
  async load(ctx) {
    const d = storage.get("data", null), list = Array.isArray(d?.items) ? d.items : [];
    const items = list.filter(i => i && i.name).slice(0, 40).map(i => ({ name: String(i.name), aisle: ORDER[i.aisle] !== undefined ? i.aisle : "autre" }));
    ctx.state.items = items.map((i, k) => ({ ...i, k })).sort((a, b) => ORDER[a.aisle] - ORDER[b.aisle] || a.k - b.k).map(({ name, aisle }) => ({ name, aisle }));
    ctx.state.got = (ctx.state.got || []).filter(n => items.some(i => i.name === n));
    ctx.state.at = String(d?.at || "");
  },
  actions: {
    toggle(ctx, a) { const g = ctx.state.got || []; ctx.state.got = g.includes(a?.name) ? g.filter(n => n !== a.name) : [...g, a.name]; },
    reset(ctx) { ctx.state.got = []; },
    async refresh(ctx) { await widget.load(ctx); },
  },
  extraWide: ctx => widget.render(ctx),
  render(ctx) {
    const f = ctx.family, W = ctx.width, H = ctx.height, items = ctx.state.items || [], got = ctx.state.got || [];
    const open = items.filter(i => !got.includes(i.name)), left = open.length, small = f === "small";
    const root = { ...base, design: "rounded", align: "leading", spacing: 0 };
    const title = small ? "Courses" : left + " à prendre";
    const refresh = round("arrow-clockwise", "Actualiser", "refresh", undefined, { height: 40, frameAlign: "trailing" });
    const btnText = (label, o = {}) => HStack({ spacing: 6, height: 36, padding: { horizontal: 12 }, clip: "capsule", border: { color: { color: INK, opacity: 0.25 }, width: 1 }, ...o }, t(label, 15, "semibold"));
    if (!items.length)
      return VStack({ ...root, spacing: 8 }, small || f === "medium" ? null : Icon("basket", { font: 28, style: "duotone", color: INK, fill: CHIP, label: "Panier vide" }), t("Liste vide", 17, "semibold"), second("Rien à acheter", 15), Spacer({ minLength: 0 }),
        Button({ action: "refresh" }, btnText("Actualiser", { margin: { leading: -4, bottom: -4 } })));
    if (!left)
      return VStack({ ...root, spacing: 8 }, small || f === "medium" ? null : Icon("check-circle", { font: 28, style: "fill", color: CHIP, label: "Tout est pris" }), t(small ? "Tout pris !" : "Tout est pris !", 17, "bold"), second(items.length + " articles", 15), Spacer({ minLength: 0 }),
        main(small ? "Recommencer" : "Nouvelle liste", "reset", undefined, { background: CHIP, height: small ? 36 : 40, maxWidth: "infinity", padding: { horizontal: 8 }, margin: { horizontal: -4, bottom: -4 } }));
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
      return ZStack({ align: "topTrailing", ...FULL }, List({ id: "courses", spacing: 0 }, Header({ height: 40, align: "center", padding: { trailing: 32 } }, t(head, 20, "bold", { ...LEFT, minScale: 0.8 })), items.map(row(avail / n))), refresh); };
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
