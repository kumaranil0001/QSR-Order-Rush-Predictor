'use client';

import { useState, useMemo } from 'react';
import { ArrowUpDown, Flame } from 'lucide-react';

const RISK_TEXT = {
  High: 'bg-rose-100 text-rose-700 dark:bg-rose-950/70 dark:text-rose-300',
  Medium: 'bg-amber-100 text-amber-700 dark:bg-amber-950/70 dark:text-amber-300',
  Low: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400',
};

export default function PrepTable({ prediction, slot }) {
  const [filterMode, setFilterMode] = useState('All');
  const [sortBy, setSortBy] = useState('f');
  const [sortDir, setSortDir] = useState('desc');

  const items = prediction?.items || [];

  const filtered = useMemo(() => {
    return items
      .filter((i) => {
        if (filterMode === 'HighDemand') return i.highDemand;
        if (filterMode === 'Shortage') return i.shortageRisk === 'High';
        if (filterMode === 'Wastage') return i.wastageRisk === 'High' || i.isHighWastage;
        return true;
      })
      .sort((a, b) => {
        const av = a[sortBy] ?? 0;
        const bv = b[sortBy] ?? 0;
        if (typeof av === 'string') {
          return sortDir === 'asc' ? av.localeCompare(bv) : bv.localeCompare(av);
        }
        return sortDir === 'asc' ? av - bv : bv - av;
      });
  }, [items, filterMode, sortBy, sortDir]);

  const toggleSort = (col) => {
    if (sortBy === col) setSortDir((d) => (d === 'desc' ? 'asc' : 'desc'));
    else {
      setSortBy(col);
      setSortDir('desc');
    }
  };

  if (!prediction) return null;

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3.5 dark:border-slate-800">
        <div>
          <h2 className="text-sm font-bold text-slate-900 dark:text-white sm:text-base">
            Menu Prep Plan ({slot})
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Forecasted item demand, prep quantities, and shortage/wastage risk
          </p>
        </div>

        <div className="inline-flex flex-wrap rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
          {[
            ['All', 'All Items'],
            ['HighDemand', 'High Demand'],
            ['Shortage', 'Shortage Risk'],
            ['Wastage', 'High Wastage'],
          ].map(([id, label]) => (
            <button
              key={id}
              onClick={() => setFilterMode(id)}
              className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                filterMode === id
                  ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-3 overflow-x-auto">
        <table className="w-full min-w-[640px] border-collapse text-left text-xs sm:text-sm">
          <thead>
            <tr className="border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:border-slate-800">
              <th className="py-2.5 pr-3">
                <button onClick={() => toggleSort('item')} className="inline-flex items-center gap-1 hover:text-slate-700 dark:hover:text-slate-200">
                  Item <ArrowUpDown className="h-3 w-3" />
                </button>
              </th>
              <th className="px-2 py-2.5 text-right">Prep Time</th>
              <th className="px-2 py-2.5 text-right">
                <button onClick={() => toggleSort('f')} className="inline-flex items-center gap-1 hover:text-slate-700 dark:hover:text-slate-200">
                  Forecast <ArrowUpDown className="h-3 w-3" />
                </button>
              </th>
              <th className="px-2 py-2.5 text-right">
                <button onClick={() => toggleSort('prep')} className="inline-flex items-center gap-1 hover:text-slate-700 dark:hover:text-slate-200">
                  Prepare <ArrowUpDown className="h-3 w-3" />
                </button>
              </th>
              <th className="px-2 py-2.5 text-right">Usual</th>
              <th className="px-2 py-2.5 text-center">Shortage</th>
              <th className="px-2 py-2.5 text-center">Wastage</th>
              <th className="py-2.5 pl-3">Action Note</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
            {filtered.map((item) => {
              const delta = item.prep - Math.round(item.usual);
              return (
                <tr key={item.item} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                  <td className="py-2.5 pr-3">
                    <div className="flex items-center gap-1.5 font-semibold text-slate-900 dark:text-white">
                      <span>{item.item}</span>
                      {item.highDemand ? (
                        <span className="inline-flex items-center gap-0.5 rounded bg-orange-100 px-1.5 py-0.5 text-[10px] font-semibold text-orange-700 dark:bg-orange-950/70 dark:text-orange-300">
                          <Flame className="h-2.5 w-2.5" /> High
                        </span>
                      ) : null}
                    </div>
                    <div className="text-[11px] text-slate-400">
                      {item.cat} · {Math.round(item.ur * 100)}% hist waste
                    </div>
                  </td>
                  <td className="px-2 py-2.5 text-right tabular-nums text-xs text-slate-500 dark:text-slate-400">
                    {item.prepTimeMins}m
                  </td>
                  <td className="px-2 py-2.5 text-right tabular-nums text-slate-700 dark:text-slate-200">
                    {Math.round(item.f)}
                  </td>
                  <td className="px-2 py-2.5 text-right tabular-nums">
                    <span className="rounded-lg bg-slate-900 px-2.5 py-0.5 text-xs font-bold text-white dark:bg-indigo-600 sm:text-sm">
                      {item.prep}
                    </span>
                  </td>
                  <td className="px-2 py-2.5 text-right tabular-nums text-xs text-slate-500 dark:text-slate-400">
                    {Math.round(item.usual)}{' '}
                    <span
                      className={
                        delta > 2
                          ? 'text-rose-600 dark:text-rose-400'
                          : delta < -2
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : ''
                      }
                    >
                      ({delta >= 0 ? `+${delta}` : delta})
                    </span>
                  </td>
                  <td className="px-2 py-2.5 text-center">
                    <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${RISK_TEXT[item.shortageRisk]}`}>
                      {item.shortageRisk}
                    </span>
                  </td>
                  <td className="px-2 py-2.5 text-center">
                    <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${RISK_TEXT[item.wastageRisk]}`}>
                      {item.wastageRisk}
                    </span>
                  </td>
                  <td className="py-2.5 pl-3 text-xs text-slate-600 dark:text-slate-300">
                    {item.kitchenTip}
                  </td>
                </tr>
              );
            })}
            {!filtered.length ? (
              <tr>
                <td colSpan={8} className="py-6 text-center text-xs text-slate-400">
                  No items match this filter.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </div>
  );
}
