export type TabType = 'notebook' | 'stamp' | 'mypage';
export type InputMode = 'manual' | 'timer';
export type WeekStartDay = 'sun' | 'mon';

export interface AppSettings {
  userName: string;
  inputMode: InputMode;
  weekStart: WeekStartDay;
  minutesPerStamp: number;
  showStampDates: boolean;
}

export interface CategoryColorOption {
  name: string;
  hex: string;
}

export const CATEGORY_COLOR_OPTIONS: CategoryColorOption[] = [
  { name: 'えんじゅ（温かみのある赤）', hex: '#d96b6b' },
  { name: 'だいだい（オレンジ）', hex: '#e08b44' },
  { name: 'やまぶき（イエロー）', hex: '#d8ab38' },
  { name: 'わかば（グリーン）', hex: '#5ca46b' },
  { name: 'そら（ブルー）', hex: '#4f8ec9' },
  { name: 'すみれ（パープル）', hex: '#8b6ec2' },
  { name: 'もも（ピンク）', hex: '#d8769e' },
  { name: 'ちゃいろ（ブラウン）', hex: '#8c6a52' },
];

export interface StudyCategory {
  id: string;
  name: string;
  color: string;
}

export interface StudyEntry {
  id: string;
  date: string; // YYYY-MM-DD
  taskName: string;
  minutes: number;
  createdAt: number;
  categoryId?: string | null;
}