import { insideClaude, saveInClaude } from './claude';

/* false: файл сохранить не удалось */
export async function saveFile(name: string, data: string, type: string): Promise<boolean> {
  try {
    if (insideClaude) {
      await saveInClaude(name, data);
      return true;
    }
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([data], { type }));
    link.download = name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 5000);
    return true;
  } catch {
    return false;
  }
}

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}
