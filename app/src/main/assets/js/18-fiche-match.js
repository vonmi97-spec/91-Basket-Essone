"use strict";
/* ================= Fiche match ================= */
function openSheet(html){ $("sheetBox").innerHTML = html; $("sheet").classList.add("on"); }
function closeSheet(){ $("sheet").classList.remove("on"); }
window.onAndroidBack = function(){ if ($("sheet").classList.contains("on")){ closeSheet(); return true; } if (S.club){ S.club=null; render(); return true; } return false; };

function mapsUrl(m){
  const s = m.salle;
  if (s.geo && s.geo.lat) return `https://www.google.com/maps/dir/?api=1&destination=${s.geo.lat},${s.geo.lng}`;
  return "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent([s.nom, s.adresse, s.cp, s.ville].filter(Boolean).join(" "));
}
function openUrl(u){ if (window.AndroidBridge && AndroidBridge.openUrl) AndroidBridge.openUrl(u); else window.open(u, "_blank"); }
function miniStar(t){
  const on = isFavTeam(t);
  return `<button class="star mini ${on?"on":""}" data-fav="${esc(favKey(t))}" data-favname="${esc(t.nom)}" aria-label="Favori">${on?"★":"☆"}</button>`;
}
function favBtn(t){
  const on = S.favs.some(f => f.key === favKey(t));
  return `<button class="star ${on?"on":""}" data-fav="${esc(favKey(t))}" data-favname="${esc(t.nom)}">${on?"★":"☆"}</button>`;
}
function showMatch(id){
  const m = findMatch(id); if (!m) return;
  const dt = m.date ? m.date.toLocaleString("fr-FR",{weekday:"long",day:"numeric",month:"long",hour:"2-digit",minute:"2-digit"}) : "—";
  openSheet(`<h2>${esc(m.comp)}</h2>
    <div class="teams">
      <div class="team">${logoHtml(m.t1)}<div class="nm">${esc(m.t1.nom)} ${favBtn(m.t1)}</div></div>
      <div class="mid">${m.joue ? `<div class="sc">${esc(m.t1.score)} - ${esc(m.t2.score)}</div>` : `<div class="hr">VS</div>`}</div>
      <div class="team">${logoHtml(m.t2)}<div class="nm">${esc(m.t2.nom)} ${favBtn(m.t2)}</div></div>
    </div>
    <div class="kv"><span class="k">Date</span><span>${esc(dt)}</span></div>
    ${wpDetail(m)}
    <div class="kv"><span class="k">Catégorie</span><span>${esc(m.cat.libelle)}${m.sexe ? " · " + ({F:"Féminin",M:"Masculin",X:"Mixte"}[m.sexe]) : ""}</span></div>
    ${m.poule ? `<div class="kv"><span class="k">Poule</span><span>${esc(m.poule)}${m.journee ? " · Journée " + esc(m.journee) : ""}</span></div>` : ""}
    <div class="kv"><span class="k">Gymnase</span><span><b>${esc(m.salle.nom || "Non précisé")}</b><br>${esc(m.salle.adresse)}<br>${esc(m.salle.cp)} ${esc(m.salle.ville)}</span></div>
    ${m.t1.club ? `<div class="kv"><span class="k">Recevant</span><span>${esc(m.t1.club)}</span></div>` : ""}
    ${m.officiels ? `<div class="kv"><span class="k">Officiels</span><span>${esc(m.officiels)}</span></div>` : ""}
    <div class="actrow">
      <button class="btn sec" data-share="${esc(m.id)}" aria-label="Partager ce match">📤 Partager</button>
      ${!m.joue && m.date ? `<button class="btn sec" data-cal="${esc(m.id)}" aria-label="Ajouter ce match à l'agenda">📅 Agenda</button>` : ""}
    </div>
    ${m.salle.nom || m.salle.geo ? `<button class="btn" data-go="${esc(m.id)}">🧭 Itinéraire vers le gymnase</button>` : ""}
    <button class="btn sec" data-style="${esc(m.t1.nom)}" data-sctx="${esc(ctxStr(m.cat, m.sexe))}" data-sclub="${esc(m.t1.clubId)}">👥 Page équipe · ${esc(m.t1.nom)}</button>
    <button class="btn sec" data-style="${esc(m.t2.nom)}" data-sctx="${esc(ctxStr(m.cat, m.sexe))}" data-sclub="${esc(m.t2.clubId)}">👥 Page équipe · ${esc(m.t2.nom)}</button>
    ${ffbbBtn(ffbbCompUrl(m.compCode), "📊 Résultats et classement sur FFBB ↗", "")}
    ${[m.t1, m.t2].filter(t => ffbbClubUrl(t.code)).map(t => ffbbBtn(ffbbClubUrl(t.code), "🏠 " + esc(t.club || t.nom) + " sur FFBB ↗")).join("")}
    <button class="btn sec" onclick="closeSheet()">Fermer</button>`);
}
function showSettings(){
  const c = store.get("comite", {}) || {};
  openSheet(`<div class="settings"><h2>Réglages</h2>
    <label>Thème</label>
    <div class="themes">${[["auto","Automatique"],["light","Clair"],["dark","Sombre"]].map(([k,l]) => `<button class="chip ${(store.get("theme","auto"))===k?"on":""}" data-theme="${k}">${l}</button>`).join("")}</div>
    <p class="stat" style="margin-top:4px">Automatique : suit le mode sombre du téléphone.</p>
    <label>Comité départemental suivi</label>
    <div class="comcur">🏀 <b>${esc(c.nom || "COMITE DE L'ESSONNE")}</b>${c.code ? ` <span class="stat" style="display:inline">· ${esc(c.code)}</span>` : ""}</div>
    <input id="comQ" placeholder="Changer : tape un département (ex. Val de Marne, 77, Hauts-de-Seine)" aria-label="Rechercher un autre comité" autocomplete="off">
    <div id="comRes" class="comres"></div>
    <details class="adv"><summary>Réglage manuel avancé</summary>
      <label>Nom exact du comité</label>
      <input id="setNom" value="${esc(c.nom||"")}" placeholder="ex. COMITE DE L'ESSONNE">
      <label>Identifiant FFBB du comité</label>
      <input id="setId" value="${esc(c.id||"")}" placeholder="détecté automatiquement">
    </details>
    <label>Places de montée par poule</label>
    <input id="setPlaces" type="number" min="1" max="6" value="${esc(store.get("placesMontee", 1))}">
    <label>Places de descente par poule</label>
    <input id="setDown" type="number" min="1" max="6" value="${esc(store.get("placesDescente", 1))}">
    <button class="btn" id="saveSet">Enregistrer et recharger</button>
    <button class="btn sec" id="resetSet">Revenir au comité de l'Essonne</button>
    <button class="btn sec" data-news="all">📝 Nouveautés · version ${esc(appVersion())}</button>
    <button class="btn sec" data-pv="more">🔒 Protection des données</button>
    ${ffbbBtn(FFBB_COMITE, "🌐 Site FFBB · " + esc(REGION) + " ↗")}
    <button class="btn sec" onclick="closeSheet()">Fermer</button>
    <p class="stat">Les matchs, logos et gymnases proviennent de l'API publique de la FFBB. Appli non officielle.</p></div>`);
}


/* ---------- Choix du comité (autres départements) ---------- */
let comT = null;
document.addEventListener("input", e => {
  if (e.target.id !== "comQ") return;
  clearTimeout(comT);
  const v = e.target.value.trim();
  comT = setTimeout(async () => {
    const box = $("comRes"); if (!box) return;
    if (v.length < 2){ box.innerHTML = ""; return; }
    box.innerHTML = `<div class="stat">Recherche…</div>`;
    try{
      const [r] = await multiSearch([{indexUid: IDX_O, q: "comite " + v, limit: 40}]);
      const hits = (r && r.hits || []).filter(h => /comit/i.test(h.nom || "") && !/r[ée]gional|ligue/i.test(h.nom || ""));
      box.innerHTML = hits.length ? hits.slice(0, 8).map(h => `<button class="chip" data-comite="${esc(JSON.stringify({id: String(h.id), nom: h.nom, code: h.code || ""}))}">${esc(h.nom)}${h.code ? ` · ${esc(h.code)}` : ""}</button>`).join("")
                                  : `<div class="stat">Aucun comité trouvé pour « ${esc(v)} ».</div>`;
    }catch(err){ box.innerHTML = `<div class="stat">⚠️ Recherche impossible : ${esc(err.message || err)}</div>`; }
  }, 300);
});
document.addEventListener("click", e => {
  const b = e.target.closest("[data-comite]"); if (!b) return;
  e.stopPropagation();
  let c; try{ c = JSON.parse(b.dataset.comite); }catch(x){ return; }
  c.manual = true;
  store.set("comite", c);
  try{ localStorage.removeItem("snap_w0"); localStorage.removeItem("snap_season"); }catch(x){}
  S.results = null; S.season = null; S.ranks = {}; S.proba = {}; S.matches = [];
  for (const k in cache) delete cache[k];
  refreshRegion(); closeSheet(); syncNotif(); go("home"); reload(true);
  toast("Comité : " + regionLabel(c.nom));
});
