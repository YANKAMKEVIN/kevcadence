import { expect, type Page } from '@playwright/test';

export interface SaveView {
  records: Record<string, Record<string, { clears: number; bestGrade: string | null; bestScore: number }>>;
  story: { seen: string[]; endingSeen: boolean };
  settings: { assist: boolean };
}

export const screen = (page: Page) => page.evaluate(() => window.__cadence?.screen() ?? '');
export const save = (page: Page) => page.evaluate(() => window.__cadence?.save() as unknown) as Promise<SaveView>;

/** Avance dans les dialogues jusqu'à l'écran voulu. */
export async function skipStory(page: Page, until: string): Promise<void> {
  for (let i = 0; i < 12; i++) {
    if ((await screen(page)) !== 'recit') break;
    await page.locator('[data-test=suite]').click();
  }
  await expect.poll(() => screen(page)).toBe(until);
}

/** Attend la fin des animations d'entrée (fondus, éléments en file) ; les boucles infinies sont ignorées. */
export async function settle(page: Page): Promise<void> {
  await page.waitForFunction(() =>
    document.getAnimations().every((a) => a.playState !== 'running' || a.effect?.getComputedTiming().iterations === Infinity),
  );
}

/** Cibles visibles (boutons, champs) de moins de 44 × 44 px CSS. */
export const smallTargets = (page: Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>('button, a, input, [role=button]')]
      .filter((e) => e.offsetParent !== null)
      .map((e) => {
        // Une case à cocher se coche aussi par sa ligne entière (étiquette) : c'est elle, la cible.
        const target = e.matches('input[type=checkbox]') ? (e.closest('.field') as HTMLElement) : e;
        const r = target.getBoundingClientRect();
        return { t: (e.textContent || e.getAttribute('aria-label') || e.id).trim().slice(0, 24), w: Math.round(r.width), h: Math.round(r.height) };
      })
      .filter((r) => r.w < 44 || r.h < 44),
  );

/**
 * Contraste des textes des sélecteurs donnés : couleur du texte composée (alpha, opacité) sur le fond
 * le plus défavorable, c.-à-d. les fonds translucides posés sur du blanc pour un texte clair, sur du
 * noir pour un texte foncé. Renvoie les textes sous 4,5:1.
 */
export const lowContrast = (page: Page, selectors: string[]) =>
  page.evaluate((sels) => {
    type C = [number, number, number, number];
    const parse = (s: string): C => {
      const m = (s.match(/[\d.]+/g) ?? ['0', '0', '0']).map(Number);
      return [m[0] ?? 0, m[1] ?? 0, m[2] ?? 0, m[3] ?? 1];
    };
    const lum = (c: number[]) => {
      const f = (v: number) => (v / 255 <= 0.03928 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4);
      return 0.2126 * f(c[0] ?? 0) + 0.7152 * f(c[1] ?? 0) + 0.0722 * f(c[2] ?? 0);
    };
    const over = (top: C, bot: number[]) => [0, 1, 2].map((i) => (top[i] ?? 0) * top[3] + (bot[i] ?? 0) * (1 - top[3]));
    const out: string[] = [];
    for (const sel of sels) {
      for (const el of document.querySelectorAll<HTMLElement>(sel)) {
        if (!el.offsetParent || !el.textContent?.trim()) continue;
        const fg = parse(getComputedStyle(el).color);
        const light = lum(fg) > 0.3;
        const layers: C[] = [];
        let solid: number[] | null = null;
        for (let e: HTMLElement | null = el; e; e = e.parentElement) {
          const c = parse(getComputedStyle(e).backgroundColor);
          if (c[3] >= 1) { solid = c; break; }
          if (c[3] > 0) layers.push(c);
        }
        let bg = solid ?? (light ? [255, 255, 255] : [0, 0, 0]);
        for (const l of layers.reverse()) bg = over(l, bg);
        const text = over(fg, bg);
        const [a, b] = [lum(text), lum(bg)].sort((x, y) => y - x) as [number, number];
        const ratio = (a + 0.05) / (b + 0.05);
        if (ratio < 4.5) out.push(`${sel} « ${el.textContent.trim().slice(0, 30)} » ${ratio.toFixed(2)}:1`);
      }
    }
    return out;
  }, selectors);
