import { adoptSourceEvolution } from './adopt-source-evolution';
import { expandFiveTowerSlots } from './expand-five-towers';
import { migrateV1ToV2 } from './v1-to-v2';
import { normalizeDefenseEntities } from './normalize-defense-entities';
import { validateSave } from '../save-schema';
import { isDefenseMonster } from '../../content/enemies';
import type { SaveDataV2 } from '../save-schema';
import type { RecordValue } from '../validation/primitives';

/** Ordered save migrations: v1 to v2, five-tower slots, then defense entity defaults. */
export function readMigratedSave(value: RecordValue): {
  data: SaveDataV2;
  migrated: boolean;
  persistSanitized: boolean;
} {
  if (value.version === 1) {
    const persistSanitized =
      Array.isArray(value.knownMonsters) &&
      value.knownMonsters.some((kind) => typeof kind !== 'string' || !isDefenseMonster(kind));
    const data = migrateV1ToV2(value);
    normalizeDefenseEntities(data.state);
    return { data, migrated: true, persistSanitized };
  }
  const expanded = expandFiveTowerSlots(value);
  const adopted = adoptSourceEvolution(expanded.value);
  const cleanedMonsters = removeUnavailableMonsterReferences(expanded.value);
  validateSave(expanded.value);
  const data = expanded.value as SaveDataV2;
  const normalized = normalizeDefenseEntities(data.state);
  return {
    data,
    migrated: adopted || expanded.expanded || cleanedMonsters || normalized,
    persistSanitized: cleanedMonsters,
  };
}

/** Replaces unsupported creature values in old saves and removes them from discovery records. */
function removeUnavailableMonsterReferences(value: RecordValue): boolean {
  const state = value.state;
  if (!state || typeof state !== 'object' || Array.isArray(state)) return false;
  const savedState = state as RecordValue;
  let changed = false;
  if (Array.isArray(savedState.knownMonsters)) {
    const knownMonsters = savedState.knownMonsters;
    const available = [
      ...new Set(
        knownMonsters.filter(
          (kind): kind is string => typeof kind === 'string' && isDefenseMonster(kind),
        ),
      ),
    ];
    if (
      available.length !== knownMonsters.length ||
      available.some((kind, index) => kind !== knownMonsters[index])
    ) {
      savedState.knownMonsters = available;
      changed = true;
    }
  }
  for (const collection of [savedState.enemies, savedState.spawnSchedule]) {
    if (!Array.isArray(collection)) continue;
    for (const item of collection) {
      if (!item || typeof item !== 'object' || Array.isArray(item)) continue;
      const enemy = item as RecordValue;
      if (typeof enemy.kind !== 'string' || !isDefenseMonster(enemy.kind)) {
        enemy.kind = fallbackMonster(enemy);
        changed = true;
      }
    }
  }
  return changed;
}

function fallbackMonster(enemy: RecordValue): string {
  if (typeof enemy.hp === 'number' && enemy.hp >= 500) return 'devil';
  if (typeof enemy.spd === 'number' && enemy.spd >= 1) return 'seaSerpent';
  if (typeof enemy.hp === 'number' && enemy.hp >= 100) return 'gargoyle';
  return 'imp';
}
