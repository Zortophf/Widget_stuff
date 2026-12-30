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
const partsOf = day => { const d = new Date(day * DAY); return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, n: d.getUTCDate(), weekday: d.getUTCDay() }; };
const sayDay = (day, locale, options = { weekday: "short", month: "short", day: "numeric" }) => formatOf(locale, { ...options, timeZone: "UTC" }).format(new Date(day * DAY));
const daysFrom = (first, n) => Array.from({ length: n }, (_, i) => first + i);
const midnights = (now, n = 3) => Array.from({ length: n }, (_, i) => { const d = new Date(now); return { at: new Date(d.getFullYear(), d.getMonth(), d.getDate() + i + 1).getTime() + 1000, state: {} }; });
const streak = (markOf, today) => { if (markOf(today) === false) return 0; let n = 0; for (let day = markOf(today) ? today : today - 1; markOf(day) && n < 3660; day--) n++; return n; };
const bestStreak = (markOf, first, today) => { let best = 0, run = 0; for (let day = first; day <= today; day++) { run = markOf(day) ? run + 1 : 0; best = Math.max(best, run); } return best; };
const settingsOf = ctx => ctx.settings ?? Object.fromEntries(Object.entries(widget.settings).map(([key, s]) => [key, s.default]));

const P = (light, dark) => ({ light, dark }), LEFT = { maxWidth: "infinity", frameAlign: "leading" }, WIDE = { maxWidth: "infinity" }, LOW = { horizontal: -4, bottom: -4 };
const GROUND = P("#FFBFDC", "#3E162B"), ACCENT = P("#800953", "#FFA9D2"), INK = P("#331123", "#FFECF4");
const { t, second, main, quiet, round, tile, hero, pair, root } = system({ ground: GROUND, well: P("#FFA3CF", "#53223B"), ink: INK, gray: P("#331123BF", "#FFECF4B8"), accent: ACCENT, muted: P("#331123B8", "#FFECF49E") });
const KINDS = ["Thème", "Objet", "Couleur", "Technique", "Contrainte", "Nature", "Ville"];
const LISTS = [
  ["Le reflet", "Les ombres", "Le mouvement", "La symétrie", "Les lignes", "Le contre-jour", "La texture", "Le minimalisme", "La répétition", "La solitude", "La vitesse", "L'attente", "La nature en ville", "Les mains", "Le chaos", "La géométrie", "Le silence", "L'heure dorée", "La nuit", "La pluie", "Le temps qui passe", "La lumière d'une fenêtre", "Un cadre dans le cadre", "Les contrastes", "La foule", "Le vide", "Les courbes", "La perspective", "Le flou", "Le quotidien"],
  ["Une chaise", "Une porte", "Un escalier", "Une tasse", "Un vélo", "Une fenêtre", "Une clé", "Une feuille d'arbre", "Un panneau", "Une horloge", "Une chaussure", "Un livre", "Une flaque", "Un lampadaire", "Une bouteille", "Une fleur", "Un banc", "Une boîte aux lettres", "Une vieille voiture", "Des lunettes", "Une plante", "Un parapluie", "Un miroir", "Une boîte de conserve", "Un fruit", "Un nuage", "Une ombre portée", "Un graffiti", "Une vitrine", "Une enseigne lumineuse"],
  ["Du rouge", "Du jaune", "Du bleu", "Du vert", "De l'orange", "Du violet", "Du rose", "Noir et blanc", "Tout en blanc", "Du marron", "Du doré", "Deux couleurs seulement", "Des tons pastel", "Du néon", "Du turquoise", "Une seule couleur vive", "Du gris", "Deux couleurs opposées", "Du bordeaux", "Des tons chauds"],
  ["Une pose longue", "Un gros plan", "Vue d'en haut", "Vue d'en bas", "Un flou de bougé", "Un filé", "Une silhouette", "La règle des tiers", "Le sujet au centre", "Au grand angle", "Un arrière-plan flou", "Tout net, devant et derrière", "Un panoramique", "Un cadrage vertical", "Au format carré", "Une photo surexposée", "Une photo sous-exposée", "Un reflet dans l'eau", "À travers une vitre", "La mise au point manuelle"],
  ["Sans bouger d'où tu es", "Une seule photo, pas deux", "À hauteur de genou", "À 10 m de chez toi au plus", "Personne dans l'image", "Un inconnu, avec son accord", "Depuis un transport", "Avant 9 h", "Après le coucher du soleil", "Sans zoom", "Le sujet hors du centre", "Un détail de moins de 5 cm", "Sur ton trajet habituel", "En marchant", "Dans ta cuisine", "Au ras du sol", "Par une fenêtre", "Avec une seule lumière", "Sans regarder l'écran", "À 2 m du sujet, pas plus"],
  ["L'écorce d'un arbre", "Un insecte", "Un oiseau", "De la mousse", "Des gouttes de rosée", "Un coucher de soleil", "Un lever de soleil", "Le ciel et ses nuages", "Une fleur sauvage", "Des herbes hautes", "Un champignon", "Des feuilles mortes", "L'eau qui coule", "Une pierre", "Des racines", "Un arbre seul", "Le vent dans les arbres", "Un chemin de terre", "Une toile d'araignée", "La brume", "Un paysage et son horizon", "Des traces dans la terre", "Une branche nue", "Le reflet d'un lac", "Une plante dans le béton", "Des fruits sur l'arbre", "Les couleurs de la saison", "Un animal, de loin", "Le soleil dans les feuilles", "Une feuille à contre-jour"],
  ["Une façade", "Un passage piéton", "Les toits", "Un pont", "Une rue vide", "Une terrasse de café", "Un reflet dans une vitre", "Un escalier dehors", "Les lignes d'un immeuble", "Un arrêt de bus", "La ville la nuit", "Un marché", "Un chantier", "Un pochoir sur un mur", "Une bouche de métro", "Un feu tricolore", "Des vélos garés", "Une ruelle", "Une porte d'immeuble", "Un balcon", "La ville vue d'en haut", "Les passants", "Une place", "Les câbles et les fils", "Une vieille enseigne", "Les pavés", "Une gare", "Un parking", "Un mur coloré", "L'ombre des bâtiments"],
];
// What each challenge means, in a few words (32 letters at most). A challenge that has none takes the line of its kind
const WHY = {
  // Thème
  "Le reflet": "Une image renvoyée : eau, vitre…", "Les ombres": "L'ombre est le vrai sujet", "Le mouvement": "Montre que ça bouge", "La symétrie": "Deux moitiés pareilles",
  "Les lignes": "Des lignes guident le regard", "Le contre-jour": "Le soleil derrière le sujet", "La texture": "Une matière qu'on veut toucher", "Le minimalisme": "Peu d'éléments, beaucoup de vide",
  "La répétition": "Le même motif plusieurs fois", "La solitude": "Un seul sujet, isolé", "La vitesse": "Quelque chose qui va vite", "L'attente": "Une personne ou chose qui attend",
  "La nature en ville": "Du vert au milieu du béton", "Les mains": "Des mains en action", "Le chaos": "Du désordre, plein de choses", "La géométrie": "Des formes : cercles, carrés…",
  "Le silence": "Un lieu calme, sans agitation", "L'heure dorée": "Lumière dorée, tôt ou tard", "La nuit": "Une photo prise de nuit", "La pluie": "Pluie, gouttes ou sol mouillé",
  "Le temps qui passe": "Usure, rouille, vieux objets", "La lumière d'une fenêtre": "Sujet éclairé par une fenêtre", "Un cadre dans le cadre": "Sujet vu par une porte, un trou…",
  "Les contrastes": "Clair contre sombre, ou opposés", "La foule": "Beaucoup de gens ensemble", "Le vide": "Un grand espace vide autour", "Les courbes": "Des formes rondes ou sinueuses",
  "La perspective": "Des lignes qui filent au loin", "Le flou": "Une partie de l'image floue", "Le quotidien": "Un moment banal de ta journée",
  // Objet
  "Une chaise": "Une chaise, vide ou occupée", "Une porte": "Une porte qui a du caractère", "Un escalier": "Des marches et leurs lignes", "Une tasse": "Une tasse, pleine ou vide",
  "Un vélo": "Un vélo entier ou un détail", "Une fenêtre": "Une fenêtre, dedans ou dehors", "Une clé": "Une clé, de près", "Une feuille d'arbre": "Une feuille seule, de près",
  "Un panneau": "Un panneau de rue ou de route", "Une horloge": "Une horloge ou une montre", "Une chaussure": "Une chaussure, portée ou non", "Un livre": "Un livre, ouvert ou fermé",
  "Une flaque": "Une flaque et ce qu'elle reflète", "Un lampadaire": "Un lampadaire, jour ou nuit", "Une bouteille": "Une bouteille et sa transparence", "Une fleur": "Une fleur, de près ou en bouquet",
  "Un banc": "Un banc public, vide ou occupé", "Une boîte aux lettres": "La tienne ou celle d'une rue", "Une vieille voiture": "Une voiture ancienne ou usée", "Des lunettes": "Des lunettes, portées ou posées",
  "Une plante": "Une plante en pot ou dehors", "Un parapluie": "Un parapluie, ouvert ou fermé", "Un miroir": "Un miroir et ce qu'il montre", "Une boîte de conserve": "Une conserve, neuve ou rouillée",
  "Un fruit": "Un fruit entier ou coupé", "Un nuage": "Un nuage seul dans le ciel", "Une ombre portée": "L'ombre qu'un objet jette au sol", "Un graffiti": "Un tag ou une fresque sur un mur",
  "Une vitrine": "La vitrine d'une boutique", "Une enseigne lumineuse": "Une enseigne allumée, le soir",
  // Couleur
  "Du rouge": "Le rouge domine l'image", "Du jaune": "Le jaune domine l'image", "Du bleu": "Le bleu domine l'image", "Du vert": "Le vert domine l'image", "De l'orange": "L'orange domine l'image",
  "Du violet": "Le violet domine l'image", "Du rose": "Le rose domine l'image", "Noir et blanc": "Photo sans couleur (filtre Mono)", "Tout en blanc": "Un sujet blanc sur fond blanc",
  "Du marron": "Bois, terre, cuir : du marron", "Du doré": "Or, laiton ou lumière dorée", "Deux couleurs seulement": "Rien que deux couleurs à l'image", "Des tons pastel": "Des couleurs douces et pâles",
  "Du néon": "Lumières vives de néon, le soir", "Du turquoise": "Entre le bleu et le vert", "Une seule couleur vive": "Une touche vive dans du terne", "Du gris": "Béton, ciel gris, métal",
  "Deux couleurs opposées": "Comme bleu et orange", "Du bordeaux": "Un rouge foncé, comme le vin", "Des tons chauds": "Rouge, orange, jaune",
  // Technique
  "Une pose longue": "Pose lente : ce qui bouge file", "Un gros plan": "Tout près du sujet", "Vue d'en haut": "L'appareil au-dessus du sujet", "Vue d'en bas": "Le sujet vu par en dessous",
  "Un flou de bougé": "Bouge pendant la prise de vue", "Un filé": "Suis un sujet rapide : fond flou", "Une silhouette": "Sujet tout noir sur fond clair", "La règle des tiers": "Sujet sur un tiers de l'image",
  "Le sujet au centre": "Le sujet pile au milieu", "Au grand angle": "Objectif 0,5× : vue très large", "Un arrière-plan flou": "Mode Portrait : le fond est flou",
  "Tout net, devant et derrière": "Net de devant jusqu'au fond", "Un panoramique": "Mode Pano : vue très large", "Un cadrage vertical": "Le téléphone tenu droit",
  "Au format carré": "Une photo au format 1:1", "Une photo surexposée": "Très claire, presque blanche", "Une photo sous-exposée": "Très sombre, peu de lumière", "Un reflet dans l'eau": "Le sujet vu dans l'eau",
  "À travers une vitre": "Photo prise derrière une vitre", "La mise au point manuelle": "Touche l'écran : choisis le net",
  // Contrainte
  "Sans bouger d'où tu es": "Cherche sans faire un pas", "Une seule photo, pas deux": "Un seul essai, pas de rattrapage", "À hauteur de genou": "L'appareil au niveau du genou",
  "À 10 m de chez toi au plus": "Reste tout près de chez toi", "Personne dans l'image": "Aucune personne visible", "Un inconnu, avec son accord": "Demande-lui avant la photo",
  "Depuis un transport": "Depuis un bus, un train…", "Avant 9 h": "Prise avant 9 h du matin", "Après le coucher du soleil": "Prise une fois le soleil couché", "Sans zoom": "Rapproche-toi à pied",
  "Le sujet hors du centre": "Le sujet décalé sur un côté", "Un détail de moins de 5 cm": "Un tout petit détail, de près", "Sur ton trajet habituel": "Sur ton chemin de tous les jours",
  "En marchant": "Prise sans t'arrêter de marcher", "Dans ta cuisine": "Un sujet trouvé dans ta cuisine", "Au ras du sol": "L'appareil tout près du sol", "Par une fenêtre": "Ce qu'on voit depuis une fenêtre",
  "Avec une seule lumière": "Une seule lampe, ou le soleil", "Sans regarder l'écran": "Vise à l'aveugle, puis regarde", "À 2 m du sujet, pas plus": "Reste à moins de 2 m du sujet",
  // Nature
  "L'écorce d'un arbre": "La peau du tronc, de près", "Un insecte": "Une fourmi, une abeille, de près", "Un oiseau": "Un oiseau, posé ou en vol", "De la mousse": "La plante verte des pierres",
  "Des gouttes de rosée": "L'eau du matin sur l'herbe", "Un coucher de soleil": "Le ciel quand le soleil descend", "Un lever de soleil": "Le ciel quand le soleil se lève",
  "Le ciel et ses nuages": "Le ciel prend toute la place", "Une fleur sauvage": "Une fleur qui pousse seule", "Des herbes hautes": "De longues herbes, dans un champ", "Un champignon": "Un champignon, au ras du sol",
  "Des feuilles mortes": "Feuilles sèches tombées au sol", "L'eau qui coule": "Rivière, fontaine ou robinet", "Une pierre": "Un caillou ou un rocher, de près", "Des racines": "Les racines d'un arbre, à l'air",
  "Un arbre seul": "Un arbre isolé, en entier", "Le vent dans les arbres": "Montre le vent : branches pliées", "Un chemin de terre": "Un sentier qui file au loin",
  "Une toile d'araignée": "Une toile, idéalement avec rosée", "La brume": "Le brouillard qui voile tout", "Un paysage et son horizon": "Vue large avec l'horizon",
  "Des traces dans la terre": "Pas, pneus ou empreintes au sol", "Une branche nue": "Une branche sans feuilles", "Le reflet d'un lac": "Le paysage renvoyé par l'eau",
  "Une plante dans le béton": "Une plante qui perce le béton", "Des fruits sur l'arbre": "Des fruits encore accrochés", "Les couleurs de la saison": "Les teintes du moment de l'année",
  "Un animal, de loin": "Un animal, sans le déranger", "Le soleil dans les feuilles": "Lumière à travers le feuillage", "Une feuille à contre-jour": "Le soleil derrière la feuille",
  // Ville
  "Une façade": "Le devant d'un bâtiment", "Un passage piéton": "Les bandes blanches au sol", "Les toits": "Les toits, d'en haut si possible", "Un pont": "Un pont, dessus ou dessous",
  "Une rue vide": "Une rue sans personne", "Une terrasse de café": "Tables et chaises dehors", "Un reflet dans une vitre": "La rue renvoyée par une vitre", "Un escalier dehors": "Des marches en plein air",
  "Les lignes d'un immeuble": "Les traits droits d'un bâtiment", "Un arrêt de bus": "L'abri ou le poteau d'un arrêt", "La ville la nuit": "Rues éclairées, une fois la nuit",
  "Un marché": "Étals, produits ou marchands", "Un chantier": "Grues, engins ou palissades", "Un pochoir sur un mur": "Dessin peint avec un gabarit", "Une bouche de métro": "L'entrée d'une station de métro",
  "Un feu tricolore": "Un feu rouge, orange ou vert", "Des vélos garés": "Des vélos alignés ou attachés", "Une ruelle": "Une petite rue étroite", "Une porte d'immeuble": "L'entrée d'un immeuble",
  "Un balcon": "Un balcon, vu de la rue", "La ville vue d'en haut": "Depuis un toit, une colline…", "Les passants": "Les gens qui marchent en ville", "Une place": "Une place et ce qui s'y passe",
  "Les câbles et les fils": "Fils électriques, câbles", "Une vieille enseigne": "Une enseigne ancienne, usée", "Les pavés": "Les pierres d'une rue pavée", "Une gare": "Quais, trains ou grand hall",
  "Un parking": "Voitures, lignes au sol, béton", "Un mur coloré": "Un mur peint de couleurs vives", "L'ombre des bâtiments": "L'ombre des immeubles au sol",
};
const KIND_WHY = { "Thème": "Une idée à montrer en photo", "Objet": "Cet objet est le sujet principal", "Couleur": "Cette couleur domine l'image", "Technique": "Une façon de prendre la photo",
  "Contrainte": "Une règle à suivre pour la photo", "Nature": "Trouve-le et fais-en le sujet", "Ville": "Trouve-le et fais-en le sujet" };
const whyOf = c => WHY[c.text] ?? KIND_WHY[c.kind];
const ALL = KINDS.flatMap((kind, k) => LISTS[k].map(text => ({ kind, text })));
const ONLY = { "Tout": null, "Thèmes": "Thème", "Objets": "Objet", "Couleurs": "Couleur", "Techniques": "Technique", "Contraintes": "Contrainte", "Nature": "Nature", "Ville": "Ville" };
const gcd = (a, b) => (b ? gcd(b, a % b) : a);
const todayOf = ctx => dayOf(ctx.now, ctx.timeZone);
// 3 proposals a day, from a fixed shuffle of the list, so that none comes back before all have come. The person picks the one that they can do
const PICKS = 3, COMBO = 5;
const proposalsOf = (ctx, day) => {
  const kind = ONLY[settingsOf(ctx).option] ?? null, list = kind ? ALL.filter(c => c.kind === kind) : ALL, n = list.length;
  const step = [37, 41, 43, 47, 53].find(a => gcd(a, n) === 1);
  return daysFrom(0, PICKS).map(k => ({ ...list[(((day * PICKS + k) * step) % n + n) % n], k }));
};
const shownOf = (ctx, day) => { const s = ctx.state.skip || {}; return s.day === day ? ((s.n % PICKS) + PICKS) % PICKS : 0; };
const challengeOf = (ctx, day) => proposalsOf(ctx, day)[shownOf(ctx, day)];
// Points: 1 for each challenge done, 5 when the 3 are on 1 photo. `marks` keeps them by day; a day in `done` with no mark (older version) is 1 point
const markOf = (ctx, day) => (ctx.state.marks || {})[day] ?? ((ctx.state.done || []).includes(day) ? { picks: [0], combo: false } : { picks: [], combo: false });
const ptsOf = m => (m.combo ? COMBO : (m.picks || []).length);
const setMark = (ctx, day, m) => {
  const marks = Object.fromEntries(Object.entries(ctx.state.marks || {}).filter(([d]) => +d > day - 400 && +d !== day)), empty = !ptsOf(m);
  if (!empty) marks[day] = { picks: [...new Set(m.picks || [])].sort(), combo: !!m.combo };
  const done = (ctx.state.done || []).filter(d => d !== day && d > day - 400);
  ctx.state.marks = marks; ctx.state.done = empty ? done : [...done, day];
};
const statsOf = ctx => { const done = new Set(ctx.state.done || []), today = todayOf(ctx), mark = d => done.has(d) || undefined, m = markOf(ctx, today);
  const total = [...done].reduce((sum, d) => sum + ptsOf(markOf(ctx, d)), 0);
  return { done, today, m, todayPts: ptsOf(m), isDone: done.has(today), total, run: streak(mark, today), best: bestStreak(mark, Math.min(today, ...done), today), month: daysFrom(today - 29, 30).filter(d => done.has(d)).length }; };
const daysWord = n => n + (n > 1 ? " jours" : " jour"), monthWord = n => n + (n > 1 ? " jours réussis" : " jour réussi") + " en 30 jours", ptsWord = n => n + (n > 1 ? " pts" : " pt");

widget = {
  layout: 2,
  settings: {
    option: { title: "Type de défi", type: "list", choices: Object.keys(ONLY), default: "Tout" },
  },
  initialState: { done: [], skip: null, marks: {}, help: false },
  refreshMinutes: 720,
  timeline(ctx) { return midnights(ctx.now); },
  actions: {
    // Ticks 1 challenge of today on or off (1 point each)
    pick(ctx, a) { const today = todayOf(ctx), m = markOf(ctx, today), k = ((a?.k ?? 0) % PICKS + PICKS) % PICKS;
      const picks = m.combo ? daysFrom(0, PICKS).filter(x => x !== k) : m.picks.includes(k) ? m.picks.filter(x => x !== k) : [...m.picks, k];
      setMark(ctx, today, { picks, combo: false }); },
    // The 3 challenges on the same photo: 5 points
    combo(ctx) { const today = todayOf(ctx), m = markOf(ctx, today); setMark(ctx, today, m.combo ? { picks: [], combo: false } : { picks: daysFrom(0, PICKS), combo: true }); },
    log(ctx) { const today = todayOf(ctx); if (!ptsOf(markOf(ctx, today))) setMark(ctx, today, { picks: [shownOf(ctx, today)], combo: false }); },
    next(ctx) { const today = todayOf(ctx); ctx.state.skip = { day: today, n: (shownOf(ctx, today) + 1) % PICKS }; },
    // Shows what each challenge means, in place of its name, until a second tap
    help(ctx) { ctx.state.help = !ctx.state.help; },
  },
  leftOut: { small: ["combo", "help"], medium: ["combo"], large: ["next"], extraLarge: ["next"] },   // large and up show the 3 proposals at once
  extraWide: ctx => widget.render(ctx),
  render(ctx) {
    const f = ctx.family, W = ctx.width, H = ctx.height, st = statsOf(ctx), c = challengeOf(ctx, st.today), m = st.m, why = !!ctx.state.help;
    const col = { ...root, align: "leading", spacing: 0 }, gap = n => Spacer({ minLength: n, maxHeight: n });
    const date = sayDay(st.today, ctx.locale, { day: "numeric", month: "long" }), has = k => m.combo || m.picks.includes(k);
    const doneBtn = (o = {}) => main(has(c.k) ? "Fait · 1 pt" : "C'est fait", "pick", { k: c.k }, { icon: has(c.k) ? "check-circle" : "camera", ...WIDE, ...o });
    const comboBtn = quiet(m.combo ? "Combo 5 pts" : "Les 3 en 1", "combo", undefined, { icon: m.combo ? "check-circle" : "sparkle", height: 40, width: 150 });
    const helpBtn = (o = {}) => round("question", why ? "Masquer les définitions" : "Voir les définitions", "help", undefined, { style: why ? "fill" : undefined, color: why ? ACCENT : { color: INK, opacity: 0.7 }, frameAlign: "trailing", ...o });
    const others = proposalsOf(ctx, st.today).filter(p => p.k !== c.k);
    // The other proposals of the day: a tap ticks one, 1 point each. With the definitions on, the second line says what it means
    const alt = p => { const on = has(p.k);
      return Button({ action: "pick", args: { k: p.k } }, HStack({ spacing: 12, height: 36, maxWidth: "infinity" },
        Icon(on ? "check-circle" : "circle", { font: 20, style: on ? "fill" : "regular", color: on ? ACCENT : { color: INK, opacity: 0.6 }, label: (on ? "Fait : " : "Pas fait : ") + p.text }),
        why ? VStack({ align: "leading", spacing: 0, maxWidth: "infinity", frameAlign: "leading" }, t(p.text, 15, "semibold", LEFT), second(whyOf(p), 13, LEFT))
          : VStack({ align: "leading", spacing: 0, maxWidth: "infinity", frameAlign: "leading" }, second("Choix " + (p.k + 1) + " · " + p.kind, 13), t(p.text, 15, "semibold", LEFT)))); };
    const alts = VStack({ spacing: 0, ...WIDE }, others.map(alt));
    // The motif: a slide mount. The thick frame holds the date, its window holds the challenge, or what it means
    const mount = (w, h, size, lines, dated = true) => ZStack({ width: w, height: h },
      RoundedRectangle({ radius: 16, fill: ACCENT }),
      VStack({ spacing: 0, width: w, height: h, padding: { horizontal: 10, top: 10, bottom: dated ? 0 : 10 } },
        VStack({ align: "leading", spacing: dated ? 4 : 8, padding: dated ? 12 : 10, background: GROUND, cornerRadius: 8, ...FULL, frameAlign: "topLeading" },
          why ? second(c.text, dated ? 15 : 13, { lineLimit: 2, ...LEFT }) : second("Choix " + (c.k + 1) + " · " + c.kind, 15, LEFT),
          why ? t(whyOf(c), dated ? 17 : 15, "semibold", { lineLimit: dated ? 2 : 3, ...LEFT }) : t(c.text, size, "bold", { lineLimit: lines, ...LEFT, accentable: true }), Spacer({ minLength: 0 })),
        dated ? t("Défi du " + date + (st.todayPts ? " · " + ptsWord(st.todayPts) : ""), 13, "semibold", { color: GROUND, height: 26 }) : null));
    const week = (w) => { const days = daysFrom(st.today - 6, 7), cw = w / 7;
      return HStack({ spacing: 0, width: w, label: st.run ? "Série de " + daysWord(st.run) : "Aucun défi cette semaine" }, days.map(d => { const on = st.done.has(d), now = d === st.today;
        return VStack({ spacing: 6, width: cw }, t(sayDay(d, ctx.locale, { weekday: "narrow" }), 13, now ? "bold" : "regular", { color: now ? INK : { color: INK, opacity: 0.7 }, label: sayDay(d, ctx.locale, { weekday: "long" }) + (on ? ", " + ptsWord(ptsOf(markOf(ctx, d))) : ", pas fait") }),
          ZStack({ width: 20, height: 20 }, Circle({ fill: on ? ACCENT : { color: INK, opacity: 0.18 } }), now && !on ? Circle({ stroke: ACCENT, lineWidth: 2 }) : null)); })); };
    const history = (w, h) => Dots({ data: daysFrom(st.today - 41, 42).map(d => (st.done.has(d) ? Math.max(0.4, ptsOf(markOf(ctx, d)) / COMBO) : 0)), columns: 14, gap: 0.3, shape: "rounded", color: ACCENT, today: 41, width: w, height: h, label: monthWord(st.month) });
    const runLine = ptsWord(st.total) + " · série " + st.run + " j";
    if (f === "small")
      return VStack(col, t(c.text, 17, "bold", { lineLimit: 3, ...LEFT, accentable: true }), Spacer({ minLength: 8 }),
        HStack({ spacing: 8, margin: LOW }, round("shuffle", "Autre proposition", "next", undefined, { height: 36 }), Button({ action: "pick", args: { k: c.k } }, HStack({ spacing: 6, height: 36, padding: { horizontal: 8 }, background: INK, clip: "capsule", ...WIDE },
          Icon(has(c.k) ? "check-circle" : "camera", { font: 17, weight: "semibold", color: GROUND, label: has(c.k) ? "Défi réussi" : "Défi pas encore fait" }), t("Fait", 15, "semibold", { color: GROUND, padding: { trailing: 4 } })))));
    if (f === "medium") { const rw = 108, mw = W - 40 - 12 - rw + 4;
      return HStack({ ...root, spacing: 12, align: "top" }, VStack({ margin: { leading: -4, vertical: -4 } }, mount(mw, H - 32, 15, 3, false)),
        VStack({ align: "leading", spacing: 0, width: rw, maxHeight: "infinity" }, HStack({ align: "top", spacing: 4, ...WIDE }, hero("Points", String(st.total), 28), Spacer({ minLength: 0 }), VStack({ margin: { top: -4, trailing: -4 } }, helpBtn())), Spacer({ minLength: 8 }),
          VStack({ margin: { trailing: -4, bottom: -4 } }, HStack({ spacing: 8 }, round("shuffle", "Autre proposition", "next", undefined, { height: 36 }), main(has(c.k) ? "Réussi" : "Fait", "pick", { k: c.k }, { height: 36, padding: { horizontal: 12 }, ...WIDE }))))); }
    const head = HStack({ spacing: 12, height: 40 }, tile("camera"), pair("Défi photo du jour", runLine), VStack({ margin: { trailing: -4 } }, helpBtn({ height: 40 })));
    const buttons = HStack({ spacing: 8, ...WIDE, margin: LOW }, comboBtn, doneBtn());
    const big = c.text.length > 16 ? 20 : 28;
    if (f === "large")
      return VStack(col, head, gap(8), VStack({ margin: { horizontal: -4 } }, mount(W - 32, 134, big, 2)), gap(12), alts, Spacer({ minLength: 12 }), buttons);
    if (f === "extraLarge")
      return VStack(col, head, gap(12), VStack({ margin: { horizontal: -4 } }, mount(W - 32, 134, big, 2)), gap(12), alts, gap(12), week(W - 40), gap(12),
        pair("Les 6 dernières semaines", monthWord(st.month) + " · record " + daysWord(st.best)), gap(8), history(W - 40, 64), Spacer({ minLength: 12 }), buttons);
    const cw = (W - 40 - 32) / 2;
    return HStack({ ...root, spacing: 32, align: "top" },
      VStack({ align: "leading", spacing: 0, width: cw, maxHeight: "infinity" }, head, gap(12), VStack({ margin: { horizontal: -4 } }, mount(cw + 8, 190, big, 3)), Spacer({ minLength: 12 }), buttons),
      VStack({ align: "leading", spacing: 0, width: cw, maxHeight: "infinity" }, alts, gap(16), week(cw), gap(16),
        pair("Les 6 dernières semaines", monthWord(st.month) + " · record " + daysWord(st.best)), gap(8), history(cw, 64), Spacer({ minLength: 0 })));
  },
  lockScreen: {
    circular: ctx => { const st = statsOf(ctx); return VStack({ spacing: 0 }, Icon(st.isDone ? "check-circle" : "camera", { font: 17, label: st.isDone ? "Défi réussi" : "Défi à faire" }), Text(String(st.total), { font: 20, weight: "bold", lineLimit: 1, minScale: 0.6 })); },
    rectangular: ctx => { const st = statsOf(ctx), c = challengeOf(ctx, st.today);
      return VStack({ align: "leading", spacing: 0, maxWidth: "infinity", frameAlign: "leading" }, Text(st.isDone ? "Défi photo · " + ptsWord(st.todayPts) : "Défi photo", { font: 15, weight: "semibold", lineLimit: 1 }), Text(c.text, { font: 15, lineLimit: 2, minScale: 0.6 })); },
    inline: ctx => Text(challengeOf(ctx, todayOf(ctx)).text, { lineLimit: 1 }),
  },
  control: ctx => { const st = statsOf(ctx); return { title: "Défi fait", value: st.isDone ? ptsWord(st.todayPts) : "À faire", icon: "check", action: "log" }; },
};
