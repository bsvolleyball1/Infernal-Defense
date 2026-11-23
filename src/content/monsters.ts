import type { MonsterKind } from '../domain/model';
import { enemyRoster } from './enemies';

export const monsters: Record<MonsterKind, { name: string; description: string }> = {
  ...enemyRoster,
};
