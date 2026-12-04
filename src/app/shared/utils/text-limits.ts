export const MAX_TITLE_LENGTH = 80;
export const MAX_DESCRIPTION_LENGTH = 300;
export const MAX_STATUS_NOTE_LENGTH = 100;
export const MAX_SETTING_NAME_LENGTH = 40;

export function clampText(value: string | undefined | null, maxLength: number): string {
  if (!value) {
    return '';
  }
  return value.trim().slice(0, maxLength);
}

export function safeStorageSet(key: string, value: string): boolean {
  try {
    localStorage.setItem(key, value);
    return true;
  } catch (err) {
    console.error(`Depolama yazma hatası (${key}):`, err);
    return false;
  }
}
