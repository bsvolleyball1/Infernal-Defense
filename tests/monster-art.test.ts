import { describe, expect, it } from 'vitest';
import { playableMonsters } from '../src/content/enemies';
import { monsterPortrait } from '../src/ui/monster-art';

describe('monster portraits', () => {
  it('provides a distinct portrait for every playable monster', () => {
    const portraits = playableMonsters.map(monsterPortrait);
    expect(new Set(portraits).size).toBe(playableMonsters.length);
    expect(portraits.every((portrait) => portrait.endsWith('.png'))).toBe(true);
  });

});
