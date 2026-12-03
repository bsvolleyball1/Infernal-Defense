import type { DefenseProfile, DragonType, Level, SpellKind, MobileMapLayout } from '../domain/model';
import { mobileBattlefield } from './mobile-maps';

export type Point = [number, number];
export type BonusAreaKind = 'damage' | 'range' | 'mana' | 'food' | 'gold';
export interface BonusArea {
  kind: BonusAreaKind;
  x: number;
  y: number;
  radius: number;
}
export interface Battlefield {
  mobile?: boolean;
  /** Scale authored routes into a device frame instead of using the standard theme template. */
  mobileRouteScale?: boolean;
  placementBounds?: { left: number; right: number; top: number; bottom: number };
  width: number;
  height: number;
  name: string;
  description: string;
  theme: 'gorge' | 'meadow' | 'volcanic';
  background: string;
  path: Point[];
  /** Additional complete routes; routes may split, meet, or have separate entrances. */
  forks: Point[][];
  perches: { x: number; y: number }[];
  bonusAreas: BonusArea[];
  nest: { x: number; y: number };
  challenge?: { dragon: DragonType; spell: SpellKind; kind?: 'only' | 'exclude' };
}

export const gorge: Battlefield = {
  width: 700,
  height: 430,
  name: 'Emberfall Gorge',
  description: 'A river gorge and winding bridge crossing.',
  theme: 'gorge',
  background: '#2c4646',
  path: [
    [-30, 300],
    [80, 300],
    [145, 280],
    [175, 220],
    [150, 160],
    [95, 120],
    [130, 70],
    [225, 75],
    [285, 140],
    [300, 235],
    [350, 315],
    [455, 325],
    [525, 270],
    [520, 200],
    [475, 140],
    [535, 85],
    [640, 85],
  ],
  forks: [],
  perches: [
    { x: 90, y: 202 },
    { x: 230, y: 155 },
    { x: 365, y: 205 },
    { x: 430, y: 78 },
    { x: 594, y: 205 },
    { x: 220, y: 345 },
    { x: 410, y: 385 },
    { x: 590, y: 345 },
  ],
  bonusAreas: [
    { kind: 'damage', x: 240, y: 245, radius: 24 },
    { kind: 'range', x: 390, y: 145, radius: 24 },
    { kind: 'mana', x: 35, y: 35, radius: 24 },
    { kind: 'food', x: 665, y: 395, radius: 24 },
    { kind: 'gold', x: 35, y: 395, radius: 24 },
  ],
  nest: { x: 640, y: 64 },
};

const meadow: Battlefield = {
  width: 700,
  height: 430,
  name: 'Willow Bend',
  description: 'One broad trail crosses a quiet meadow.',
  theme: 'meadow',
  background: '#648262',
  path: [
    [-30, 110],
    [45, 110],
    [115, 110],
    [185, 110],
    [255, 110],
    [325, 110],
    [365, 150],
    [365, 210],
    [365, 270],
    [400, 315],
    [455, 315],
    [510, 315],
    [565, 315],
    [620, 315],
    [650, 280],
    [650, 235],
    [650, 190],
  ],
  forks: [],
  perches: [
    { x: 115, y: 183 },
    { x: 280, y: 185 },
    { x: 445, y: 230 },
    { x: 535, y: 385 },
    { x: 577, y: 157 },
  ],
  bonusAreas: [
    { kind: 'damage', x: 235, y: 200, radius: 24 },
    { kind: 'range', x: 510, y: 245, radius: 24 },
    { kind: 'mana', x: 35, y: 35, radius: 24 },
    { kind: 'food', x: 665, y: 35, radius: 24 },
    { kind: 'gold', x: 35, y: 395, radius: 24 },
  ],
  nest: { x: 650, y: 169 },
};

const volcanic: Battlefield = {
  width: 700,
  height: 430,
  name: 'Obsidian Fork',
  description: 'Two routes split through a ruined volcanic fortress. Guard both branches.',
  theme: 'volcanic',
  background: '#403848',
  path: [
    [-30, 215],
    [45, 215],
    [120, 215],
    [195, 215],
    [235, 140],
    [270, 80],
    [330, 80],
    [390, 80],
    [450, 80],
    [490, 115],
    [510, 155],
    [530, 185],
    [550, 215],
    [580, 215],
    [610, 215],
    [635, 215],
    [660, 215],
  ],
  forks: [
    [
      [-30, 215],
      [45, 215],
      [120, 215],
      [195, 215],
      [235, 290],
      [270, 350],
      [330, 350],
      [390, 350],
      [450, 350],
      [490, 315],
      [510, 275],
      [530, 245],
      [550, 215],
      [580, 215],
      [610, 215],
      [635, 215],
      [660, 215],
    ],
  ],
  perches: [
    { x: 80, y: 140 },
    { x: 80, y: 290 },
    { x: 245, y: 215 },
    { x: 275, y: 155 },
    { x: 365, y: 145 },
    { x: 455, y: 160 },
    { x: 275, y: 275 },
    { x: 365, y: 285 },
    { x: 455, y: 270 },
    { x: 590, y: 130 },
  ],
  bonusAreas: [
    { kind: 'damage', x: 185, y: 135, radius: 24 },
    { kind: 'range', x: 625, y: 150, radius: 24 },
    { kind: 'mana', x: 35, y: 35, radius: 24 },
    { kind: 'food', x: 35, y: 395, radius: 24 },
    { kind: 'gold', x: 665, y: 395, radius: 24 },
  ],
  nest: { x: 660, y: 194 },
};

const experimentalVolcanic = (
  name: string,
  description: string,
  background: string,
  path: Point[],
  forks: Point[][],
  nest: { x: number; y: number },
  perches: { x: number; y: number }[],
): Battlefield => ({
  width: 700,
  height: 430,
  name,
  description,
  theme: 'volcanic',
  background,
  mobileRouteScale: true,
  path,
  forks,
  perches,
  bonusAreas: [
    { kind: 'damage', x: 25, y: 25, radius: 24 },
    { kind: 'range', x: 75, y: 25, radius: 24 },
    { kind: 'mana', x: 125, y: 25, radius: 24 },
    { kind: 'food', x: 675, y: 25, radius: 24 },
    { kind: 'gold', x: 675, y: 325, radius: 24 },
  ],
  nest,
});

const twinCinder = experimentalVolcanic(
  'Twin Cinder',
  'Two entrances face each other. The egg rests where their trails meet.',
  '#45343a',
  [
    [-30, 215],
    [70, 215],
    [150, 215],
    [210, 150],
    [270, 150],
    [315, 215],
    [350, 215],
  ],
  [
    [
      [730, 215],
      [630, 215],
      [550, 215],
      [490, 280],
      [430, 280],
      [385, 215],
      [350, 215],
    ],
  ],
  { x: 350, y: 194 },
  [
    { x: 80, y: 65 },
    { x: 210, y: 65 },
    { x: 350, y: 65 },
    { x: 490, y: 65 },
    { x: 620, y: 65 },
    { x: 80, y: 365 },
    { x: 210, y: 365 },
    { x: 350, y: 365 },
    { x: 490, y: 365 },
    { x: 620, y: 365 },
  ],
);

const spiralVault = experimentalVolcanic(
  'Spiral Vault',
  'A long spiral winds around the fortress before reaching the egg at its core.',
  '#392f45',
  [
    [-30, 215],
    [90, 215],
    [90, 75],
    [610, 75],
    [610, 355],
    [170, 355],
    [170, 135],
    [530, 135],
    [530, 295],
    [250, 295],
    [250, 185],
    [450, 185],
    [450, 245],
    [350, 245],
    [350, 215],
  ],
  [],
  { x: 350, y: 194 },
  [
    { x: 35, y: 35 },
    { x: 350, y: 35 },
    { x: 665, y: 35 },
    { x: 35, y: 395 },
    { x: 350, y: 395 },
    { x: 665, y: 395 },
  ],
);

const threeGates = experimentalVolcanic(
  'Three Gates',
  'Monsters pour in from the west, north, and south, converging on a central nest.',
  '#423746',
  [
    [-30, 215],
    [10, 215],
    [50, 215],
    [85, 205],
    [120, 190],
    [155, 185],
    [190, 190],
    [225, 205],
    [260, 220],
    [290, 225],
    [315, 220],
    [335, 215],
    [350, 215],
  ],
  [
    [
      [350, -30],
      [350, 0],
      [350, 30],
      [350, 60],
      [345, 85],
      [340, 110],
      [335, 135],
      [330, 160],
      [330, 180],
      [335, 195],
      [340, 205],
      [345, 212],
      [350, 215],
    ],
    [
      [350, 460],
      [350, 430],
      [350, 400],
      [350, 370],
      [355, 345],
      [360, 320],
      [365, 295],
      [370, 270],
      [370, 250],
      [365, 235],
      [360, 225],
      [355, 218],
      [350, 215],
    ],
  ],
  { x: 350, y: 194 },
  [
    { x: 70, y: 65 },
    { x: 200, y: 65 },
    { x: 500, y: 65 },
    { x: 630, y: 65 },
    { x: 70, y: 365 },
    { x: 200, y: 365 },
    { x: 500, y: 365 },
    { x: 630, y: 365 },
  ],
);

const ashSwitchbacks = experimentalVolcanic(
  'Ash Switchbacks',
  'One trail zigzags across the whole field through three exposed turns.',
  '#493638',
  [
    [-30, 70],
    [95, 70],
    [95, 165],
    [605, 165],
    [605, 265],
    [95, 265],
    [95, 355],
    [605, 355],
    [660, 395],
  ],
  [],
  { x: 660, y: 374 },
  [
    { x: 35, y: 35 },
    { x: 250, y: 35 },
    { x: 450, y: 35 },
    { x: 665, y: 35 },
    { x: 35, y: 395 },
    { x: 250, y: 395 },
    { x: 450, y: 395 },
  ],
);

const shatteredCauseway = experimentalVolcanic(
  'Shattered Causeway',
  'Three routes split through the ruins and reunite at the far gate.',
  '#44383d',
  [
    [-30, 215],
    [75, 215],
    [155, 215],
    [215, 110],
    [330, 110],
    [445, 110],
    [520, 215],
    [600, 215],
    [660, 215],
  ],
  [
    [
      [-30, 215],
      [75, 215],
      [155, 215],
      [215, 215],
      [330, 215],
      [445, 215],
      [520, 215],
      [600, 215],
      [660, 215],
    ],
    [
      [-30, 215],
      [75, 215],
      [155, 215],
      [215, 320],
      [330, 320],
      [445, 320],
      [520, 215],
      [600, 215],
      [660, 215],
    ],
  ],
  { x: 660, y: 194 },
  [
    { x: 50, y: 65 },
    { x: 180, y: 65 },
    { x: 350, y: 65 },
    { x: 500, y: 65 },
    { x: 50, y: 365 },
    { x: 180, y: 365 },
    { x: 350, y: 365 },
    { x: 500, y: 365 },
  ],
);

const calderaOrbit = experimentalVolcanic(
  'Caldera Orbit',
  'A broad orbit curls inward around a molten crater and ends at its center.',
  '#49362f',
  [
    [-30, 215],
    [70, 215],
    [105, 120],
    [190, 55],
    [350, 40],
    [520, 65],
    [615, 145],
    [625, 265],
    [550, 350],
    [405, 385],
    [245, 370],
    [115, 305],
    [75, 215],
    [120, 130],
    [230, 90],
    [380, 95],
    [510, 150],
    [555, 230],
    [510, 300],
    [400, 335],
    [290, 310],
    [235, 245],
    [270, 180],
    [350, 155],
    [430, 185],
    [445, 230],
    [350, 215],
  ],
  [],
  { x: 350, y: 194 },
  [
    { x: 35, y: 35 },
    { x: 350, y: 35 },
    { x: 665, y: 35 },
    { x: 35, y: 395 },
    { x: 350, y: 395 },
    { x: 665, y: 395 },
  ],
);

const glassLabyrinth = experimentalVolcanic(
  'Glass Labyrinth',
  'A hard switchback course snakes between tall obsidian walls.',
  '#35384a',
  [
    [350, -30],
    [350, 70],
    [105, 70],
    [105, 155],
    [595, 155],
    [595, 245],
    [105, 245],
    [105, 335],
    [595, 335],
    [595, 215],
    [660, 215],
  ],
  [],
  { x: 660, y: 194 },
  [
    { x: 35, y: 35 },
    { x: 230, y: 35 },
    { x: 470, y: 35 },
    { x: 665, y: 35 },
    { x: 35, y: 395 },
    { x: 230, y: 395 },
    { x: 470, y: 395 },
    { x: 665, y: 395 },
  ],
);

const forkedCrown = experimentalVolcanic(
  'Forked Crown',
  'Twin upper and lower trails climb around the crown before joining the nest approach.',
  '#493c37',
  [
    [-30, 215],
    [80, 215],
    [150, 155],
    [190, 75],
    [310, 75],
    [390, 130],
    [500, 130],
    [560, 215],
    [660, 215],
  ],
  [
    [
      [-30, 215],
      [80, 215],
      [150, 275],
      [190, 355],
      [310, 355],
      [390, 300],
      [500, 300],
      [560, 215],
      [660, 215],
    ],
  ],
  { x: 660, y: 194 },
  [
    { x: 65, y: 65 },
    { x: 250, y: 35 },
    { x: 450, y: 65 },
    { x: 625, y: 65 },
    { x: 65, y: 365 },
    { x: 250, y: 395 },
    { x: 450, y: 365 },
    { x: 625, y: 365 },
  ],
);

const emberGauntlet = experimentalVolcanic(
  'Ember Gauntlet',
  'A narrow, irregular trail doubles back through the fortress before escaping east.',
  '#44323a',
  [
    [-30, 365],
    [100, 365],
    [100, 285],
    [205, 285],
    [205, 365],
    [310, 365],
    [310, 65],
    [410, 65],
    [410, 150],
    [505, 150],
    [505, 65],
    [610, 65],
    [610, 215],
    [660, 215],
  ],
  [],
  { x: 660, y: 194 },
  [
    { x: 35, y: 35 },
    { x: 190, y: 35 },
    { x: 465, y: 35 },
    { x: 665, y: 35 },
    { x: 35, y: 395 },
    { x: 190, y: 395 },
    { x: 465, y: 395 },
    { x: 665, y: 395 },
  ],
);

const endlessCore: Point[] = [
  [350, -30],
  [350, 25],
  [650, 25],
  [675, 50],
  [675, 375],
  [650, 405],
  [50, 405],
  [25, 375],
  [25, 200],
  [125, 125],
  [575, 125],
  [625, 175],
  [625, 250],
  [575, 300],
  [125, 300],
  [100, 275],
  [100, 200],
  [150, 150],
  [550, 150],
  [575, 175],
  [525, 225],
  [175, 225],
  [150, 200],
  [350, 215],
];
const endlessBastion: Battlefield = {
  ...experimentalVolcanic(
    'Endless Bastion',
    'Four gates feed a tightening spiral. Each wave grows larger and tougher until the nest falls.',
    '#382f42',
    endlessCore,
    [
      [[730, 200], [700, 200], [675, 200], ...endlessCore.slice(3)],
      [[350, 460], [350, 430], [350, 405], ...endlessCore.slice(6)],
      [[-30, 200], [0, 200], [25, 200], ...endlessCore.slice(9)],
    ],
    { x: 350, y: 194 },
    [
      { x: 150, y: 75 },
      { x: 250, y: 75 },
      { x: 350, y: 75 },
      { x: 450, y: 75 },
      { x: 550, y: 75 },
      { x: 625, y: 75 },
      { x: 75, y: 100 },
      { x: 75, y: 325 },
      { x: 150, y: 350 },
      { x: 250, y: 350 },
      { x: 350, y: 350 },
      { x: 450, y: 350 },
      { x: 550, y: 350 },
    ],
  ),
  bonusAreas: [
    { kind: 'damage', x: 150, y: 75, radius: 24 },
    { kind: 'range', x: 250, y: 75, radius: 24 },
    { kind: 'mana', x: 35, y: 35, radius: 24 },
    { kind: 'food', x: 550, y: 75, radius: 24 },
    { kind: 'gold', x: 550, y: 350, radius: 24 },
  ],
};

export function bonusAreaAt(
  geometry: Battlefield,
  point: { x: number; y: number },
): { area: BonusArea; index: number } | null {
  const index = geometry.bonusAreas.findIndex((area) => Math.hypot(point.x - area.x, point.y - area.y) <= area.radius);
  return index < 0 ? null : { area: geometry.bonusAreas[index], index };
}

const challengeLevel = (
  name: string,
  description: string,
  background: string,
  dragon: DragonType,
  spell: SpellKind,
): Battlefield => ({
  ...volcanic,
  name,
  description,
  background,
  challenge: { dragon, spell },
});

export function challengeAllowsDragon(geometry: Battlefield, dragon: DragonType): boolean {
  const challenge = geometry.challenge;
  return !challenge || (challenge.kind !== 'exclude' ? dragon === challenge.dragon : dragon !== challenge.dragon);
}

export function challengeAllowsSpell(geometry: Battlefield, spell: SpellKind): boolean {
  const challenge = geometry.challenge;
  return !challenge || (challenge.kind !== 'exclude' ? spell === challenge.spell : spell !== challenge.spell);
}

export function challengeLabel(geometry: Battlefield): string | null {
  const challenge = geometry.challenge;
  if (!challenge) return null;
  const dragonNames: Record<DragonType, string> = { fire: 'Ember', ice: 'Frost', poison: 'Thorn' };
  const spellNames: Record<SpellKind, string> = {
    fire: 'Fire Rain',
    ice: 'Ice Freeze',
    poison: 'Poison Gas',
  };
  return challenge.kind !== 'exclude'
    ? `${dragonNames[challenge.dragon]} dragon · ${spellNames[challenge.spell]} spell`
    : `No ${dragonNames[challenge.dragon]} dragon · no ${spellNames[challenge.spell]} spell`;
}

const excludedChallenge = (...args: Parameters<typeof challengeLevel>): Battlefield => {
  const map = challengeLevel(...args);
  return { ...map, challenge: { ...map.challenge!, kind: 'exclude' } };
};

export const battlefields: Record<Level, Battlefield> = {
  tutorial: gorge,
  fireTrial: challengeLevel(
    'Ember Fork',
    'Two paths converge at one nest. Use the Ember dragon and Fire Rain spell.',
    '#49332f',
    'fire',
    'fire',
  ),
  iceTrial: challengeLevel(
    'Frost Fork',
    'Two paths converge at one nest. Use the Frost dragon and Ice Freeze spell.',
    '#34454a',
    'ice',
    'ice',
  ),
  poisonTrial: challengeLevel(
    'Venom Fork',
    'Two paths converge at one nest. Use the Thorn dragon and Poison Gas spell.',
    '#354333',
    'poison',
    'poison',
  ),
  noPoisonTrial: excludedChallenge(
    'Blightless Fork',
    'Two paths converge at one nest. Defend without the Thorn dragon or Poison Gas spell.',
    '#354333',
    'poison',
    'poison',
  ),
  noIceTrial: excludedChallenge(
    'Frostless Fork',
    'Two paths converge at one nest. Defend without the Frost dragon or Ice Freeze spell.',
    '#34454a',
    'ice',
    'ice',
  ),
  noFireTrial: excludedChallenge(
    'Emberless Fork',
    'Two paths converge at one nest. Defend without the Ember dragon or Fire Rain spell.',
    '#49332f',
    'fire',
    'fire',
  ),
  level1: gorge,
  meadow,
  volcanic,
  twinCinder,
  spiralVault,
  threeGates,
  ashSwitchbacks,
  shatteredCauseway,
  calderaOrbit,
  glassLabyrinth,
  forkedCrown,
  emberGauntlet,
  endless: endlessBastion,
};

const standardGridBonusAreas: BonusArea[] = [
  { kind: 'damage', x: 225, y: 25, radius: 24 },
  { kind: 'range', x: 475, y: 25, radius: 24 },
  { kind: 'mana', x: 25, y: 75, radius: 24 },
  { kind: 'food', x: 675, y: 75, radius: 24 },
  { kind: 'gold', x: 25, y: 25, radius: 24 },
];
const experimentalGridBonusAreas: BonusArea[] = [
  { kind: 'damage', x: 25, y: 25, radius: 24 },
  { kind: 'range', x: 75, y: 25, radius: 24 },
  { kind: 'mana', x: 125, y: 25, radius: 24 },
  { kind: 'food', x: 675, y: 25, radius: 24 },
  { kind: 'gold', x: 675, y: 325, radius: 24 },
];
const gridBattlefields = Object.fromEntries(
  Object.entries(battlefields).map(([level, map]) => [
    level,
    {
      ...map,
      bonusAreas:
        level === 'endless'
          ? [
              { kind: 'damage', x: 25, y: 25, radius: 24 },
              { kind: 'range', x: 75, y: 25, radius: 24 },
              { kind: 'mana', x: 125, y: 25, radius: 24 },
              { kind: 'food', x: 175, y: 25, radius: 24 },
              { kind: 'gold', x: 225, y: 25, radius: 24 },
            ]
          : map.mobileRouteScale
            ? experimentalGridBonusAreas
            : standardGridBonusAreas,
    },
  ]),
) as Record<Level, Battlefield>;

export function getMap(level: Level, profile?: DefenseProfile, layout?: MobileMapLayout): Battlefield {
  const base = (profile === 'defense-2' ? gridBattlefields : battlefields)[level];
  return layout && profile === 'defense-2' ? mobileBattlefield(base, layout) : base;
}

export function routesFor(geometry: Battlefield): [number, number][][] {
  return [geometry.path, ...geometry.forks];
}
