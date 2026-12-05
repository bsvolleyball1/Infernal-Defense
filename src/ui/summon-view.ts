import type { GameState } from '../game/types';
import { presentSummon } from './battle-view-model';
import { element } from './dom';
import { attr, node } from './svg';

const summonRadius = 17;
const summonMarkup =
  '<circle class="summon-hit" r="36" fill="transparent"/><circle r="22" fill="#18221d" fill-opacity=".86" stroke="#c78a6a" stroke-width="2"/><circle class="summon-track" r="17" fill="none" stroke="#f3ead3" stroke-opacity=".25" stroke-width="2.5"/><circle class="summon-progress" r="17" fill="none" stroke="#e0b45f" stroke-width="2.5" stroke-linecap="round" transform="rotate(-90)"/><text class="summon-icon" text-anchor="middle" y="6" font-size="16" aria-hidden="true">👹</text>';

/** Journey summon controls drawn at every route entrance. */
export class SummonView {
  render(state: GameState): void {
    const layer = element<SVGGElement>('#summonControl');
    const summon = presentSummon(state);
    const existing = Array.from(layer.querySelectorAll<SVGGElement>('.summon-control'));
    const buttons = summon.positions.map((position, index) => {
      const button = existing[index] ?? node<SVGGElement>('g', summonMarkup);
      if (!existing[index]) {
        button.classList.add('summon-control');
        button.setAttribute('role', 'button');
        button.setAttribute('pointer-events', 'all');
        layer.append(button);
      }
      button.setAttribute('visibility', summon.visible ? 'visible' : 'hidden');
      button.setAttribute('tabindex', summon.interactive ? '0' : '-1');
      button.setAttribute('aria-disabled', String(!summon.interactive));
      button.setAttribute('aria-label', `${summon.label} at spawn ${index + 1}`);
      attr(button, 'transform', `translate(${position.x} ${position.y})`);
      return button;
    });
    existing.slice(buttons.length).forEach((button) => button.remove());
    if (!summon.visible) return;

    const circumference = 2 * Math.PI * summonRadius;
    buttons.forEach((button) => {
      const progress = button.querySelector('.summon-progress')!;
      attr(progress, 'stroke-dasharray', circumference);
      attr(progress, 'stroke-dashoffset', circumference * (1 - summon.remaining));
      attr(progress, 'visibility', summon.remaining > 0 ? 'visible' : 'hidden');
    });
  }
}
