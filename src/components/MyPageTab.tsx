import React, { useMemo } from 'react';
import { AppSettings, StudyEntry } from '../types';

interface MyPageTabProps {
  entries: StudyEntry[];
  settings: AppSettings;
  onUpdateSettings: (next: AppSettings) => void;
  onResetAll: () => void;
}

export const MyPageTab: React.FC<MyPageTabProps> = ({
  entries,
  settings,
  onUpdateSettings,
  onResetAll,
}) => {
  const stats = useMemo(() => {
    const totalMinutes = entries.reduce((sum, e) => sum + e.minutes, 0);
    const uniqueDays = new Set(entries.map((e) => e.date)).size;

    const byTask: Record<string, number> = {};
    for (const entry of entries) {
      byTask[entry.taskName] = (byTask[entry.taskName] || 0) + entry.minutes;
    }
    const taskRanking = Object.entries(byTask)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);

    return {
      totalMinutes,
      uniqueDays,
      totalCount: entries.length,
      taskRanking,
    };
  }, [entries]);

  const formatHoursAndMinutes = (min: number) => {
    const h = Math.floor(min / 60);
    const m = min % 60;
    return `${h}時間 ${m}分`;
  };

  const handleExportJson = () => {
    const payload = JSON.stringify({ settings, entries }, null, 2);
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `tsumiage-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleReset = () => {
    if (window.confirm('これまでの記録と設定をすべて消去しますか？')) {
      onResetAll();
    }
  };

  return (
    <div className="mypage">
      <section className="mypage-card">
        <div className="profile-row">
          <div className="profile-icon">📓</div>
          <div className="profile-input-wrap">
            <label className="small-label" htmlFor="user-name-input">
              なまえ
            </label>
            <input
              id="user-name-input"
              type="text"
              className="text-input"
              value={settings.userName}
              onChange={(e) =>
                onUpdateSettings({ ...settings, userName: e.target.value })
              }
            />
          </div>
        </div>

        <div className="summary-grid">
          <div className="summary-box">
            <span className="summary-label">累計時間</span>
            <strong className="summary-value">
              {formatHoursAndMinutes(stats.totalMinutes)}
            </strong>
          </div>
          <div className="summary-box">
            <span className="summary-label">記録した日数</span>
            <strong className="summary-value">{stats.uniqueDays} 日</strong>
          </div>
          <div className="summary-box">
            <span className="summary-label">記録の数</span>
            <strong className="summary-value">{stats.totalCount} 件</strong>
          </div>
        </div>
      </section>

      {stats.taskRanking.length > 0 && (
        <section className="mypage-card">
          <h2 className="card-title">よくやったこと（上位5件）</h2>
          <ul className="ranking-list">
            {stats.taskRanking.map(([name, min]) => (
              <li key={name} className="ranking-item">
                <span>{name}</span>
                <strong>{formatHoursAndMinutes(min)}</strong>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="mypage-card">
        <h2 className="card-title">せってい</h2>

        <div className="setting-item">
          <span className="setting-label">1週間の始まり</span>
          <div className="segmented-control">
            <button
              type="button"
              className={settings.weekStart === 'sun' ? 'active' : ''}
              onClick={() => onUpdateSettings({ ...settings, weekStart: 'sun' })}
            >
              日曜始まり
            </button>
            <button
              type="button"
              className={settings.weekStart === 'mon' ? 'active' : ''}
              onClick={() => onUpdateSettings({ ...settings, weekStart: 'mon' })}
            >
              月曜始まり
            </button>
          </div>
        </div>

        <div className="setting-item">
          <span className="setting-label">記録の入力方法</span>
          <div className="segmented-control">
            <button
              type="button"
              className={settings.inputMode === 'manual' ? 'active' : ''}
              onClick={() => onUpdateSettings({ ...settings, inputMode: 'manual' })}
            >
              手入力
            </button>
            <button
              type="button"
              className={settings.inputMode === 'timer' ? 'active' : ''}
              onClick={() => onUpdateSettings({ ...settings, inputMode: 'timer' })}
            >
              タイマー
            </button>
          </div>
        </div>

        <div className="setting-item">
          <label className="setting-label" htmlFor="minutes-per-stamp">
            スタンプが1つ押される時間
          </label>
          <select
            id="minutes-per-stamp"
            className="select-input"
            value={settings.minutesPerStamp}
            onChange={(e) =>
              onUpdateSettings({
                ...settings,
                minutesPerStamp: Number(e.target.value),
              })
            }
          >
            <option value={30}>30分ごと（たまりやすい）</option>
            <option value={60}>1時間ごと（標準）</option>
            <option value={120}>2時間ごと</option>
            <option value={180}>3時間ごと</option>
          </select>
        </div>

        <div className="setting-item toggle-row">
          <span className="setting-label">スタンプに日付を表示する</span>
          <button
            type="button"
            className={`toggle-chip ${settings.showStampDates ? 'on' : ''}`}
            onClick={() =>
              onUpdateSettings({
                ...settings,
                showStampDates: !settings.showStampDates,
              })
            }
          >
            {settings.showStampDates ? '表示する' : '隠す'}
          </button>
        </div>
      </section>

      <section className="mypage-card">
        <h2 className="card-title">データ管理</h2>
        <div className="data-actions">
          <button type="button" className="secondary-btn" onClick={handleExportJson}>
            バックアップを保存（JSON）
          </button>
          <button type="button" className="danger-btn" onClick={handleReset}>
            すべてのデータをリセット
          </button>
        </div>
      </section>
    </div>
  );
};