const FULL = { maxWidth: "infinity", maxHeight: "infinity" };
const system = ({ ground = { light: "#FFFFFF", dark: "#1F1F1F" }, well = { light: "#F4F4F4", dark: "#2C2C2C" }, ink = { light: "#1A1A1A", dark: "#EFEFEF" }, gray = { light: "#1A1A1AB3", dark: "#EFEFEFB3" }, accent = ink, muted = { light: "#1A1A1A9E", dark: "#EFEFEF8C" } } = {}) => {
  const t = (s, font, weight, o = {}) => Text(String(s), { font, weight, color: ink, lineLimit: 1, ...o });
  return { ground, well, ink, gray, accent, muted, t, second: (s, font = 15, o = {}) => t(s, font, "regular", { color: gray, ...o }),
    root: { containerBackground: { linear: [ground, ground] }, tint: accent, color: ink, lineGap: 3, padding: 4, ...FULL } }; };
const LEFT = { maxWidth: "infinity", frameAlign: "leading" };
const GROUND = "#111512", COVER = "#3FBF8A", OPEN = "#262B27", AMBER = "#F2B33D", INK = "#E8F0EA", RED = "#E0483C";
const NUM = [null, "#7CC4FF", "#8EE07A", "#FF8A7A", "#C9A2FF", "#F2B33D", "#6FE3E3", "#E8F0EA", "#B8C0BA"];
const { t, second, root: base } = system({ ground: GROUND, well: OPEN, ink: INK, gray: "#E8F0EAB3", accent: COVER, muted: "#E8F0EA8C" });

// board per family: columns, rows, mines
const CFG = { small: [4, 3, 2], medium: [6, 4, 4], large: [8, 7, 9], extraLarge: [8, 10, 13], extraWide: [10, 8, 13] };
const cfgOf = f => CFG[f] || CFG.medium;
const fresh = f => { const [c, r] = cfgOf(f); return { cells: "c".repeat(c * r), mines: null, status: "new", hit: -1, start: 0, end: 0, flag: false }; };
const gameOf = ctx => ctx.state.games?.[ctx.family] || fresh(ctx.family);
const statsOf = ctx => ctx.state.stats?.[ctx.family] || { wins: 0, streak: 0, best: 0 };
const around = (i, c, r) => { const x = i % c, y = Math.floor(i / c), out = [];
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const nx = x + dx, ny = y + dy; if ((dx || dy) && nx >= 0 && ny >= 0 && nx < c && ny < r) out.push(ny * c + nx); }
  return out; };
const countsOf = (g, c, r) => { const m = new Set(g.mines || []); return Array.from({ length: c * r }, (_, i) => around(i, c, r).filter(j => m.has(j)).length); };
const fmt = ms => { const s = Math.max(0, Math.round(ms / 1000)); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); };
const plural = (n, w) => n + " " + w + (Math.abs(n) > 1 ? "s" : "");

const own = ctx => { const s = ctx.state; s.games = s.games || {}; s.stats = s.stats || {};
  if (!s.games[ctx.family]) s.games[ctx.family] = fresh(ctx.family);
  if (!s.stats[ctx.family]) s.stats[ctx.family] = { wins: 0, streak: 0, best: 0 };
  return [s.games[ctx.family], s.stats[ctx.family]]; };

widget = {
  layout: 2,
  initialState: { games: {}, stats: {} },
  leftOut: { small: ["toggleFlag"] },
  actions: {
    tap(ctx, args) {
      const [g, st] = own(ctx), [c, r, n] = cfgOf(ctx.family), i = args?.i;
      if (g.status === "lost" || g.status === "won" || !(i >= 0 && i < c * r)) return;
      const cells = g.cells.split("");
      if (cells[i] === "o") return;
      if (g.flag || cells[i] === "f") { cells[i] = cells[i] === "f" ? "c" : "f"; g.cells = cells.join(""); return; }
      if (!g.mines) {
        const keep = new Set([i, ...around(i, c, r)]), pool = [];
        for (let j = 0; j < c * r; j++) if (!keep.has(j)) pool.push(j);
        const from = pool.length >= n ? pool : Array.from({ length: c * r }, (_, j) => j).filter(j => j !== i);
        for (let k = from.length - 1; k > 0; k--) { const m = Math.floor(Math.random() * (k + 1)); [from[k], from[m]] = [from[m], from[k]]; }
        g.mines = from.slice(0, n); g.status = "play"; g.start = ctx.now;
      }
      const mines = new Set(g.mines);
      if (mines.has(i)) { g.status = "lost"; g.hit = i; g.end = ctx.now; g.cells = cells.join(""); st.streak = 0; return; }
      const counts = countsOf(g, c, r), stack = [i];
      while (stack.length) { const j = stack.pop(); if (cells[j] === "o") continue; cells[j] = "o"; if (counts[j] === 0) for (const k of around(j, c, r)) if (cells[k] !== "o" && !mines.has(k)) stack.push(k); }
      g.cells = cells.join("");
      if (cells.filter(x => x === "o").length === c * r - n) {
        g.status = "won"; g.end = ctx.now; g.cells = cells.map((x, j) => (mines.has(j) ? "f" : x)).join("");
        const time = g.end - g.start; st.wins += 1; st.streak += 1; st.best = st.best ? Math.min(st.best, time) : time;
      }
    },
    toggleFlag(ctx) { const [g] = own(ctx); if (g.status === "new" || g.status === "play") g.flag = !g.flag; },
    restart(ctx) { const [g] = own(ctx); ctx.state.games[ctx.family] = fresh(ctx.family); },
  },
  extraWide: ctx => widget.render(ctx),
  render(ctx) {
    const f = ctx.family, W = ctx.width, H = ctx.height, g = gameOf(ctx), st = statsOf(ctx), [c, r, n] = cfgOf(f);
    const over = g.status === "lost" || g.status === "won", flags = g.cells.split("").filter(x => x === "f").length;
    const word = g.status === "lost" ? "Boum !" : g.status === "won" ? "Gagné !" : plural(n - flags, "mine");
    const counts = countsOf(g, c, r), mines = new Set(g.mines || []);
    const tile = (size, fill, kid, label) => ZStack({ width: size, height: size, label }, RoundedRectangle({ radius: Math.round(size / 5), fill, width: size - 3, height: size - 3 }), kid);
    const cell = (i, size) => {
      const s = g.cells[i], x = i % c + 1, y = Math.floor(i / c) + 1, where = "Ligne " + y + ", colonne " + x;
      if (s === "o") { const k = counts[i]; return tile(size, OPEN, k ? Text(String(k), { font: 17, weight: "bold", color: NUM[k] }) : null, where + (k ? ", " + k : ", vide")); }
      if (g.status === "lost" && mines.has(i)) { const hit = i === g.hit; return tile(size, hit ? RED : OPEN, Icon("bomb", { font: 17, style: "fill", color: hit ? "#FFFFFF" : INK }), where + (hit ? ", mine touchée" : ", mine")); }
      const flagIcon = s === "f" ? Icon("flag", { font: 17, style: "fill", color: GROUND }) : null;
      if (over) return tile(size, COVER, flagIcon, where + (s === "f" ? ", drapeau" : ", couverte"));
      return Button({ action: "tap", args: { i } }, tile(size, COVER, flagIcon, where + (s === "f" ? ", drapeau" : ", couverte")));
    };
    const board = (size, o = {}) => VStack({ spacing: 0, ...o }, Array.from({ length: r }, (_, y) => HStack({ spacing: 0 }, Array.from({ length: c }, (_, x) => cell(y * c + x, size)))));
    const ring = (kid, on, fill) => ZStack({ width: 32, height: 32 }, on ? Circle({ fill }) : Circle({ stroke: { color: INK, opacity: 0.3 }, lineWidth: 1 }), kid);
    const flagBtn = Button({ action: "toggleFlag", hidden: over }, ring(Icon("flag", { label: g.flag ? "Mode drapeau activé" : "Mode drapeau désactivé", font: 17, weight: "bold", style: g.flag ? "fill" : undefined, color: g.flag ? GROUND : INK }), g.flag, AMBER));
    const newBtn = Button({ action: "restart" }, ring(Icon("arrow-counter-clockwise", { label: "Nouvelle partie", font: 17, weight: "bold", color: over ? GROUND : INK }), over, COVER));
    const time = g.status === "play" ? Text({ date: g.start, style: "timer", font: 13, weight: "semibold", monospacedDigit: true, fixedSize: true, color: INK }) : t(over ? fmt(g.end - g.start) : "0:00", 13, "semibold");
    const best = st.best ? fmt(st.best) : "–";
    const root = { ...base, design: "rounded" };
    const head = (font, o = {}) => t(word, font, "bold", { contentTransition: "numericText", accentable: true, minScale: 0.8, ...LEFT, ...o });
    const col = (label, value, font, lf = 13) => VStack({ align: "leading", spacing: 2, ...LEFT }, second(label, lf), typeof value === "string" ? t(value, font, "semibold", { monospacedDigit: true }) : value);

    if (f === "small") {
      const size = Math.min(Math.floor((W - 32) / c), Math.floor((H - 32 - 34) / r));
      return VStack({ ...root, spacing: 2 },
        HStack({ height: 32, spacing: 8, margin: { horizontal: -4, top: -4 } }, head(15, { padding: { leading: 4 } }), newBtn),
        board(size, { margin: { bottom: -4, horizontal: -4 } }));
    }
    if (f === "medium") {
      const size = Math.floor((H - 32) / r);
      return HStack({ ...root, spacing: 12 },
        VStack({ align: "leading", spacing: 8, ...FULL, frameAlign: "topLeading" },
          head(15),
          VStack({ align: "leading", spacing: 4 }, second("Victoires " + st.wins, 13), second("Série " + st.streak, 13), second("Record " + best, 13)),
          Spacer({ minLength: 0 }),
          HStack({ spacing: 8, margin: { leading: -4, bottom: -4 } }, flagBtn, newBtn)),
        board(size, { margin: { vertical: -4, trailing: -4 } }));
    }
    const stats = (font, h, lf) => HStack({ spacing: 12, height: h, maxWidth: "infinity" }, col("Victoires", String(st.wins), font, lf), col("Série", String(st.streak), font, lf), col("Record", best, font, lf), col("Temps", font > 13 && g.status !== "play" ? t(over ? fmt(g.end - g.start) : "0:00", font, "semibold", { monospacedDigit: true }) : time, font, lf));
    if (f === "extraWide") {
      const size = Math.floor((H - 32) / r);
      return HStack({ ...root, spacing: 32 },
        board(size, { margin: { vertical: -4, leading: -4 } }),
        VStack({ align: "leading", spacing: 16, ...FULL, frameAlign: "topLeading" },
          HStack({ height: 40, spacing: 8, margin: { trailing: -4 } }, head(28), flagBtn, newBtn),
          HStack({ spacing: 12, maxWidth: "infinity" }, col("Victoires", String(st.wins), 20, 15), col("Série", String(st.streak), 20, 15)),
          HStack({ spacing: 12, maxWidth: "infinity" }, col("Record", best, 20, 15), col("Temps", g.status === "play" ? time : t(over ? fmt(g.end - g.start) : "0:00", 20, "semibold", { monospacedDigit: true }), 20, 15)),
          Spacer({ minLength: 0 })));
    }
    const xl = f === "extraLarge", sh = 36, sf = 15, lf = 13;
    const size = Math.min(Math.floor((W - 32) / c), Math.floor((H - 36 - 32 - 12 - sh - 12) / r));
    return VStack({ ...root, spacing: 0 },
      VStack({ spacing: 12, maxWidth: "infinity" },
        HStack({ height: 32, spacing: 8, margin: { trailing: -4 } }, head(20), flagBtn, newBtn),
        stats(sf, sh, lf),
        board(size, { margin: { horizontal: -4 } })),
      Spacer({ minLength: 0 }));
  },
};
