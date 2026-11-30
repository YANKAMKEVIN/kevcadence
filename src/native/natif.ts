/**
 * Appli Android (Capacitor) : bouton retour du téléphone et mise en arrière-plan.
 *
 * Dans le navigateur, rien ne change (la pause quand l'onglet est caché est gérée par
 * l'écran de jeu). Dans l'appli, le bouton retour suit backAction() au lieu de fermer
 * la partie en plein morceau.
 */
import { App as CapApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import type { App } from '../game/app';
import { backAction } from './back';
import { VERSION } from './version';

/** Vrai dans l'appli Android. */
export const isNative = (): boolean => Capacitor.isNativePlatform();

/** Branche le bouton retour et la mise en arrière-plan (sans effet dans le navigateur). */
export function initNatif(app: App): void {
  if (!isNative()) return;
  document.documentElement.classList.add('natif');
  void CapApp.addListener('backButton', () => {
    const s = app.play?.status();
    const a = backAction(app.screenName, !!s?.paused, !!s?.ended);
    console.info(`KEVCADENCE retour : ${a}`);
    if (a === 'pause') app.play?.pause();
    else if (a === 'resume') app.play?.resume();
    else if (a === 'title') app.goTitle();
    else if (a === 'map') app.goMap();
    else if (a === 'exit') void CapApp.exitApp();
  });
  // « pause » arrive dès que l'activité passe derrière (bouton accueil, appel) ; appStateChange
  // peut n'arriver qu'au retour dans l'appli.
  void CapApp.addListener('pause', () => app.play?.pause());
  void CapApp.addListener('appStateChange', ({ isActive }) => {
    if (!isActive) app.play?.pause();
  });
  console.info(`KEVCADENCE natif prêt v${VERSION}`);
}
