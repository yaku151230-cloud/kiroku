export type InputMode = 'manual' | 'timer';

export type TabType = 'notebook' | 'stamp' | 'mypage';

export type WeekStartDay = 'sun' | 'mon';

export interface StudyEntry {
  id: string;
  date: string; // YYYY-MM-DD
  taskName: string;
  minutes: number;
  createdAt: number;
}

export interface AppSettings {
  inputMode: InputMode;
  userName: string;
  weekStart: WeekStartDay;
  minutesPerStamp: number; // スタンプが1つ押される分数（デフォルト60分）
  showStampDates: boolean; // スタンプに日付を表示するか
}

export interface CategoryColorOption {
  name: string;
  hex: string;
}

export const CATEGORY_COLOR_OPTIONS: CategoryColorOption[] = [
  { name: 'みどり', hex: '#4aa366' },
  { name: 'だいだい', hex: '#e07a3f' },
  { name: 'あお', hex: '#5b8ec9' },
  { name: 'きいろ', hex: '#e2b33c' },
  { name: 'むらさき', hex: '#9b6fd4' },
  { name: 'みずいろ', hex: '#49a89c' },
  { name: 'ピンク', hex: '#d96b88' },
  { name: 'ちゃいろ', hex: '#8d6e53' },
];