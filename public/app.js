import { toPosts, analyser, bilanSecours } from './stats.js';

const fichiers = {};
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

document.querySelectorAll('.drop').forEach((d) => {
  const input = d.querySelector('input');
  const lire = async (f) => { fichiers[d.dataset.reseau] = await f.text(); d.classList.add('ok'); d.querySelector('em').textContent = '✓ ' + f.name; $('#go').disabled = false; };
  input.onchange = () => input.files[0] && lire(input.files[0]);
  d.ondragover = (e) => e.preventDefault();
  d.ondrop = (e) => { e.preventDefault(); e.dataTransfer.files[0] && lire(e.dataTransfer.files[0]); };
});

$('#demo').onclick = async () => {
  for (const r of ['Instagram', 'LinkedIn']) fichiers[r] = await (await fetch(`demo-${r.toLowerCase()}.csv`)).text();
  document.querySelectorAll('.drop em').forEach((e) => (e.textContent = '✓ données de démo'));
  lancer();
};
$('#go').onclick = lancer;

const barres = (titre, g) => `<div><h3>${titre}</h3>${g.map((x) => `<div class="barre"><span>${esc(x.cle)}</span><i style="width:${Math.max(6, (x.taux / g[0].taux) * 100)}%"></i><b>${x.taux} %</b></div>`).join('')}</div>`;
const liste = (ps) => `<ol>${ps.map((p) => `<li>${esc(p.texte || p.type)} <span class="tag">${esc(p.type)} · ${p.portee} vues · ${p.taux} %</span></li>`).join('')}</ol>`;

async function lancer() {
  $('#msg').textContent = '';
  let posts = [];
  try { for (const [r, t] of Object.entries(fichiers)) posts.push(...toPosts(t, r)); }
  catch (e) { $('#msg').textContent = '⚠️ ' + e.message; return; }
  if (!posts.length) { $('#msg').textContent = '⚠️ Aucun post lisible dans ces fichiers.'; return; }
  const stats = analyser(posts);
  $('#stats').innerHTML = Object.entries(stats).map(([nom, s]) => `
    <div class="carte"><h2>${nom === 'Instagram' ? '📸' : '💼'} ${esc(nom)}</h2>
      <div class="kpis">
        <div class="kpi"><b>${s.posts}</b><small>posts analysés</small></div>
        <div class="kpi"><b>${s.porteeMoyenne}</b><small>vues en moyenne</small></div>
        <div class="kpi"><b>${s.tauxMoyen} %</b><small>d'engagement moyen</small></div>
        <div class="kpi"><b>${s.tendancePortee == null ? 'n.s.' : (s.tendancePortee >= 0 ? '+' : '') + s.tendancePortee + ' %'}</b><small>portée, 2e moitié vs 1re</small></div>
      </div>
      <div class="cols">${barres('Par format', s.formats)}${barres('Par jour', s.jours)}${barres('Par créneau', s.creneaux)}</div>
      <div class="posts"><div><h3>🏆 Top 3</h3>${liste(s.top)}</div><div><h3>🔻 Flop 3</h3>${liste(s.flop)}</div></div>
    </div>`).join('');
  const b = $('#bilan');
  b.hidden = false; b.className = 'carte'; b.innerHTML = '<p>✨ L\'IA lit tes chiffres…</p>';
  let bilan;
  try {
    const res = await fetch('api/analyse', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ stats }) });
    bilan = await res.json();
    if (!res.ok) throw new Error(bilan.error);
  } catch { bilan = bilanSecours(stats); }
  b.innerHTML = `<h2>Ton <span>bilan</span> ${bilan.source === 'ia' ? '✨' : '🧮'}</h2>
    <p>${esc(bilan.resume)}</p>
    <h3>Ce que disent tes chiffres</h3><ul>${bilan.constats.map((c) => `<li>${esc(c)}</li>`).join('')}</ul>
    <h3>Tes 3 actions pour la semaine</h3><ol>${bilan.actions.map((c) => `<li>${esc(c)}</li>`).join('')}</ol>
    ${bilan.idee ? `<h3>💡 Idée de post</h3><p>${esc(bilan.idee)}</p>` : ''}
    <p class="tag">${bilan.source === 'ia' ? 'Rédigé par Gemini à partir des statistiques calculées ci-dessous.' : "Bilan calculé par le code (IA indisponible)."}</p>`;
}
