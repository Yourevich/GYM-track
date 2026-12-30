import { insideClaude } from './claude';

interface InstallPrompt extends Event {
  prompt(): Promise<unknown>;
}

let waiting: InstallPrompt | null = null;

export function onInstallChange(changed: () => void): void {
  addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    waiting = event as InstallPrompt;
    changed();
  });
  addEventListener('appinstalled', () => {
    waiting = null;
    changed();
  });
}

/* Установка на экран телефона: только на своём адресе и только если ещё не установлено */
export const canInstall = (): boolean =>
  !insideClaude &&
  location.protocol.startsWith('http') &&
  !(navigator as { standalone?: boolean }).standalone &&
  !matchMedia('(display-mode: standalone)').matches;
export const hasInstallPrompt = (): boolean => waiting !== null;

export async function install(): Promise<void> {
  const event = waiting;
  waiting = null;
  await event?.prompt();
}
