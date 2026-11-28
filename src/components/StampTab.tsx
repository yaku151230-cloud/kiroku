import React, { useEffect, useMemo, useState } from 'react';
import { StudyEntry } from '../types';

interface StampTabProps {
  entries: StudyEntry[];
  minutesPerStamp: number;
  showStampDates: boolean;
}

type Rarity = 'normal' | 'uncommon' | 'ultra';

interface StampDesign {
  id: string;
  label: string;
  rarity: Rarity;
  color: string;
  bg: string;
}

interface EarnedStamp {
  index: number;
  dateLabel: string;
  design: StampDesign;
}

const STAMPS_PER_SHEET = 50;
const STAMP_STORAGE_KEY = 'renrakucho_earned_stamps_v2';

const NORMAL_STAMPS: StampDesign[] = [
  { id: 'hanamaru', label: 'はなまる', rarity: 'normal', color: '#d94e4e', bg: '#fff5f5' },
  { id: 'star', label: 'ほし', rarity: 'normal', color: '#d4941a', bg: '#fffbf0' },
  { id: 'smile', label: 'にこちゃん', rarity: 'normal', color: '#3f7d58', bg: '#f2faf5' },
  { id: 'pencil', label: 'えんぴつ', rarity: 'normal', color: '#4776b8', bg: '#f2f7fd' },
  { id: 'ok', label: 'OK!', rarity: 'normal', color: '#c85a32', bg: '#fff6f2' },
];

const UNCOMMON_STAMPS: StampDesign[] = [
  { id: 'double-star', label: 'きらり二重星', rarity: 'uncommon', color: '#9b59b6', bg: '#faf2fd' },
  { id: 'clover', label: 'よつば', rarity: 'uncommon', color: '#248a5a', bg: '#ecfaf2' },
  { id: 'ribbon-badge', label: 'がんばりバッジ', rarity: 'uncommon', color: '#d65a84', bg: '#fff0f5' },
];

const ULTRA_STAMPS: StampDesign[] = [
  { id: 'royal-crown', label: '伝説の王冠', rarity: 'ultra', color: '#c98200', bg: '#fff3c4' },
  { id: 'super-hanamaru', label: '金の特大はなまる', rarity: 'ultra', color: '#d6336c', bg: '#ffe8f0' },
];

function pickRandomStampDesign(): StampDesign {
  const roll = Math.random();
  if (roll < 0.01) {
    return ULTRA_STAMPS[Math.floor(Math.random() * ULTRA_STAMPS.length)];
  }
  if (roll < 0.01 + 1 / 30) {
    return UNCOMMON_STAMPS[Math.floor(Math.random() * UNCOMMON_STAMPS.length)];
  }
  return NORMAL_STAMPS[Math.floor(Math.random() * NORMAL_STAMPS.length)];
}

function formatShortDate(dateStr: string): string {
  const parts = dateStr.split('-');
  if (parts.length !== 3) return '';
  const m = Number(parts[1]);
  const d = Number(parts[2]);
  return `${m}/${d}`;
}

function loadSavedStamps(): EarnedStamp[] {
  try {
    const raw = localStorage.getItem(STAMP_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

const HandDrawnStampSvg: React.FC<{ design: StampDesign }> = ({ design }) => {
  const stroke = design.color;

  if (design.id === 'hanamaru') {
    return (
      <svg viewBox="0 0 64 64" className="stamp-svg">
        <path
          d="M32 10 C37 18, 46 15, 48 24 C56 27, 52 37, 46 42 C48 51, 38 54, 32 48 C26 54, 16 51, 18 42 C12 37, 8 27, 16 24 C18 15, 27 18, 32 10 Z"
          fill="none"
          stroke={stroke}
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
        <circle cx="32" cy="31" r="10" fill="none" stroke={stroke} strokeWidth="1.8" strokeDasharray="3 2" />
      </svg>
    );
  }

  if (design.id === 'star') {
    return (
      <svg viewBox="0 0 64 64" className="stamp-svg">
        <path
          d="M32 11 L38 24 L52 26 L41 36 L44 50 L32 43 L20 50 L23 36 L12 26 L26 24 Z"
          fill="none"
          stroke={stroke}
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (design.id === 'smile') {
    return (
      <svg viewBox="0 0 64 64" className="stamp-svg">
        <circle cx="32" cy="32" r="20" fill="none" stroke={stroke} strokeWidth="2.4" />
        <circle cx="25" cy="28" r="2.3" fill={stroke} />
        <circle cx="39" cy="28" r="2.3" fill={stroke} />
        <path
          d="M22 37 Q32 46 42 37"
          fill="none"
          stroke={stroke}
          strokeWidth="2.4"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  if (design.id === 'pencil') {
    return (
      <svg viewBox="0 0 64 64" className="stamp-svg">
        <path
          d="M18 46 L22 34 L43 13 L51 21 L30 42 Z"
          fill="none"
          stroke={stroke}
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
        <path d="M39 17 L47 25" stroke={stroke} strokeWidth="2" />
        <path d="M18 46 L15 49 L22 47" fill="none" stroke={stroke} strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }

  if (design.id === 'ok') {
    return (
      <svg viewBox="0 0 64 64" className="stamp-svg">
        <circle cx="32" cy="32" r="20" fill="none" stroke={stroke} strokeWidth="2.2" />
        <circle cx="32" cy="32" r="16" fill="none" stroke={stroke} strokeWidth="1.6" />
        <path
          d="M22 33 L29 40 L43 24"
          fill="none"
          stroke={stroke}
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (design.id === 'double-star') {
    return (
      <svg viewBox="0 0 64 64" className="stamp-svg">
        <circle cx="32" cy="32" r="23" fill="none" stroke={stroke} strokeWidth="2" strokeDasharray="4 2" />
        <path
          d="M32 12 L38 24 L51 26 L41 35 L44 48 L32 41 L20 48 L23 35 L13 26 L26 24 Z"
          fill={stroke}
          fillOpacity="0.16"
          stroke={stroke}
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (design.id === 'clover') {
    return (
      <svg viewBox="0 0 64 64" className="stamp-svg">
        <circle cx="25" cy="24" r="8" fill={stroke} fillOpacity="0.18" stroke={stroke} strokeWidth="2.2" />
        <circle cx="39" cy="24" r="8" fill={stroke} fillOpacity="0.18" stroke={stroke} strokeWidth="2.2" />
        <circle cx="25" cy="36" r="8" fill={stroke} fillOpacity="0.18" stroke={stroke} strokeWidth="2.2" />
        <circle cx="39" cy="36" r="8" fill={stroke} fillOpacity="0.18" stroke={stroke} strokeWidth="2.2" />
        <path d="M32 34 Q34 48 40 52" fill="none" stroke={stroke} strokeWidth="2.4" strokeLinecap="round" />
      </svg>
    );
  }

  if (design.id === 'ribbon-badge') {
    return (
      <svg viewBox="0 0 64 64" className="stamp-svg">
        <path d="M24 38 L19 53 L28 48 L32 54" fill="none" stroke={stroke} strokeWidth="2.2" strokeLinejoin="round" />
        <path d="M40 38 L45 53 L36 48 L32 54" fill="none" stroke={stroke} strokeWidth="2.2" strokeLinejoin="round" />
        <circle cx="32" cy="26" r="14" fill={stroke} fillOpacity="0.16" stroke={stroke} strokeWidth="2.5" />
        <circle cx="32" cy="26" r="9" fill="none" stroke={stroke} strokeWidth="1.6" />
      </svg>
    );
  }

  if (design.id === 'royal-crown') {
    return (
      <svg viewBox="0 0 64 64" className="stamp-svg">
        <circle cx="32" cy="32" r="25" fill="none" stroke="#e6a100" strokeWidth="2.2" />
        <circle cx="32" cy="32" r="22" fill="none" stroke="#d94e4e" strokeWidth="1.4" strokeDasharray="3 2" />
        <path
          d="M14 42 L17 22 L27 31 L32 17 L37 31 L47 22 L50 42 Z"
          fill="#ffd43b"
          stroke="#8a5300"
          strokeWidth="2.3"
          strokeLinejoin="round"
        />
        <line x1="16" y1="46" x2="48" y2="46" stroke="#8a5300" strokeWidth="2.5" strokeLinecap="round" />
        <circle cx="32" cy="35" r="2.5" fill="#e03131" />
        <path d="M11 14 L13 18 L17 20 L13 22 L11 26 L9 22 L5 20 L9 18 Z" fill="#ff922b" />
        <path d="M53 13 L55 17 L59 19 L55 21 L53 25 L51 21 L47 19 L51 17 Z" fill="#ff922b" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 64 64" className="stamp-svg">
      <circle cx="32" cy="32" r="25" fill="none" stroke="#e03131" strokeWidth="2.2" />
      <path
        d="M32 9 C38 18, 49 15, 51 25 C60 28, 56 39, 49 44 C51 54, 40 57, 32 50 C24 57, 13 54, 15 44 C8 39, 4 28, 13 25 C15 15, 26 18, 32 9 Z"
        fill="#ffd43b"
        fillOpacity="0.45"
        stroke="#c92a2a"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      <path
        d="M23 33 L29 39 L42 25"
        fill="none"
        stroke="#c92a2a"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
};

export const StampTab: React.FC<StampTabProps> = ({
  entries,
  minutesPerStamp,
  showStampDates,
}) => {
  const unitMinutes = Math.max(1, minutesPerStamp);
  const [earnedStamps, setEarnedStamps] = useState<EarnedStamp[]>(() => loadSavedStamps());
  const [sheetIndex, setSheetIndex] = useState<number>(0);
  const [selectedStamp, setSelectedStamp] = useState<EarnedStamp | null>(null);

  const totalMinutes = useMemo(
    () => entries.reduce((sum, item) => sum + item.minutes, 0),
    [entries]
  );

  const targetStampCount = Math.floor(totalMinutes / unitMinutes);
  const remainderMinutes = totalMinutes % unitMinutes;
  const minutesToNextStamp = unitMinutes - remainderMinutes;

  const stampDateTimeline = useMemo(() => {
    const sorted = [...entries].sort((a, b) => {
      if (a.date !== b.date) return a.date.localeCompare(b.date);
      return a.createdAt - b.createdAt;
    });

    const dates: string[] = [];
    let accumulated = 0;

    for (const entry of sorted) {
      accumulated += entry.minutes;
      const reachedCount = Math.floor(accumulated / unitMinutes);
      while (dates.length < reachedCount) {
        dates.push(formatShortDate(entry.date));
      }
    }

    return dates;
  }, [entries, unitMinutes]);

  useEffect(() => {
    setEarnedStamps((prev) => {
      let next = prev.slice(0, targetStampCount).map((item, idx) => ({
        ...item,
        dateLabel: stampDateTimeline[idx] || item.dateLabel,
      }));

      while (next.length < targetStampCount) {
        const idx = next.length;
        next.push({
          index: idx,
          dateLabel: stampDateTimeline[idx] || '',
          design: pickRandomStampDesign(),
        });
      }

      localStorage.setItem(STAMP_STORAGE_KEY, JSON.stringify(next));
      return next;
    });
  }, [targetStampCount, stampDateTimeline]);

  const totalSheets = Math.max(1, Math.ceil((earnedStamps.length + 1) / STAMPS_PER_SHEET));

  useEffect(() => {
    if (sheetIndex > totalSheets - 1) {
      setSheetIndex(Math.max(0, totalSheets - 1));
    }
  }, [sheetIndex, totalSheets]);

  const currentSheetStamps = useMemo(() => {
    const start = sheetIndex * STAMPS_PER_SHEET;
    return Array.from({ length: STAMPS_PER_SHEET }).map((_, slotIdx) => {
      const globalIdx = start + slotIdx;
      return {
        globalIdx,
        slotNumber: globalIdx + 1,
        stamp: earnedStamps[globalIdx] || null,
      };
    });
  }, [earnedStamps, sheetIndex]);

  const raritySummary = useMemo(() => {
    let uncommon = 0;
    let ultra = 0;
    for (const s of earnedStamps) {
      if (s.design.rarity === 'uncommon') uncommon++;
      if (s.design.rarity === 'ultra') ultra++;
    }
    return { uncommon, ultra };
  }, [earnedStamps]);

  const getRarityLabel = (rarity: Rarity) => {
    if (rarity === 'ultra') return '超レア（約100個に1つ）';
    if (rarity === 'uncommon') return 'ちょいレア（約30個に1つ）';
    return 'ふつう';
  };

  return (
    <div className="stamp-page">
      <section className="handdrawn-card stamp-summary-card">
        <div className="stamp-summary-top">
          <div>
            <h2 className="form-heading">がんばりスタンプ帳</h2>
            <p className="stamp-sub">{unitMinutes}分ごとに手書きスタンプが1つ押されます</p>
          </div>
          <div className="stamp-count-pill">
            <strong>{earnedStamps.length}</strong> 個獲得
          </div>
        </div>

        <div className="stamp-gauge-box">
          <div className="stamp-gauge-labels">
            <span>次のスタンプまで</span>
            <strong>あと {minutesToNextStamp} 分</strong>
          </div>
          <div className="stamp-gauge-track">
            <div
              className="stamp-gauge-fill"
              style={{ width: `${Math.round((remainderMinutes / unitMinutes) * 100)}%` }}
            />
          </div>
        </div>

        <div className="stamp-meta-row">
          <span>ちょいレア（1/30）：{raritySummary.uncommon} 個</span>
          <span>超レア（1/100）：{raritySummary.ultra} 個</span>
        </div>
      </section>

      <section className="handdrawn-card stamp-sheet-card">
        <div className="sheet-pager">
          <button
            type="button"
            className="month-nav-btn"
            disabled={sheetIndex <= 0}
            onClick={() => setSheetIndex((prev) => Math.max(0, prev - 1))}
          >
            ◀
          </button>
          <span className="sheet-page-label">
            第 {sheetIndex + 1} まいめ（{sheetIndex * STAMPS_PER_SHEET + 1}〜
            {(sheetIndex + 1) * STAMPS_PER_SHEET}）
          </span>
          <button
            type="button"
            className="month-nav-btn"
            disabled={sheetIndex >= totalSheets - 1}
            onClick={() => setSheetIndex((prev) => Math.min(totalSheets - 1, prev + 1))}
          >
            ▶
          </button>
        </div>

        <div className="stamp-50-grid" role="list" aria-label="50マススタンプ台紙">
          {currentSheetStamps.map(({ globalIdx, slotNumber, stamp }) => {
            if (!stamp) {
              return (
                <div key={globalIdx} className="stamp-slot empty" role="listitem">
                  <span className="slot-num">{slotNumber}</span>
                </div>
              );
            }

            const tilt = ((globalIdx * 7) % 9) - 4;
            const rarityClass =
              stamp.design.rarity === 'ultra'
                ? 'rarity-ultra'
                : stamp.design.rarity === 'uncommon'
                ? 'rarity-uncommon'
                : '';

            return (
              <button
                key={globalIdx}
                type="button"
                role="listitem"
                className={`stamp-slot stamped ${rarityClass}`}
                style={{
                  backgroundColor: stamp.design.bg,
                  borderColor: stamp.design.rarity === 'ultra' ? '#e6a100' : stamp.design.color,
                }}
                onClick={() => setSelectedStamp(stamp)}
                title={`${slotNumber}こ目：${stamp.design.label}（${stamp.dateLabel}）`}
              >
                {showStampDates && stamp.dateLabel && (
                  <span className="stamp-date-tag">{stamp.dateLabel}</span>
                )}
                {stamp.design.rarity === 'ultra' && <span className="ultra-star-badge">★</span>}
                <div
                  className="stamp-svg-wrap"
                  style={{ transform: `rotate(${tilt}deg)` }}
                >
                  <HandDrawnStampSvg design={stamp.design} />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {selectedStamp && (
        <section className="handdrawn-card stamp-detail-card">
          <div className="speech-header">
            <strong>
              {selectedStamp.index + 1}こ目：{selectedStamp.design.label}
            </strong>
            <button
              type="button"
              className="close-speech-btn"
              onClick={() => setSelectedStamp(null)}
            >
              とじる
            </button>
          </div>
          <p className="speech-text">
            {getRarityLabel(selectedStamp.design.rarity)} — {selectedStamp.dateLabel || '記録日'} に押されたよ！
          </p>
        </section>
      )}
    </div>
  );
};