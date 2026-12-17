"use strict";
/* ================= Comité choisi + liens vers le site FFBB ================= */
const FFBB_SITE = "https://competitions.ffbb.com";
let FFBB_COMITE = FFBB_SITE + "/ligues/idf/comites/0091";
let REGION = "Essonne", DEPT = "91";

// « COMITE DE L'ESSONNE DE BASKET-BALL » → « Essonne » ; « COMITE DU VAL DE MARNE » → « Val de Marne »
function regionLabel(nom){
  if (!nom) return "";
  let s = String(nom).replace(/basket[\s-]*ball/i, "").replace(/\bcomit[eé]\b/i, "").replace(/\bd[ée]partemental\b/i, "");
  s = s.replace(/^\s*(de la|de l'|de l’|du|des|de|d'|d’)\s*/i, "").replace(/\s+(de|du|des)\s*$/i, "").trim();
  return s.toLowerCase().replace(/(^|[\s'’-])([a-zà-ÿ])/g, (m, a, b) => a + b.toUpperCase()).replace(/\b(De|Du|Des|La|Le|Et|Sur)\b/g, w => w.toLowerCase()).replace(/^./, c => c.toUpperCase());
}
function refreshRegion(){
  const c = store.get("comite", null) || {};
  const m = /^([A-Za-z]{3})(\d{4})/.exec(c.code || "");
  const ligue = m ? m[1].toLowerCase() : "idf", num = m ? m[2] : "0091";
  FFBB_COMITE = `${FFBB_SITE}/ligues/${ligue}/comites/${num}`;
  REGION = regionLabel(c.nom) || (num === "0091" ? "Essonne" : "Comité " + num);
  DEPT = String(+num || 91);
  document.querySelectorAll(".brand .badge,.about .badge,.sp-badge").forEach(b => b.textContent = DEPT);
}
function ffbbCompUrl(code){ return code ? FFBB_COMITE + "/competitions/" + encodeURIComponent(String(code).toLowerCase()) : FFBB_COMITE; }
function ffbbClubUrl(code){
  const m = /^([A-Za-z]{3})(\d{4})/.exec(code || "");
  return m ? `${FFBB_SITE}/ligues/${m[1].toLowerCase()}/comites/${m[2]}/clubs/${encodeURIComponent(code.toLowerCase())}` : "";
}
function ffbbBtn(url, label, cls){ return `<button class="btn ${cls || "sec"}" data-url="${esc(url)}">${label}</button>`; }

function ffbbEssonneBanner(){
  return `<button class="ffbblink" data-url="${esc(FFBB_COMITE)}">🌐<span>Résultats sur le site FFBB · ${esc(REGION)}<small>Site officiel competitions.ffbb.com · comité ${esc(DEPT)}</small></span><i>↗</i></button>`;
}
setTimeout(refreshRegion, 0);
