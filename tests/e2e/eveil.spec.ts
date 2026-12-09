import { expect, test } from '@playwright/test';
import { skipStory } from './outils';

/** Le décor peint s'éveille avec la série : étoiles, puis aube, voile qui s'éclaircit. */
test('le désert s’éveille avec la série', async ({ page }) => {
  test.setTimeout(120_000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/');
  await page.evaluate(() => localStorage.setItem('kevcadence.save', JSON.stringify({ version: 2, lastDifficulty: 'mirage' })));
  await page.goto('/?bot=1&vitesse=4');
  await page.locator('[data-test=jouer]').click();
  await skipStory(page, 'jeu');
  const decor = page.locator('.play .backdrop');
  // Au départ, le décor est éteint : voile plein, ni étoiles ni aube.
  await expect(decor).toHaveCSS('--voile', '1');
  await expect(decor.locator('.aube')).toHaveCount(1);
  // Le joueur automatique enchaîne : le décor monte d'au moins deux crans.
  await expect.poll(async () => Number((await decor.getAttribute('data-eveil')) ?? 0), { timeout: 60_000 }).toBeGreaterThanOrEqual(2);
  const voile = Number(await decor.evaluate((e) => getComputedStyle(e).getPropertyValue('--voile')));
  expect(voile).toBeLessThan(1);
  expect(Number(await decor.locator('.aube').evaluate((e) => getComputedStyle(e).getPropertyValue('--aube')))).toBeGreaterThan(0);
  expect(errors).toEqual([]);
});
