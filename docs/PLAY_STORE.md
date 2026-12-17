# Publier « 91 : Basket Essonne » sur Google Play

## 1. Ce qui est déjà prêt dans le dépôt
- **targetSdk 36** (Android 16), obligatoire pour les nouvelles applis et mises à jour depuis le 31 août 2026.
- Chaque build GitHub produit **`Basket91-Essonne.aab`** (le format exigé par le Play Store) en plus de l'APK.
- Signature par une **clé d'importation** qui n'est **jamais** dans le dépôt : la CI la lit dans deux secrets GitHub. Sans eux, l'APK est signé avec la clé historique (il s'installe par-dessus les anciennes versions) mais l'AAB n'est pas publiable.
- Aucune publicité, aucun traceur, aucun compte : la déclaration de sécurité des données est simple (voir §4).

## 2. Une seule fois : la clé d'importation dans les secrets GitHub
1. Créer la clé (sur un ordinateur avec Java) :
   `keytool -genkeypair -v -keystore upload-basket91.jks -alias basket91 -keyalg RSA -keysize 4096 -validity 10000`
   (choisir un mot de passe long, le même pour la clé et le magasin ; **garder une sauvegarde** du fichier et du mot de passe).
2. Le convertir en texte : `base64 -w0 upload-basket91.jks > cle.txt` (Windows : `certutil -encode upload-basket91.jks cle.txt` puis retirer les lignes BEGIN/END).
3. GitHub → dépôt **91-Basket-Essone** → **Settings → Secrets and variables → Actions → New repository secret** :
   - `ANDROID_KEYSTORE_BASE64` = contenu de `cle.txt`
   - `ANDROID_KEYSTORE_PASSWORD` = le mot de passe
4. Relancer le build (Actions → Build APK → Run workflow).

⚠️ Dès que la clé Play est utilisée, l'APK change de signature : il faudra désinstaller l'ancienne appli une fois.

## 3. Créer l'appli dans la Play Console
1. https://play.google.com/console → compte développeur (25 $ une fois, vérification d'identité).
   Un **compte personnel** créé après nov. 2023 doit faire un **test fermé avec au moins 12 testeurs pendant 14 jours** avant la production.
2. **Créer une application** : nom « 91 : Basket Essonne », langue française, Application, Gratuite.
3. **Signature de l'appli par Google Play** : accepter (Google garde la clé finale, la nôtre sert de clé d'importation).
4. **Tests → Test fermé** : importer `Basket91-Essonne.aab` de la dernière release GitHub.

## 4. Réponses aux questionnaires
| Rubrique | Réponse |
|---|---|
| Politique de confidentialité (URL) | `https://github.com/vonmi97-spec/91-Basket-Essone/blob/main/PRIVACY.md` |
| Accès à l'appli | Tout est accessible sans identifiants |
| Annonces | Non, l'appli ne contient pas d'annonces |
| Classification du contenu | Catégorie « Référence, actualités ou éducation » → aucune violence, etc. → **PEGI 3** |
| Public cible | 13 ans et plus (pas destinée spécifiquement aux enfants) |
| Appli d'actualités | Non |
| Sécurité des données → collecte | **Non**, aucune donnée utilisateur collectée ni partagée |
| Chiffrement en transit | Oui (HTTPS) |
| Suppression des données | Pas de compte ; « Effacer mes données » dans Plus → Protection des données |
| Applis gouvernementales / financières / santé | Non |
| Autorisation notifications (POST_NOTIFICATIONS) | Rappels et scores des équipes favorites, facultatif |

## 5. Fiche du Store
- **Titre (30 car.)** : `91 : Basket Essonne`
- **Description courte (80 car.)** : `Matchs, résultats, classements et scores en direct du basket en Essonne.`
- **Catégorie** : Sports · **E-mail** : ton adresse de contact.
- **Description complète** :
  > Tout le championnat départemental de basket de l'Essonne dans ta poche : les matchs du week-end avec logos et gymnases, les résultats, les classements par catégorie, division et poule, et les scores en direct.
  >
  > • Page équipe : classement, calendrier de la saison, style de jeu
  > • Probabilités de montée et de descente, probabilité de victoire de chaque match
  > • Favoris, notifications (rappel avant le match, score final) et widget d'écran d'accueil
  > • Carte des gymnases, itinéraire, ajout à l'agenda, partage
  > • Autres départements : choisis ton comité dans les réglages
  > • Thème clair / sombre, 120 Hz, plein écran
  >
  > Données publiques de la FFBB. Application non officielle, sans publicité et sans collecte de données.
- **Images** : icône 512×512 (PNG), bannière 1024×500, au moins 2 captures d'écran de téléphone.
- ⚠️ Ne pas utiliser le logo officiel FFBB ou du comité dans la fiche (marques déposées) et garder la mention « non officielle ».

## 6. Mises à jour
Chaque push sur `main` crée une release `v1.0.N` avec l'APK et l'AAB ; augmenter `versionCode` dans `app/build.gradle` avant chaque envoi au Play Store.
