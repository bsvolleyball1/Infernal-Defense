import type { MonsterKind } from '../domain/model';

export interface WaveGroup {
  kind: MonsterKind;
  n: number;
  hp: number;
  spd: number;
}

export const waves: WaveGroup[][] = [
  [
    { kind: 'imp', n: 7, hp: 45, spd: 0.72 },
    { kind: 'imp', n: 3, hp: 45, spd: 0.72 },
  ],
  [
    { kind: 'imp', n: 8, hp: 48, spd: 0.8 },
    { kind: 'gargoyle', n: 4, hp: 120, spd: 0.47 },
  ],
  [
    { kind: 'imp', n: 8, hp: 55, spd: 0.86 },
    { kind: 'gargoyle', n: 6, hp: 130, spd: 0.52 },
    { kind: 'seaSerpent', n: 4, hp: 55, spd: 1.22 },
  ],
  [
    { kind: 'seaSerpent', n: 10, hp: 66, spd: 1.25 },
    { kind: 'gargoyle', n: 8, hp: 145, spd: 0.55 },
  ],
  [
    { kind: 'imp', n: 8, hp: 68, spd: 0.95 },
    { kind: 'gargoyle', n: 10, hp: 165, spd: 0.62 },
    { kind: 'devil', n: 1, hp: 900, spd: 0.4 },
  ],
];
