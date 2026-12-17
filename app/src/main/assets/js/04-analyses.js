"use strict";
/* ================= Montées ================= */
function pouleTree(list){
  const cats = {};
  list.forEach(m => {
    if (!m.pouleId && !m.poule) return;
    const c = cats[m.cat.code] = cats[m.cat.code] || {cat: m.cat, divs: {}};
    const dk = divisionKey(m);
    const d = c.divs[dk] = c.divs[dk] || {nom: m.comp, poules: {}};
    const pk = m.pouleId || (dk + "|" + m.poule);
    const p = d.poules[pk] = d.poules[pk] || {id: m.pouleId, nom: m.poule || "Poule unique", teams: {}, compId: m.compId, pouleNom: m.poule, compNom: m.comp, cat: m.cat, sexe: m.sexe};
    p.teams[m.t1.nom] = m.t1; p.teams[m.t2.nom] = m.t2;
  });
  return Object.values(cats).sort((a,b) => catSortKey(a.cat) - catSortKey(b.cat) || a.cat.code.localeCompare(b.cat.code))
    .map(c => ({cat: c.cat, divs: Object.values(c.divs).sort((a,b) => divRank(a.nom) - divRank(b.nom) || a.nom.localeCompare(b.nom))
      .map(d => ({nom: d.nom, poules: Object.entries(d.poules).sort((a,b) => a[1].nom.localeCompare(b[1].nom, "fr", {numeric:true}))}))}));
}
let upTimer = null;
function scheduleUpRender(){ if (upTimer) return; upTimer = setTimeout(() => { upTimer = null; if (S.tab === "up" || S.tab === "sty") renderMain(); }, 400); }
let upQueue = [], upRunning = 0;
function queueRankings(entries){
  entries.forEach(([pk, p]) => { if (!S.ranks[pk] && !upQueue.some(x => x[0] === pk)) upQueue.push([pk, p]); });
  const next = () => {
    while (upRunning < 4 && upQueue.length){
      const [pk, p] = upQueue.shift(); upRunning++;
      loadRanking(pk, p.id, p).finally(() => { upRunning--; next(); });
    }
  };
  next();
}
/* Goal-average particulier entre deux équipes (matchs aller/retour entre elles).
   Renvoie {diff, decided} : diff > 0 = avantage à a ; decided = tous leurs matchs sont joués. */
function h2h(a, b, ms){
  const na = norm(a.nom), nb = norm(b.nom);
  const mutual = (ms || []).filter(m => { const x = norm(m.t1.nom), y = norm(m.t2.nom); return (x === na && y === nb) || (x === nb && y === na); });
  if (!mutual.length) return {diff: 0, decided: false, played: 0};
  let diff = 0, played = 0, winsA = 0, winsB = 0;
  mutual.forEach(m => {
    if (!m.joue) return;
    const s1 = parseInt(m.t1.score, 10), s2 = parseInt(m.t2.score, 10); if (isNaN(s1) || isNaN(s2)) return;
    played++;
    const d = norm(m.t1.nom) === na ? s1 - s2 : s2 - s1;
    diff += d; if (d > 0) winsA++; else if (d < 0) winsB++;
  });
  // critère FFBB : d'abord les points des matchs particuliers (victoires), puis l'écart de paniers
  const score = winsA !== winsB ? (winsA - winsB) * 1000 + diff : diff;
  return {diff: score, decided: played === mutual.length && played > 0, played, gaDiff: diff};
}
/* a passe devant b à égalité de points ? true / false / null (pas encore décidé) */
function winsTie(a, b, ms){
  const h = h2h(a, b, ms);
  if (h.decided){ if (h.diff > 0) return true; if (h.diff < 0) return false; }
  return null;
}
