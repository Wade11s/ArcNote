export interface SwipeAccumulator {
  x: number;
  y: number;
  lastTs: number;
  cooldownUntil: number;
}

export interface SwipeWheelEvent {
  delta: { x: number; y: number };
  deltaMode: "points" | "lines";
}

export function nextSpaceIndex(current: number, count: number, dir: -1 | 1): number {
  return Math.max(0, Math.min(count - 1, current + dir));
}

export function swipeStep(
  acc: SwipeAccumulator,
  e: SwipeWheelEvent,
  now: number,
): { dir: -1 | 1 | 0; acc: SwipeAccumulator } {
  if (now < acc.cooldownUntil || e.deltaMode !== "points") return { dir: 0, acc };

  const horizontal = Math.abs(e.delta.x) >= Math.abs(e.delta.y);
  const x = horizontal ? acc.x + e.delta.x : 0;
  const next = { x, y: acc.y + e.delta.y, lastTs: now, cooldownUntil: acc.cooldownUntil };

  if (Math.abs(x) < 60) return { dir: 0, acc: next };

  return {
    dir: x > 0 ? 1 : -1,
    acc: { x: 0, y: 0, lastTs: now, cooldownUntil: now + 350 },
  };
}
