import { openPause } from './pause';
import { test, expect, type Page } from '@playwright/test';
import { createDefenseState } from '../../src/game/defense-state';
import { createEnemy } from '../../src/game/enemy-factory';
import { finishBattle } from '../../src/game/rewards';
import { createJourney, recordJourneyResult } from '../../src/game/journey';
import { waitForServiceWorkerActivation, waitForServiceWorkerControl } from './service-worker';
import { clickMapAt } from './map';
import type { GameState } from '../../src/game/types';

async function putSave(page: Page, state: GameState, active = true): Promise<void> {
  await page.goto('./');
  const journey = recordJourneyResult({ ...createJourney(), activeBattle: active }, state);
  await page.evaluate((data) => localStorage.setItem('infernalDefense.save.0', JSON.stringify(data)), {
    version: 2,
    savedAt: 1,
    state,
    journey,
  });
  await page.reload();
  await page.locator('#continueJourney').click();
}

test('Endless shows a smaller wave button at each of its four spawn gates', async ({ page }) => {
  await page.setViewportSize({ width: 568, height: 320 });
  await page.goto('./');
  await page.locator('#startEndlessMode').click();

  const controls = page.locator('#map .summon-control[visibility="visible"]');
  await expect(controls).toHaveCount(4);
  const map = (await page.locator('#map').boundingBox())!;
  const hitTargets = await page.locator('#map .summon-hit').evaluateAll((targets) =>
    targets.map((target) => {
      const { x, y, width, height } = target.getBoundingClientRect();
      return { x, y, width, height };
    }),
  );
  expect(hitTargets).toHaveLength(4);
  for (const target of hitTargets) {
    expect(target.x).toBeGreaterThanOrEqual(map.x);
    expect(target.y).toBeGreaterThanOrEqual(map.y);
    expect(target.x + target.width).toBeLessThanOrEqual(map.x + map.width);
    expect(target.y + target.height).toBeLessThanOrEqual(map.y + map.height);
    expect(target.width).toBeGreaterThanOrEqual(44);
    expect(target.height).toBeGreaterThanOrEqual(44);
  }

  await controls.nth(2).click();
  await expect(page.locator('#waveNum')).toHaveText('Wave 1');
  await expect(page.locator('#map .summon-control[visibility="visible"]')).toHaveCount(0);
});

test('Endless keeps the same map geometry across screen shapes', async ({ page }) => {
  const geometries: { routes: (string | null)[]; bonuses: (string | null)[] }[] = [];
  for (const viewport of [
    { width: 568, height: 320 },
    { width: 1024, height: 768 },
  ]) {
    await page.setViewportSize(viewport);
    await page.goto('./');
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    await page.locator('#startEndlessMode').click();
    geometries.push(
      await page.locator('#map').evaluate((map) => ({
        routes: Array.from(map.querySelectorAll('.battle-route'), (route) => route.getAttribute('d')),
        bonuses: Array.from(map.querySelectorAll('.bonus-area'), (area) => area.getAttribute('transform')),
      })),
    );
  }
  expect(geometries[0].routes.length).toBeGreaterThan(1);
  expect(geometries[0]).toEqual(geometries[1]);
});

test('Three Gates shows summon buttons at its west, north, and south entrances', async ({ page }) => {
  await page.setViewportSize({ width: 568, height: 320 });
  await page.goto('./');
  await page.locator('[data-open="saves"]').click();
  await page.locator('[data-new="0"]').click();
  await page.locator('[data-level="threeGates"]').click();

  const controls = page.locator('#map .summon-control[visibility="visible"]');
  await expect(controls).toHaveCount(3);
  const map = (await page.locator('#map').boundingBox())!;
  const centers = await controls.evaluateAll((buttons) =>
    buttons.map((button) => {
      const bounds = button.getBoundingClientRect();
      return { x: bounds.x + bounds.width / 2, y: bounds.y + bounds.height / 2 };
    }),
  );
  expect(
    centers.some(
      ({ x, y }) => x < map.x + map.width * 0.3 && Math.abs(y - (map.y + map.height / 2)) < map.height * 0.2,
    ),
  ).toBe(true);
  expect(
    centers.some(
      ({ x, y }) => Math.abs(x - (map.x + map.width / 2)) < map.width * 0.2 && y < map.y + map.height * 0.35,
    ),
  ).toBe(true);
  expect(
    centers.some(
      ({ x, y }) => Math.abs(x - (map.x + map.width / 2)) < map.width * 0.2 && y > map.y + map.height * 0.65,
    ),
  ).toBe(true);
});

test('permanent trees purchase applicable nodes and preserve old ranks, persist across levels, and stay player-local', async ({
  page,
}) => {
  const state = createDefenseState();
  state.bankedGold = 12000;
  for (const type of ['fire', 'poison', 'ice'] as const) state.defense.ranks[type][1] = 3;
  state.phase = 'battle';
  state.wave = 5;
  finishBattle(state, true, []);
  await putSave(page, state, false);
  await page.locator('#openPermanent').click();
  await expect(page.locator('[data-permanent]')).toHaveCount(18);
  for (const type of ['fire', 'poison', 'ice'])
    for (let node = 0; node < 6; node++) {
      const button = page.locator(`[data-permanent="${type}"][data-node="${node}"]`);
      if (node === 1) await expect(button).toBeDisabled();
      else await button.click();
    }
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('infernalDefense.save.0')!).state);
  expect(saved.defense.ranks).toEqual({
    fire: [1, 3, 1, 1, 1, 1],
    ice: [1, 3, 1, 1, 1, 1],
    poison: [1, 3, 1, 1, 1, 1],
  });
  await page.locator('#upgradeToLevels').click();
  await page.locator('[data-level="meadow"]').click();
  await expect(page.locator('#gold')).toHaveText('145');
  await expect(page.locator('#hpText')).toHaveText('4 / 4');
  await page.reload();
  await page.locator('#continueJourney').click();
  await page.locator('#journeyResume').click();
  await expect(page.locator('#mana')).toContainText('/ 225');
  expect(await page.evaluate(() => localStorage.getItem('infernalDefense.save.1'))).toBeNull();
});
test('failed permanent purchase leaves the complete player save and bank unchanged', async ({ page }) => {
  const state = createDefenseState();
  state.bankedGold = 100;
  await putSave(page, state, false);
  await page.locator('#openPermanent').click();
  const raw = await page.evaluate(() => localStorage.getItem('infernalDefense.save.0'));
  await page.evaluate(() => {
    Storage.prototype.setItem = () => {
      throw new DOMException('Full', 'QuotaExceededError');
    };
  });
  await page.locator('[data-permanent="fire"][data-node="0"]').click();
  await expect(page.locator('#toast')).toContainText('storage is full');
  await expect(page.locator('#bankedGold')).toHaveText('100 gold');
  expect(await page.evaluate(() => localStorage.getItem('infernalDefense.save.0'))).toBe(raw);
});

test('a restored countdown waits for Resume and early summoning retains its bonus', async ({ page }) => {
  const state = createDefenseState();
  state.wave = 1;
  // The bonus is ceil(seconds left) × 10 mana. 4.5 s leaves 2.5 s between Resume and Summon before it drops below 30.
  state.defense!.countdown = 4500;
  await putSave(page, state);
  await page.locator('#journeyResume').click();
  await expect(page.locator('#pauseOverlay')).toBeVisible();
  await expect(page.locator('#start')).toBeVisible();
  const summon = page.locator('.summon-control');
  await expect(summon).toHaveAttribute('visibility', 'visible');
  await expect(summon).toHaveAttribute('aria-label', /early summon mana bonus/);
  await expect(summon.locator('.summon-icon')).toHaveText('👹');
  await expect(summon.locator('.summon-progress')).toHaveAttribute('stroke-dashoffset', /[1-9]/);
  await openPause(page);
  await page.locator('#saveProgress').click();
  const paused = await page.evaluate(() => JSON.parse(localStorage.getItem('infernalDefense.save.0')!).state);
  expect(paused.defense.countdown).toBe(4500);
  expect(paused.paused).toBe(true);
  await page.locator('#resumeBattle').click();
  await page.locator('.summon-control').click();
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('infernalDefense.save.0')!).state);
  expect(saved.wave).toBe(2);
  expect(saved.phase).toBe('battle');
  expect(saved.defense.mana).toBeGreaterThanOrEqual(30);
  expect(saved.defense.countdown).toBeNull();
});
for (const viewport of [
  { width: 812, height: 375 },
  { width: 844, height: 390 },
]) {
  test(`Test Mode is isolated and touch-operable at ${viewport.width}x${viewport.height}`, async ({ browser }) => {
    const context = await browser.newContext({ viewport, hasTouch: true });
    const page = await context.newPage();
    try {
      await page.goto('./');
      await page.locator('[data-open="saves"]').click();
      await page.locator('[data-new="0"]').click();
      await page.locator('#journeyExit').click();
      const before = await page.evaluate(() => localStorage.getItem('infernalDefense.save.0'));
      await page.locator('#startTestMode').tap();
      await expect(page.locator('#gold')).toHaveText('∞');
      await expect(page.locator('#tutorialTree')).toHaveCount(1);
      await expect(page.locator('[data-test-count]')).toHaveCount(17);
      await openPause(page);
      await page.locator('[data-test-count="imp"]').fill('0');
      await page.locator('[data-test-count="witch"]').fill('2');
      await page.locator('[data-test-count="witch"]').blur();
      await page.locator('#resumeBattle').click();
      await page.locator('[data-type="ice"]').tap();
      await clickMapAt(page, 90, 202);
      // Each upgrade closes the action popover, so the dragon is selected again before the next one.
      for (let level = 1; level <= 2; level++) {
        await page.getByRole('button', { name: `${level === 1 ? 'Blue' : 'Blue 2'}, tier ${level}, dragon 1` }).tap();
        if (level === 1) {
          await page.locator('#mixBlue').tap();
        } else {
          await page.locator('#directUpgradeChoices [data-upgrade-form="blue3"]').tap();
        }
      }
      await expect(page.getByRole('button', { name: /Blue 3, tier 3, dragon 1/ })).toBeVisible();
      await page.locator('#start').tap();
      await expect(page.locator('#enemies')).toContainText('Witch');
      await page.screenshot({
        path: test.info().outputPath(`sandbox-${viewport.width}.png`),
        fullPage: true,
      });
      await openPause(page);
      await page.locator('#returnMenu').tap();
      expect(await page.evaluate(() => localStorage.getItem('infernalDefense.save.0'))).toBe(before);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
      expect(overflow).toBe(false);
    } finally {
      await context.close();
    }
  });
}
for (const spell of ['fire', 'ice', 'poison'] as const) {
  test(`${spell} spell works with accessible controls and survives pause/reload`, async ({ page }) => {
    const state = createDefenseState();
    state.phase = 'battle';
    state.wave = 1;
    state.defense!.mana = 200;
    state.enemies = [createEnemy(state, 'demon', 1000, 0.1, 1)];
    state.enemiesSummoned = 1;
    await putSave(page, state);
    await page.locator('#journeyResume').click();
    await page.locator('#resumeBattle').click();
    await page.locator(`[data-spell="${spell}"]`).click();
    if (spell !== 'ice') {
      await page.locator('#map').focus();
      await page.keyboard.press('ArrowLeft');
      await page.keyboard.press('Enter');
    }
    await page.locator('#pause').click();
    await expect(page.locator('#pauseOverlay')).toBeVisible();
    const before = await page.evaluate(() => JSON.parse(localStorage.getItem('infernalDefense.save.0')!).state);
    expect(before.defense.mana).toBeLessThan(60);
    expect(before.defense.spellCooldowns[spell]).toBeGreaterThan(0);
    await page.reload();
    await page.locator('#continueJourney').click();
    await page.locator('#journeyResume').click();
    await expect(page.locator('#pauseOverlay')).toBeVisible();
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem('infernalDefense.save.0')!).state)).toEqual(
      before,
    );
  });
}
test('offline cold launch retains expanded carrier, charges, spell impact and RNG state', async ({ page, context }) => {
  const state = createDefenseState('volcanic');
  state.phase = 'battle';
  state.paused = true;
  state.wave = 1;
  const e = createEnemy(state, 'lich', 190, 0.3, 12, 1);
  e.max = 190;
  e.returning = true;
  e.carryingEgg = 1;
  e.empowered = true;
  state.enemies = [e];
  state.enemiesSummoned = 1;
  state.eggs[0] = { id: 1, status: 'carried', progress: null, carrier: e.id, routeId: 1, direct: false };
  state.towers[0] = { type: 'ice', level: 4, cooldown: 0, charges: 2, chargeTimer: 400 };
  state.defense!.impacts = [{ id: state.nextEntityId++, x: 500, y: 200, remaining: 300, damage: 25 }];
  state.defense!.rng = 987654;
  await putSave(page, state);
  await waitForServiceWorkerActivation(page);
  await page.reload();
  await waitForServiceWorkerControl(page);
  await page.close();
  await context.setOffline(true);
  const cold = await context.newPage();
  await cold.goto('./');
  await cold.locator('#continueJourney').click();
  await cold.locator('#journeyResume').click();
  await expect(cold.locator('#pauseOverlay')).toBeVisible();
  expect(await cold.evaluate(() => JSON.parse(localStorage.getItem('infernalDefense.save.0')!).state)).toEqual(state);
  await context.setOffline(false);
});
