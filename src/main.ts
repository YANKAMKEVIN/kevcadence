import '@fontsource/nunito-sans/400.css';
import '@fontsource/nunito-sans/700.css';
import '@fontsource/nunito-sans/800.css';
import './ui/sable/lettrage.css';
import './ui/sable/matiere.css';
import './ui/styles.css';
import { App } from './game/app';
import { parseParams } from './game/params';
import { SONGS } from './music/songs';
import { initNatif, isNative } from './native/natif';

const root = document.getElementById('app');
if (!root) throw new Error('#app manquant');
const params = parseParams(location.search);
const app = new App(root, params);

if (params.stage !== null && SONGS[params.stage]) app.goStage(params.stage, app.save.data.lastDifficulty);
else app.goTitle();

// Accès pour les tests de bout en bout (lecture seule de l'état).
declare global {
  interface Window {
    __cadence?: { screen: () => string; save: () => unknown };
  }
}
window.__cadence = { screen: () => app.screenName, save: () => app.save.data };
initNatif(app);

if ('serviceWorker' in navigator && import.meta.env.PROD && !params.bot && !isNative()) {
  window.addEventListener('load', () => void navigator.serviceWorker.register('./sw.js').catch(() => undefined));
}
