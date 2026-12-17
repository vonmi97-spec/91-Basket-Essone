# Politique de confidentialité — 91 : Basket Essonne

*Mise à jour : 22 novembre 2026 · Appli non officielle, indépendante de la FFBB.*

## En résumé
L'application ne demande aucun compte, ne collecte aucune donnée personnelle et ne contient ni publicité, ni pisteur, ni outil de mesure d'audience.

## Données stockées sur le téléphone
- Équipes et clubs favoris
- Réglages (thème, notifications, places de montée/descente, comité)
- Copie temporaire des données FFBB (cache)

Ces données restent sur l'appareil, ne sont pas sauvegardées dans le cloud (sauvegarde Android désactivée) et sont supprimées à la désinstallation ou via **Réglages → Protection des données → Effacer mes données**.

## Services contactés
- FFBB (`api.ffbb.app`, `meilisearch-prod.ffbb.app`) : matchs, résultats, classements, logos
- Carte (uniquement si tu ouvres Matchs → Carte) : `unpkg.com` (bibliothèque Leaflet) et `basemaps.cartocdn.com` (fond de carte OpenStreetMap / CARTO). Ces serveurs voient l'adresse IP et la zone affichée.
- Google Maps : uniquement en touchant « Itinéraire »
- `competitions.ffbb.com` : uniquement en ouvrant un lien FFBB

Ces services voient l'adresse IP du téléphone, comme pour tout site web. Aucune information sur l'utilisateur (favoris, réglages) ne leur est transmise.

## Widget, agenda et partage
Le widget d'écran d'accueil est calculé sur le téléphone à partir des équipes favorites. Le bouton « Agenda » ouvre l'application d'agenda avec le match pré-rempli (l'appli ne lit pas l'agenda, aucune autorisation demandée). « Partager » ouvre le menu de partage Android.

## Notifications
Facultatives, soumises à autorisation. La vérification est faite sur le téléphone ; aucun serveur ne connaît les équipes suivies.

## Autorisations Android
Internet, notifications (si activées), démarrage (relancer la vérification après un redémarrage). Aucun accès à la position, aux contacts, à l'appareil photo, au micro ou aux fichiers.

## Droits (RGPD)
Aucune donnée personnelle n'étant collectée ni conservée hors de l'appareil, il n'y a rien à consulter ou rectifier côté éditeur. Effacement immédiat possible dans l'application. Questions : section *Issues* de ce dépôt GitHub. Réclamation possible auprès de la CNIL (cnil.fr).
