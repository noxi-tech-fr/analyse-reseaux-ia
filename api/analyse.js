// L'IA restitue : transforme les statistiques calculées en bilan lisible.
import { generateJson } from './_gemini.js';

const hits = new Map();
const str = (v, max) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, max);

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST uniquement' });
  const ip = String(req.headers['x-forwarded-for'] || 'local').split(',')[0];
  const now = Date.now(), recent = (hits.get(ip) || []).filter((t) => now - t < 3600_000);
  if (recent.length >= 20) return res.status(429).json({ error: 'Trop de bilans cette heure-ci.' });
  hits.set(ip, [...recent, now]);

  const stats = req.body?.stats;
  if (!stats || typeof stats !== 'object' || JSON.stringify(stats).length > 20_000) return res.status(400).json({ error: 'Statistiques manquantes ou trop longues.' });

  const prompt = `Tu es une coach en réseaux sociaux pour une développeuse IA qui publie sur Instagram et LinkedIn pour trouver une alternance.
Voici ses statistiques, déjà calculées par le code (taux = interactions / portée, en %). N'invente AUCUN chiffre : cite uniquement ceux fournis.
${JSON.stringify(stats)}
Réponds en JSON : {"resume": "2 phrases", "constats": ["3 constats chiffrés"], "actions": ["3 actions concrètes pour la semaine prochaine"], "idee": "une idée de post précise"}. Français, tutoiement, phrases courtes, pas de tiret cadratin.`;

  try {
    const r = await generateJson(prompt, { temperature: 0.5 });
    const liste = (a) => (Array.isArray(a) ? a.map((x) => str(x, 240)).filter(Boolean).slice(0, 3) : []);
    const out = { resume: str(r.resume, 400), constats: liste(r.constats), actions: liste(r.actions), idee: str(r.idee, 300), source: 'ia' };
    if (!out.constats.length || !out.actions.length) throw new Error('réponse incomplète');
    res.status(200).json(out);
  } catch (e) {
    res.status(e.code === 'no_key' ? 503 : 502).json({ error: e.message.slice(0, 160) });
  }
}
