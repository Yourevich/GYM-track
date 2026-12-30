import { PLATES } from '../../domain/defaults';
import type { Motion, RO, Settings } from '../../domain/types';
import { ago } from '../../lib/dates';
import { duration, num } from '../../lib/format';
import { html } from '../../lib/html';
import { canInstall, hasInstallPrompt } from '../../platform/install';
import { store } from '../../state/store';
import { ui } from '../../state/ui-state';
import { button, chip, segments } from '../../ui/components';
import { icon } from '../../ui/icons';
import './settings.css';

const ABOUT_MOTION: Record<Motion, string> = {
  both: 'Солнце дышит, а краски внутри перетекают.',
  breath: 'Солнце медленно расширяется и сжимается, самый спокойный вариант.',
  flow: 'Размер почти не меняется, краски текут, как тёплая жидкость.',
  wave: 'От солнца расходятся круги: чем больше вес, тем они чаще и ярче.',
};

const toggle = (key: 'auto' | 'snd', on: boolean, title: string, note: string): string => html`
  <button class="li" data-a="tog" data-v="${key}" aria-pressed="${String(on)}">
    <span class="grow"><b>${title}</b><span class="sm mute">${note}</span></span>
    <span class="ck ${on ? 'd' : ''}">${icon.check}</span></button>`;

const trainingCard = (s: RO<Settings>): string => html`
  <section class="card"><h2>Тренировка</h2>
    <div>${toggle('auto', s.auto, 'Таймер отдыха', 'Запускается сам после подхода')}
      ${toggle('snd', s.snd, 'Сигнал', 'Звук и вибрация в конце отдыха')}</div>
    <label class="l">Отдых без программы
      <input class="f" id="s-rest" data-in="rest" inputmode="decimal" value="${duration(s.rest)}"></label>
    <label class="l">Тренировок в неделю, цель
      <input class="f" id="s-goal" data-in="goal" inputmode="numeric" value="${s.goal}"></label>
    <label class="l">Вес грифа, кг
      <input class="f" id="s-bar" data-in="bar" inputmode="decimal" value="${num(s.bar, 2)}"></label>
    <div class="stack plates-list"><span class="sm">Блины в твоём зале</span>
      <div class="chips">${PLATES.map((p) => chip('plate', p, num(p, 2), s.plates.includes(p)))}</div></div>
  </section>`;

function installCard(): string {
  if (!canInstall()) return '';
  const how = hasInstallPrompt()
    ? button('install', '', 'Установить', 'p')
    : html`<p>На iPhone: «Поделиться», затем «На экран „Домой“». На Android: меню браузера, затем «Установить${' '}
        приложение».</p>`;
  return html`
    <section class="card"><h2>GYM на экране телефона</h2>
      <p>Откроется как обычное приложение и будет работать без интернета.</p>${how}
      <p class="sm mute">На iPhone у значка своя память, отдельная от Safari. Сначала установи,${' '}
        потом записывай тренировки.</p></section>`;
}

function lookCard(s: RO<Settings>): string {
  const sample = ui.previewRecord ? 'Рекорд' : 'Вес как в прошлый раз';
  const still = matchMedia('(prefers-reduced-motion:reduce)').matches
    ? ' Сейчас в системе включено уменьшение движения, поэтому солнце стоит на месте.'
    : '';
  return html`
    <section class="card wrapseg"><h2>Оформление</h2>
      ${segments('look', s.look, [
        ['auto', 'Как в системе'],
        ['light', 'Светлое'],
        ['dark', 'Тёмное'],
      ])}
      <h3>Цвет градиента</h3>
      ${segments('hue', s.hue, [
        ['auto', 'По теме'],
        ['sunset', 'Закат'],
        ['lime', 'Лайм'],
        ['aurora', 'Аврора'],
      ])}
      <h3>Анимация</h3>
      ${segments('mov', s.mov, [
        ['both', 'Дыхание и поток'],
        ['breath', 'Дыхание'],
        ['flow', 'Поток'],
        ['wave', 'Волны'],
      ])}
      <button class="pv" data-sun="pv" data-a="pv"
        ${' '}aria-label="Пример анимации: ${sample.toLowerCase()}. Нажми, чтобы сменить">
        <span class="glass">${sample}</span></button>
      <p class="sm mute">${ABOUT_MOTION[s.mov]} Нажми на пример, чтобы увидеть, как оно меняется к рекорду.${still}</p>
      <p class="sm mute">Солнце показывает нагрузку: спокойное, если вес как в прошлый раз, плотное и яркое ближе${' '}
        к рекорду. На «Сегодня» оно растёт с каждой тренировкой недели, а в истории у каждой тренировки свой${' '}
        отпечаток.</p></section>`;
}

/* Копия всегда делается со своих данных, поэтому и числа здесь свои, даже когда открыт пример */
function dataCard(): string {
  const { set, log } = store.own;
  const last = set.backup ? `Последняя копия: ${ago(set.backup)}.` : 'Копий пока не было.';
  return html`
    <section class="card tint"><h2>Данные</h2>
      <p>Всё хранится только в этом браузере на этом устройстве. Если очистить данные браузера, записи исчезнут,${' '}
        поэтому время от времени сохраняй копию. Через неё же переносятся данные на другое устройство.</p>
      <p class="mute sm">${last} Записано тренировок: ${log.length}.</p>
      <div class="row wrap close">${button('backup', '', 'Сохранить копию', 'p')}
        ${button('copyb', '', 'Скопировать текстом')}${button('import', '', 'Загрузить из файла')}
        ${button('paste', '', 'Вставить текст')}${button('csv', '', 'Таблица CSV')}
        ${button('demo', '', 'Пример с данными')}</div>
      <button class="link" data-a="wipe">Удалить все данные</button>
      <p class="mute sm">Версия ${__VERSION__}</p></section>`;
}

export const settingsView = (): string => html`
  <div class="w gap safe"><h1 class="screen-title">Настройки</h1>
    <div class="cols">${trainingCard(store.data.set)}
      <div class="stack wide">${installCard()}${lookCard(store.data.set)}${dataCard()}</div></div></div>`;
