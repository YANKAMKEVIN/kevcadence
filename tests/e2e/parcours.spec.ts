import { expect, test } from '@playwright/test';
import { save, screen, settle, skipStory } from './outils';

test('parcours joueur : titre, prologue, première étape réussie, progression sauvegardée', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/?bot=1&vitesse=8');
  await expect(page.getByText('CADENCE')).toBeVisible();
  // Premier lancement : « Pincer la corde » ouvre le prologue, qui enchaîne sur la première étape (en Caravane).
  await page.locator('[data-test=jouer]').click();
  await expect(page.getByText('Prologue')).toBeVisible();
  await skipStory(page, 'jeu');
  await expect(page.locator('[data-test=cadran]')).toBeVisible();
  await expect(page.locator('[data-test=resultats]')).toBeVisible({ timeout: 60_000 });
  await expect(page.locator('[data-test=note]')).toHaveText('S+');
  const s = await save(page);
  expect(s.records.puits?.caravane?.clears).toBe(1);
  expect(s.records.puits?.caravane?.bestScore).toBe(1_000_000);
  // « Étape suivante » enchaîne sur le récit de l'étape 2.
  await page.locator('[data-test=continuer]').click();
  await expect.poll(() => screen(page)).toBe('recit');
  await expect(page.getByText('Les Dunes Rousses')).toBeVisible();
  // Après rechargement, l'accueil propose l'étape 2 et la carte la montre ouverte.
  await page.goto('/');
  await expect(page.locator('[data-test=jouer]')).toContainText('Étape 2');
  await page.locator('[data-test=carte]').click();
  await expect(page.locator('[data-stage="1"]')).toBeEnabled();
  await expect(page.locator('[data-stage="2"]')).toBeDisabled();
  expect(errors).toEqual([]);
});

test('vraies frappes au clavier ou au doigt, pause et reprise', async ({ page, isMobile }) => {
  await page.goto('/?muet=1&tout=1');
  await page.evaluate(() => {
    localStorage.setItem('kevcadence.save', JSON.stringify({ version: 2, story: { seen: ['prologue', 'intro:puits'] }, lastDifficulty: 'sentier' }));
  });
  await page.goto('/?muet=1');
  // Étape 1 pas encore réussie : la corde lance directement la partie.
  await page.locator('[data-test=jouer]').click();
  await expect.poll(() => screen(page)).toBe('jeu');
  const dial = page.locator('[data-test=cadran]');
  const box = (await dial.boundingBox())!;
  // Frappes régulières pendant 9 s : certaines tombent forcément dans les fenêtres.
  const end = Date.now() + 9000;
  while (Date.now() < end) {
    if (isMobile) await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height * 0.8);
    else await page.keyboard.press('Space');
    await page.waitForTimeout(60);
  }
  const score = Number((await page.locator('[data-test=score]').textContent())!.replace(/\D/g, ''));
  expect(score).toBeGreaterThan(0);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog', { name: 'Pause' })).toBeVisible();
  await page.locator('[data-test=reprendre]').click();
  await expect(page.getByRole('dialog', { name: 'Pause' })).toBeHidden({ timeout: 5000 });
});

test('sans jouer, la caravane s’égare ; le mode Aide permet de finir', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => {
    localStorage.setItem('kevcadence.save', JSON.stringify({ version: 2, story: { seen: ['prologue', 'intro:puits'] }, lastDifficulty: 'mirage' }));
  });
  await page.goto('/?vitesse=10');
  await page.locator('[data-test=jouer]').click();
  await expect(page.locator('[data-test=echec]')).toBeVisible({ timeout: 60_000 });
  await page.getByText('Activer le mode Aide').click();
  await expect(page.locator('[data-test=resultats]')).toBeVisible({ timeout: 60_000 });
  await expect(page.locator('[data-test=note]')).toHaveText('D');
  expect((await save(page)).settings.assist).toBe(true);
});

test('une sauvegarde corrompue ne bloque pas le jeu', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => localStorage.setItem('kevcadence.save', '{pas du json'));
  await page.goto('/');
  await expect(page.locator('[data-test=jouer]')).toContainText('Pincer la corde');
});

test('réglages : les choix sont gardés', async ({ page }) => {
  await page.goto('/');
  await page.getByText('Réglages').click();
  await page.locator('[data-test=reglage-highContrast]').check();
  await page.goto('/');
  expect(await page.evaluate(() => document.documentElement.classList.contains('high-contrast'))).toBe(true);
});

test('téléphone en paysage : titre, cadran et résultats tiennent dans l’écran', async ({ page }) => {
  await page.setViewportSize({ width: 915, height: 412 });
  await page.goto('/?bot=1&vitesse=8');
  const inside = async (sel: string) => {
    const b = (await page.locator(sel).first().boundingBox())!;
    expect(b.y, `${sel} en haut`).toBeGreaterThanOrEqual(0);
    expect(b.y + b.height, `${sel} en bas`).toBeLessThanOrEqual(412);
  };
  await settle(page);
  await inside('.logo');
  await inside('[data-test=jouer]');
  await inside('.title-more');
  await page.locator('[data-test=jouer]').click();
  await skipStory(page, 'jeu');
  await inside('[data-test=score]');
  await expect(page.locator('[data-test=resultats]')).toBeVisible({ timeout: 60_000 });
  // Les éléments des résultats arrivent en file : on mesure une fois la file arrivée.
  await settle(page);
  await inside('[data-test=note]');
  await inside('[data-test=suite-recompense]');
  await inside('[data-test=continuer]');
});
