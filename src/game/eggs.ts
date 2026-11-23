import { routeFor, sharesTrail } from './geometry';
import { advancePathProgress, retreatPathProgress } from '../content/path';
import { battleRules } from './rules';
import type { Enemy, Egg, GameState } from './types';
import { movementSpeed, enemyTraits } from '../content/enemies';
import { rankOf } from './defense-state';
import { defenseRules, eggReturnDelay } from '../content/defense-rules';

function carryEgg(state: GameState, enemy: Enemy, egg: Egg): void {
  if (state.defense?.mode === 'sandbox') {
    enemy.returning = true;
    return;
  }
  egg.status = 'carried';
  egg.carrier = enemy.id;
  egg.progress = null;
  enemy.carryingEgg = egg.id;
  enemy.returning = true;
  if (enemy.routeId !== undefined) egg.routeId = enemy.routeId;
  if (state.defense) {
    delete egg.returnTimer;
    egg.direct = Boolean(enemyTraits(enemy.kind).directPath);
    const carry = enemyTraits(enemy.kind).onCarry;
    if (carry && !enemy.empowered) {
      enemy.max += carry.bonusHp;
      enemy.hp += carry.bonusHp;
      enemy.spd = movementSpeed(carry.speedRating);
      enemy.empowered = true;
    }
  }
}

export function dropEgg(state: GameState, enemy: Enemy): void {
  if (enemy.carryingEgg === null) return;
  const egg = state.eggs.find((item) => item.id === enemy.carryingEgg);
  if (egg) {
    egg.status = 'dropped';
    egg.progress = enemy.progress;
    egg.carrier = null;
    if (enemy.routeId !== undefined) egg.routeId = enemy.routeId;
    if (state.defense) {
      egg.direct = Boolean(enemyTraits(enemy.kind).directPath);
      egg.returnTimer = eggReturnDelay(rankOf(state, 'fire', 'eggReturn'));
    }
  }
  enemy.carryingEgg = null;
}

/** Returns true only when a carrier escapes with an egg. */
export function moveEnemy(state: GameState, enemy: Enemy, elapsedMs: number): boolean {
  if (state.defense) {
    const frozen = enemy.frozen ?? 0;
    if (frozen > 0) {
      enemy.frozen = Math.max(0, frozen - elapsedMs);
      return false;
    }
    const slowed = enemy.slow > 0;
    enemy.slow = Math.max(0, enemy.slow - elapsedMs);
    if (slowed) elapsedMs *= enemy.slowMultiplier ?? defenseRules.slowMultiplier;
    if (enemy.slow === 0) delete enemy.slowMultiplier;
  }
  if (!state.defense && enemy.slow > 0) {
    enemy.slow = Math.max(0, enemy.slow - elapsedMs);
    return false;
  }
  const route = routeFor(state, enemy.routeId);
  const directPath = Boolean(state.defense && enemyTraits(enemy.kind).directPath);
  let travel = enemy.spd * elapsedMs * battleRules.movementPerMillisecond * battleRules.enemySpeedMultiplier;
  if (directPath) {
    const first = route[0],
      last = route[route.length - 1];
    const distance = Math.hypot(last[0] - first[0], last[1] - first[1]);
    // Main expresses direct speed as a fraction of the entry-to-nest line.
    travel *= (route.length - 1) ** 2 / Math.max(1, distance / defenseRules.directDistanceUnit);
  } else {
    const pathLength = route.slice(0, -1).reduce((sum, [x, y], index) => {
      const next = route[index + 1];
      return sum + Math.hypot(next[0] - x, next[1] - y);
    }, 0);
    travel *= pathLength / Math.max(1, route.length - 1);
  }
  if (enemy.returning) return moveReturningEnemy(state, enemy, travel, directPath);
  const previous = enemy.progress;
  const routeEnd = route.length - 1;
  const next = directPath ? Math.min(routeEnd, previous + travel) : advancePathProgress(route, previous, travel);
  const dropped = state.eggs.find(
    (egg) =>
      egg.status === 'dropped' &&
      egg.progress !== null &&
      egg.progress >= previous &&
      egg.progress <= next &&
      (!state.defense || !!egg.direct === Boolean(enemyTraits(enemy.kind).directPath)) &&
      sharesTrail(state, enemy.routeId, egg.routeId, egg.progress),
  );
  if (dropped && dropped.progress !== null) {
    enemy.progress = dropped.progress;
    carryEgg(state, enemy, dropped);
    return false;
  }
  enemy.progress = next;
  if (enemy.progress >= routeEnd) {
    const egg = state.eggs.find((item) => item.status === 'nest');
    if (egg) carryEgg(state, enemy, egg);
    else enemy.returning = true;
  }
  return false;
}

function moveReturningEnemy(state: GameState, enemy: Enemy, travel: number, directPath: boolean): boolean {
  enemy.progress = directPath
    ? Math.max(0, enemy.progress - travel)
    : retreatPathProgress(routeFor(state, enemy.routeId), enemy.progress, travel);
  if (enemy.progress !== 0) return false;
  enemy.escaped = true;
  enemy.hp = 0;
  if (enemy.carryingEgg === null) return false;
  const egg = state.eggs.find((item) => item.id === enemy.carryingEgg);
  if (egg) {
    egg.status = 'escaped';
    egg.carrier = null;
  }
  enemy.carryingEgg = null;
  return true;
}
