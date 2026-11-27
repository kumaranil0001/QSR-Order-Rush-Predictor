'use client';

import { Flame, SlidersHorizontal, BookOpen, Sun, Moon } from 'lucide-react';

export default function TopBar({
  activeTab,
  onTabChange,
  darkMode,
  onToggleDark,
  onOpenSettings,
  onOpenAssumptions,
}) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur dark:border-slate-800 dark:bg-slate-900/95">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900 text-white dark:bg-indigo-600">
            <Flame className="h-4 w-4" />
          </div>
          <div>
            <h1 className="text-sm font-bold tracking-tight sm:text-base">
              QSR Rush Predictor
            </h1>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Demand Forecast &amp; Kitchen Prep Planner
            </p>
          </div>
        </div>

        {/* Minimal 2-Tab Navigation */}
        <nav className="inline-flex rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
          {[
            ['forecast', 'Forecast & Prep'],
            ['backtest', 'Backtest & Wastage'],
          ].map(([id, label]) => (
            <button
              key={id}
              onClick={() => onTabChange(id)}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                activeTab === id
                  ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              {label}
            </button>
          ))}
        </nav>

        {/* Clean Action Buttons (No API Key / Dropdown Clutter) */}
        <div className="flex items-center gap-2">
          <button
            onClick={onOpenSettings}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            Data &amp; Settings
          </button>

          <button
            onClick={onOpenAssumptions}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <BookOpen className="h-3.5 w-3.5" />
            Assumptions
          </button>

          <button
            onClick={onToggleDark}
            aria-label="Toggle color theme"
            className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
          >
            {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </div>
      </div>
    </header>
  );
}
