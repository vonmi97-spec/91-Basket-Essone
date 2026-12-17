"use strict";
/* ================= Page équipe · partage · agenda · widget ================= */
// La page équipe réutilise la fiche « style de jeu » (14-styles.js) et y ajoute
// l'en-tête (classement, probabilités) et le calendrier complet de la saison.

function teamMatches(name, ctx, clubId, r){
  const n = norm(name), seen = {}, out = [];
  const pool = (S.season || []).concat(allKnown(), (r && r.matches) || []);
  pool.forEach(m => {
    if (!m || seen[m.id] || !inCtx(m, ctx)) return;
    const hit = norm(m.t1.nom) === n || norm(m.t2.nom) === n;
    if (!hit) return;
    seen[m.id] = 1; out.push(m);
  });
  return out.sort((a, b) => (a.date || 0) - (b.date || 0));
}

function teamHead(name, ctx, clubId, tp, r, catLbl){
  const any = tp ? tp.m : null;
  const t = any ? (norm(any.t1.nom) === norm(name) ? any.t1 : any.t2) : {nom: name, clubId};
  let rk = "";
  const row = r && r.rows ? r.rows.find(x => norm(x.nom) === norm(name)) || (clubId ? r.rows.find(x => x.clubId === String(clubId)) : null) : null;
  if (row){
    rk = `<div class="tstats">
      <div><b>${row.position || "–"}<small>${row.position === 1 ? "er" : "e"}</small></b><span>sur ${r.rows.length}</span></div>
      <div><b>${row.points}</b><span>points</span></div>
      <div><b>${row.gagnes}-${row.perdus}</b><span>V-D</span></div>
      <div><b>${row.diff > 0 ? "+" : ""}${row.diff}</b><span>diff.</span></div></div>`;
    const upPl = Math.max(1, +store.get("placesMontee", 1) || 1), downPl = Math.max(1, +store.get("placesDescente", 1) || 1);
    const key = tp.pk + "|" + upPl + "|" + downPl + "|false";
    const res = S.proba[key] || (S.proba[key] = simulatePoule(r, upPl, downPl, false));
    const me = res && res.rows ? res.rows.find(x => x.nom === row.nom) : null;
    if (me) rk += `<div class="tprob"><span>⬆ Montée <b>${pct(me.up)}</b></span><span>⬇ Descente <b>${pct(me.down)}</b></span><small>${res.remaining} match${res.remaining > 1 ? "s" : ""} restant${res.remaining > 1 ? "s" : ""} · ${SIMS.toLocaleString("fr-FR")} simulations</small></div>`;
  }
  const fav = favBtn(t);
  return `<div class="tpage"><div class="thead">${logoHtml(t)}<div><h2>${esc(name)} ${fav}</h2>
    <span class="stat">${catLbl || ""}${any && any.poule ? (catLbl ? " · " : "") + esc(any.comp) + " · " + esc(any.poule) : ""}</span></div></div>${rk}`;
}

function teamCalendar(name, ctx, clubId, r){
  const ms = teamMatches(name, ctx, clubId, r);
  if (!ms.length) return "";
  const now = Date.now();
  const next = ms.filter(m => !m.joue && (!m.date || m.date.getTime() > now - 3 * 3600e3));
  const past = ms.filter(m => m.joue).reverse();
  let h = "";
  if (next.length) h += `<h3 class="tph">📅 À venir · ${next.length}</h3>` + next.map(matchCard).join("");
  if (past.length) h += `<h3 class="tph">✅ Résultats · ${past.length}</h3>` + past.map(matchCard).join("");
  return h;
}

/* ---------- Partager / ajouter à l'agenda ---------- */
function matchText(m){
  const d = m.date ? m.date.toLocaleString("fr-FR", {weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit"}) : "";
  const sc = m.joue ? ` : ${m.t1.score} - ${m.t2.score}` : "";
  const lieu = [m.salle.nom, m.salle.ville].filter(Boolean).join(", ");
  return `🏀 ${m.t1.nom} – ${m.t2.nom}${sc}\n${m.comp}${m.poule ? " · " + m.poule : ""}\n${m.joue ? "Joué le " : "📅 "}${d}${lieu && !m.joue ? "\n📍 " + lieu : ""}\n— via l'appli ${DEPT} : Basket ${REGION}`;
}
function shareMatch(id){
  const m = findMatch(id); if (!m) return;
  const txt = matchText(m);
  try{ AndroidBridge.share(txt); return; }catch(e){}
  if (navigator.share) navigator.share({text: txt}).catch(() => {});
  else if (navigator.clipboard) navigator.clipboard.writeText(txt).then(() => toast("Copié dans le presse-papiers"));
}
function calMatch(id){
  const m = findMatch(id); if (!m || !m.date) return;
  const b = m.date.getTime(), e = b + 90 * 60e3;
  const title = `🏀 ${m.t1.nom} – ${m.t2.nom}`;
  const loc = [m.salle.nom, m.salle.adresse, [m.salle.cp, m.salle.ville].filter(Boolean).join(" ")].filter(Boolean).join(", ");
  const desc = `${m.comp}${m.poule ? " · " + m.poule : ""}${m.journee ? " · Journée " + m.journee : ""}`;
  try{ AndroidBridge.addToCalendar(title, b, e, loc, desc); return; }catch(x){}
  // hors appli : fichier .ics
  const f = d => new Date(d).toISOString().replace(/[-:]/g, "").replace(/\.\d+/, "");
  const ics = `BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//basket91//FR\r\nBEGIN:VEVENT\r\nUID:${m.id}@basket91\r\nDTSTAMP:${f(Date.now())}\r\nDTSTART:${f(b)}\r\nDTEND:${f(e)}\r\nSUMMARY:${title}\r\nLOCATION:${loc}\r\nDESCRIPTION:${desc}\r\nEND:VEVENT\r\nEND:VCALENDAR`;
  const a = document.createElement("a"); a.href = "data:text/calendar;charset=utf-8," + encodeURIComponent(ics); a.download = "match.ics"; a.click();
}

/* ---------- Widget d'écran d'accueil ---------- */
function updateWidget(){
  if (!S.favs.length) return;
  const now = Date.now();
  const ms = allKnown().concat(S.season || []).filter(isFavMatch);
  const seen = {}, uniq = ms.filter(m => !seen[m.id] && (seen[m.id] = 1));
  const next = uniq.filter(m => !m.joue && m.date && m.date.getTime() > now - 2 * 3600e3).sort((a, b) => a.date - b.date)[0];
  const last = uniq.filter(m => m.joue && m.date).sort((a, b) => b.date - a.date)[0];
  const o = {title: DEPT + " · Mes équipes"};
  if (next){
    o.next = next.t1.nom + " – " + next.t2.nom;
    o.nextSub = next.date.toLocaleString("fr-FR", {weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit"}) + (next.salle.nom ? " · " + next.salle.nom : "");
  }
  if (last){
    o.last = `${last.t1.nom} ${last.t1.score} - ${last.t2.score} ${last.t2.nom}`;
    o.lastSub = last.date.toLocaleDateString("fr-FR", {weekday: "long", day: "numeric", month: "long"});
  }
  if (!next && !last) o.empty = "Aucun match de tes équipes en ce moment";
  try{ AndroidBridge.setWidgetData(JSON.stringify(o)); }catch(e){}
}

/* ---------- Accessibilité : libellés lus par TalkBack ---------- */
function a11yPass(root){
  (root || document).querySelectorAll("[data-fav]").forEach(b => {
    const on = b.classList.contains("on"), n = b.dataset.favname || "cette équipe";
    b.setAttribute("aria-label", (on ? "Retirer " : "Ajouter ") + n + (on ? " des favoris" : " aux favoris"));
    b.setAttribute("aria-pressed", on ? "true" : "false");
  });
  (root || document).querySelectorAll(".match[data-id]:not([role])").forEach(c => { c.setAttribute("role", "button"); c.tabIndex = 0; });
  (root || document).querySelectorAll("#bnav [data-nav]").forEach(b => b.setAttribute("aria-current", b.classList.contains("on") ? "page" : "false"));
}
try{
  new MutationObserver(ms => { if (ms.some(m => m.addedNodes.length)) a11yPass(); }).observe(document.body, {childList: true, subtree: true});
}catch(e){}
document.addEventListener("keydown", e => {
  if ((e.key === "Enter" || e.key === " ") && e.target.matches && e.target.matches(".match[data-id]")){ e.preventDefault(); showMatch(e.target.dataset.id); }
});
