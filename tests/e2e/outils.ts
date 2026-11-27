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
