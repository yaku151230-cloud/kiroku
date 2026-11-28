import { AppSettings, CATEGORY_COLOR_OPTIONS, StudyEntry } from './types';

const ENTRIES_KEY = 'renrakucho_entries_v1';
const SETTINGS_KEY = 'renrakucho_settings_v1';
const CATEGORY_COLORS_KEY = 'renrakucho_category_colors_v1';

export const DEFAULT_SETTINGS: AppSettings = {
  inputMode: 'manual',
  userName: 'わたし',
  weekStart: 'sun',
  minutesPerStamp: 60,
  showStampDates: true,
};

export function loadEntries(): StudyEntry[] {
  try {
    const raw = localStorage.getItem(ENTRIES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveEntries(entries: StudyEntry[]): void {
  localStorage.setItem(ENTRIES_KEY, JSON.stringify(entries));
}

export function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: AppSettings): void {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}

export function loadCategoryColors(): Record<string, string> {
  try {
    const raw = localStorage.getItem(CATEGORY_COLORS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function saveCategoryColors(colors: Record<string, string>): void {
  localStorage.setItem(CATEGORY_COLORS_KEY, JSON.stringify(colors));
}

export function getDefaultColor(): string {
  return CATEGORY_COLOR_OPTIONS[0].hex;
}

export function clearAllData(): void {
  localStorage.removeItem(ENTRIES_KEY);
  localStorage.removeItem(SETTINGS_KEY);
  localStorage.removeItem(CATEGORY_COLORS_KEY);
}