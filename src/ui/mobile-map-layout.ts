import type { MobileMapLayout } from '../game/types';

/** Keep authored mobile maps identical across devices; the battlefield camera fits them to the screen. */
export function deviceMapLayout(): MobileMapLayout {
  return {
    version: 1,
    width: 888,
    height: 500,
    insets: { top: 100, right: 50, bottom: 100, left: 50 },
  };
}
