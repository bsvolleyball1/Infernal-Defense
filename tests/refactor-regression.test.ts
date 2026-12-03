import { createHash } from 'node:crypto';
import { describe, expect, it, vi } from 'vitest';
import { GameEngine, createInitialState } from '../src/game/engine';
import type { DragonType, GameCommand, GameSpeed } from '../src/game/types';

// Freeze the original geometry for the original CLEAN oracle. The redesigned
// battlefield is tested separately; an intentional map change is not a combat regression.
vi.mock('../src/content/catalog', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../src/content/catalog')>();
  const legacyMap = {
    ...actual.map,
    path: [
      [-30, 300],
      [80, 300],
      [145, 280],
      [195, 220],
      [195, 165],
      [180, 105],
      [250, 105],
      [315, 115],
      [350, 155],
      [385, 205],
      [440, 207],
      [492, 176],
      [540, 172],
      [570, 205],
      [590, 250],
      [625, 253],
      [663, 185],
    ] as [number, number][],
    perches: [
      { x: 90, y: 202 },
      { x: 260, y: 68 },
      { x: 355, y: 279 },
      { x: 485, y: 83 },
      { x: 563, y: 307 },
    ],
  };
  return {
    ...actual,
    map: legacyMap,
    getMap: () => legacyMap,
    positionAt: (progress: number) => actual.positionAt(progress, legacyMap),
  };
});

// Rebaselined after updating the legacy roster, spawn health, and path-distance movement.
// Each digest covers every command event, step event, and complete state snapshot.
const originalTraces: [GameSpeed, string][] = [
  [1, 'c5cd88146118542f7d26de60d303737f6e9a705cc19118514bb041ecf82bdfb0'],
  [1.5, '2022fb8d76d7797c0597496d0837839e5988774d2e1bf25df7b2fd397bd0a666'],
  [2, '712c845223750c1089611bb35a96882ae78247259aa7e45c4056cc43bf9f47da'],
];

describe('combat trace regression', () => {
  it.each(originalTraces)('matches the recorded 4,000-step trace at %sx', (speed, expected) => {
    const initial = createInitialState();
    initial.gold = 1000;
    initial.speed = speed;
    const engine = new GameEngine(initial);
    const hash = createHash('sha256');
    const dispatch = (command: GameCommand) => hash.update(JSON.stringify(engine.dispatch(command)));
    const placements: DragonType[] = ['fire', 'ice', 'poison', 'fire', 'ice'];
    for (const [index, dragon] of placements.entries()) {
      dispatch({ type: 'choose', dragon });
      dispatch({ type: 'perch', index });
    }
    for (let tick = 0; tick < 4000; tick++) {
      if (engine.state.phase === 'ready') dispatch({ type: 'startWave' });
      if (tick === 100 || tick === 700) {
        dispatch({ type: 'perch', index: 2 });
        dispatch({ type: 'upgrade' });
      }
      if (tick === 300) dispatch({ type: 'pause' });
      if (tick === 320) dispatch({ type: 'resume' });
      if (tick === 600) engine.restore(engine.snapshot());
      hash.update(JSON.stringify(engine.step(1000 / 60)));
      hash.update(JSON.stringify(engine.snapshot()));
    }
    expect(hash.digest('hex')).toBe(expected);
  });
});
