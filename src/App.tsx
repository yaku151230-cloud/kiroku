import React, { useEffect, useState } from 'react';
import { MyPageTab } from './components/MyPageTab';
import { NotebookTab } from './components/NotebookTab';
import { StampTab } from './components/StampTab';
import {
  clearAllData,
  DEFAULT_SETTINGS,
  loadCategoryColors,
  loadEntries,
  loadSettings,
  saveCategoryColors,
  saveEntries,
  saveSettings,
} from './storage';
import { AppSettings, StudyEntry, TabType } from './types';

export default function App() {
  const [activeTab, setActiveTab] = useState<TabType>('notebook');
  const [entries, setEntries] = useState<StudyEntry[]>(() => loadEntries());
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [categoryColors, setCategoryColors] = useState<Record<string, string>>(() =>
    loadCategoryColors()
  );

  useEffect(() => {
    saveEntries(entries);
  }, [entries]);

  useEffect(() => {
    saveSettings(settings);
  }, [settings]);

  useEffect(() => {
    saveCategoryColors(categoryColors);
  }, [categoryColors]);

  const handleSetCategoryColor = (taskName: string, hex: string) => {
    const trimmed = taskName.trim();
    if (!trimmed) return;
    setCategoryColors((prev) => ({
      ...prev,
      [trimmed]: hex,
    }));
  };

  const handleAddEntry = (
    newEntry: Omit<StudyEntry, 'id' | 'createdAt'>,
    selectedColor: string
  ) => {
    const trimmed = newEntry.taskName.trim();
    const created: StudyEntry = {
      ...newEntry,
      taskName: trimmed,
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      createdAt: Date.now(),
    };
    setEntries((prev) => [...prev, created]);
    handleSetCategoryColor(trimmed, selectedColor);
  };

  const handleUpdateEntry = (
    id: string,
    updated: Omit<StudyEntry, 'id' | 'createdAt'>,
    selectedColor: string
  ) => {
    const trimmed = updated.taskName.trim();
    setEntries((prev) =>
      prev.map((item) =>
        item.id === id
          ? {
              ...item,
              ...updated,
              taskName: trimmed,
            }
          : item
      )
    );
    handleSetCategoryColor(trimmed, selectedColor);
  };

  const handleDeleteEntry = (id: string) => {
    setEntries((prev) => prev.filter((item) => item.id !== id));
  };

  const handleResetAll = () => {
    clearAllData();
    localStorage.removeItem('renrakucho_earned_stamps_v2');
    setEntries([]);
    setCategoryColors({});
    setSettings(DEFAULT_SETTINGS);
  };

  return (
    <div className="app-shell">
      <header className="app-header">
        <h1 className="app-title">つみあげ手帳</h1>
        <span className="app-owner">{settings.userName} のノート</span>
      </header>

      <main className="app-main">
        {activeTab === 'notebook' && (
          <NotebookTab
            entries={entries}
            inputMode={settings.inputMode}
            weekStart={settings.weekStart}
            categoryColors={categoryColors}
            onAddEntry={handleAddEntry}
            onUpdateEntry={handleUpdateEntry}
            onDeleteEntry={handleDeleteEntry}
            onChangeCategoryColor={handleSetCategoryColor}
          />
        )}
        {activeTab === 'stamp' && (
          <StampTab
            entries={entries}
            minutesPerStamp={settings.minutesPerStamp}
            showStampDates={settings.showStampDates}
          />
        )}
        {activeTab === 'mypage' && (
          <MyPageTab
            entries={entries}
            settings={settings}
            onUpdateSettings={setSettings}
            onResetAll={handleResetAll}
          />
        )}
      </main>

      <nav className="bottom-nav" aria-label="メインナビゲーション">
        <button
          type="button"
          className={`nav-item ${activeTab === 'notebook' ? 'active' : ''}`}
          onClick={() => setActiveTab('notebook')}
        >
          <span className="nav-icon">📅</span>
          <span className="nav-label">きろく</span>
        </button>
        <button
          type="button"
          className={`nav-item ${activeTab === 'stamp' ? 'active' : ''}`}
          onClick={() => setActiveTab('stamp')}
        >
          <span className="nav-icon">💮</span>
          <span className="nav-label">スタンプ</span>
        </button>
        <button
          type="button"
          className={`nav-item ${activeTab === 'mypage' ? 'active' : ''}`}
          onClick={() => setActiveTab('mypage')}
        >
          <span className="nav-icon">👤</span>
          <span className="nav-label">マイページ</span>
        </button>
      </nav>
    </div>
  );
}