import type { Point } from './maps';
import { gorge } from './maps';

/** Progress is measured in path segments so enemies can be placed and ordered along a route. */
export function positionAt(progress: number, geometry: { path: Point[] } = gorge): [number, number] {
  const path = geometry.path;
  const u = Math.max(0, Math.min(path.length - 1, progress));
  const i = Math.floor(u);
  const point = path[i];
  if (i >= path.length - 1) return [...point];
  const next = path[i + 1];
  const fraction = u - i;
  return [point[0] + (next[0] - point[0]) * fraction, point[1] + (next[1] - point[1]) * fraction];
}

/** Advances segment-based progress by a fixed world-space distance. */
export function advancePathProgress(path: Point[], progress: number, distance: number): number {
  const end = path.length - 1;
  let position = Math.max(0, Math.min(end, progress));
  let remaining = Math.max(0, distance);
  while (remaining > 0 && position < end) {
    const index = Math.floor(position);
    const [x1, y1] = path[index];
    const [x2, y2] = path[index + 1];
    const length = Math.hypot(x2 - x1, y2 - y1);
    if (length === 0) {
      position = index + 1;
      continue;
    }
    const segmentRemaining = (index + 1 - position) * length;
    if (remaining < segmentRemaining) return position + remaining / length;
    remaining -= segmentRemaining;
    position = index + 1;
  }
  return position;
}

/** Moves segment-based progress backward by a fixed world-space distance. */
export function retreatPathProgress(path: Point[], progress: number, distance: number): number {
  let position = Math.max(0, Math.min(path.length - 1, progress));
  let remaining = Math.max(0, distance);
  while (remaining > 0 && position > 0) {
    const index = Math.ceil(position) - 1;
    const [x1, y1] = path[index];
    const [x2, y2] = path[index + 1];
    const length = Math.hypot(x2 - x1, y2 - y1);
    if (length === 0) {
      position = index;
      continue;
    }
    const segmentRemaining = (position - index) * length;
    if (remaining < segmentRemaining) return position - remaining / length;
    remaining -= segmentRemaining;
    position = index;
  }
  return position;
}
