// Le code calcule : lecture des exports CSV et statistiques, sans IA.
const norm = (s) => String(s ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();

/** Découpe un CSV (séparateur , ou ; détecté, guillemets gérés). */
export function parseCsv(text) {
  text = text.replace(/^﻿/, '');
  const first = text.split(/\r?\n/, 1)[0];
  const sep = (first.match(/;/g) || []).length > (first.match(/,/g) || []).length ? ';' : ',';
  const rows = []; let row = [], cell = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; } else if (c === '"') q = false; else cell += c; }
    else if (c === '"') q = true;
    else if (c === sep) { row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; }
    else cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows.filter((r) => r.some((c) => c.trim()));
}

const COLS = {
  date: ['heure de publication', 'publish time', 'date', 'created'],
  type: ['type de publication', 'post type', 'type'],
  texte: ['description', 'titre', 'title', 'texte', 'contenu', 'post'],
  portee: ['couverture', 'reach', 'impressions', 'vues', 'views'],
  likes: ["j'aime", 'likes', 'reactions', 'réactions'],
  commentaires: ['commentaires', 'comments'],
  partages: ['partages', 'shares', 'republications', 'reposts'],
  enregistrements: ['enregistrements', 'saves'],
};
const num = (v) => { const n = parseFloat(String(v ?? '').replace(/\s/g, '').replace(',', '.')); return Number.isFinite(n) ? n : 0; };

/** Transforme un export (Instagram, LinkedIn ou fichier maison) en liste de posts. */
export function toPosts(text, reseau) {
  const [head, ...lines] = parseCsv(text);
  const h = head.map(norm);
  const idx = {};
  for (const [k, keys] of Object.entries(COLS)) idx[k] = h.findIndex((c) => keys.some((kw) => c.includes(norm(kw))));
  const iRes = h.findIndex((c) => c === 'reseau' || c === 'network');
  if (idx.portee < 0) throw new Error('Colonne de portée introuvable (couverture, reach, impressions ou vues).');
  return lines.map((r) => {
    const p = { reseau: iRes >= 0 ? r[iRes] : reseau };
    for (const k of Object.keys(COLS)) p[k] = idx[k] < 0 ? '' : r[idx[k]];
    for (const k of ['portee', 'likes', 'commentaires', 'partages', 'enregistrements']) p[k] = num(p[k]);
    p.date = p.date ? new Date(String(p.date).replace(' ', 'T')) : null;
    p.type = p.type || 'Post';
    p.interactions = p.likes + p.commentaires + p.partages + p.enregistrements;
    p.taux = p.portee ? p.interactions / p.portee : 0;
    return p;
  }).filter((p) => p.portee > 0);
}

const JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
const moy = (a) => (a.length ? a.reduce((s, x) => s + x, 0) / a.length : 0);
const pct = (x) => Math.round(x * 1000) / 10;
function groupe(posts, cle) {
  const g = {};
  for (const p of posts) { const k = cle(p); if (k != null) (g[k] ||= []).push(p); }
  return Object.entries(g).map(([k, ps]) => ({ cle: k, posts: ps.length, taux: pct(moy(ps.map((p) => p.taux))), portee: Math.round(moy(ps.map((p) => p.portee))) }))
    .sort((a, b) => b.taux - a.taux);
}

/** Statistiques par réseau : moyennes, meilleurs formats, jours, créneaux, top et flop. */
export function analyser(posts) {
  const reseaux = {};
  for (const [nom, ps] of Object.entries(Object.groupBy(posts, (p) => p.reseau))) {
    const dates = ps.filter((p) => p.date && !isNaN(p.date)).sort((a, b) => a.date - b.date);
    const mi = Math.floor(dates.length / 2);
    const tri = [...ps].sort((a, b) => b.taux - a.taux);
    const court = (p) => ({ texte: String(p.texte).slice(0, 80), type: p.type, portee: p.portee, taux: pct(p.taux) });
    reseaux[nom] = {
      posts: ps.length,
      porteeMoyenne: Math.round(moy(ps.map((p) => p.portee))),
      tauxMoyen: pct(moy(ps.map((p) => p.taux))),
      interactions: ps.reduce((s, p) => s + p.interactions, 0),
      formats: groupe(ps, (p) => p.type),
      jours: groupe(dates, (p) => JOURS[p.date.getDay()]),
      creneaux: groupe(dates, (p) => { const h = p.date.getHours(); return h < 12 ? 'matin' : h < 17 ? 'après-midi' : 'soir'; }),
      tendancePortee: mi > 0 ? Math.round((moy(dates.slice(mi).map((p) => p.portee)) / moy(dates.slice(0, mi).map((p) => p.portee)) - 1) * 100) : 0,
      top: tri.slice(0, 3).map(court),
      flop: tri.slice(-3).reverse().map(court),
    };
  }
  return reseaux;
}

/** Bilan de secours écrit par le code quand l'IA ne répond pas. */
export function bilanSecours(stats) {
  const constats = [], actions = [];
  for (const [nom, s] of Object.entries(stats)) {
    constats.push(`${nom} : ${s.posts} posts, ${s.tauxMoyen} % d'engagement moyen, portée ${s.tendancePortee >= 0 ? 'en hausse' : 'en baisse'} de ${Math.abs(s.tendancePortee)} %.`);
    if (s.formats[0]) actions.push(`${nom} : miser sur le format « ${s.formats[0].cle} » (${s.formats[0].taux} %).`);
    if (s.jours[0]) actions.push(`${nom} : publier le ${s.jours[0].cle}, ${s.creneaux[0]?.cle || ''}.`.replace(', .', '.'));
  }
  return { resume: 'Bilan calculé sans IA.', constats, actions: actions.slice(0, 3), idee: '', source: 'code' };
}
