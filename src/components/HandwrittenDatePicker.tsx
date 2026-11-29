import React, { useMemo, useState } from 'react';
import { WeekStartDay } from '../types';

interface HandwrittenDatePickerProps {
  value: string; // YYYY-MM-DD
  maxDate: string; // YYYY-MM-DD（基本は今日）
  weekStart: WeekStartDay;
  onChange: (nextDate: string) => void;
}

const WEEKDAYS_SUN = ['日', '月', '火', '水', '木', '金', '土'];
const WEEKDAYS_MON = ['月', '火', '水', '木', '金', '土', '日'];

function toDateStr(year: number, monthIndex: number, day: number): string {
  const m = String(monthIndex + 1).padStart(2, '0');
  const d = String(day).padStart(2, '0');
  return `${year}-${m}-${d}`;
}

function parseDateStr(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, m - 1, d);
}

function shiftDateStr(dateStr: string, diffDays: number): string {
  const d = parseDateStr(dateStr);
  const next = new Date(d.getFullYear(), d.getMonth(), d.getDate() + diffDays);
  return toDateStr(next.getFullYear(), next.getMonth(), next.getDate());
}

function formatReadableDate(dateStr: string): string {
  const d = parseDateStr(dateStr);
  const w = WEEKDAYS_SUN[d.getDay()];
  return `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日（${w}）`;
}

export const HandwrittenDatePicker: React.FC<HandwrittenDatePickerProps> = ({
  value,
  maxDate,
  weekStart,
  onChange,
}) => {
  const [isOpen, setIsOpen] = useState(false);

  const initialDate = parseDateStr(value > maxDate ? maxDate : value);
  const [calYear, setCalYear] = useState(initialDate.getFullYear());
  const [calMonth, setCalMonth] = useState(initialDate.getMonth());

  const canGoNextDay = value < maxDate;

  const handleSelectDate = (nextStr: string) => {
    const clamped = nextStr > maxDate ? maxDate : nextStr;
    onChange(clamped);
    const parsed = parseDateStr(clamped);
    setCalYear(parsed.getFullYear());
    setCalMonth(parsed.getMonth());
  };

  const handleToggleCalendar = () => {
    const base = parseDateStr(value > maxDate ? maxDate : value);
    setCalYear(base.getFullYear());
    setCalMonth(base.getMonth());
    setIsOpen((prev) => !prev);
  };

  const shiftCalMonth = (diff: number) => {
    const next = new Date(calYear, calMonth + diff, 1);
    const maxParsed = parseDateStr(maxDate);
    const nextFirstStr = toDateStr(next.getFullYear(), next.getMonth(), 1);
    const maxMonthFirstStr = toDateStr(maxParsed.getFullYear(), maxParsed.getMonth(), 1);
    if (nextFirstStr > maxMonthFirstStr) return;

    setCalYear(next.getFullYear());
    setCalMonth(next.getMonth());
  };

  const weekdayLabels = weekStart === 'mon' ? WEEKDAYS_MON : WEEKDAYS_SUN;

  const calendarCells = useMemo(() => {
    const firstRawDay = new Date(calYear, calMonth, 1).getDay();
    const startOffset =
      weekStart === 'mon' ? (firstRawDay === 0 ? 6 : firstRawDay - 1) : firstRawDay;
    const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();

    const cells: Array<{ dateStr: string | null; day: number | null; disabled: boolean }> = [];
    for (let i = 0; i < startOffset; i++) {
      cells.push({ dateStr: null, day: null, disabled: true });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = toDateStr(calYear, calMonth, d);
      cells.push({
        dateStr,
        day: d,
        disabled: dateStr > maxDate,
      });
    }
    return cells;
  }, [calYear, calMonth, weekStart, maxDate]);

  const maxParsed = parseDateStr(maxDate);
  const canGoNextMonth =
    toDateStr(calYear, calMonth, 1) <
    toDateStr(maxParsed.getFullYear(), maxParsed.getMonth(), 1);

  return (
    <div className="hw-date-picker">
      <div className="hw-date-bar">
        <button
          type="button"
          className="hw-step-btn"
          onClick={() => handleSelectDate(shiftDateStr(value, -1))}
          aria-label="前の日へ"
        >
          ◀
        </button>

        <button
          type="button"
          className="hw-date-display-btn"
          onClick={handleToggleCalendar}
          aria-expanded={isOpen}
        >
          <span className="hw-date-main">{formatReadableDate(value)}</span>
          <span className="hw-date-hint">{isOpen ? 'とじる ▲' : 'えらぶ ▼'}</span>
        </button>

        <button
          type="button"
          className="hw-step-btn"
          disabled={!canGoNextDay}
          onClick={() => handleSelectDate(shiftDateStr(value, 1))}
          aria-label="次の日へ"
        >
          ▶
        </button>
      </div>

      {isOpen && (
        <div className="hw-mini-cal">
          <div className="hw-mini-cal-header">
            <button
              type="button"
              className="hw-mini-nav"
              onClick={() => shiftCalMonth(-1)}
            >
              ◀
            </button>
            <span className="hw-mini-title">
              {calYear}年 {calMonth + 1}月
            </span>
            <button
              type="button"
              className="hw-mini-nav"
              disabled={!canGoNextMonth}
              onClick={() => shiftCalMonth(1)}
            >
              ▶
            </button>
          </div>

          <div className="hw-mini-weekdays">
            {weekdayLabels.map((label) => (
              <span key={label} className="hw-mini-wd">
                {label}
              </span>
            ))}
          </div>

          <div className="hw-mini-grid">
            {calendarCells.map((cell, idx) => {
              if (!cell.dateStr || !cell.day) {
                return <span key={`blank-${idx}`} className="hw-mini-cell blank" />;
              }
              const isSelected = cell.dateStr === value;
              const isToday = cell.dateStr === maxDate;

              return (
                <button
                  key={cell.dateStr}
                  type="button"
                  disabled={cell.disabled}
                  className={`hw-mini-cell ${isSelected ? 'selected' : ''} ${
                    isToday ? 'today' : ''
                  } ${cell.disabled ? 'disabled' : ''}`}
                  onClick={() => {
                    handleSelectDate(cell.dateStr!);
                    setIsOpen(false);
                  }}
                >
                  {cell.day}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};