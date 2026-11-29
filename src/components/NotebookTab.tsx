import React, { useEffect, useMemo, useRef, useState } from 'react';
import { CATEGORY_COLOR_OPTIONS, InputMode, StudyEntry, WeekStartDay } from '../types';
import { HandwrittenDatePicker } from './HandwrittenDatePicker';

interface NotebookTabProps {
  entries: StudyEntry[];
  inputMode: InputMode;
  weekStart: WeekStartDay;
  categoryColors: Record<string, string>;
  onAddEntry: (entry: Omit<StudyEntry, 'id' | 'createdAt'>, selectedColor: string) => void;
  onUpdateEntry: (
    id: string,
    entry: Omit<StudyEntry, 'id' | 'createdAt'>,
    selectedColor: string
  ) => void;
  onDeleteEntry: (id: string) => void;
  onChangeCategoryColor: (taskName: string, hex: string) => void;
}

type BarPeriod = 'day' | 'week' | 'month';
type NotebookSubTab = 'write' | 'log';

const ALL_WEEKDAYS = ['日', '月', '火', '水', '木', '金', '土'];
const DEFAULT_COLOR = CATEGORY_COLOR_OPTIONS[0].hex;

function toDateStr(year: number, monthIndex: number, day: number): string {
  const m = String(monthIndex + 1).padStart(2, '0');
  const d = String(day).padStart(2, '0');
  return `${year}-${m}-${d}`;
}

function parseDateStr(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, m - 1, d);
}

function getTodayStr(): string {
  const now = new Date();
  return toDateStr(now.getFullYear(), now.getMonth(), now.getDate());
}

function getWeekStartDate(date: Date, weekStart: WeekStartDay): Date {
  const day = date.getDay();
  const diff = weekStart === 'mon' ? (day === 0 ? 6 : day - 1) : day;
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() - diff);
}

function formatDateHeading(dateStr: string): string {
  const date = parseDateStr(dateStr);
  const weekday = ALL_WEEKDAYS[date.getDay()];
  return `${date.getMonth() + 1}月${date.getDate()}日（${weekday}）`;
}

function formatDuration(totalMinutes: number): string {
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  if (h === 0) return `${m}分`;
  if (m === 0) return `${h}時間`;
  return `${h}時間${m}分`;
}

function formatCompactTime(totalMinutes: number): string {
  if (totalMinutes <= 0) return '';
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h${m}m`;
}

function formatHoursLabel(minutes: number): string {
  if (minutes <= 0) return '';
  const hours = minutes / 60;
  const rounded = Math.round(hours * 10) / 10;
  return `${rounded}h`;
}

function buildColoredPencilStyle(hex: string): React.CSSProperties {
  const safeHex = /^#[0-9a-fA-F]{6}$/.test(hex) ? hex : DEFAULT_COLOR;
  const encodedColor = encodeURIComponent(safeHex);
  const pencilSvg = `<svg xmlns='http://www.w3.org/2000/svg' width='14' height='14' viewBox='0 0 14 14'><rect width='14' height='14' fill='${encodedColor}' fill-opacity='0.78'/><path d='M-2 11 L11 -2 M1 14 L14 1 M4 14 L14 4' stroke='${encodedColor}' stroke-width='2.1' stroke-linecap='round'/><path d='M-1 6 L6 -1 M7 14 L14 7' stroke='#ffffff' stroke-opacity='0.28' stroke-width='1.1' stroke-dasharray='2 2'/></svg>`;
  return {
    backgroundColor: safeHex,
    backgroundImage: `url("data:image/svg+xml,${pencilSvg}")`,
    backgroundRepeat: 'repeat',
    backgroundSize: '14px 14px',
  };
}

interface StackedBarItem {
  key: string;
  label: string;
  totalMinutes: number;
  segments: Array<{
    taskName: string;
    minutes: number;
    color: string;
  }>;
  isHighlight?: boolean;
}

export const NotebookTab: React.FC<NotebookTabProps> = ({
  entries,
  inputMode,
  weekStart,
  categoryColors,
  onAddEntry,
  onUpdateEntry,
  onDeleteEntry,
  onChangeCategoryColor,
}) => {
  const todayStr = useMemo(() => getTodayStr(), []);

  const [selectedDate, setSelectedDate] = useState<string>(todayStr);
  const [writeDate, setWriteDate] = useState<string>(todayStr);

  const [subTab, setSubTab] = useState<NotebookSubTab>('write');

  const [viewYear, setViewYear] = useState<number>(() => Number(todayStr.slice(0, 4)));
  const [viewMonth, setViewMonth] = useState<number>(() => Number(todayStr.slice(5, 7)) - 1);
  const [barPeriod, setBarPeriod] = useState<BarPeriod>('day');

  const [editingId, setEditingId] = useState<string | null>(null);
  const [taskName, setTaskName] = useState<string>('');
  const [selectedColor, setSelectedColor] = useState<string>(DEFAULT_COLOR);
  const [hours, setHours] = useState<string>('0');
  const [minutes, setMinutes] = useState<string>('30');

  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0);

  const [dragOffsetX, setDragOffsetX] = useState<number>(0);
  const [isDraggingSubTab, setIsDraggingSubTab] = useState<boolean>(false);

  const pageRef = useRef<HTMLDivElement | null>(null);
  const chartScrollRef = useRef<HTMLDivElement | null>(null);
  const touchStartRef = useRef<{
    x: number;
    y: number;
    inChart: boolean;
    lockedAxis: 'none' | 'x' | 'y';
  } | null>(null);

  const resolveColor = (name: string): string => {
    return categoryColors[name] || DEFAULT_COLOR;
  };

  const scrollSubTabToTop = () => {
    window.scrollTo({ top: 0, behavior: 'auto' });
    if (pageRef.current) {
      pageRef.current.scrollTop = 0;
    }
  };

  const switchSubTab = (nextTab: NotebookSubTab) => {
    setSubTab(nextTab);
    setIsDraggingSubTab(false);
    setDragOffsetX(0);
    scrollSubTabToTop();
  };

  useEffect(() => {
    if (!isRunning) return;
    const timer = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isRunning]);

  useEffect(() => {
    setIsRunning(false);
  }, [inputMode]);

  useEffect(() => {
    const el = chartScrollRef.current;
    if (!el) return;
    el.scrollLeft = el.scrollWidth;
  }, [barPeriod, entries.length, subTab]);

  // 指の移動量（dx）と画面の移動量を1:1に近づけたスワイプ操作
  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    const touch = e.touches[0];
    const target = e.target as HTMLElement | null;
    const inChart = Boolean(target?.closest('.chart-scroll-container'));
    touchStartRef.current = {
      x: touch.clientX,
      y: touch.clientY,
      inChart,
      lockedAxis: 'none',
    };
    setIsDraggingSubTab(false);
    setDragOffsetX(0);
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    const start = touchStartRef.current;
    if (!start || start.inChart) return;

    const touch = e.changedTouches[0];
    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;

    if (start.lockedAxis === 'none') {
      if (Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy) * 1.25) {
        start.lockedAxis = 'x';
        setIsDraggingSubTab(true);
      } else if (Math.abs(dy) > 8 && Math.abs(dy) >= Math.abs(dx)) {
        start.lockedAxis = 'y';
      }
    }

    if (start.lockedAxis !== 'x') return;

    // 「かく」で右方向（dx > 0）や「きろく」で左方向（dx < 0）は少しだけ抵抗をつける
    if (subTab === 'write' && dx > 0) {
      setDragOffsetX(Math.min(36, dx * 0.25));
    } else if (subTab === 'log' && dx < 0) {
      setDragOffsetX(Math.max(-36, dx * 0.25));
    } else {
      setDragOffsetX(dx);
    }
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    const start = touchStartRef.current;
    touchStartRef.current = null;

    if (!start || start.inChart || start.lockedAxis !== 'x') {
      setIsDraggingSubTab(false);
      setDragOffsetX(0);
      return;
    }

    const touch = e.changedTouches[0];
    const dx = touch.clientX - start.x;
    const threshold = 75;

    if (subTab === 'write' && dx <= -threshold) {
      switchSubTab('log');
      return;
    }
    if (subTab === 'log' && dx >= threshold) {
      switchSubTab('write');
      return;
    }

    setIsDraggingSubTab(false);
    setDragOffsetX(0);
  };

  // スワイプ中に右/左から近づいてくる「次のタブ」プレビューの進捗（0〜1）
  const swipePreview = useMemo(() => {
    if (!isDraggingSubTab) {
      return { direction: null as 'to-log' | 'to-write' | null, progress: 0 };
    }
    if (subTab === 'write' && dragOffsetX < 0) {
      return {
        direction: 'to-log' as const,
        progress: Math.min(1, Math.abs(dragOffsetX) / 140),
      };
    }
    if (subTab === 'log' && dragOffsetX > 0) {
      return {
        direction: 'to-write' as const,
        progress: Math.min(1, dragOffsetX / 140),
      };
    }
    return { direction: null as 'to-log' | 'to-write' | null, progress: 0 };
  }, [isDraggingSubTab, subTab, dragOffsetX]);

  const orderedWeekdays = useMemo(() => {
    if (weekStart === 'mon') {
      return [
        { label: '月', dayIndex: 1 },
        { label: '火', dayIndex: 2 },
        { label: '水', dayIndex: 3 },
        { label: '木', dayIndex: 4 },
        { label: '金', dayIndex: 5 },
        { label: '土', dayIndex: 6 },
        { label: '日', dayIndex: 0 },
      ];
    }
    return [
      { label: '日', dayIndex: 0 },
      { label: '月', dayIndex: 1 },
      { label: '火', dayIndex: 2 },
      { label: '水', dayIndex: 3 },
      { label: '木', dayIndex: 4 },
      { label: '金', dayIndex: 5 },
      { label: '土', dayIndex: 6 },
    ];
  }, [weekStart]);

  const handleSelectCalendarDate = (dateStr: string) => {
    if (!dateStr) return;
    setSelectedDate(dateStr);
    const d = parseDateStr(dateStr);
    setViewYear(d.getFullYear());
    setViewMonth(d.getMonth());
  };

  const handleWriteDateChange = (dateStr: string) => {
    if (!dateStr) return;
    const clamped = dateStr > todayStr ? todayStr : dateStr;
    setWriteDate(clamped);
  };

  const handleTaskNameChange = (value: string) => {
    setTaskName(value);
    const trimmed = value.trim();
    if (trimmed && categoryColors[trimmed]) {
      setSelectedColor(categoryColors[trimmed]);
    }
  };

  const daySummaryMap = useMemo(() => {
    const map: Record<string, { total: number; topColor: string }> = {};
    const taskByDay: Record<string, Record<string, number>> = {};

    for (const e of entries) {
      if (!map[e.date]) {
        map[e.date] = { total: 0, topColor: DEFAULT_COLOR };
        taskByDay[e.date] = {};
      }
      map[e.date].total += e.minutes;
      taskByDay[e.date][e.taskName] = (taskByDay[e.date][e.taskName] || 0) + e.minutes;
    }

    for (const dateKey of Object.keys(map)) {
      const entriesForDay = Object.entries(taskByDay[dateKey]);
      entriesForDay.sort((a, b) => b[1] - a[1]);
      if (entriesForDay[0]) {
        map[dateKey].topColor = resolveColor(entriesForDay[0][0]);
      }
    }

    return map;
  }, [entries, categoryColors]);

  const monthPrefix = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-`;

  const monthTotalMinutes = useMemo(() => {
    return entries
      .filter((e) => e.date.startsWith(monthPrefix))
      .reduce((sum, e) => sum + e.minutes, 0);
  }, [entries, monthPrefix]);

  // 1. 日別棒グラフ（今日を基準に過去21日）
  const dailyStackedBars = useMemo<StackedBarItem[]>(() => {
    const baseDate = parseDateStr(todayStr);
    const result: StackedBarItem[] = [];

    for (let offset = -20; offset <= 0; offset++) {
      const target = new Date(
        baseDate.getFullYear(),
        baseDate.getMonth(),
        baseDate.getDate() + offset
      );
      const dStr = toDateStr(target.getFullYear(), target.getMonth(), target.getDate());
      const dayEntries = entries.filter((e) => e.date === dStr);

      const byTask: Record<string, number> = {};
      for (const e of dayEntries) {
        byTask[e.taskName] = (byTask[e.taskName] || 0) + e.minutes;
      }

      const segments = Object.entries(byTask)
        .sort((a, b) => b[1] - a[1])
        .map(([name, mins]) => ({
          taskName: name,
          minutes: mins,
          color: resolveColor(name),
        }));

      const totalMinutes = segments.reduce((s, seg) => s + seg.minutes, 0);

      result.push({
        key: dStr,
        label: `${target.getMonth() + 1}/${target.getDate()}(${ALL_WEEKDAYS[target.getDay()]})`,
        totalMinutes,
        segments,
        isHighlight: dStr === todayStr,
      });
    }

    return result;
  }, [todayStr, entries, categoryColors]);

  // 2. 週別棒グラフ（今日を含む週を基準に過去10週・日曜/月曜始まり連動）
  const weeklyStackedBars = useMemo<StackedBarItem[]>(() => {
    const currentWeekStart = getWeekStartDate(parseDateStr(todayStr), weekStart);
    const result: StackedBarItem[] = [];

    for (let offset = -9; offset <= 0; offset++) {
      const start = new Date(
        currentWeekStart.getFullYear(),
        currentWeekStart.getMonth(),
        currentWeekStart.getDate() + offset * 7
      );
      const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 6);

      const startStr = toDateStr(start.getFullYear(), start.getMonth(), start.getDate());
      const endStr = toDateStr(end.getFullYear(), end.getMonth(), end.getDate());

      const wEntries = entries.filter((e) => e.date >= startStr && e.date <= endStr);
      const byTask: Record<string, number> = {};
      for (const e of wEntries) {
        byTask[e.taskName] = (byTask[e.taskName] || 0) + e.minutes;
      }

      const segments = Object.entries(byTask)
        .sort((a, b) => b[1] - a[1])
        .map(([name, mins]) => ({
          taskName: name,
          minutes: mins,
          color: resolveColor(name),
        }));

      const totalMinutes = segments.reduce((s, seg) => s + seg.minutes, 0);

      result.push({
        key: startStr,
        label: `${start.getMonth() + 1}/${start.getDate()}〜`,
        totalMinutes,
        segments,
        isHighlight: offset === 0,
      });
    }

    return result;
  }, [todayStr, weekStart, entries, categoryColors]);

  // 3. 月別棒グラフ（今日を含む月を基準に過去18ヶ月）
  const monthlyStackedBars = useMemo<StackedBarItem[]>(() => {
    const todayDate = parseDateStr(todayStr);
    const baseYear = todayDate.getFullYear();
    const baseMonth = todayDate.getMonth();
    const result: StackedBarItem[] = [];

    for (let offset = -17; offset <= 0; offset++) {
      const target = new Date(baseYear, baseMonth + offset, 1);
      const ty = target.getFullYear();
      const tm = target.getMonth();
      const prefix = `${ty}-${String(tm + 1).padStart(2, '0')}-`;
      const mEntries = entries.filter((e) => e.date.startsWith(prefix));

      const byTask: Record<string, number> = {};
      for (const e of mEntries) {
        byTask[e.taskName] = (byTask[e.taskName] || 0) + e.minutes;
      }

      const segments = Object.entries(byTask)
        .sort((a, b) => b[1] - a[1])
        .map(([name, mins]) => ({
          taskName: name,
          minutes: mins,
          color: resolveColor(name),
        }));

      const totalMinutes = segments.reduce((s, seg) => s + seg.minutes, 0);

      result.push({
        key: `${ty}-${tm + 1}`,
        label: `${String(ty).slice(2)}/${tm + 1}月`,
        totalMinutes,
        segments,
        isHighlight: ty === baseYear && tm === baseMonth,
      });
    }

    return result;
  }, [todayStr, entries, categoryColors]);

  const activeBars = useMemo(() => {
    if (barPeriod === 'day') return dailyStackedBars;
    if (barPeriod === 'week') return weeklyStackedBars;
    return monthlyStackedBars;
  }, [barPeriod, dailyStackedBars, weeklyStackedBars, monthlyStackedBars]);

  const maxBarMinutes = useMemo(() => {
    const peak = Math.max(0, ...activeBars.map((b) => b.totalMinutes));
    if (barPeriod === 'day') return Math.max(180, peak);
    if (barPeriod === 'week') return Math.max(600, peak);
    return Math.max(1200, peak);
  }, [activeBars, barPeriod]);

  const calendarCells = useMemo(() => {
    const firstRawDay = new Date(viewYear, viewMonth, 1).getDay();
    const startOffset =
      weekStart === 'mon' ? (firstRawDay === 0 ? 6 : firstRawDay - 1) : firstRawDay;
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const cells: Array<{ dateStr: string | null; day: number | null }> = [];

    for (let i = 0; i < startOffset; i++) {
      cells.push({ dateStr: null, day: null });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push({ dateStr: toDateStr(viewYear, viewMonth, d), day: d });
    }
    return cells;
  }, [viewYear, viewMonth, weekStart]);

  const dayEntries = useMemo(() => {
    return entries
      .filter((e) => e.date === selectedDate)
      .sort((a, b) => a.createdAt - b.createdAt);
  }, [entries, selectedDate]);

  const dayTotalMinutes = useMemo(() => {
    return dayEntries.reduce((sum, e) => sum + e.minutes, 0);
  }, [dayEntries]);

  const recentTaskNames = useMemo(() => {
    const names = Array.from(new Set(entries.map((e) => e.taskName)));
    return names.slice(-6).reverse();
  }, [entries]);

  const shiftMonth = (diff: number) => {
    const next = new Date(viewYear, viewMonth + diff, 1);
    setViewYear(next.getFullYear());
    setViewMonth(next.getMonth());
  };

  const getHeatLevel = (mins: number): number => {
    if (mins <= 0) return 0;
    if (mins < 30) return 1;
    if (mins < 60) return 2;
    if (mins < 120) return 3;
    return 4;
  };

  const startEditEntry = (entry: StudyEntry) => {
    setEditingId(entry.id);
    setWriteDate(entry.date);
    setTaskName(entry.taskName);
    setSelectedColor(resolveColor(entry.taskName));
    setHours(String(Math.floor(entry.minutes / 60)));
    setMinutes(String(entry.minutes % 60));
    switchSubTab('write');
  };

  const cancelEdit = () => {
    setEditingId(null);
    setTaskName('');
    setHours('0');
    setMinutes('30');
  };

  const finishSaveAndReturnToLog = (savedDate: string) => {
    handleSelectCalendarDate(savedDate);
    setTaskName('');
    setHours('0');
    setMinutes('30');
    switchSubTab('log');
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const targetDate = writeDate > todayStr ? todayStr : writeDate;
    const trimmed = taskName.trim();
    const h = Math.max(0, parseInt(hours || '0', 10));
    const m = Math.max(0, parseInt(minutes || '0', 10));
    const total = h * 60 + m;
    if (!trimmed || total <= 0) return;

    if (editingId) {
      onUpdateEntry(
        editingId,
        {
          date: targetDate,
          taskName: trimmed,
          minutes: total,
        },
        selectedColor
      );
      setEditingId(null);
    } else {
      onAddEntry(
        {
          date: targetDate,
          taskName: trimmed,
          minutes: total,
        },
        selectedColor
      );
    }

    finishSaveAndReturnToLog(targetDate);
  };

  const handleTimerSave = () => {
    const targetDate = writeDate > todayStr ? todayStr : writeDate;
    const trimmed = taskName.trim();
    const recordedMinutes = Math.max(1, Math.round(elapsedSeconds / 60));
    if (!trimmed || elapsedSeconds <= 0) return;

    if (editingId) {
      onUpdateEntry(
        editingId,
        {
          date: targetDate,
          taskName: trimmed,
          minutes: recordedMinutes,
        },
        selectedColor
      );
      setEditingId(null);
    } else {
      onAddEntry(
        {
          date: targetDate,
          taskName: trimmed,
          minutes: recordedMinutes,
        },
        selectedColor
      );
    }

    setIsRunning(false);
    setElapsedSeconds(0);
    finishSaveAndReturnToLog(targetDate);
  };

  const handleColorPick = (hex: string) => {
    setSelectedColor(hex);
    const trimmed = taskName.trim();
    if (trimmed) {
      onChangeCategoryColor(trimmed, hex);
    }
  };

  const formatTimer = (sec: number) => {
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    return [h, m, s].map((v) => String(v).padStart(2, '0')).join(':');
  };

  const chartSubtitle =
    barPeriod === 'day'
      ? '今日を基準に過去の日付も横スクロールで確認できます'
      : barPeriod === 'week'
      ? `今日を含む週を基準（${weekStart === 'mon' ? '月曜' : '日曜'}始まり・横スクロール可）`
      : '今月を基準に過去の月も横スクロールで確認できます';

  const incomingTranslatePct =
    swipePreview.direction === 'to-log'
      ? (1 - swipePreview.progress) * 100
      : swipePreview.direction === 'to-write'
      ? -(1 - swipePreview.progress) * 100
      : 0;

  return (
    <div
      ref={pageRef}
      className="calendar-page"
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onTouchCancel={() => {
        touchStartRef.current = null;
        setIsDraggingSubTab(false);
        setDragOffsetX(0);
      }}
    >
      {/* サブタブ切り替え（左：かく、右：きろく） */}
      <div className="subtab-bar" role="tablist" aria-label="ノートサブタブ">
        <button
          type="button"
          role="tab"
          aria-selected={subTab === 'write'}
          className={`subtab-btn ${subTab === 'write' ? 'active' : ''}`}
          onClick={() => switchSubTab('write')}
        >
          かく
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={subTab === 'log'}
          className={`subtab-btn ${subTab === 'log' ? 'active' : ''}`}
          onClick={() => switchSubTab('log')}
        >
          きろく
        </button>
      </div>

      {/* 独立した各サブタブが指の移動量（dx）に連動し、右/左から次のタブが近づいてくる */}
      <div className="subtab-stage">
        {swipePreview.direction && (
          <div
            className={`subtab-incoming-sheet ${
              swipePreview.direction === 'to-log' ? 'from-right' : 'from-left'
            }`}
            style={{
              transform: `translateX(${incomingTranslatePct}%)`,
              opacity: 0.25 + swipePreview.progress * 0.75,
            }}
            aria-hidden="true"
          >
            <div className="incoming-badge">
              {swipePreview.direction === 'to-log' ? 'きろくへ移動中…' : 'かくへ移動中…'}
            </div>
            <div className="incoming-mock-card">
              <div className="incoming-mock-line short" />
              <div className="incoming-mock-line" />
              <div className="incoming-mock-line medium" />
            </div>
          </div>
        )}

        <div
          className={`subtab-single-panel ${isDraggingSubTab ? 'dragging' : ''}`}
          style={{ transform: `translateX(${dragOffsetX}px)` }}
        >
          {subTab === 'write' ? (
            <div className="write-center-wrap">
              <section className="handdrawn-card entry-form-card">
                <div className="form-title-row">
                  <h3 className="form-heading">
                    {editingId
                      ? `${formatDateHeading(writeDate)} のきろくを編集`
                      : `${formatDateHeading(writeDate)} に書き込む`}
                  </h3>
                  {editingId && (
                    <button type="button" className="cancel-edit-btn" onClick={cancelEdit}>
                      編集をやめる
                    </button>
                  )}
                </div>

                <div className="field-group">
                  <span className="field-label">いつのきろく？（きょうまで選べます）</span>
                  <HandwrittenDatePicker
                    value={writeDate}
                    maxDate={todayStr}
                    weekStart={weekStart}
                    onChange={handleWriteDateChange}
                  />
                </div>

                <div className="field-group">
                  <label className="field-label" htmlFor="task-name-input">
                    なにをやった？
                  </label>
                  <input
                    id="task-name-input"
                    type="text"
                    className="text-input"
                    placeholder="例：英単語、プログラミング、読書..."
                    value={taskName}
                    onChange={(e) => handleTaskNameChange(e.target.value)}
                  />
                  {recentTaskNames.length > 0 && (
                    <div className="chip-row">
                      {recentTaskNames.map((name) => (
                        <button
                          key={name}
                          type="button"
                          className="task-chip"
                          onClick={() => handleTaskNameChange(name)}
                        >
                          <span
                            className="chip-dot"
                            style={{ backgroundColor: resolveColor(name) }}
                          />
                          {name}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="field-group">
                  <span className="field-label">カテゴリーの色をえらぶ（8色）</span>
                  <div className="color-picker-grid" role="radiogroup" aria-label="カテゴリーの色">
                    {CATEGORY_COLOR_OPTIONS.map((opt) => {
                      const isSelected = selectedColor === opt.hex;
                      return (
                        <button
                          key={opt.hex}
                          type="button"
                          className={`color-swatch-btn ${isSelected ? 'selected' : ''}`}
                          style={buildColoredPencilStyle(opt.hex)}
                          onClick={() => handleColorPick(opt.hex)}
                          aria-label={opt.name}
                          title={opt.name}
                        >
                          {isSelected && <span className="swatch-check">✓</span>}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {inputMode === 'manual' ? (
                  <form onSubmit={handleManualSubmit}>
                    <div className="field-group">
                      <span className="field-label">どのくらいやった？</span>
                      <div className="time-inputs">
                        <label className="time-box">
                          <input
                            type="number"
                            min={0}
                            max={24}
                            value={hours}
                            onChange={(e) => setHours(e.target.value)}
                          />
                          <span>時間</span>
                        </label>
                        <label className="time-box">
                          <input
                            type="number"
                            min={0}
                            max={59}
                            step={5}
                            value={minutes}
                            onChange={(e) => setMinutes(e.target.value)}
                          />
                          <span>分</span>
                        </label>
                      </div>
                    </div>

                    <button
                      type="submit"
                      className="primary-btn"
                      disabled={!taskName.trim() || Number(hours) * 60 + Number(minutes) <= 0}
                    >
                      {editingId ? '変更を保存する' : 'ノートに記録する'}
                    </button>
                  </form>
                ) : (
                  <div className="timer-panel">
                    <div className="timer-display">{formatTimer(elapsedSeconds)}</div>
                    <div className="timer-controls">
                      <button
                        type="button"
                        className="secondary-btn"
                        onClick={() => setIsRunning((prev) => !prev)}
                      >
                        {isRunning ? '一時停止' : 'スタート'}
                      </button>
                      <button
                        type="button"
                        className="secondary-btn"
                        onClick={() => {
                          setIsRunning(false);
                          setElapsedSeconds(0);
                        }}
                        disabled={elapsedSeconds === 0}
                      >
                        リセット
                      </button>
                    </div>
                    <button
                      type="button"
                      className="primary-btn"
                      onClick={handleTimerSave}
                      disabled={!taskName.trim() || elapsedSeconds === 0}
                    >
                      {editingId ? 'この時間で変更を保存する' : 'この時間で記録する'}
                    </button>
                  </div>
                )}
              </section>
            </div>
          ) : (
            <>
              <section className="handdrawn-card calendar-card">
                <div className="calendar-header">
                  <button type="button" className="month-nav-btn" onClick={() => shiftMonth(-1)}>
                    ◀
                  </button>
                  <div className="month-title-box">
                    <h2 className="month-title">
                      {viewYear}年 {viewMonth + 1}月
                    </h2>
                    <span className="month-total">今月の合計：{formatDuration(monthTotalMinutes)}</span>
                  </div>
                  <button type="button" className="month-nav-btn" onClick={() => shiftMonth(1)}>
                    ▶
                  </button>
                </div>

                <div className="weekday-row">
                  {orderedWeekdays.map((w) => (
                    <div
                      key={w.label}
                      className={`weekday-cell ${
                        w.dayIndex === 0 ? 'sun' : w.dayIndex === 6 ? 'sat' : ''
                      }`}
                    >
                      {w.label}
                    </div>
                  ))}
                </div>

                <div className="calendar-grid">
                  {calendarCells.map((cell, i) => {
                    if (!cell.dateStr || !cell.day) {
                      return <div key={`empty-${i}`} className="day-cell empty" />;
                    }
                    const summary = daySummaryMap[cell.dateStr];
                    const mins = summary ? summary.total : 0;
                    const level = getHeatLevel(mins);
                    const isSelected = cell.dateStr === selectedDate;
                    const isToday = cell.dateStr === todayStr;

                    return (
                      <button
                        key={cell.dateStr}
                        type="button"
                        className={`day-cell level-${level} ${isSelected ? 'selected' : ''} ${
                          isToday ? 'today' : ''
                        }`}
                        onClick={() => handleSelectCalendarDate(cell.dateStr!)}
                      >
                        <span className="day-number">{cell.day}</span>
                        <span className="day-minutes">{formatCompactTime(mins)}</span>
                        {mins > 0 && (
                          <span
                            className="day-cat-dot"
                            style={{ backgroundColor: summary.topColor }}
                          />
                        )}
                      </button>
                    );
                  })}
                </div>

                <div className="heat-legend">
                  <span>少</span>
                  <span className="legend-dot level-0" />
                  <span className="legend-dot level-1" />
                  <span className="legend-dot level-2" />
                  <span className="legend-dot level-3" />
                  <span className="legend-dot level-4" />
                  <span>多</span>
                </div>
              </section>

              <section className="handdrawn-card memo-sheet">
                <div className="memo-header">
                  <span className="memo-date">{formatDateHeading(selectedDate)} のきろく</span>
                  <span className="memo-total">計 {formatDuration(dayTotalMinutes)}</span>
                </div>

                <ul className="handwritten-list">
                  {dayEntries.length === 0 ? (
                    <li className="handwritten-row empty-row">
                      <span>まだ書き込みがありません</span>
                    </li>
                  ) : (
                    dayEntries.map((entry) => {
                      const color = resolveColor(entry.taskName);
                      return (
                        <li key={entry.id} className="handwritten-row">
                          <div className="row-left">
                            <span className="bullet-mark" style={{ color }}>
                              ●
                            </span>
                            <span className="row-task">{entry.taskName}</span>
                          </div>
                          <div className="row-right">
                            <span
                              className="row-time"
                              style={{
                                backgroundColor: `${color}22`,
                                borderColor: color,
                                color: '#2f2a24',
                              }}
                            >
                              {formatDuration(entry.minutes)}
                            </span>
                            <button
                              type="button"
                              className="edit-entry-btn"
                              onClick={() => startEditEntry(entry)}
                            >
                              編集
                            </button>
                            <button
                              type="button"
                              className="delete-entry-btn"
                              onClick={() => {
                                if (editingId === entry.id) cancelEdit();
                                onDeleteEntry(entry.id);
                              }}
                              aria-label="削除"
                            >
                              ×
                            </button>
                          </div>
                        </li>
                      );
                    })
                  )}
                </ul>
              </section>

              <section className="handdrawn-card chart-card">
                <div className="chart-header">
                  <h3 className="form-heading">がんばりの棒グラフ</h3>
                  <div className="chart-switch">
                    <button
                      type="button"
                      className={barPeriod === 'day' ? 'active' : ''}
                      onClick={() => setBarPeriod('day')}
                    >
                      日別
                    </button>
                    <button
                      type="button"
                      className={barPeriod === 'week' ? 'active' : ''}
                      onClick={() => setBarPeriod('week')}
                    >
                      週別
                    </button>
                    <button
                      type="button"
                      className={barPeriod === 'month' ? 'active' : ''}
                      onClick={() => setBarPeriod('month')}
                    >
                      月別
                    </button>
                  </div>
                </div>

                <div className="bar-chart-caption">{chartSubtitle}</div>

                <div className="chart-scroll-container" ref={chartScrollRef}>
                  <div
                    className="bars-area-scroll"
                    style={{ width: `${Math.max(100, activeBars.length * 64)}px` }}
                  >
                    {activeBars.map((bar) => {
                      const totalHeightPct = Math.min(
                        100,
                        Math.round((bar.totalMinutes / maxBarMinutes) * 100)
                      );

                      return (
                        <div key={bar.key} className="v-bar-col">
                          <span className="v-bar-value">{formatHoursLabel(bar.totalMinutes)}</span>
                          <div className="v-bar-track">
                            {bar.totalMinutes > 0 && (
                              <div
                                className={`stacked-bar-fill pencil-bar ${
                                  bar.isHighlight ? 'highlight' : ''
                                }`}
                                style={{ height: `${totalHeightPct}%` }}
                                title={`${bar.label}: ${formatDuration(bar.totalMinutes)}`}
                              >
                                {bar.segments.map((seg) => {
                                  const segPct = (seg.minutes / bar.totalMinutes) * 100;
                                  return (
                                    <div
                                      key={seg.taskName}
                                      className="bar-segment pencil-segment"
                                      style={{
                                        height: `${segPct}%`,
                                        ...buildColoredPencilStyle(seg.color),
                                      }}
                                      title={`${seg.taskName}: ${formatDuration(seg.minutes)}`}
                                    />
                                  );
                                })}
                              </div>
                            )}
                          </div>
                          <span className={`v-bar-label ${bar.isHighlight ? 'target-label' : ''}`}>
                            {bar.label}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </section>
            </>
          )}
        </div>
      </div>
    </div>
  );
};