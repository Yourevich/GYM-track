import { isoDate } from '../lib/dates';
import { saveFile } from '../platform/files';
import { keepAwake } from '../platform/wake-lock';
import { store } from '../state/store';
import type { Tab } from '../state/ui-state';
import { forgetUndo, undo } from '../state/undo';
import { brokenText, dropBroken } from '../storage/repository';
import { registerActions } from '../ui/actions';
import { closeSheet } from '../ui/sheet';
import { hideToast, toast } from '../ui/toast';
import { hideBroken } from './banner';
import { render } from './render';
import { go } from './router';

function openDemo(): void {
  if (store.data.cur) void keepAwake(false);
  store.openDemo();
  forgetUndo();
  hideToast();
  closeSheet();
  go('progress', { per: 91, sub: 'over' });
}

function closeDemo(): void {
  store.closeDemo();
  forgetUndo();
  hideToast();
  const { cur } = store.data;
  if (cur && !cur.edit) void keepAwake(true);
  go('train');
}

async function saveBroken(): Promise<void> {
  const text = await brokenText();
  if (!text) return;
  const saved = await saveFile(`gym-nechitaemye-${isoDate(Date.now())}.txt`, text, 'text/plain');
  toast(saved ? 'Файл сохранён' : 'Файл не сохранён');
}

registerActions({
  tab: (v) => go(v as Tab),
  close: closeSheet,
  undo: () => {
    undo();
    hideToast();
  },
  demo: openDemo,
  undemo: closeDemo,
  reload: () => location.reload(),
  savebroken: saveBroken,
  dropbroken: () => {
    dropBroken();
    hideBroken();
    render();
  },
});
