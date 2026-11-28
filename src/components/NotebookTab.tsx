import React, { useEffect, useMemo, useRef, useState } from 'react';
import { CATEGORY_COLOR_OPTIONS, InputMode, StudyEntry, WeekStartDay } from '../types';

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

  const chartScrollRef = useRef<HTMLDivElement | null>(null);

  const resolveColor = (name: string): string => {
    return categoryColors[name] || DEFAULT_COLOR;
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

  const handleSelectDate = (dateStr: string) => {
    if (!dateStr) return;
    setSelectedDate(dateStr);
    const d = parseDateStr(dateStr);
    setViewYear(d.getFullYear());
    setViewMonth(d.getMonth());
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

  const categories = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const e of entries) {
      counts[e.taskName] = (counts[e.taskName] || 0) + e.minutes;
    }
    return Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .map(([name, mins]) => ({
        name,
        minutes: mins,
        color: resolveColor(name),
      }));
  }, [entries, categoryColors]);

  const dailyStackedBars = useMemo<StackedBarItem[]>(() => {
    const baseDate = parseDateStr(selectedDate);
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
        isHighlight: dStr === selectedDate,
      });
    }

    return result;
  }, [selectedDate, entries, categoryColors]);

  const weeklyStackedBars = useMemo<StackedBarItem[]>(() => {
    const selectedWeekStart = getWeekStartDate(parseDateStr(selectedDate), weekStart);
    const result: StackedBarItem[] = [];

    for (let offset = -9; offset <= 0; offset++) {
      const start = new Date(
        selectedWeekStart.getFullYear(),
        selectedWeekStart.getMonth(),
        selectedWeekStart.getDate() + offset * 7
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
  }, [selectedDate, weekStart, entries, categoryColors]);

  const monthlyStackedBars = useMemo<StackedBarItem[]>(() => {
    const result: StackedBarItem[] = [];

    for (let offset = -17; offset <= 0; offset++) {
      const target = new Date(viewYear, viewMonth + offset, 1);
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
        isHighlight: ty === viewYear && tm === viewMonth,
      });
    }

    return result;
  }, [viewYear, viewMonth, entries, categoryColors]);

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

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const startEditEntry = (entry: StudyEntry) => {
    setEditingId(entry.id);
    handleSelectDate(entry.date);
    setTaskName(entry.taskName);
    setSelectedColor(resolveColor(entry.taskName));
    setHours(String(Math.floor(entry.minutes / 60)));
    setMinutes(String(entry.minutes % 60));
    setSubTab('write');
    scrollToTop();
  };

  const cancelEdit = () => {
    setEditingId(null);
    setTaskName('');
    setHours('0');
    setMinutes('30');
  };

  const finishSaveAndReturnToLog = () => {
    setTaskName('');
    setHours('0');
    setMinutes('30');
    setSubTab('log');
    scrollToTop();
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = taskName.trim();
    const h = Math.max(0, parseInt(hours || '0', 10));
    const m = Math.max(0, parseInt(minutes || '0', 10));
    const total = h * 60 + m;
    if (!trimmed || total <= 0) return;

    if (editingId) {
      onUpdateEntry(
        editingId,
        {
          date: selectedDate,
          taskName: trimmed,
          minutes: total,
        },
        selectedColor
      );
      setEditingId(null);
    } else {
      onAddEntry(
        {
          date: selectedDate,
          taskName: trimmed,
          minutes: total,
        },
        selectedColor
      );
    }

    finishSaveAndReturnToLog();
  };

  const handleTimerSave = () => {
    const trimmed = taskName.trim();
    const recordedMinutes = Math.max(1, Math.round(elapsedSeconds / 60));
    if (!trimmed || elapsedSeconds <= 0) return;

    if (editingId) {
      onUpdateEntry(
        editingId,
        {
          date: selectedDate,
          taskName: trimmed,
          minutes: recordedMinutes,
        },
        selectedColor
      );
      setEditingId(null);
    } else {
      onAddEntry(
        {
          date: selectedDate,
          taskName: trimmed,
          minutes: recordedMinutes,
        },
        selectedColor
      );
    }

    setIsRunning(false);
    setElapsedSeconds(0);
    finishSaveAndReturnToLog();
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
      ? '横スクロールで過去の日付も確認できます'
      : barPeriod === 'week'
      ? `${weekStart === 'mon' ? '月曜' : '日曜'}はじまりの週ごと（横スクロール可）`
      : '横スクロールで過去の月も確認できます';

  return (
    <div className="calendar-page">
      {/* サブタブ切り替え（左：かく、右：きろく） */}
      <div className="subtab-bar" role="tablist" aria-label="ノートサブタブ">
        <button
          type="button"
          role="tab"
          aria-selected={subTab === 'write'}
          className={`subtab-btn ${subTab === 'write' ? 'active' : ''}`}
          onClick={() => setSubTab('write')}
        >
          かく
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={subTab === 'log'}
          className={`subtab-btn ${subTab === 'log' ? 'active' : ''}`}
          onClick={() => setSubTab('log')}
        >
          きろく
        </button>
      </div>

      {subTab === 'write' ? (
        /* 「かく」サブタブ */
        <section className="handdrawn-card entry-form-card">
          <div className="form-title-row">
            <h3 className="form-heading">
              {editingId
                ? `${formatDateHeading(selectedDate)} のきろくを編集`
                : `${formatDateHeading(selectedDate)} に書き込む`}
            </h3>
            {editingId && (
              <button type="button" className="cancel-edit-btn" onClick={cancelEdit}>
                編集をやめる
              </button>
            )}
          </div>

          <div className="field-group">
            <label className="field-label" htmlFor="entry-date-input">
              いつのきろく？
            </label>
            <input
              id="entry-date-input"
              type="date"
              className="text-input date-picker-input"
              value={selectedDate}
              onChange={(e) => handleSelectDate(e.target.value)}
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
      ) : (
        /* 「きろく」サブタブ：1.カレンダー → 2.何月何日のきろく → 3.がんばりの棒グラフ */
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
                    onClick={() => handleSelectDate(cell.dateStr!)}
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

            {categories.length > 0 && (
              <div className="category-legend">
                {categories.map((cat) => (
                  <button
                    key={cat.name}
                    type="button"
                    className="category-legend-btn"
                    onClick={() => {
                      handleTaskNameChange(cat.name);
                      setSubTab('write');
                    }}
                    title="タップすると「かく」タブで色を選べます"
                  >
                    <span
                      className="category-swatch"
                      style={buildColoredPencilStyle(cat.color)}
                    />
                    <span>{cat.name}</span>
                  </button>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
};