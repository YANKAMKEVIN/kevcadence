import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { JUDGE_COLOR, NOTE_COLOR } from '../../src/render/dial';
import { type Deficiency, type Rgb, contrast, deltaE, hex, simulate } from './support/vision';

const css = readFileSync(new URL('../../src/ui/styles.css', import.meta.url), 'utf8');
const token = (name: string): Rgb => {
  const m = css.match(new RegExp(`--${name}:\\s*(#[0-9a-fA-F]{6})`));
  if (!m) throw new Error(`jeton introuvable : ${name}`);
  return hex(m[1]!);
};
/** Texte translucide (rgba) composé sur un fond opaque. */
const over = (fg: Rgb, alpha: number, bg: Rgb): Rgb => fg.map((v, i) => Math.round(v * alpha + bg[i]! * (1 - alpha))) as Rgb;
const doux = (): [Rgb, number] => {
  const m = css.match(/--doux:\s*rgba\((\d+),\s*(\d+),\s*(\d+),\s*([\d.]+)\)/);
  if (!m) throw new Error('jeton --doux introuvable');
  return [[Number(m[1]), Number(m[2]), Number(m[3])], Number(m[4])];
};
const DALTONISMES: Deficiency[] = ['protanopie', 'deutéranopie', 'tritanopie'];

describe('palette : lisibilité (4,5:1 au moins)', () => {
  it('texte crème et texte doux sur la nuit', () => {
    for (const bg of ['nuit', 'nuit2']) {
      expect(contrast(token('texte'), token(bg)), `texte sur ${bg}`).toBeGreaterThanOrEqual(4.5);
      expect(contrast(token('laiton'), token(bg)), `laiton sur ${bg}`).toBeGreaterThanOrEqual(4.5);
      const [c, a] = doux();
      expect(contrast(over(c, a, token(bg)), token(bg)), `doux sur ${bg}`).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('texte brun sur le bouton doré, jusqu’au bas du dégradé', () => {
    for (const stop of ['#ffe3a1', '#f2c46b', '#c98e3a']) {
      expect(contrast(hex('#2a1806'), hex(stop)), `bouton ${stop}`).toBeGreaterThanOrEqual(4.5);
      expect(contrast(hex('#3b2309'), hex(stop)), `sous-titre ${stop}`).toBeGreaterThanOrEqual(4.5);
    }
    expect(css).toMatch(/\.btn \{[^}]*color: #2a1806/);
  });

  it('pastilles et jugements lisibles', () => {
    expect(contrast(hex('#062a27'), token('turquoise'))).toBeGreaterThanOrEqual(4.5);
    expect(contrast(hex('#2a1806'), token('laiton'))).toBeGreaterThanOrEqual(4.5);
    expect(contrast(hex('#2b0d06'), token('corail'))).toBeGreaterThanOrEqual(4.5);
    for (const [j, c] of Object.entries(JUDGE_COLOR)) expect(contrast(hex(c), token('nuit')), j).toBeGreaterThanOrEqual(4.5);
  });
});

describe('palette : daltonisme', () => {
  it('frappe, tenue et éclat restent distincts dans chaque simulation (ΔE ≥ 10)', () => {
    const kinds = Object.entries(NOTE_COLOR);
    for (const d of DALTONISMES) {
      for (let i = 0; i < kinds.length; i++) {
        for (let j = i + 1; j < kinds.length; j++) {
          const [[a, ca], [b, cb]] = [kinds[i]!, kinds[j]!];
          expect(deltaE(simulate(hex(ca), d), simulate(hex(cb), d)), `${a} / ${b} en ${d}`).toBeGreaterThanOrEqual(10);
        }
      }
    }
  });

  it('les signes ne reposent pas sur la couleur seule : disque, arc et losange fléché', () => {
    const dial = readFileSync(new URL('../../src/render/dial.ts', import.meta.url), 'utf8');
    expect(dial).toContain('const color = NOTE_COLOR[n.kind]');
    expect(dial).toContain("n.kind === 'swipe'");
    expect(dial).toContain('Chevron tourné vers l');
    expect(dial).toContain('g.setLineDash([4, 4])');
  });
});
