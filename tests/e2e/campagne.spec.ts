import { expect, test } from '@playwright/test';
import { save, screen, skipStory } from './outils';

/** Le voyage complet : les sept étapes jouées dans le vrai jeu par le joueur automatique, jusqu'à l'épilogue. */
test('campagne complète en Mirage jusqu’à l’épilogue', async ({ page }) => {
  test.setTimeout(600_000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/');
  await page.evaluate(() => localStorage.setItem('kevcadence.save', JSON.stringify({ version: 2, lastDifficulty: 'mirage' })));
  await page.goto('/?bot=1&vitesse=12');
  // Premier lancement : « Pincer la corde », le prologue, et la première étape enchaîne.
  await page.locator('[data-test=jouer]').click();
  for (let i = 0; i < 7; i++) {
    await skipStory(page, 'jeu');
    await expect(page.locator('[data-test=resultats]')).toBeVisible({ timeout: 90_000 });
    await expect(page.locator('[data-test=note]')).toHaveText('S+');
    await page.locator('[data-test=continuer]').click();
  }
  await expect(page.getByText('Épilogue')).toBeVisible();
  await skipStory(page, 'carte');
  const s = await save(page);
  expect(Object.values(s.records).filter((r) => (r.mirage?.clears ?? 0) > 0)).toHaveLength(7);
  expect(s.story.endingSeen).toBe(true);
  expect(await screen(page)).toBe('carte');
  expect(errors).toEqual([]);
});
