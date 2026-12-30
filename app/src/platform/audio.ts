let context: AudioContext | null = null;

/* Браузер разрешает звук только после касания, поэтому вызывается из обработчиков нажатий */
export function unlockAudio(): void {
  try {
    context ??= new AudioContext();
    if (context.state === 'suspended') void context.resume();
  } catch {
    /* Без звука останется вибрация */
  }
}

/* Три сигнала и вибрация: отдых окончен */
export function beep(): void {
  try {
    navigator.vibrate?.([200, 100, 200]);
  } catch {
    /* Вибрации нет */
  }
  const audio = context;
  if (!audio) return;
  try {
    [0, 0.22, 0.44].forEach((delay, i) => {
      const at = audio.currentTime + delay;
      const tone = audio.createOscillator();
      const volume = audio.createGain();
      tone.frequency.value = i === 2 ? 1180 : 880;
      volume.gain.setValueAtTime(0.25, at);
      volume.gain.exponentialRampToValueAtTime(0.001, at + 0.2);
      tone.connect(volume).connect(audio.destination);
      tone.start(at);
      tone.stop(at + 0.2);
    });
  } catch {
    /* Звук недоступен */
  }
}
