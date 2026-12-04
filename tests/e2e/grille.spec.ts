// Grille tirée du top 10 mobile, mesurée sur un téléphone debout : un seul gros bouton sous le pouce,
// deux touchers au plus avant de jouer, main fantôme jusqu'à la première frappe réussie (en moins
// de 10 s), cibles d'au moins 48 px, textes lisibles, fin de morceau en file.
import { expect, test, type Page } from '@playwright/test';
import { lowContrast, save, screen, settle, skipStory, smallTargets } from './outils';

const WIN_TITLES = ['Belle cadence !', 'Les dunes chantent !', 'La caravane avance !', 'Le sable vibre !', 'Quel tambour !', 'En plein rythme !', 'Le désert t’écoute !', 'Cadence tenue !'];

const lum = (c: number[]) => {
  const f = (v: number) => (v / 255 <= 0.03928 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4);
  return 0.2126 * f(c[0]!) + 0.7152 * f(c[1]!) + 0.0722 * f(c[2]!);
};
const contrast = (a: number[], b: number[]) => {
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
};
const rgb = (css: string) => (css.match(/[\d.]+/g) ?? []).slice(0, 3).map(Number);

/** Touche un élément au doigt, en son centre. */
async function touch(page: Page, sel: string): Promise<void> {
  const b = (await page.locator(sel).boundingBox())!;
  await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2);
}

test('grille : un bouton sous le pouce, deux touchers, premier geste guidé en moins de 10 s', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/?muet=1');
  await expect(page.locator('[data-test=jouer]')).toBeVisible();
  const t0 = Date.now();
  await settle(page);
  const { height: h } = page.viewportSize()!;

  // Accueil : un seul bouton d'action (la corde), d'au moins 240 × 52 px, centré entre 72 et 79 % de la hauteur.
  const hero = (await page.locator('[data-test=jouer]').boundingBox())!;
  const centre = (hero.y + hero.height / 2) / h;
  expect(hero.width, 'largeur du bouton principal').toBeGreaterThanOrEqual(240);
  expect(hero.height, 'hauteur du bouton principal').toBeGreaterThanOrEqual(52);
  expect(centre, 'centre du bouton principal (fraction de la hauteur)').toBeGreaterThanOrEqual(0.72);
  expect(centre).toBeLessThanOrEqual(0.79);
  await expect(page.locator('.title .corde')).toHaveCount(1);
  await expect(page.locator('[data-test=jouer]')).toContainText('Pincer la corde');
  // Texte clair et sous-titre d'argent sur l'indigo touareg de la corde.
  const fond = rgb(await page.locator('[data-test=jouer] .corde-fond').evaluate((e) => getComputedStyle(e).backgroundColor));
  expect(fond).toEqual([29, 47, 111]);
  for (const sel of ['[data-test=jouer] .corde-texte', '[data-test=jouer] small']) {
    const c = rgb(await page.locator(sel).evaluate((e) => getComputedStyle(e).color));
    expect(contrast(c, fond), `contraste de « ${sel} »`).toBeGreaterThanOrEqual(4.5);
  }
  expect(await smallTargets(page), 'cibles de l’accueil').toEqual([]);

  // Deux touchers au plus avant de jouer : « Pincer la corde », puis de nouveau sous le récit d'une page.
  let touches = 0;
  await touch(page, '[data-test=jouer]');
  touches++;
  await expect.poll(() => screen(page)).toBe('recit');
  await settle(page);
  expect(await smallTargets(page), 'cibles du récit').toEqual([]);
  expect(await lowContrast(page, ['.card .who', '.card .line'])).toEqual([]);
  await touch(page, '[data-test=jouer-recit]');
  touches++;
  await expect.poll(() => screen(page)).toBe('jeu');
  expect(touches, 'touchers entre l’accueil et la partie').toBeLessThanOrEqual(2);

  // La main fantôme montre le signe, sans prendre les touchers ; le reste est assombri.
  const guide = page.locator('[data-test=guide]');
  await expect(guide).toBeVisible();
  await expect(page.locator('[data-test=main-guide]')).toBeVisible();
  expect(await guide.evaluate((e) => getComputedStyle(e).pointerEvents)).toBe('none');
  expect(await page.locator('[data-test=main-guide]').evaluate((e) => getComputedStyle(e).pointerEvents)).toBe('none');
  expect(await page.locator('.guide-veil').evaluate((e) => getComputedStyle(e).backgroundImage)).toContain('radial-gradient');
  expect(await lowContrast(page, ['.guide-tip'])).toEqual([]);
  expect(await smallTargets(page), 'cibles en partie').toEqual([]);

  // Premier geste : on frappe « à travers » la main quand l'aiguille arrive sur le signe.
  for (let tries = 0; tries < 6 && (await guide.count()) > 0; tries++) {
    await page.waitForFunction(() => document.querySelector<HTMLElement>('[data-test=guide]')?.dataset.phase === 'frappe', null, { timeout: 15_000 }).catch(() => undefined);
    if ((await guide.count()) === 0) break;
    await page.waitForTimeout(220);
    await touch(page, '[data-test=main-guide]');
    await page.waitForTimeout(500);
  }
  const elapsed = (Date.now() - t0) / 1000;
  await expect(guide).toHaveCount(0);
  expect(Number((await page.locator('[data-test=score]').textContent())!.replace(/\D/g, '')), 'la frappe a compté').toBeGreaterThan(0);
  expect(elapsed, `premier geste réussi en ${elapsed.toFixed(1)} s`).toBeLessThan(10);
  test.info().annotations.push({ type: 'mesures', description: `bouton ${Math.round(hero.width)} × ${Math.round(hero.height)} px à ${(centre * 100).toFixed(1)} %, ${touches} touchers, premier geste réussi en ${elapsed.toFixed(1)} s` });
  console.log(`grille : ${test.info().annotations.at(-1)?.description}`);
  expect((await save(page)).story.seen).toContain('guide:frappe');

  // La main ne revient pas : au retour, la corde mène droit à la partie, sans guide.
  await page.goto('/?muet=1');
  await touch(page, '[data-test=jouer]');
  await expect.poll(() => screen(page)).toBe('jeu');
  await page.waitForTimeout(600);
  await expect(page.locator('[data-test=guide]')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('grille : fin de morceau en file, titre qui varie, récompense en dernier', async ({ page }) => {
  await page.goto('/?bot=1&vitesse=8');
  await page.locator('[data-test=jouer]').click();
  await skipStory(page, 'jeu');
  await expect(page.locator('[data-test=resultats]')).toBeVisible({ timeout: 60_000 });
  const items = page.locator('.results .file');
  const delays = await items.evaluateAll((els) => els.map((e) => parseFloat(getComputedStyle(e).animationDelay)));
  expect(delays.length).toBeGreaterThanOrEqual(6);
  delays.forEach((d, i) => expect(d, `élément ${i}`).toBeCloseTo(i * 0.3, 5));
  // La récompense suivante arrive en dernier ; les boutons, eux, sont prêts tout de suite.
  await expect(items.last()).toHaveAttribute('data-test', 'suite-recompense');
  await expect(items.last()).toContainText('Étape 2 ouverte : Les Dunes Rousses');
  expect(await page.locator('.results .row').evaluate((e) => e.classList.contains('file'))).toBe(false);
  await settle(page);
  expect(WIN_TITLES).toContain((await page.locator('[data-test=titre-victoire]').textContent())!.trim());
  await expect(page.locator('[data-test=exploit]')).toContainText('Tout parfait');
  // Après une victoire : « Rechanter » et « Étape suivante » (pas de « Revanche »).
  await expect(page.locator('.results .row button')).toHaveText(['Rechanter', 'Étape suivante']);
  expect(await smallTargets(page), 'cibles des résultats').toEqual([]);
  expect(await lowContrast(page, ['.results .panel .hint', '.exploit', '.next-reward', '.stats span', '.stats b', '.badge', '.quote'])).toEqual([]);

  // Carte et réglages : cibles de 48 px au moins, textes lisibles.
  await page.goto('/');
  await page.locator('[data-test=carte]').click();
  await expect.poll(() => screen(page)).toBe('carte');
  await settle(page);
  expect(await smallTargets(page), 'cibles de la carte').toEqual([]);
  expect(await lowContrast(page, ['.stage h3', '.stage .meta', '.stage .rec', '.num'])).toEqual([]);
  await page.goto('/');
  await page.getByText('Réglages').click();
  await settle(page);
  expect(await smallTargets(page), 'cibles des réglages').toEqual([]);
});

test.describe('mouvement réduit', () => {
  test.use({ reducedMotion: 'reduce' });
  test('grille : en mouvement réduit, la file arrive sans délai', async ({ page }) => {
    await page.goto('/?bot=1&vitesse=12');
    await page.locator('[data-test=jouer]').click();
    await skipStory(page, 'jeu');
    await expect(page.locator('[data-test=resultats]')).toBeVisible({ timeout: 60_000 });
    const delays = await page.locator('.results .file').evaluateAll((els) => els.map((e) => parseFloat(getComputedStyle(e).animationDelay)));
    expect(delays.length).toBeGreaterThanOrEqual(6);
    expect(delays.every((d) => d === 0)).toBe(true);
  });
});

test('grille : l’échec dit pourquoi et se relance en un toucher', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => {
    localStorage.setItem('kevcadence.save', JSON.stringify({ version: 2, story: { seen: ['prologue', 'intro:puits', 'guide:frappe'] }, lastDifficulty: 'mirage' }));
  });
  await page.goto('/?vitesse=10');
  await page.locator('[data-test=jouer]').click();
  await expect(page.locator('[data-test=echec]')).toBeVisible({ timeout: 60_000 });
  await settle(page);
  await expect(page.locator('[data-test=pourquoi]')).toContainText(/signes manqués \(\d+\) : le souffle est tombé à zéro à \d+ % du voyage/);
  expect(await lowContrast(page, ['[data-test=echec] h2', '[data-test=pourquoi]'])).toEqual([]);
  expect(await smallTargets(page), 'cibles de l’échec').toEqual([]);
  await page.locator('[data-test=reessayer]').click();
  await expect.poll(() => screen(page)).toBe('jeu');
  await expect(page.locator('[data-test=echec]')).toHaveCount(0);
});
