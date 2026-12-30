import { ui, type Tab, type UiState } from '../state/ui-state';
import { render } from './render';
import { TABS } from './tabs';

/* Раздел из адреса: #progress */
export const tabFromHash = (): Tab | undefined => TABS.find(([tab]) => `#${tab}` === location.hash)?.[0];

export function go(tab: Tab, open: Partial<UiState> = {}): void {
  Object.assign(ui, { prog: null, view: null }, open, { tab });
  if (location.hash !== `#${tab}`) {
    try {
      history.pushState(null, '', `#${tab}`);
    } catch {
      /* В некоторых рамках адрес менять нельзя */
    }
  }
  render(true);
}

function follow(): void {
  const tab = tabFromHash();
  if (!tab || tab === ui.tab) return;
  Object.assign(ui, { tab, prog: null, view: null });
  render(true);
}
addEventListener('hashchange', follow);
addEventListener('popstate', follow);
