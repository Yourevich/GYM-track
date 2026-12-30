const PATHS = {
  train: 'M3 12h18M7 6v12M17 6v12',
  programs: 'M5 4h14v16H5zM9 9h6M9 13h6M9 17h3',
  progress: 'M3 20h18M6 16l4-5 4 3 5-8',
  history: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4',
  data: 'M4 7h9M17 7h3M4 17h3M11 17h9M13 4v6M9 14v6',
  check: 'M5 13l5 5L20 7',
  x: 'M6 6l12 12M18 6L6 18',
  plus: 'M12 5v14M5 12h14',
  up: 'M12 19V6M6 12l6-6 6 6',
  down: 'M12 5v13M6 12l6 6 6-6',
  more: 'M5 12h.01M12 12h.01M19 12h.01',
  trash: 'M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13',
  play: 'M8 5l11 7-11 7z',
  copy: 'M9 9h11v11H9zM5 15V4h11',
  back: 'M15 5l-7 7 7 7',
  stop: 'M7 7h10v10H7z',
} as const;

export type IconName = keyof typeof PATHS;

const draw = (name: IconName): string =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${name === 'more' ? 3.5 : 2.2}"` +
  ` stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${PATHS[name]}"/></svg>`;

export const icon = Object.fromEntries((Object.keys(PATHS) as IconName[]).map((name) => [name, draw(name)])) as Record<
  IconName,
  string
>;
