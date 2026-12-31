/** "m:ss" */
export const formatTime = (ms: number) =>
  Math.floor(ms / 60000) + ':' + String(Math.floor(ms / 1000) % 60).padStart(2, '0');

export const isLow = (ms: number) => ms < 60000;

/**
 * Counts a mock section down against a wall-clock deadline, so a throttled tab cannot gain time.
 * onTick gets the milliseconds left, starting immediately; onExpire runs once. Returns a stop function.
 */
export function startSectionTimer(minutes: number, onTick: (ms: number) => void, onExpire: () => void): () => void {
  const deadline = Date.now() + minutes * 60000;
  let id: ReturnType<typeof setInterval> | undefined;
  const stop = () => clearInterval(id);
  const tick = () => {
    const left = Math.max(0, deadline - Date.now());
    onTick(left);
    if (!left) {
      stop();
      onExpire();
    }
  };
  id = setInterval(tick, 250);
  tick();
  return stop;
}
