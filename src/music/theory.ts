/** Gammes et accords. Les gammes sont des intervalles en demi-tons depuis la tonique. */

export const SCALES = {
  pentaMineure: [0, 3, 5, 7, 10],
  dorien: [0, 2, 3, 5, 7, 9, 10],
  hijaz: [0, 1, 4, 5, 7, 8, 10],
  doubleHarmonique: [0, 1, 4, 5, 7, 8, 11],
  eolien: [0, 2, 3, 5, 7, 8, 10],
  phrygien: [0, 1, 3, 5, 7, 8, 10],
  lydien: [0, 2, 4, 6, 7, 9, 11],
} as const satisfies Record<string, readonly number[]>;

export type ScaleName = keyof typeof SCALES;

/** Note MIDI du degré `deg` (peut dépasser la longueur de la gamme ou être négatif). */
export function degreeToMidi(root: number, scale: readonly number[], deg: number): number {
  const n = scale.length;
  const oct = Math.floor(deg / n);
  const idx = ((deg % n) + n) % n;
  return root + oct * 12 + (scale[idx] as number);
}

/** Accord de trois sons construit par tierces sur le degré donné. */
export function triad(root: number, scale: readonly number[], deg: number): [number, number, number] {
  return [degreeToMidi(root, scale, deg), degreeToMidi(root, scale, deg + 2), degreeToMidi(root, scale, deg + 4)];
}
