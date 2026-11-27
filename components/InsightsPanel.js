'use client';

import { Sparkles, Truck, ShoppingBag, Store } from 'lucide-react';

export default function InsightsPanel({ prediction, aiResult, query }) {
  if (!prediction) return null;

  const ch = prediction.channelMix || { Counter: 34, Takeaway: 33, Delivery: 33 };

  return (
    <div className="space-y-4">
      {/* Clean Reasoning Card */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-5">
        <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-indigo-500" />
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              Why This Prediction
            </h2>
          </div>
          <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
            {aiResult?.mode === 'gemini' ? 'Gemini Live' : 'Deterministic Engine'}
          </span>
        </div>

        {aiResult?.reasoning ? (
          <p className="mt-3 text-xs leading-relaxed text-slate-700 dark:text-slate-200 sm:text-sm">
            {aiResult.reasoning}
          </p>
        ) : null}

        <ul className="mt-3 space-y-2 text-xs text-slate-600 dark:text-slate-400">
          {prediction.why.map((line, idx) => (
            <li key={idx} className="flex items-start gap-2">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-500" />
              <span>{line}</span>
            </li>
          ))}
        </ul>
      </div>

      {/* Minimal Order Channel Split */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-5">
        <h3 className="text-sm font-bold text-slate-900 dark:text-white">
          Order Channel Split ({query.slot})
        </h3>

        <div className="mt-3 flex h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
          <div style={{ width: `${ch.Counter}%` }} className="bg-sky-500" />
          <div style={{ width: `${ch.Takeaway}%` }} className="bg-amber-500" />
          <div style={{ width: `${ch.Delivery}%` }} className="bg-indigo-600" />
        </div>

        <div className="mt-3 grid grid-cols-3 gap-2 text-xs">
          <div className="flex items-center gap-1.5">
            <Store className="h-3.5 w-3.5 text-sky-500" />
            <span className="text-slate-500 dark:text-slate-400">Counter</span>
            <b className="tabular-nums">{ch.Counter}%</b>
          </div>
          <div className="flex items-center gap-1.5">
            <ShoppingBag className="h-3.5 w-3.5 text-amber-500" />
            <span className="text-slate-500 dark:text-slate-400">Takeaway</span>
            <b className="tabular-nums">{ch.Takeaway}%</b>
          </div>
          <div className="flex items-center gap-1.5">
            <Truck className="h-3.5 w-3.5 text-indigo-500" />
            <span className="text-slate-500 dark:text-slate-400">Delivery</span>
            <b className="tabular-nums">{ch.Delivery}%</b>
          </div>
        </div>
      </div>
    </div>
  );
}
