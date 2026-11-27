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

## Technique

- TypeScript strict, modules courts (aucun fichier au-dessus de 450 lignes, imposé par le lint).
- Musique et notes partagent la même grille de doubles-croches : la mélodie guide tombe exactement sur les signes (testé).
- Horloge unique : celle du contexte audio, interpolée et corrigée de la latence de sortie et de l'étalonnage.
- Arbitre pur (`src/play/judge.ts`) : fenêtres ±45 / 90 / 135 ms, testé au milliseconde près.
- Sauvegarde versionnée (v2) avec migration du format v1, validation champ par champ et copie de secours.
- Rendu Canvas 2D : décor du cadran pré-rendu, particules à mémoire fixe, densité de pixels plafonnée à 2.
- Tests : `npm test` (unitaires), `npm run e2e` (Playwright, mobile + ordinateur, dont la campagne complète jouée par le bot).
- CI GitHub Actions bloquante (typage, lint, tests, build, parcours), publication GitHub Pages.

```
npm ci
npm run dev        # développement
npm run verify     # typage + lint + tests + build
npm run e2e        # parcours de bout en bout
```

Paramètres d'URL de test : `?bot=1` (joueur automatique), `?vitesse=8` (horloge accélérée, muet), `?tout=1` (tout débloqué).

Illustrations peintes générées pour le jeu (Kling), converties en WebP par `node tools/assets.mjs <dossier>`.
