// Identité « partition de sable » : verbe, entrées du menu, portée de dunes, mouvement coupé, police embarquée.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { titleAction } from '../../src/ui/title';
import { MOTS, VERBE, titleMenu } from '../../src/ui/sable/vocabulaire';
import { AMPLITUDE, PERIODE, TEMPS, crest, dunePath, grainSeeds } from '../../src/ui/sable/portee';
import { emptyRecord, freshSave } from '../../src/save/schema';
import { SONGS } from '../../src/music/songs';

const read = (p: string) => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');
const walk = (dir: string): string[] =>
  readdirSync(new URL(`../../${dir}`, import.meta.url), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(`${dir}/${e.name}`) : [`${dir}/${e.name}`]));
const allCss = walk('src').filter((f) => f.endsWith('.css')).map(read).join('\n');

describe('vocabulaire : on pince la corde, on ne « joue » plus', () => {
  it('le verbe du monde du jeu', () => {
    expect(VERBE).toBe('Pincer la corde');
    expect(MOTS.pincer).toBe(VERBE);
    expect(MOTS.rechanter).toBe('Rechanter');
  });

  it('le bouton principal porte le verbe, avec l’étape en sous-titre', () => {
    const save = freshSave();
    expect(titleAction(save)).toEqual({ label: VERBE, sub: `Étape 1 · ${SONGS[0]?.title}`, go: 'premier', stage: 0 });
    save.story.seen.push('intro:puits');
    expect(titleAction(save).go).toBe('etape');
  });

  it('toutes les étapes réussies : on relit la partition (la carte)', () => {
    const save = freshSave();
    for (const s of SONGS) save.records[s.id] = { caravane: { ...emptyRecord(), clears: 1 } };
    const a = titleAction(save);
    expect(a.go).toBe('carte');
    expect(a.label).toBe('Relire la partition');
  });

  it('entrées du menu de l’accueil : carte seulement une fois le voyage commencé', () => {
    expect(titleMenu(false, false).map((m) => m.label)).toEqual(['Étalonner', 'Réglages']);
    expect(titleMenu(true, false).map((m) => m.label)).toEqual(['Carte', 'Étalonner', 'Réglages']);
    expect(titleMenu(true, true).map((m) => m.id)).toEqual(['etalonner', 'reglages']);
    expect(titleMenu(true, false).find((m) => m.id === 'etalonner')?.aria).toBe('Étalonner le son');
  });

  it('plus aucun libellé « Jouer » ni « Rejouer » dans l’interface', () => {
    for (const f of [...walk('src/ui'), ...walk('src/game')].filter((x) => x.endsWith('.ts'))) {
      expect(read(f), f).not.toMatch(/['"`](Rejouer|Jouer)['"`]/);
    }
  });
});

describe('composants retirés', () => {
  it('plus de bouton doré arrondi, de pilule sombre à liseré ni de bulle crème', () => {
    expect(allCss).not.toMatch(/\.btn\b/);
    expect(allCss).not.toMatch(/border-radius:\s*999px/);
    expect(allCss).not.toMatch(/linear-gradient\(180deg, #ffe3a1/);
    expect(allCss).not.toMatch(/backdrop-filter/);
  });
});

describe('portée de dunes', () => {
  it('crête en x = k·période, creux à mi-période', () => {
    expect(crest(0)).toBeCloseTo(AMPLITUDE);
    expect(crest(PERIODE * 3)).toBeCloseTo(AMPLITUDE);
    expect(crest(PERIODE / 2)).toBeCloseTo(-AMPLITUDE);
    expect(dunePath(10, 12, 6)).toBe('M0 14.00L6 13.70L12 12.83');
  });

  it('les grains partent d’une crête, et le CSS suit exactement la vague', () => {
    for (let line = 0; line < 5; line++) {
      for (const s of grainSeeds(line, 3)) {
        expect(Number.isInteger(s.k)).toBe(true);
        expect(s.delay).toBeLessThanOrEqual(0);
        expect(s.delay).toBeGreaterThan(-2 * TEMPS);
      }
    }
    const css = read('src/ui/sable/portee.css');
    expect(css).toContain(`translateX(${2 * PERIODE}px)`);
    expect(css).toContain(`translateY(${AMPLITUDE}px)`);
    expect(css).toContain(`translateY(-${AMPLITUDE}px)`);
    expect(css).toMatch(new RegExp(`glisse-x ${2 * TEMPS}s linear infinite`));
    expect(css).toMatch(new RegExp(`glisse-y ${TEMPS / 2}s ease-in-out infinite alternate`));
  });
});

describe('mouvement signature coupé en mouvement réduit', () => {
  it('grains et vibration de la corde : arrêtés sous prefers-reduced-motion et sous le réglage', () => {
    const portee = read('src/ui/sable/portee.css');
    const corde = read('src/ui/sable/corde.css');
    const block = (css: string) => css.slice(css.indexOf('@media (prefers-reduced-motion: reduce)'));
    expect(block(portee)).toMatch(/\.grain-x, \.grain-y \{ animation: none; \}/);
    expect(portee).toMatch(/\.reduced-motion \.grain-x \{ animation: none; display: none; \}/);
    expect(block(corde)).toMatch(/\.pince \.fil-vibre \{ animation: none; \}/);
    expect(corde).toMatch(/\.reduced-motion \.pince \.fil-vibre \{ animation: none; \}/);
  });

  it('animations en transform et opacité seulement', () => {
    for (const f of ['src/ui/sable/portee.css', 'src/ui/sable/corde.css']) {
      const css = read(f);
      for (const kf of css.match(/@keyframes [\w-]+ \{[\s\S]*?\n\}/g) ?? []) {
        const props = [...kf.matchAll(/([a-z-]+):/g)].map((m) => m[1]);
        expect(props.every((p) => p === 'transform' || p === 'opacity'), `${f} : ${kf.split('\n')[0]}`).toBe(true);
      }
    }
  });
});

describe('lettrage embarqué', () => {
  it('Reem Kufi en woff2, latin et latin-ext seulement, licence OFL à côté', () => {
    const css = read('src/ui/sable/lettrage.css');
    const urls = [...css.matchAll(/url\('\.\/([^']+)'\)/g)].map((m) => m[1] as string);
    expect(urls.length).toBe(4);
    for (const u of urls) {
      expect(u).toMatch(/^polices\/reem-kufi-latin(-ext)?-\d00-normal\.woff2$/);
      expect(existsSync(new URL(`../../src/ui/sable/${u}`, import.meta.url)), u).toBe(true);
    }
    expect(read('src/ui/sable/polices/OFL-Reem-Kufi.txt')).toContain('SIL Open Font License');
    expect(allCss).not.toMatch(/fonts\.googleapis|fonts\.gstatic/);
    expect(read('src/ui/styles.css')).toMatch(/--display: 'Reem Kufi'/);
  });
});
