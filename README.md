# Cadence — La caravane des dunes qui chantent

Jeu de rythme original, jouable au doigt sur téléphone et au clavier sur ordinateur.
**Jouer : https://yankamkevin.github.io/kevcadence/**

Une aiguille fait le tour d'un cadran de laiton à chaque mesure. Les signes posés sur l'anneau
tombent exactement sur la musique : on frappe quand l'aiguille passe dessus.

- **Frappe** (disque doré) : toucher l'écran, ou Espace / D F J K.
- **Tenue** (arc corail) : garder appuyé tout le long de l'arc.
- **Éclat** (losange turquoise) : glisser le doigt, ou une flèche du clavier.
- **Écho** : le compagnon joue un appel (anneau bleu), il faut le rejouer de mémoire au tour suivant.

Sept étapes, sept morceaux synthétisés en direct (Web Audio), trois difficultés chacun
(Sentier, Caravane, Mirage), un récit illustré, des sceaux à collectionner.

### Premier voyage (version 1.3)

- **Accueil à un seul gros bouton**, sous le pouce (centré à 75 % de la hauteur) : « Jouer » au premier
  lancement, puis « Étape N » (l'étape à réussir), puis « Le voyage ». Carte, étalonnage et réglages
  sont des boutons discrets dessous.
- **Deux touchers avant de jouer** : « Jouer », puis « Jouer » sous le prologue (une page de récit, que
  l'on peut lire avec « Suite »).
- **Premier geste guidé** : sur la première partie, une main fantôme montre le signe doré, presse quand
  l'aiguille l'atteint, et le reste de l'écran s'assombrit. On frappe à travers la main ; elle s'efface à
  la première frappe réussie et ne revient plus (`src/play/guide.ts`, repère `guide:frappe` dans la sauvegarde).
- **Fin de morceau** : un titre de victoire parmi huit, une phrase qui nomme la performance, les éléments
  qui arrivent en file (toutes les 0,3 s, sans délai en mouvement réduit) et la récompense suivante en
  dernier (`src/meta/praise.ts`). L'échec dit pourquoi (signes manqués, point du voyage) et se relance en un toucher.
- **Couleurs** : chaque signe a sa couleur fixe (frappe dorée, tenue corail, éclat turquoise) et sa forme ;
  les trois couleurs restent distinctes en protanopie, deutéranopie et tritanopie (ΔE ≥ 10, testé).

## L'appli Android

**Installer sur le téléphone :** ouvrir https://github.com/yankamkevin/kevcadence/releases/latest/download/kevcadence.apk depuis le téléphone, puis ouvrir le fichier téléchargé et autoriser l'installation.

- Plein écran (barres système masquées, un glissement depuis le bord les fait revenir), écran toujours allumé pendant la partie, portrait comme paysage.
- Bouton retour du téléphone : pause en plein morceau, puis reprise après le compte à rebours ; titre depuis la carte et les menus ; carte depuis les résultats ; sortie depuis le titre. Passer à une autre appli met la partie en pause.
- Tout est embarqué (illustrations, polices, musique synthétisée) : l'appli marche hors ligne.
- Icône et écran de démarrage tirés de l'affiche du titre (`npm run mobile:icones`).

| Fichier | Rôle |
|---|---|
| `capacitor.config.json`, `android/` | projet Android (Capacitor) ; `MainActivity.java` : plein écran et touche retour |
| `src/native/` | bouton retour et mise en arrière-plan dans l'appli |
| `mobile/` | icônes, contrôle du jeu construit (rien chargé depuis Internet), clé de signature |
| `e2e/android.mjs` | parcours complet sur un vrai Android (émulateur de la CI ou téléphone en USB) |
| `.github/workflows/android.yml` | construit l'APK, le joue sur émulateur, le publie à chaque fusion dans `main` |

Signature : avec les secrets `ANDROID_KEYSTORE_BASE64` et `ANDROID_KEYSTORE_PASSWORD` (créés par `bash mobile/creer-cle.sh`, la même clé pour tous les jeux), chaque nouvel APK s'installe par-dessus le précédent ; sans eux, l'APK est signé avec une clé de debug jetable.

```bash
npm run mobile:sync   # construit le jeu et le copie dans le projet Android
npm run mobile:apk    # APK de sortie (Android SDK requis)
npm run mobile:test   # parcours sur un téléphone branché en USB ou un émulateur
```

## Appli iOS

Le même jeu existe en appli iPhone et iPad (Capacitor), construite et lancée sur un simulateur iPhone à chaque PR (`.github/workflows/ios.yml`, `e2e/ios.mjs`).

- **Usages d'iOS** : plein écran sans barre d'état, indicateur d'accueil discret (un premier glisser du bas ne quitte pas la partie par mégarde), interface hors de l'encoche et de la barre d'accueil (`env(safe-area-inset-*)`), pas de rebond de la page. Le **glisser depuis le bord gauche** fait ce que fait le bouton retour d'Android ; l'appli ne se ferme jamais d'elle-même (règle de l'App Store). En arrière-plan, la partie se met en pause.
- **Icône et démarrage** : `npm run mobile:icones-ios` (même source que l'icône Android).
- **Version** : `npm run mobile:ios` reprend la version de `package.json` (et le numéro de build, comme le versionCode d'Android).

```bash
npm run mobile:ios      # jeu construit -> ios/ (Mac avec Xcode pour la suite)
open ios/App/App.xcodeproj
```

**Ce qu'il reste à faire de ton côté (Kevin)** : sans compte Apple Developer (99 $ par an), l'appli n'est pas signée ; elle tourne sur le simulateur mais ne s'installe ni sur un vrai iPhone, ni sur TestFlight, ni sur l'App Store. Avec le compte, il faudra créer l'identifiant `dev.kevin.kevcadence` dans App Store Connect et ajouter aux secrets du dépôt le certificat de distribution et une clé d'API App Store Connect ; la CI pourra alors publier sur TestFlight.

## Technique

- TypeScript strict, modules courts (aucun fichier au-dessus de 450 lignes, imposé par le lint).
- Musique et notes partagent la même grille de doubles-croches : la mélodie guide tombe exactement sur les signes (testé).
- Horloge unique : celle du contexte audio, interpolée et corrigée de la latence de sortie et de l'étalonnage.
- Arbitre pur (`src/play/judge.ts`) : fenêtres ±45 / 90 / 135 ms, testé au milliseconde près.
- Sauvegarde versionnée (v2) avec migration du format v1, validation champ par champ et copie de secours.
- Rendu Canvas 2D : décor du cadran pré-rendu, particules à mémoire fixe, densité de pixels plafonnée à 2.
- Tests : `npm test` (unitaires, dont palette et daltonisme, guide, éloges), `npm run e2e` (Playwright, mobile + ordinateur, dont la campagne complète jouée par le bot et la grille du top 10 mobile : bouton principal, touchers avant de jouer, premier geste en moins de 10 s, main fantôme, cibles de 44 px, contrastes). Port du serveur de test : `E2E_PORT` (4317 par défaut).
- CI GitHub Actions bloquante (typage, lint, tests, build, parcours), publication GitHub Pages.

```
npm ci
npm run dev        # développement
npm run verify     # typage + lint + tests + build
npm run e2e        # parcours de bout en bout
```

Paramètres d'URL de test : `?bot=1` (joueur automatique), `?vitesse=8` (horloge accélérée, muet), `?tout=1` (tout débloqué).

Illustrations peintes générées pour le jeu (Kling), converties en WebP par `node tools/assets.mjs <dossier>`.
