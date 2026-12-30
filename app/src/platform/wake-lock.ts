let lock: WakeLockSentinel | null = null;

/* Не даёт экрану погаснуть во время тренировки */
export async function keepAwake(on: boolean): Promise<void> {
  try {
    if (on && !lock && document.visibilityState === 'visible') {
      lock = await navigator.wakeLock.request('screen');
      lock.addEventListener('release', () => (lock = null));
    } else if (!on && lock) {
      await lock.release();
      lock = null;
    }
  } catch {
    /* Не поддерживается или мало заряда */
  }
}
