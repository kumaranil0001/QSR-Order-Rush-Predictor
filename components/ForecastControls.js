'use client';

import { Sparkles } from 'lucide-react';
import { DAYS, wd } from '../lib/engine';

const SCENARIO_PRESETS = [
  { id: 'quiet', label: 'Quiet Tue (Nov 3)', date: '2026-11-03', slot: 'Dinner' },
  { id: 'promo', label: 'Promo Wed (Nov 4)', date: '2026-11-04', slot: 'Lunch' },
  { id: 'diwali', label: 'Diwali Rush (Nov 8)', date: '2026-11-08', slot: 'Dinner' },
  { id: 'concert', label: 'Concert (Nov 13)', date: '2026-11-13', slot: 'Evening' },
];

export default function ForecastControls({
  query,
  slots,
  onChangeQuery,
  onSelectPreset,
  onRunAi,
  aiLoading,
  hasApiKey,
}) {
  const dayName = query.date ? DAYS[wd(query.date)] : '';

  const toggleFlag = (key, defaultName) => {
    const nextVal = !query[key];
    const nameKey =
      key === 'festival'
        ? 'festivalName'
        : key === 'promo'
        ? 'promotionName'
        : key === 'event'
        ? 'localEventName'
        : null;
    onChangeQuery({
      ...query,
      [key]: nextVal,
      ...(nameKey ? { [nameKey]: nextVal ? query[nameKey] || defaultName : '' } : {}),
    });
  };

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* Date & Slot Picker */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <input
              type="date"
              value={query.date}
              onChange={(e) => onChangeQuery({ ...query, date: e.target.value })}
              aria-label="Target Date"
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800 sm:text-sm"
            />
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {dayName}
            </span>
          </div>

          <div className="inline-flex rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
            {slots.map((slot) => (
              <button
                key={slot}
                onClick={() => onChangeQuery({ ...query, slot })}
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                  query.slot === slot
                    ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                {slot}
              </button>
            ))}
          </div>
        </div>

        {/* Minimal Preset Scenarios + Optional AI Enhance */}
        <div className="flex flex-wrap items-center gap-1.5">
          {SCENARIO_PRESETS.map((p) => {
            const active = query.date === p.date && query.slot === p.slot;
            return (
              <button
                key={p.id}
                onClick={() => onSelectPreset(p)}
                className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
                  active
                    ? 'bg-slate-900 text-white dark:bg-indigo-600'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                }`}
              >
                {p.label}
              </button>
            );
          })}

          {hasApiKey ? (
            <button
              onClick={onRunAi}
              disabled={aiLoading}
              className="ml-1 inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-indigo-500 disabled:opacity-50"
            >
              <Sparkles className={`h-3.5 w-3.5 ${aiLoading ? 'animate-spin' : ''}`} />
              {aiLoading ? 'Analyzing...' : 'AI Refine'}
            </button>
          ) : null}
        </div>
      </div>

      {/* Subtle Context Toggles */}
      <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-3 dark:border-slate-800">
        <span className="mr-1 text-[11px] font-medium text-slate-400">Context:</span>
        {[
          { key: 'isWeekend', label: 'Weekend', def: 'Weekend' },
          { key: 'holiday', label: 'Holiday', def: 'Holiday' },
          { key: 'festival', label: query.festivalName || 'Festival', def: 'Festival' },
          { key: 'promo', label: query.promotionName || 'Promotion', def: 'Promotion' },
          { key: 'event', label: query.localEventName || 'Local Event', def: 'Local Event' },
          { key: 'unusual', label: 'Unusual Spike', def: 'Unusual Spike' },
        ].map((t) => {
          const active = Boolean(query[t.key]);
          return (
            <button
              key={t.key}
              onClick={() => toggleFlag(t.key, t.def)}
              className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium transition ${
                active
                  ? 'bg-indigo-50 text-indigo-700 ring-1 ring-indigo-300 dark:bg-indigo-950/70 dark:text-indigo-300 dark:ring-indigo-700'
                  : 'text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800'
              }`}
            >
              {active ? '✓ ' : '+ '}
              {t.label}
            </button>
          );
        })}
      </div>
    </section>
  );
}
