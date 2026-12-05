import { describe, expect, it } from 'vitest';
import {
  presentBattle,
  presentPlacement,
  presentPlacedTowers,
  presentSelectionRange,
  presentSummon,
  presentTowerLabel,
} from '../src/ui/battle-view-model';
import { createDefenseState } from '../src/game/defense-state';
import { createEvolutionTower } from '../src/game/evolution';
import { battleRules } from '../src/game/rules';
import { createInitialState } from '../src/game/state';
import { battlefields, getMap, routesFor } from '../src/content/maps';

describe('battle view model', () => {
  it('describes a ready gorge battle from the rules', () => {
    const view = presentBattle(createInitialState(), true);
    expect(view.wave).toBe(`0 / ${battleRules.waveCount}`);
    expect(view.startLabel).toBe('Begin wave 1');
    expect(view.waveState).toBe('READY');
    expect(view.waveDesc).toBe('Place your dragons, then begin the wave.');
    expect(view.levelHeading).toBe('Emberfall Gorge');
    expect(view.sellLabel).toBe(`Sell dragon · ${Math.round(battleRules.saleFraction * 100)}% refund`);
    expect(view.showResults).toBe(false);
  });

  it('uses the tutorial prompt and a paused battle status', () => {
    const ready = presentBattle(createInitialState('tutorial'), true);
    expect(ready.levelHeading).toBe('Tutorial · Emberfall Gorge');
    expect(ready.waveDesc).toBe('Training exercise: place dragons, then begin the wave.');

    const battle = createInitialState();
    battle.phase = 'battle';
    battle.paused = true;
    battle.wave = 1;
    const view = presentBattle(battle, true);
    expect(view.waveState).toBe('PAUSED');
    expect(view.pauseOverlayHidden).toBe(false);
    expect(view.startLabel).toBe('Wave in progress');
  });

  it('shows a cleared valley and the shared reward line', () => {
    const won = createInitialState();
    won.phase = 'won';
    won.wave = battleRules.waveCount;
    won.rewardsApplied = true;
    won.enemiesKilled = 4;
    won.enemiesSummoned = 4;
    won.rewardGold = 24;
    const view = presentBattle(won, true);
    expect(view.startLabel).toBe('Valley defended');
    expect(view.waveState).toBe('CLEARED');
    expect(view.waveTitle).toBe('The eggs are safe');
    expect(view.showResults).toBe(true);
    expect(view.resultKicker).toBe('All waves cleared');
    expect(view.resultGold).toBe('24 gold');
  });

  it('labels a defense dragon with food and its level cap', () => {
    const state = createDefenseState('tutorial');
    state.towers[0] = { type: 'fire', level: 1, cooldown: 0, position: { x: 90, y: 202 } };
    state.selected = 0;
    const view = presentBattle(state, false);
    expect(view.info).toContain('Ember · Level 1 /');
    expect(view.actionCost.startsWith('🥩')).toBe(true);
    expect(view.placement.find((button) => button.type === 'fire')?.label).toContain('food');
  });
});

describe('single-owner HUD overrides', () => {
  it('shows unlimited food and the Test Mode heading in the sandbox', () => {
    const state = createDefenseState('level1', undefined, true);
    const view = presentBattle(state, true);
    expect(view.gold).toBe('∞');
    expect(view.levelHeading).toBe('Test Mode');
    expect(view.wave).toBe('0');
    expect(view.startLabel).toBe('Summon');
  });

  it('labels the early-summon bonus on the overlay button during a journey countdown', () => {
    const state = createDefenseState('level1');
    state.defense.countdown = 4200;
    const view = presentBattle(state, true);
    expect(view.startHidden).toBe(false);
    expect(view.startLabel).toBe('Summon wave 1 · +50 mana (5s)');
  });

  it('hides and disables dragons a challenge level does not allow', () => {
    const view = presentBattle(createDefenseState('fireTrial'), true);
    expect(view.placement.map(({ type, hidden, disabled }) => [type, hidden, disabled])).toEqual([
      ['fire', false, false],
      ['ice', true, true],
      ['poison', true, true],
    ]);
  });

  it('names a placed dragon by type, level and slot', () => {
    const state = createDefenseState('level1');
    state.towers[0] = { type: 'ice', level: 2, cooldown: 0, position: { x: 90, y: 202 } };
    expect(presentTowerLabel(state, 0)).toMatch(/^Frost, level 2, dragon 1/);
  });

  it('presents live Blue 2 and Blue 3 charge counts and capacities', () => {
    const state = createDefenseState('iceTrial', undefined, false, 'defense-2');
    const tower = createEvolutionTower('ice', getMap('iceTrial', 'defense-2').perches[0]);
    tower.level = 2;
    tower.evolution = { colors: ['blue', 'blue'], form: 'blue2' };
    tower.charges = 1;
    state.towers[0] = tower;

    expect(presentPlacedTowers(state)[0]).toMatchObject({ chargeCount: 1, chargeCapacity: 2 });
    expect(presentTowerLabel(state, 0)).toContain('1 of 2 charges');

    tower.evolution = { colors: ['blue', 'blue', 'blue'], form: 'blue3' };
    tower.level = 3;
    tower.charges = 2;
    expect(presentPlacedTowers(state)[0]).toMatchObject({ chargeCount: 2, chargeCapacity: 3 });
    expect(presentTowerLabel(state, 0)).toContain('2 of 3 charges');
  });

  it('resolves the selected dragon range without the renderer calling combat', () => {
    const state = createInitialState();
    expect(presentSelectionRange(state)).toBeNull();
    state.towers[0] = { type: 'fire', level: 1, cooldown: 0 };
    state.selected = 0;
    const range = presentSelectionRange(state);
    expect(range).toMatchObject({ color: expect.any(String) });
    expect(range?.radius).toBeGreaterThan(0);
  });

  it('shows the journey summon control only while a journey is ready', () => {
    const journey = createDefenseState('level1');
    journey.defense.countdown = 2500;
    const summon = presentSummon(journey);
    expect(summon.visible).toBe(true);
    expect(summon.remaining).toBeCloseTo(0.5);
    expect(summon.label).toContain('Summon wave 1');

    const sandbox = createDefenseState('level1', undefined, true);
    expect(presentSummon(sandbox).visible).toBe(false);
  });

  it('places a summon control at every spawn entrance, including all four Endless gates', () => {
    for (const level of Object.keys(battlefields) as Array<keyof typeof battlefields>) {
      const state = createDefenseState(level, undefined, false, 'defense-2');
      state.defense.countdown = 5000;
      const summon = presentSummon(state);
      const routeCount = routesFor(getMap(level, state.defense.ruleset, state.defense.mobileLayout)).length;
      const positions = summon.positions.map(({ x, y }) => `${x}:${y}`);
      expect(summon.positions.length).toBeGreaterThan(0);
      expect(summon.positions.length).toBeLessThanOrEqual(routeCount);
      expect(new Set(positions).size).toBe(positions.length);
    }

    const endless = createDefenseState('endless', undefined, false, 'defense-2');
    endless.defense.countdown = 5000;
    expect(presentSummon(endless).positions).toHaveLength(4);

    const threeGates = createDefenseState('threeGates', undefined, false, 'defense-2');
    threeGates.defense.countdown = 5000;
    expect(presentSummon(threeGates).positions).toHaveLength(3);
  });

  it('hides the placement ghost when no dragon is chosen', () => {
    const state = createInitialState();
    expect(presentPlacement(state, { x: 120, y: 180 })).toBeNull();
    state.chosen = 'fire';
    expect(presentPlacement(state, { x: 120, y: 180 })).toMatchObject({ dragon: 'fire' });
    state.paused = true;
    expect(presentPlacement(state, { x: 120, y: 180 })).toBeNull();
  });
});
