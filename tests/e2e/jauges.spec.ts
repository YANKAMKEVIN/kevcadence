import { expect, test } from '@playwright/test';
import { skipStory } from './outils';

/** Les jauges Souffle et Voyage écrivent leur valeur et leur état ; la valeur de Voyage monte en jouant. */
test('les jauges disent leur valeur et leur état', async ({ page }) => {
  test.setTimeout(90_000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/');
  await page.evaluate(() => localStorage.setItem('kevcadence.save', JSON.stringify({ version: 2, lastDifficulty: 'mirage' })));
  await page.goto('/?bot=1&vitesse=4');
  await page.locator('[data-test=jouer]').click();
  await skipStory(page, 'jeu');
  const cadran = page.locator('[data-test=cadran]');
  const valeurs = async () => ((await cadran.getAttribute('data-jauges')) ?? '').split(',').map(Number);
  await expect.poll(async () => (await valeurs()).length, { timeout: 10_000 }).toBe(2);
  const voyage0 = (await valeurs())[1] ?? 0;
  // Le joueur automatique joue juste : le souffle reste au vert et le voyage avance.
  await expect.poll(async () => (await valeurs())[1] ?? 0, { timeout: 40_000 }).toBeGreaterThan(voyage0 + 5);
  await expect(cadran).toHaveAttribute('data-souffle', 'ok');
  const souffle = (await valeurs())[0] ?? 0;
  expect(souffle).toBeGreaterThan(35);
  expect(souffle).toBeLessThanOrEqual(100);
  expect(errors).toEqual([]);
});
