/* Всё, что нужно только версии на claude.ai. В сборку сайта этот код не попадает */
interface Downloads {
  save(file: { filename: string; data: string }): Promise<unknown>;
}
interface HotData {
  ui?: object;
  demo?: boolean;
}
interface ClaudeRuntime {
  use?(name: 'downloads'): Promise<Downloads | null>;
  hot?: { data?: HotData; ready?(boot: (data?: HotData) => void): void; snapshot?(take: () => HotData): void };
}

const runtime = __CLAUDE__ ? (window as { claude?: ClaudeRuntime }).claude : undefined;
export const insideClaude = !!runtime?.use;

const downloads: Promise<Downloads | null> = runtime?.use
  ? Promise.resolve(runtime.use('downloads')).catch(() => null)
  : Promise.resolve(null);

export async function saveInClaude(filename: string, data: string): Promise<void> {
  const ready = await Promise.race([downloads, new Promise<null>((r) => setTimeout(r, 4000, null))]);
  if (!ready) throw new Error('Загрузка файлов недоступна');
  await ready.save({ filename, data });
}

/* Обновление страницы на claude.ai сохраняет открытый экран */
export function start(boot: (data?: HotData) => void, snapshot: () => HotData): void {
  const hot = runtime?.hot;
  hot?.snapshot?.(snapshot);
  if (hot?.ready) hot.ready(boot);
  else boot(hot?.data);
}
