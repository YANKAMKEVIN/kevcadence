import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { JUDGE_COLOR, NOTE_COLOR } from '../../src/render/dial';
import { type Deficiency, type Rgb, contrast, deltaE, hex, simulate } from './support/vision';

const css = readFileSync(new URL('../../src/ui/styles.css', import.meta.url), 'utf8') + readFileSync(new URL('../../src/ui/sable/matiere.css', import.meta.url), 'utf8');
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

  it('la corde : texte clair et sous-titre d’argent sur l’indigo touareg', () => {
    expect(contrast(hex('#f1f3f6'), token('indigo'))).toBeGreaterThanOrEqual(4.5);
    expect(contrast(token('argent'), token('indigo'))).toBeGreaterThanOrEqual(4.5);
  });

  it('encres sur le sable, jusque dans le creux sombre d’une ride', () => {
    // Ride la plus sombre : le trait de cuir de --rides, à son opacité, posé sur le sable.
    const ride = css.match(/--rides:.*?stroke='%233a2414' stroke-opacity='([\d.]+)'/);
    if (!ride) throw new Error('rides de sable introuvables');
    const creux = over(token('cuir'), Number(ride[1]), token('sable'));
    for (const bg of [token('sable'), creux]) {
      expect(contrast(token('cuir'), bg), 'cuir sur sable').toBeGreaterThanOrEqual(4.5);
      expect(contrast(token('cuir-doux'), bg), 'cuir doux sur sable').toBeGreaterThanOrEqual(4.5);
      expect(contrast(token('indigo'), bg), 'indigo sur sable').toBeGreaterThanOrEqual(4.5);
    }
  });

  it('encres sur le cuir et sur l’argent', () => {
    expect(contrast(token('sable-clair'), token('cuir'))).toBeGreaterThanOrEqual(4.5);
    expect(contrast(token('sable'), token('cuir'))).toBeGreaterThanOrEqual(4.5);
    expect(contrast(token('argent'), token('cuir'))).toBeGreaterThanOrEqual(4.5);
    expect(contrast(token('cuir'), token('argent'))).toBeGreaterThanOrEqual(4.5);
    const m = css.match(/--doux-cuir:\s*rgba\((\d+),\s*(\d+),\s*(\d+),\s*([\d.]+)\)/);
    if (!m) throw new Error('jeton --doux-cuir introuvable');
    const doux: Rgb = [Number(m[1]), Number(m[2]), Number(m[3])];
    expect(contrast(over(doux, Number(m[4]), token('cuir')), token('cuir')), 'doux sur cuir').toBeGreaterThanOrEqual(4.5);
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
