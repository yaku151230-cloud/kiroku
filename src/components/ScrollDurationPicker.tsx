import React, { useEffect, useRef } from 'react';

interface ScrollDurationPickerProps {
  hours: number;
  minutes: number;
  onChange: (nextHours: number, nextMinutes: number) => void;
}

const ITEM_HEIGHT = 38;
const HOUR_OPTIONS = Array.from({ length: 13 }, (_, i) => i); // 0..12
const MINUTE_OPTIONS = Array.from({ length: 12 }, (_, i) => i * 5); // 0, 5, ..., 55

export const ScrollDurationPicker: React.FC<ScrollDurationPickerProps> = ({
  hours,
  minutes,
  onChange,
}) => {
  const hourListRef = useRef<HTMLDivElement | null>(null);
  const minuteListRef = useRef<HTMLDivElement | null>(null);
  const hourTimerRef = useRef<number | null>(null);
  const minuteTimerRef = useRef<number | null>(null);

  const clampedHours = Math.max(0, Math.min(12, hours));
  const snappedMinutes =
    MINUTE_OPTIONS.includes(minutes)
      ? minutes
      : MINUTE_OPTIONS.reduce((prev, curr) =>
          Math.abs(curr - minutes) < Math.abs(prev - minutes) ? curr : prev
        );

  useEffect(() => {
    const el = hourListRef.current;
    if (!el) return;
    const targetTop = clampedHours * ITEM_HEIGHT;
    if (Math.abs(el.scrollTop - targetTop) > 2) {
      el.scrollTo({ top: targetTop, behavior: 'smooth' });
    }
  }, [clampedHours]);

  useEffect(() => {
    const el = minuteListRef.current;
    if (!el) return;
    const idx = MINUTE_OPTIONS.indexOf(snappedMinutes);
    const targetTop = Math.max(0, idx) * ITEM_HEIGHT;
    if (Math.abs(el.scrollTop - targetTop) > 2) {
      el.scrollTo({ top: targetTop, behavior: 'smooth' });
    }
  }, [snappedMinutes]);

  const handleHourScroll = () => {
    if (hourTimerRef.current !== null) {
      window.clearTimeout(hourTimerRef.current);
    }
    hourTimerRef.current = window.setTimeout(() => {
      const el = hourListRef.current;
      if (!el) return;
      const idx = Math.round(el.scrollTop / ITEM_HEIGHT);
      const nextH = HOUR_OPTIONS[Math.max(0, Math.min(HOUR_OPTIONS.length - 1, idx))];
      if (nextH !== clampedHours) {
        onChange(nextH, snappedMinutes);
      }
    }, 90);
  };

  const handleMinuteScroll = () => {
    if (minuteTimerRef.current !== null) {
      window.clearTimeout(minuteTimerRef.current);
    }
    minuteTimerRef.current = window.setTimeout(() => {
      const el = minuteListRef.current;
      if (!el) return;
      const idx = Math.round(el.scrollTop / ITEM_HEIGHT);
      const nextM = MINUTE_OPTIONS[Math.max(0, Math.min(MINUTE_OPTIONS.length - 1, idx))];
      if (nextM !== snappedMinutes) {
        onChange(clampedHours, nextM);
      }
    }, 90);
  };

  const selectHourDirect = (h: number) => {
    onChange(h, snappedMinutes);
    if (hourListRef.current) {
      hourListRef.current.scrollTo({ top: h * ITEM_HEIGHT, behavior: 'smooth' });
    }
  };

  const selectMinuteDirect = (m: number) => {
    onChange(clampedHours, m);
    const idx = MINUTE_OPTIONS.indexOf(m);
    if (minuteListRef.current && idx >= 0) {
      minuteListRef.current.scrollTo({ top: idx * ITEM_HEIGHT, behavior: 'smooth' });
    }
  };

  return (
    <div className="scroll-duration-picker" role="group" aria-label="時間と分のスクロール選択">
      <div className="duration-wheel-col">
        <div className="duration-wheel-label">時間</div>
        <div className="duration-wheel-frame">
          <div className="duration-center-highlight" aria-hidden="true" />
          <div
            ref={hourListRef}
            className="duration-wheel-list"
            onScroll={handleHourScroll}
          >
            <div className="duration-wheel-spacer" />
            {HOUR_OPTIONS.map((h) => (
              <button
                key={h}
                type="button"
                className={`duration-wheel-item ${h === clampedHours ? 'selected' : ''}`}
                onClick={() => selectHourDirect(h)}
              >
                {h}時間
              </button>
            ))}
            <div className="duration-wheel-spacer" />
          </div>
        </div>
      </div>

      <div className="duration-wheel-col">
        <div className="duration-wheel-label">分</div>
        <div className="duration-wheel-frame">
          <div className="duration-center-highlight" aria-hidden="true" />
          <div
            ref={minuteListRef}
            className="duration-wheel-list"
            onScroll={handleMinuteScroll}
          >
            <div className="duration-wheel-spacer" />
            {MINUTE_OPTIONS.map((m) => (
              <button
                key={m}
                type="button"
                className={`duration-wheel-item ${m === snappedMinutes ? 'selected' : ''}`}
                onClick={() => selectMinuteDirect(m)}
              >
                {m}分
              </button>
            ))}
            <div className="duration-wheel-spacer" />
          </div>
        </div>
      </div>
    </div>
  );
};