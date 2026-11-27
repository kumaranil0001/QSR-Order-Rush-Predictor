'use client';

import { AlertTriangle, CheckCircle2, Info } from 'lucide-react';

const LEVEL_STYLES = {
  High: 'bg-rose-100 text-rose-800 dark:bg-rose-950/70 dark:text-rose-300',
  Normal: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300',
  Low: 'bg-sky-100 text-sky-800 dark:bg-sky-950/70 dark:text-sky-300',
};

const ALERT_STYLES = {
  red: 'border-rose-200 bg-rose-50/90 text-rose-900 dark:border-rose-900/70 dark:bg-rose-950/40 dark:text-rose-200',
  amber: 'border-amber-200 bg-amber-50/90 text-amber-900 dark:border-amber-900/70 dark:bg-amber-950/40 dark:text-amber-200',
  green: 'border-emerald-200 bg-emerald-50/90 text-emerald-900 dark:border-emerald-900/70 dark:bg-emerald-950/40 dark:text-emerald-200',
};

export default function KpiStrip({ prediction, query }) {
  if (!prediction) return null;

  const {
    forecast,
    base,
    slotOverall,
    level,
    effectiveMultiplier,
    activeDrivers,
    channelMix,
    alerts,
    items,
    totalRecommendedPrep,
    totalUsualPrep,
  } = prediction;

  const primaryAlert = alerts[0];
  const secondaryNotes = alerts.slice(1).map((a) => a.msg);
  const deltaVsSlotAvg = Math.round(((forecast - slotOverall.m) / (slotOverall.m || 1)) * 100);
  const highDemandCount = items.filter((i) => i.highDemand).length;
  const prepDiff = totalRecommendedPrep - totalUsualPrep;

  return (
    <section className="space-y-4">
      {/* Single Clean Staff Alert Strip */}
      {primaryAlert ? (
        <div
          className={`flex items-start gap-3 rounded-2xl border px-4 py-3 ${
            ALERT_STYLES[primaryAlert.lvl] || ALERT_STYLES.amber
          }`}
        >
          <div className="mt-0.5 shrink-0">
            {primaryAlert.lvl === 'green' ? (
              <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            ) : primaryAlert.lvl === 'red' ? (
              <AlertTriangle className="h-4 w-4 text-rose-600 dark:text-rose-400" />
            ) : (
              <Info className="h-4 w-4 text-amber-600 dark:text-amber-400" />
            )}
          </div>
          <div className="text-xs leading-relaxed sm:text-sm">
            <span className="font-bold">{primaryAlert.title}: </span>
            <span>{primaryAlert.msg}</span>
            {secondaryNotes.length ? (
              <span className="mt-1 block text-xs opacity-80">
                {secondaryNotes.join(' · ')}
              </span>
            ) : null}
          </div>
        </div>
      ) : null}

      {/* 4 Minimal KPI Cards */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Predicted Demand ({query.slot})
          </div>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="tabular-nums text-3xl font-bold">{Math.round(forecast)}</span>
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              {deltaVsSlotAvg >= 0 ? `+${deltaVsSlotAvg}%` : `${deltaVsSlotAvg}%`} vs avg
            </span>
          </div>
          <div className="mt-1.5 text-[11px] text-slate-400">
            Baseline {Math.round(base.m)} · Range {Math.max(0, Math.round(forecast - base.s))}–{Math.round(forecast + base.s)}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Demand Classification
          </div>
          <div className="mt-2 flex items-center gap-2">
            <span className={`rounded-lg px-2.5 py-1 text-sm font-bold ${LEVEL_STYLES[level]}`}>
              {level} Demand
            </span>
            <span className="tabular-nums text-xs font-semibold text-slate-500 dark:text-slate-400">
              {effectiveMultiplier.toFixed(2)}x
            </span>
          </div>
          <div className="mt-2 text-[11px] text-slate-400">
            Slot average: {Math.round(slotOverall.m)} orders
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Active Drivers
          </div>
          <div className="mt-2 truncate text-sm font-semibold text-slate-900 dark:text-white">
            {activeDrivers.length
              ? activeDrivers.map((d) => d.name).join(' + ')
              : query.isWeekend
              ? 'Weekend Traffic'
              : 'Normal Weekday'}
          </div>
          <div className="mt-2 text-[11px] text-slate-400">
            Delivery {channelMix.Delivery}% · Counter {channelMix.Counter}%
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Total Prep Recommended
          </div>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="tabular-nums text-3xl font-bold">{totalRecommendedPrep}</span>
            <span
              className={`tabular-nums text-xs font-semibold ${
                prepDiff > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'
              }`}
            >
              {prepDiff >= 0 ? `+${prepDiff}` : prepDiff} vs usual
            </span>
          </div>
          <div className="mt-1.5 text-[11px] text-slate-400">
            {highDemandCount} high-demand menu items flagged
          </div>
        </div>
      </div>
    </section>
  );
}
