import { dragonForms } from '../content/dragon-forms';
import { towerGridPosition } from '../game/geometry';
import { dragons, getMap, routesFor } from '../content/catalog';
import { defenseRules } from '../content/defense-rules';
import { enemyRoster } from '../content/enemies';
import { defenseRange } from '../game/defense-combat';
import { rankOf } from '../game/defense-state';
import { canPlaceTower, entityPosition, towerPosition } from '../game/geometry';
import { towerRange } from '../game/rules';
import { towerBonus } from '../game/tower-bonuses';
import type { DragonType, GameState, MonsterKind, Point, Tower } from '../game/types';
import type { Point as MapPoint } from '../content/maps';

function chargeCapacity(state: GameState, tower: Tower): number | null {
  const form = tower.evolution?.form;
  if (form !== 'blue2' && form !== 'blue3') return null;
  return (dragonForms[form].count ?? 1) + rankOf(state, 'ice', 'moreCharges');
}

export function presentSelectionRange(
  state: GameState,
): { x: number; y: number; radius: number; color: string } | null {
  const selected = state.selected === null ? null : state.towers[state.selected];
  if (!selected || state.selected === null) return null;
  const position = towerPosition(state, state.selected);
  return {
    x: position.x,
    y: position.y,
    radius: state.defense ? defenseRange(state, selected) : towerRange(selected),
    color: selected.evolution ? dragonForms[selected.evolution.form].color : dragons[selected.type].color,
  };
}

/** Accessible name for a placed dragon, including any bonus area it occupies. */
export function presentTowerLabel(state: GameState, index: number): string {
  const tower = state.towers[index];
  if (!tower) return '';
  const bonus = towerBonus(state, index);
  const resourceRate =
    bonus?.kind === 'mana'
      ? bonus.manaPerSecond
      : bonus?.kind === 'food'
        ? bonus.foodPerSecond
        : bonus?.kind === 'gold'
          ? bonus.goldPerSecond
          : 0;
  const bonusLabel =
    bonus?.kind === 'damage'
      ? `, damage bonus +${Math.round((bonus.damageMultiplier - 1) * 100)}%`
      : bonus?.kind === 'range'
        ? `, range bonus +${Math.round((bonus.rangeMultiplier - 1) * 100)}%`
        : bonus
          ? `, ${bonus.kind} bonus${state.defense?.mode === 'sandbox' ? ' (journey only)' : ` +${resourceRate.toFixed(2)}/s`}`
          : '';
  const capacity = chargeCapacity(state, tower);
  const chargeLabel = capacity === null ? '' : `, ${tower.charges ?? capacity} of ${capacity} charges`;
  return `${tower.evolution ? dragonForms[tower.evolution.form].name : dragons[tower.type].name}, ${tower.evolution ? 'tier' : 'level'} ${tower.level}, dragon ${index + 1}${bonusLabel}${chargeLabel}`;
}

export interface PlacedTowerView {
  index: number;
  x: number;
  y: number;
  label: string;
  inactive: boolean;
  color: string;
  type: DragonType;
  level: number;
  evolved: boolean;
  form?: import('../domain/model').DragonForm;
  chargeCount?: number;
  chargeCapacity?: number;
}

/** One placed dragon, with its map position already resolved. */
export function presentPlacedTowers(state: GameState): PlacedTowerView[] {
  const inactive = state.phase === 'won' || state.phase === 'lost' || state.paused;
  return state.towers.flatMap((tower, index) => {
    if (!tower) return [];
    const position = towerPosition(state, index);
    const capacity = chargeCapacity(state, tower);
    return [
      {
        index,
        x: position.x,
        y: position.y,
        label: presentTowerLabel(state, index),
        inactive,
        color: tower.evolution ? dragonForms[tower.evolution.form].color : dragons[tower.type].color,
        evolved: Boolean(tower.evolution),
        form: tower.evolution?.form,
        type: tower.type,
        level: tower.level,
        ...(capacity === null ? {} : { chargeCount: tower.charges ?? capacity, chargeCapacity: capacity }),
      },
    ];
  });
}

export interface PlacementPreview {
  x: number;
  y: number;
  valid: boolean;
  dragon: DragonType;
  evolved: boolean;
}

/** The ghost dragon under the pointer, or nothing when placement is closed. */
export function presentPlacement(state: GameState, point: Point | null): PlacementPreview | null {
  if (!state.chosen || !point || state.paused || state.phase === 'won' || state.phase === 'lost') return null;
  const position =
    state.defense?.ruleset === 'defense-2'
      ? towerGridPosition(point, getMap(state.activeLevel, state.defense.ruleset, state.defense.mobileLayout))
      : point;
  return position
    ? {
        ...position,
        valid: canPlaceTower(state, point),
        dragon: state.chosen,
        evolved: state.defense?.ruleset === 'defense-2',
      }
    : null;
}

export interface SummonControlView {
  visible: boolean;
  interactive: boolean;
  positions: Point[];
  /** Fraction of the early-summon window still open, from 0 to 1. */
  remaining: number;
  label: string;
}

function summonPositions(state: GameState): Point[] {
  const map = getMap(state.activeLevel, state.defense?.ruleset, state.defense?.mobileLayout);
  const bounds = map.placementBounds ?? { left: 0, right: map.width, top: 0, bottom: map.height };
  const isInside = ([x, y]: MapPoint) => x >= bounds.left && x <= bounds.right && y >= bounds.top && y <= bounds.bottom;
  const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
  const insetX = Math.min(36, (bounds.right - bounds.left) / 2);
  const insetY = Math.min(36, (bounds.bottom - bounds.top) / 2);

  const seen = new Set<string>();
  return routesFor(map)
    .map((route) => {
      const entryIndex = route.findIndex(isInside);
      const index = entryIndex < 0 ? 0 : entryIndex;
      const entry = route[index];
      const previous = index > 0 ? route[index - 1] : undefined;
      const next = route.slice(index + 1).find(([x, y]) => Math.hypot(x - entry[0], y - entry[1]) > 0);
      const startsOutside = previous !== undefined && !isInside(previous);
      const from = startsOutside ? previous : entry;
      const to = startsOutside ? entry : next;
      const dx = (to?.[0] ?? entry[0]) - from[0];
      const dy = (to?.[1] ?? entry[1]) - from[1];
      const length = Math.hypot(dx, dy);
      const distance = Math.min(32, length);
      const x = entry[0] + (length ? (dx / length) * distance : 0);
      const y = entry[1] + (length ? (dy / length) * distance : 0);

      return {
        key: `${entry[0]}:${entry[1]}`,
        position: {
          x: clamp(x, bounds.left + insetX, bounds.right - insetX),
          y: clamp(y, bounds.top + insetY, bounds.bottom - insetY),
        },
      };
    })
    .filter(({ key }) => {
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .map(({ position }) => position);
}

/** Journey summon controls at every route entrance. Hidden outside a ready journey. */
export function presentSummon(state: GameState): SummonControlView {
  const defense = state.defense;
  const visible = defense?.mode === 'journey' && state.phase === 'ready';
  const countdown = defense?.countdown ?? null;
  const remaining = countdown === null ? 0 : Math.max(0, Math.min(1, countdown / defenseRules.waveCountdownMs));
  const seconds = Math.ceil((countdown ?? 0) / 1000);
  return {
    visible,
    interactive: visible && !state.paused,
    positions: summonPositions(state),
    remaining,
    label:
      countdown === null
        ? `Summon wave ${state.wave + 1}`
        : `Summon wave ${state.wave + 1}; ${seconds} seconds remain for the early summon mana bonus`,
  };
}

export interface EnemySprite {
  id: number;
  kind: MonsterKind;
  x: number;
  y: number;
  hpWidth: number;
  frozen: boolean;
  opacity: number;
  appearance: string;
  name: string;
  showName: boolean;
}

export function presentEnemies(state: GameState): EnemySprite[] {
  const mode = state.defense?.mode ?? 'legacy';
  return state.enemies.map((enemy) => {
    const [x, y] = entityPosition(state, enemy);
    return {
      id: enemy.id,
      kind: enemy.kind,
      x,
      y,
      hpWidth: 22 * Math.max(0, enemy.hp / enemy.max),
      frozen: state.defense ? (enemy.frozen ?? 0) > 0 : enemy.slow > 0,
      opacity:
        (enemy.untargetable ?? 0) > 0 ? 0.3 : (enemy.invulnerable ?? 0) > 0 || (enemy.deathDelay ?? 0) > 0 ? 0.6 : 1,
      appearance: `${enemy.kind}:${mode}`,
      name: enemyRoster[enemy.kind].name,
      showName: mode === 'sandbox',
    };
  });
}

export interface EggSprite {
  id: number;
  x: number;
  y: number;
}

/** Eggs in the nest, on the road, or riding a carrier. Escaped eggs are omitted. */
export function presentEggs(state: GameState): EggSprite[] {
  const map = getMap(state.activeLevel, state.defense?.ruleset, state.defense?.mobileLayout);
  return state.eggs.flatMap((egg) => {
    if (egg.status === 'escaped') return [];
    let x = map.nest.x - 16 + (egg.id - 1) * 8;
    let y = map.nest.y + 1;
    if (egg.status === 'dropped') {
      const [roadX, roadY] = entityPosition(state, {
        progress: egg.progress ?? 0,
        routeId: egg.routeId,
        direct: egg.direct,
      });
      x = roadX;
      y = roadY - 7;
    }
    if (egg.status === 'carried') {
      const carrier = state.enemies.find((enemy) => enemy.id === egg.carrier);
      if (carrier) {
        const [roadX, roadY] = entityPosition(state, carrier);
        x = roadX;
        y = roadY - 18;
      }
    }
    return [{ id: egg.id, x, y }];
  });
}
