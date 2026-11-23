import { newBattleProfile } from '../content/battle-profiles';
import { createDefenseState } from '../game/defense-state';
import { mountApplication } from '../ui/mount';
import { bindBattleControls } from '../ui/controls';
import { bindBattlefieldInput } from '../ui/battlefield-input';
import {
  renderBestiary,
  renderTowerary,
  renderContinue,
  renderJourney,
  renderOptions,
  renderSaveSlots,
  renderSoundToggle,
  showBattle,
  showMenu,
} from '../ui/menus';
import { GameEngine } from '../game/engine';
import { bindTestWaveInputs, readTestWaveCounts, renderDefenseControls, renderPermanent } from '../ui/defense-controls';
import { initPresentation } from '../services/presentation';
import { deviceMapLayout } from '../ui/mobile-map-layout';
import type { GameCommand, GameEvent, SimulationEngine } from '../game/types';
import { SaveRepository } from '../services/storage';
import { AudioService } from '../services/audio';
import { initPwa } from '../services/pwa';
import type { PwaController } from '../services/pwa';
import { element, elements, setText } from '../ui/dom';
import { formatGold } from '../ui/currency-format';
import { SvgRenderer, type Renderer } from '../ui/renderer';
import { BestiaryStore } from './bestiary-store';
import { bindMenuControls } from './bindings';
import { copy } from './copy';
import { applyEngineEvents } from './engine-events';
import { JourneyController } from './journey-controller';
import { NavigationController } from './navigation';
import { shouldPersist } from './persist-policy';
import { startRuntime } from './runtime';
import { GameSession } from './session';
import { SettingsController } from './settings-controller';
import { reportWrite } from './write-report';

export function startApplication(): void {
  mountApplication();
  const engine: SimulationEngine = new GameEngine();
  const repository = new SaveRepository({
    getItem: (key) => window.localStorage.getItem(key),
    setItem: (key, value) => window.localStorage.setItem(key, value),
  });
  const audio = new AudioService();
  const renderer: Renderer = new SvgRenderer();
  let pwa: PwaController = { onJourneySaved: () => {}, checkPendingUpdate: () => {} };
  let showResults = true;
  let saveFailure: string | null = null;
  let toastTimer = 0;

  function showMessage(text: string): void {
    // Background PWA notices must not hide an unresolved journey-save failure.
    const toast = element('#toast');
    setText('#toastText', saveFailure ?? text);
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toast.classList.remove('show'), 3500);
  }

  const reportResult = (result: Parameters<typeof reportWrite>[0]) => reportWrite(result, showMessage);
  const renderBattle = () => {
    renderer.render(engine.state, showResults);
    renderDefenseControls(engine.state);
  };
  const settings = new SettingsController(
    repository.readSettings(),
    repository,
    audio,
    { renderSoundToggle, renderOptions },
    reportResult,
  );
  const bestiary = new BestiaryStore(repository, reportResult);
  const session: GameSession = new GameSession({
    readState: () => engine.state,
    snapshot: () => engine.snapshot(),
    restore: (state) => engine.restore(state),
    pause: () => {
      engine.dispatch({ type: 'pause' });
    },
    saveSlot: (index, state, progress) => repository.saveSlot(index, state, progress),
    onSaved: () => pwa.onJourneySaved(),
    onReported: (index) => showMessage(copy.journeySaved(index)),
    onWriteSuccess: () => {
      saveFailure = null;
      setText('#saveNotice', '');
    },
    onWriteFailure: (result) => {
      saveFailure = result.message;
      if (result.code === 'conflict' && navigation.battleVisible) renderBattle();
      showMessage(result.message);
      setText('#saveNotice', result.message);
    },
  });

  function persistEvents(command: GameCommand | null, events: GameEvent[]): void {
    const requested = applyEngineEvents(events, {
      bestiary,
      notify: showMessage,
      playSound: (dragon) => audio.play(dragon),
      onResult: () => {
        showResults = true;
      },
    });
    if (shouldPersist(command, requested)) session.save();
  }

  function dispatchGameCommand(command: GameCommand): void {
    if (presentation?.blocked) return;
    void audio.unlock();
    persistEvents(command, engine.dispatch(command));
    renderBattle();
    pwa.checkPendingUpdate();
  }

  const navigation: NavigationController = new NavigationController({
    mapLayout: deviceMapLayout,
    session,
    engine,
    renderBattle,
    persistEvents,
    notify: showMessage,
    confirm: (text) => window.confirm(text),
    unlockAudio: () => {
      void audio.unlock();
    },
    setSaveIntro: (text) => setText('#saveIntro', text),
    onBattleShown: () => {
      showResults = true;
      if (presentation?.blocked) pauseForOrientation();
    },
    views: {
      showMenu,
      showBattle,
      renderHome: () => renderContinue((index) => repository.readSlot(index)),
      renderLevels: renderJourney,
      renderSaves: () => renderSaveSlots((index) => repository.readSlot(index)),
      renderBestiary: () => renderBestiary(bestiary.list),
      renderTowerary,
      renderOptions: () => renderOptions(settings.settings),
      renderUpgrades: (state) => {
        setText('#bankedGold', `${formatGold(state.bankedGold)} gold`);
        renderPermanent(
          state.defense && !session.journey.activeBattle
            ? createDefenseState(state.activeLevel, state, false, newBattleProfile)
            : state,
        );
      },
    },
  });

  function pauseForOrientation(): void {
    if (!navigation.battleVisible) return;
    engine.dispatch({ type: 'pause' });
    element('#gameScreen').setAttribute('data-pause-open', '');
    session.save();
    void audio.suspend();
    renderBattle();
  }
  const presentation = initPresentation(pauseForOrientation);
  const journeys = new JourneyController({
    mapLayout: deviceMapLayout,
    session,
    engine,
    repository,
    bestiary,
    navigation,
    notify: showMessage,
    confirm: (text) => window.confirm(text),
    previewEngine: (state) => new GameEngine(state),
    onPermanentPurchased: () => {
      renderPermanent(engine.state);
      setText('#bankedGold', `${formatGold(engine.state.bankedGold)} gold`);
    },
    onTestModeStarted: () => {
      elements<HTMLInputElement>('[data-test-count]').forEach((input) => {
        input.value = input.dataset.testCount === 'imp' ? '3' : '0';
      });
    },
  });

  bindTestWaveInputs(dispatchGameCommand);
  bindBattlefieldInput({
    dispatch: dispatchGameCommand,
    readState: () => engine.state,
    view: {
      previewPlacement: (point) => renderer.renderPlacement(point, engine.state),
      dismissTowerActions: () => renderer.dismissTowerActions(),
      reopenTowerActions: () => renderer.reopenTowerActions(),
      afterTowerAction: () => renderer.afterTowerAction(),
    },
  });
  bindBattleControls({
    afterEvolve: () => renderer.afterTowerAction(),
    afterChoicesChange: renderBattle,
    dispatch: dispatchGameCommand,
    readState: () => engine.state,
    isVisible: () => navigation.battleVisible && !presentation?.blocked,
    resume: () => {
      void audio.resume();
      dispatchGameCommand({ type: 'resume' });
      if (engine.state.defense?.mode === 'sandbox')
        dispatchGameCommand({ type: 'testWave', counts: readTestWaveCounts() });
    },
    returnHome: () => navigation.returnHome(),
    save: () => {
      session.save(true);
    },
  });
  bindMenuControls({
    navigation,
    journeys,
    settings,
    unlockAudio: () => {
      void audio.unlock();
    },
    setSaveIntro: (text) => setText('#saveIntro', text),
    continueFromResults: () => {
      if (session.slot === null && engine.state.activeLevel === 'endless') {
        showResults = false;
        navigation.navigate('home');
        return;
      }
      if (!session.save()) return;
      showResults = false;
      navigation.navigate('upgrades');
    },
  });
  startRuntime({
    engine,
    isVisible: () =>
      navigation.battleVisible && !presentation?.blocked && !element('#gameScreen').hasAttribute('data-pause-open'),
    onEvents: (events) => persistEvents(null, events),
    onRender: () => {
      renderBattle();
      pwa.checkPendingUpdate();
    },
    onSave: () => {
      session.save();
    },
    onBackground: () => {
      void audio.suspend();
    },
  });
  pwa = initPwa({
    onMessage: showMessage,
    canAutoUpdate: () =>
      !document.hidden &&
      !(
        navigation.battleVisible &&
        (engine.state.phase === 'battle' || engine.state.defense?.countdown != null) &&
        !engine.state.paused
      ),
    beforeUpdate: () => {
      engine.dispatch({ type: 'pause' });
      if (navigation.battleVisible) renderBattle();
      return session.save();
    },
  });
  settings.init();
  renderBattle();
  navigation.navigate('home');
}
