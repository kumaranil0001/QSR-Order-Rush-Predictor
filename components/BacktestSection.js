'use client';

import { useState, useMemo } from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
  BarChart,
  Bar,
} from 'recharts';

export default function BacktestSection({ bt, model, slots }) {
  const [slotFilter, setSlotFilter] = useState('All');

  const chartSeries = useMemo(() => {
    if (!bt?.series) return [];
    if (slotFilter === 'All') {
      const byDate = {};
      bt.series.forEach((s) => {
        const d = (byDate[s.date] ??= {
          label: s.shortDate,
          date: s.date,
          actual: 0,
          prepared: 0,
          forecast: 0,
        });
        d.actual += s.actual;
        d.prepared += s.prepared;
        d.forecast += s.forecast;
      });
      return Object.values(byDate);
    }
    return bt.series.filter((s) => s.slot === slotFilter);
  }, [bt, slotFilter]);

  const leaderboardData = useMemo(
    () =>
      (model?.itemLeaderboard || []).map((i) => ({
        name: i.item.replace('Chocolate ', 'Choc. ').replace('Chicken ', 'Chkn. '),
        'Wastage %': Number((i.wastageRate * 100).toFixed(1)),
        'Stockout %': Number((i.stockoutRate * 100).toFixed(1)),
      })),
    [model]
  );

  if (!bt) return null;

  const impactBarData = [
    {
      name: 'Avoidable Waste (Units)',
      Kitchen: Math.round(bt.W.actualUncensored),
      Model: Math.round(bt.W.recommendedUncensored),
    },
    {
      name: 'Stockout Incidents',
      Kitchen: bt.S.stockoutRows,
      Model: Math.max(0, bt.S.stockoutRows - bt.S.stockoutsPrevented),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Backtest KPI Strip */}
      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Uncensored Forecast Accuracy
          </div>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="tabular-nums text-3xl font-bold text-indigo-600 dark:text-indigo-400">
              {bt.modelErr.accuracy.toFixed(1)}%
            </span>
            <span className="text-xs text-slate-500">
              vs {bt.naiveErr.accuracy.toFixed(1)}% naive baseline
            </span>
          </div>
          <div className="mt-1 text-[11px] text-slate-400">
            Tested across {bt.testSlotsCount} periods after {bt.cut}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Avoidable Over-Prep Waste
          </div>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="tabular-nums text-3xl font-bold text-emerald-600 dark:text-emerald-400">
              -{bt.W.savedPct}%
            </span>
            <span className="text-xs text-slate-500">
              ({bt.W.actualUncensored} → {bt.W.recommendedUncensored} units)
            </span>
          </div>
          <div className="mt-1 text-[11px] text-slate-400">
            Evaluated on {bt.W.uncensoredRows} non-stockout item-slots
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Stockout Incidents Mitigated
          </div>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="tabular-nums text-3xl font-bold text-amber-600 dark:text-amber-400">
              {bt.S.stockoutsPrevented}/{bt.S.stockoutRows}
            </span>
            <span className="text-xs font-semibold text-amber-600 dark:text-amber-400">
              ({bt.S.preventedPct}% caught)
            </span>
          </div>
          <div className="mt-1 text-[11px] text-slate-400">
            +{bt.S.extraPrepOnStockouts} protective units added on capped rush slots
          </div>
        </div>
      </div>

      {/* Main Predicted vs Actual Chart */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-white sm:text-base">
              Predicted vs. Actual Orders vs. Kitchen Prepared (&gt; {bt.cut})
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Flat kitchen prep capped fulfilled sales on rush days (Nov 8 Diwali, Nov 13 Concert)
            </p>
          </div>
          <div className="inline-flex rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
            {['All', ...slots].map((s) => (
              <button
                key={s}
                onClick={() => setSlotFilter(s)}
                className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                  slotFilter === s
                    ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400'
                }`}
              >
                {s === 'All' ? 'Daily' : s}
              </button>
            ))}
          </div>
        </div>

        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartSeries} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" opacity={0.4} />
              <XAxis dataKey="label" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #cbd5e1', fontSize: 12 }} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Line type="monotone" dataKey="forecast" name="Predicted Demand" stroke="#4f46e5" strokeWidth={2.5} dot={{ r: 2.5 }} />
              <Line type="monotone" dataKey="actual" name="Actual Sold" stroke="#e11d48" strokeWidth={2} dot={false} />
              <Line type="monotone" dataKey="prepared" name="Kitchen Prepared" stroke="#94a3b8" strokeWidth={2} strokeDasharray="5 4" dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Bottom 2 Charts: High-Wastage Leaderboard & Impact Comparison */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-5">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            High-Wastage &amp; Stockout Item Leaderboard
          </h3>
          <p className="mb-3 text-xs text-slate-500 dark:text-slate-400">
            Chocolate Brownie (27.6%), Veg Wrap (27.6%), and Cold Coffee (22.6%) lead historical wastage
          </p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={leaderboardData} layout="vertical" margin={{ top: 4, right: 14, left: 8, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" opacity={0.4} />
                <XAxis type="number" unit="%" tick={{ fontSize: 11 }} />
                <YAxis dataKey="name" type="category" width={92} tick={{ fontSize: 11 }} />
                <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #cbd5e1', fontSize: 12 }} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="Wastage %" fill="#f59e0b" radius={[0, 4, 4, 0]} />
                <Bar dataKey="Stockout %" fill="#e11d48" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-5">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            Actual Kitchen vs. Model Outcome
          </h3>
          <p className="mb-3 text-xs text-slate-500 dark:text-slate-400">
            Comparison across all {bt.testSlotsCount} test periods (Nov 1 – Nov 14)
          </p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={impactBarData} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" opacity={0.4} />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #cbd5e1', fontSize: 12 }} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="Kitchen" name="Actual Kitchen" fill="#94a3b8" radius={[6, 6, 0, 0]} />
                <Bar dataKey="Model" name="Rush Predictor" fill="#10b981" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
