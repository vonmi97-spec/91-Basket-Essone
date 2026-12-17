"use strict";
/* ================= Carte des gymnases (Leaflet + fonds CARTO / OpenStreetMap) ================= */
// La bibliothèque de carte n'est téléchargée qu'à la première ouverture de l'onglet « Carte ».
const LEAFLET = "https://unpkg.com/leaflet@1.9.4/dist/";
let leafletP = null, gymMap = null;
function loadLeaflet(){
  if (window.L) return Promise.resolve(window.L);
  if (leafletP) return leafletP;
  leafletP = new Promise((ok, ko) => {
    const css = document.createElement("link"); css.rel = "stylesheet"; css.href = LEAFLET + "leaflet.css"; document.head.appendChild(css);
    const js = document.createElement("script"); js.src = LEAFLET + "leaflet.js";
    js.onload = () => window.L ? ok(window.L) : ko(new Error("Leaflet"));
    js.onerror = () => { leafletP = null; ko(new Error("hors ligne")); };
    document.head.appendChild(js);
    setTimeout(() => { if (!window.L){ leafletP = null; ko(new Error("délai dépassé")); } }, 12000);
  });
  return leafletP;
}
function gymGroups(list){
  const g = {};
  list.forEach(m => {
    if (!m.salle || !m.salle.geo || !isFinite(m.salle.geo.lat)) return;
    const k = (m.salle.nom || "") + "|" + m.salle.ville;
    (g[k] = g[k] || {s: m.salle, ms: []}).ms.push(m);
  });
  return Object.values(g);
}
function mapFallback(list, why){
  const n = gymGroups(list).length;
  return `<div class="mapfallback"><b>🗺️ Carte indisponible</b><span>${esc(why)}. Connecte-toi à Internet puis réessaie.</span>
    <button class="btn sec" data-goto="matchs:gyms">📍 Voir la liste des ${n || ""} gymnases</button></div>`;
}
function renderMap(list){
  const main = $("main");
  const groups = gymGroups(list);
  if (!groups.length){ main.innerHTML = `<div class="empty">Aucun gymnase localisé pour cette sélection.</div>`; return; }
  main.innerHTML = `<div class="mapwrap"><div id="gymmap" role="application" aria-label="Carte des gymnases"></div>
    <p class="stat">${groups.length} gymnase${groups.length > 1 ? "s" : ""} · touche un repère pour voir ses matchs. Fonds © OpenStreetMap, © CARTO.</p></div>`;
  loadLeaflet().then(L => {
    const el = $("gymmap"); if (!el) return;
    if (gymMap){ try{ gymMap.remove(); }catch(e){} gymMap = null; }
    const dark = document.documentElement.dataset.theme === "dark" || document.body.classList.contains("dark") || (getComputedStyle(document.body).backgroundColor.match(/\d+/g) || [255]).slice(0, 3).reduce((a, b) => a + +b, 0) < 200;
    gymMap = L.map(el, {zoomControl: true, attributionControl: true});
    L.tileLayer(`https://{s}.basemaps.cartocdn.com/${dark ? "dark_all" : "rastertiles/voyager"}/{z}/{x}/{y}{r}.png`, {
      maxZoom: 19, subdomains: "abcd", attribution: "© OpenStreetMap · © CARTO"}).addTo(gymMap);
    const pts = [];
    groups.forEach(x => {
      const ll = [x.s.geo.lat, x.s.geo.lng]; pts.push(ll);
      x.ms.sort((a, b) => a.date - b.date);
      const icon = L.divIcon({className: "gympin", html: `<span>${x.ms.length}</span>`, iconSize: [30, 30], iconAnchor: [15, 15]});
      const html = `<b>${esc(x.s.nom || "Gymnase")}</b><br><small>${esc(x.s.adresse || "")} ${esc(x.s.ville || "")}</small>` +
        x.ms.slice(0, 8).map(m => `<div class="pmatch" data-id="${esc(m.id)}">${m.date ? esc(m.date.toLocaleString("fr-FR", {weekday: "short", hour: "2-digit", minute: "2-digit"})) : ""} · ${esc(m.t1.nom)} – ${esc(m.t2.nom)}${m.joue ? ` <b>${esc(m.t1.score)}-${esc(m.t2.score)}</b>` : ""}</div>`).join("") +
        (x.ms.length > 8 ? `<small>+ ${x.ms.length - 8} autres</small>` : "");
      L.marker(ll, {icon, title: x.s.nom || "Gymnase", alt: x.s.nom || "Gymnase"}).addTo(gymMap).bindPopup(html, {maxWidth: 260});
    });
    gymMap.fitBounds(pts, {padding: [30, 30], maxZoom: 14});
  }).catch(e => { const el = $("gymmap"); if (el) el.parentNode.outerHTML = mapFallback(list, "Impossible de charger la carte (" + e.message + ")"); });
}
