// Identité « partition de sable » : la corde à pincer, les notes du menu, la portée de dunes où glissent
// des grains, le HUD en argent et cuir ; tout reste accessible et le mouvement s'arrête en mouvement réduit.
import { expect, test, type Page } from '@playwright/test';
import { lowContrast, screen, settle, smallTargets } from './outils';

/** Noms des animations CSS en cours (les boucles comprises). */
const running = (page: Page) => page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running').map((a) => (a as CSSAnimation).animationName));

test('accueil : la corde à pincer, les notes du menu, la portée de dunes', async ({ page }) => {
  await page.goto('/?muet=1');
  const hero = page.getByRole('button', { name: /Pincer la corde/ });
  await expect(hero).toBeVisible();
  await expect(hero).toHaveAttribute('data-test', 'jouer');
  // La corde et ses chevilles sont décoratives : rien de lu par un lecteur d'écran.
  await expect(hero.locator('.corde-tendue')).toHaveAttribute('aria-hidden', 'true');
  // Les notes du menu : un vrai bouton chacune, avec son nom.
  const nav = page.getByRole('navigation', { name: 'Autres choix' });
  await expect(nav.getByRole('button')).toHaveText(['Étalonner', 'Réglages']);
  await expect(nav.getByRole('button', { name: 'Étalonner le son' })).toBeVisible();
  for (const b of await page.locator('.title .note, .title .corde').all()) {
    const box = (await b.boundingBox())!;
    expect(Math.min(box.width, box.height), await b.innerText()).toBeGreaterThanOrEqual(48);
  }
  // Titre en Reem Kufi, embarquée et chargée.
  await page.evaluate(() => document.fonts.ready);
  expect(await page.locator('.logo').evaluate((e) => getComputedStyle(e).fontFamily)).toContain('Reem Kufi');
  expect(await page.evaluate(() => document.fonts.check('700 20px "Reem Kufi"'))).toBe(true);
  // Portée de cinq lignes de dune, et les grains qui glissent le long.
  await expect(page.locator('.titre-portee path')).toHaveCount(5);
  await expect(page.locator('.titre-portee')).toHaveAttribute('aria-hidden', 'true');
  expect(await running(page)).toEqual(expect.arrayContaining(['glisse-x', 'glisse-y']));
  // Pincée, la corde vibre.
  await hero.dispatchEvent('pointerdown');
  await expect(hero).toHaveClass(/pince/);
  expect(await running(page)).toContain('vibre');
  await expect(hero).not.toHaveClass(/pince/, { timeout: 3000 });
});

test('clavier : chaque bouton de l’accueil prend le focus, bien visible', async ({ page, isMobile }) => {
  test.skip(isMobile, 'focus clavier : sur ordinateur');
  await page.goto('/?muet=1');
  await settle(page);
  for (const name of ['jouer', 'etalonner', 'reglages']) {
    await page.keyboard.press('Tab');
    const focused = page.locator(':focus');
    await expect(focused).toHaveAttribute('data-test', name);
    const style = await focused.evaluate((e) => ({ o: getComputedStyle(e).outlineStyle, w: getComputedStyle(e).outlineWidth, s: getComputedStyle(e).boxShadow }));
    expect(style.o).toBe('solid');
    expect(style.w).toBe('3px');
    expect(style.s).toContain('rgb(29, 47, 111)');
  }
  await page.keyboard.press('Enter');
  await expect.poll(() => screen(page)).toBe('reglages');
});

test('carte : difficulté en trois cordes, étapes posées sur la portée, lisibles', async ({ page }) => {
  await page.goto('/?muet=1&tout=1');
  await page.evaluate(() => localStorage.setItem('kevcadence.save', JSON.stringify({ version: 2, story: { seen: ['prologue'] }, lastDifficulty: 'caravane' })));
  await page.goto('/?muet=1&tout=1');
  await page.locator('[data-test=carte]').click();
  await expect.poll(() => screen(page)).toBe('carte');
  await settle(page);
  const seg = page.getByRole('group', { name: 'Difficulté' });
  await expect(seg.getByRole('button')).toHaveText(['Sentier', 'Caravane', 'Mirage']);
  await expect(seg.getByRole('button', { name: 'Caravane' })).toHaveAttribute('aria-pressed', 'true');
  await seg.getByRole('button', { name: 'Mirage' }).click();
  await expect(seg.getByRole('button', { name: 'Mirage' })).toHaveAttribute('aria-pressed', 'true');
  await expect(seg.getByRole('button', { name: 'Caravane' })).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('[data-stage="0"]')).toHaveAttribute('aria-label', "Le Puits d'Azur, étape 1");
  await expect(page.locator('.stage .fil-etape')).toHaveCount(7);
  expect(await smallTargets(page)).toEqual([]);
  expect(await lowContrast(page, ['.sangle h2', '.seals', '.seg button', '.stage h3', '.stage .meta', '.num'])).toEqual([]);
});

test('HUD : portée d’argent, plaque de score, pause en chevillier', async ({ page }) => {
  await page.goto('/?muet=1');
  await page.evaluate(() => localStorage.setItem('kevcadence.save', JSON.stringify({ version: 2, story: { seen: ['prologue', 'intro:puits', 'guide:frappe'] }, lastDifficulty: 'sentier' })));
  await page.goto('/?muet=1');
  await page.locator('[data-test=jouer]').click();
  await expect.poll(() => screen(page)).toBe('jeu');
  await expect(page.locator('.hud-portee path')).toHaveCount(5);
  await expect(page.locator('[data-test=score]')).toHaveClass(/plaque/);
  const pause = page.getByRole('button', { name: 'Pause' });
  const box = (await pause.boundingBox())!;
  expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(48);
  expect(await lowContrast(page, ['[data-test=score]'])).toEqual([]);
  await pause.click();
  const dialog = page.getByRole('dialog', { name: 'Pause' });
  await expect(dialog.getByRole('button')).toHaveText(['Reprendre', 'Recommencer', 'Quitter']);
  await settle(page);
  expect(await lowContrast(page, ['[role=dialog] h2', '[role=dialog] .note'])).toEqual([]);
  expect(await smallTargets(page)).toEqual([]);
});

test.describe('mouvement réduit (système)', () => {
  test.use({ reducedMotion: 'reduce' });
  test('les grains ne glissent plus et la corde ne vibre pas', async ({ page }) => {
    await page.goto('/?muet=1');
    await expect(page.locator('[data-test=jouer]')).toBeVisible();
    await expect(page.locator('.grain-x').first()).toBeHidden();
    await page.locator('[data-test=jouer]').dispatchEvent('pointerdown');
    const names = await running(page);
    expect(names.filter((n) => /glisse|vibre/.test(n))).toEqual([]);
  });
});

test('mouvement réduit (réglage du jeu) : mêmes effets', async ({ page }) => {
  await page.goto('/?muet=1');
  await page.evaluate(() => localStorage.setItem('kevcadence.save', JSON.stringify({ version: 2, settings: { reducedMotion: true } })));
  await page.goto('/?muet=1');
  await expect(page.locator('[data-test=jouer]')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.classList.contains('reduced-motion'))).toBe(true);
  await expect(page.locator('.grain-x').first()).toBeHidden();
  await page.locator('[data-test=jouer]').dispatchEvent('pointerdown');
  expect((await running(page)).filter((n) => /glisse|vibre/.test(n))).toEqual([]);
});
