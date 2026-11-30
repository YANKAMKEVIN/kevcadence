/**
 * Parcours complet de l'appli Android de KEVCADENCE sur un vrai Android (émulateur de la CI ou
 * téléphone branché en USB) : installation, démarrage, visuels et polices embarqués, pont natif,
 * prologue et carte au doigt, partie lancée, frappes réelles sur le cadran, bouton retour (pause,
 * reprise après le compte à rebours), arrière-plan, paysage, cadence d'images, retour à la carte
 * puis sortie de l'appli.
 *
 * Lancer : npm run mobile:test -- [chemin/vers/app.apk]
 * (APK de debug par défaut : il autorise l'inspection de la WebView par adb)
 */
import { back, check, diag, finish, homeAndBack, inForeground, launch, measureFps, MIN_FPS, rotate, sh, shot, sleep, tapOn, until, VERSION } from './android-kit.mjs';

const APK = process.argv[2] || 'android/app/build/outputs/apk/debug/app-debug.apk';
const screen = (page) => page.evaluate(() => window.__cadence?.screen() ?? '');
const paused = (page) => page.evaluate(() => !!document.querySelector('[role=dialog][aria-label=Pause]'));

/** Avance dans un récit au doigt (bouton « Suite » puis « Jouer ») jusqu'à l'écran voulu. */
async function skipStory(page, to) {
  for (let i = 0; i < 14 && (await screen(page)) === 'recit'; i++) {
    await tapOn(page, '[data-test=suite]');
    await sleep(500);
  }
  return until(page, `récit terminé : écran « ${to} »`, (s) => window.__cadence.screen() === s, 15000, to);
}

let error = null;
try {
  const t0 = Date.now();
  const page = await launch(APK);
  await until(page, 'le jeu démarre', () => window.__cadence?.screen() === 'titre' && !!document.querySelector('[data-test=jouer]'), 30000);
  check(true, `appli ouverte et écran titre affiché en ${((Date.now() - t0) / 1000).toFixed(1)} s`);
  const artOk = await page
    .waitForFunction(() => performance.getEntriesByType('resource').some((e) => /titre[^/]*\.(webp|jpg|png)$/.test(e.name)), null, { timeout: 30000 })
    .then(() => true, () => false);
  check(artOk, 'illustration du titre embarquée et chargée');
  await page.evaluate(() => document.fonts.ready);
  check(await page.evaluate(() => document.fonts.check('20px Marcellus') && [...document.fonts].some((f) => f.family.includes('Marcellus') && f.status === 'loaded')), 'polices embarquées chargées (hors ligne)');
  check(await page.evaluate(() => window.Capacitor?.isNativePlatform() && document.documentElement.classList.contains('natif')), 'pont natif Capacitor actif');
  check((await sh('logcat -d -s Capacitor/Console:*')).includes(`KEVCADENCE natif prêt v${VERSION}`), `plugin App branché (journal : « natif prêt v${VERSION} »)`);
  check(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'portrait : aucun débordement horizontal');
  await shot('1-titre');

  // Prologue au doigt jusqu'à la carte, puis le bouton retour revient au titre.
  await tapOn(page, '[data-test=jouer]');
  await until(page, 'prologue au toucher de « Jouer »', () => window.__cadence.screen() === 'recit');
  await shot('2-prologue');
  if (!(await skipStory(page, 'carte'))) throw new Error('la carte du voyage ne s’est pas ouverte');
  await shot('3-carte');
  await back();
  if (await until(page, 'retour depuis la carte : écran titre', () => window.__cadence.screen() === 'titre', 8000)) check(true, 'retour depuis la carte : écran titre');
  else await diag('retour depuis la carte');

  // Mode Aide au doigt dans les réglages (la caravane ne s'égare pas pendant les mesures),
  // puis le bouton retour revient au titre ; première étape au doigt.
  await tapOn(page, 'text=Réglages');
  await until(page, 'réglages au toucher', () => window.__cadence.screen() === 'reglages');
  await tapOn(page, '[data-test=reglage-assist]');
  check(await page.evaluate(() => window.__cadence.save().settings.assist === true), 'mode Aide activé au doigt');
  await back();
  if (await until(page, 'retour depuis les réglages : écran titre', () => window.__cadence.screen() === 'titre', 8000)) check(true, 'retour depuis les réglages : écran titre');
  await tapOn(page, '[data-test=jouer]');
  await until(page, 'carte', () => window.__cadence.screen() === 'carte');
  await tapOn(page, '[data-stage="0"]');
  await until(page, 'récit de la première étape', () => ['recit', 'jeu'].includes(window.__cadence.screen()));
  if (!(await skipStory(page, 'jeu'))) throw new Error('la partie n’a pas démarré');

  // Frappes réelles sur le cadran : elles arrivent au jeu sous forme de touchers.
  await page.evaluate(() => {
    window.__touches = 0;
    document.querySelector('[data-test=cadran]').addEventListener('pointerdown', () => window.__touches++);
  });
  for (let i = 0; i < 12; i++) await tapOn(page, '[data-test=cadran]', { fy: 0.8 });
  const touches = await page.evaluate(() => window.__touches);
  const score = await page.evaluate(() => Number(document.querySelector('[data-test=score]').textContent.replace(/\D/g, '')));
  check(touches >= 10, `frappes au doigt reçues par le cadran (${touches} sur 12, score ${score})`);
  check((await screen(page)) === 'jeu' && !(await paused(page)), 'la partie continue sous les frappes');
  await shot('4-partie');

  const fps = await measureFps(page);
  check(fps >= MIN_FPS, `cadence en partie : ${fps.toFixed(0)} images/s (minimum ${MIN_FPS} sur l'émulateur sans carte graphique)`);

  // Bouton retour du téléphone : pause, puis reprise après le compte à rebours.
  await back();
  if (await until(page, 'retour en partie : pause', () => !!document.querySelector('[role=dialog][aria-label=Pause]'), 8000)) check(true, "retour en partie : pause (l'appli ne se ferme pas)");
  else await diag('retour en partie');
  await shot('5-pause');
  await back();
  if (await until(page, 'retour en pause : compte à rebours de reprise', () => !!document.querySelector('.overlay .count'), 8000)) check(true, 'retour en pause : compte à rebours de reprise');
  if (await until(page, 'la partie reprend après le compte à rebours', () => !document.querySelector('.overlay'), 15000)) check(true, 'la partie reprend après le compte à rebours');

  // Arrière-plan (bouton accueil) puis retour dans l'appli
  await homeAndBack();
  await page.waitForFunction(() => !!document.querySelector('[role=dialog][aria-label=Pause]'), null, { timeout: 10000 }).catch(() => {});
  if (!check((await screen(page)) === 'jeu' && (await paused(page)), 'après un passage en arrière-plan : partie conservée, en pause')) await diag('après accueil');

  // Paysage (téléphone tenu à l'horizontale)
  await rotate(page, 1);
  const land = await page.evaluate(() => {
    const c = document.querySelector('[data-test=cadran]')?.getBoundingClientRect();
    const r = document.querySelector('[data-test=reprendre]')?.getBoundingClientRect();
    const inside = (b) => !!b && b.width > 0 && b.left >= -1 && b.right <= innerWidth + 1 && b.top >= -1 && b.bottom <= innerHeight + 1;
    return { w: innerWidth, h: innerHeight, landscape: innerWidth > innerHeight, overflow: document.documentElement.scrollWidth > innerWidth + 1, cadran: inside(c), reprendre: inside(r) };
  });
  check(land.landscape && !land.overflow && land.cadran && land.reprendre, `paysage : cadran et bouton « Reprendre » entiers à l'écran (${JSON.stringify(land)})`);
  await shot('6-paysage');
  await rotate(page, 0);

  // Quitter la partie depuis la pause, puis titre et sortie de l'appli par le bouton retour
  if (!(await paused(page))) await back();
  await until(page, 'pause avant de quitter', () => !!document.querySelector('[role=dialog][aria-label=Pause]'), 8000);
  await tapOn(page, 'text=Quitter');
  await until(page, 'retour à la carte depuis la partie', () => window.__cadence.screen() === 'carte', 15000);
  await back();
  await until(page, 'retour au titre depuis la carte', () => window.__cadence.screen() === 'titre', 8000);
  await back();
  await sleep(2500);
  if (!check(!(await inForeground()), "retour depuis le titre : l'appli se ferme")) await diag('retour au titre');
} catch (e) {
  error = e;
}
await finish(error);
