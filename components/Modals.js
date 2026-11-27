'use client';

import { useState } from 'react';
import Papa from 'papaparse';
import { X, Upload, Download, RotateCcw, CheckCircle2, BookOpen, KeyRound, Eye, EyeOff } from 'lucide-react';

function downloadCsv(name, rows) {
  const blob = new Blob([Papa.unparse(rows)], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

export function UploadModal({
  open,
  onClose,
  raw,
  datasetLabel,
  onApplyCustom,
  onResetBundled,
  onUseSynthetic,
  apiKey,
  onApiKeyChange,
  geminiModel,
  onModelChange,
}) {
  const [staged, setStaged] = useState({});
  const [counts, setCounts] = useState({});
  const [showKey, setShowKey] = useState(false);

  if (!open) return null;

  const handleFile = (key, file) => {
    if (!file) return;
    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: (res) => {
        setStaged((prev) => ({ ...prev, [key]: res.data }));
        setCounts((prev) => ({ ...prev, [key]: res.data.length }));
      },
    });
  };

  const ready = staged.orders && staged.prep && staged.calendar;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
      <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200">
              <Upload className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-base font-semibold">Data &amp; Settings</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Active dataset: <b>{datasetLabel}</b>
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 space-y-2.5">
          {[
            ['orders', 'orders.csv', 'date, time_period, menu_item, item_category, order_channel, quantity_ordered'],
            ['prep', 'menu_preparation.csv', 'date, time_period, menu_item, prep_time_mins, quantity_prepared, quantity_sold, unsold_quantity'],
            ['calendar', 'calendar.csv', 'date, day_of_week, is_weekend, is_holiday, festival_name, promotion, local_event'],
          ].map(([key, label, cols]) => (
            <label
              key={key}
              className="flex cursor-pointer items-center justify-between rounded-xl border border-dashed border-slate-300 bg-slate-50/70 px-4 py-2.5 transition hover:border-slate-400 dark:border-slate-700 dark:bg-slate-800/50"
            >
              <div className="pr-3">
                <div className="flex items-center gap-2 text-xs font-semibold">
                  <span>{label}</span>
                  {counts[key] ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-medium text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                      <CheckCircle2 className="h-3 w-3" /> {counts[key]} rows
                    </span>
                  ) : null}
                </div>
                <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">{cols}</p>
              </div>
              <input
                type="file"
                accept=".csv"
                onChange={(e) => handleFile(key, e.target.files?.[0])}
                className="max-w-[175px] text-xs text-slate-500 file:mr-2 file:rounded-lg file:border-0 file:bg-slate-900 file:px-2.5 file:py-1 file:text-xs file:font-medium file:text-white dark:file:bg-indigo-600"
              />
            </label>
          ))}
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => {
                onResetBundled();
                onClose();
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Hackathon CSVs
            </button>
            <button
              onClick={() => {
                onUseSynthetic();
                onClose();
              }}
              className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-800"
            >
              Synthetic Data
            </button>
          </div>
          <button
            disabled={!ready}
            onClick={() => {
              onApplyCustom(staged);
              onClose();
            }}
            className="rounded-lg bg-slate-900 px-4 py-1.5 text-xs font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40 dark:bg-indigo-600"
          >
            Load Uploaded CSVs
          </button>
        </div>

        {/* Optional Free Gemini API Key Section */}
        <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-800/50">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200">
            <KeyRound className="h-3.5 w-3.5 text-indigo-500" />
            Optional Free Gemini AI Key (Not Required)
          </div>
          <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
            The predictor runs 100% locally in your browser with zero keys. If you want live Gemini narrative wording, paste a free Google AI Studio key below (stored only in browser localStorage).
          </p>
          <div className="mt-2.5 flex flex-wrap gap-2">
            <div className="flex flex-1 items-center rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 dark:border-slate-700 dark:bg-slate-900">
              <input
                type={showKey ? 'text' : 'password'}
                value={apiKey}
                onChange={(e) => onApiKeyChange(e.target.value)}
                placeholder="Paste optional AIza... key"
                className="w-full bg-transparent text-xs outline-none"
              />
              <button
                type="button"
                onClick={() => setShowKey((s) => !s)}
                className="ml-1 text-slate-400 hover:text-slate-600"
                aria-label="Toggle API key visibility"
              >
                {showKey ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              </button>
            </div>
            <select
              value={geminiModel}
              onChange={(e) => onModelChange(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium dark:border-slate-700 dark:bg-slate-900"
            >
              <option value="gemini-3.5-flash-lite">gemini-3.5-flash-lite</option>
              <option value="gemini-3.1-flash-lite">gemini-3.1-flash-lite</option>
            </select>
          </div>
        </div>

        {raw?.orders?.length ? (
          <div className="mt-4 flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
            <span>Download CSVs:</span>
            <button onClick={() => downloadCsv('orders.csv', raw.orders)} className="inline-flex items-center gap-1 text-indigo-600 hover:underline dark:text-indigo-400">
              <Download className="h-3 w-3" /> orders.csv
            </button>
            <button onClick={() => downloadCsv('menu_preparation.csv', raw.prep)} className="inline-flex items-center gap-1 text-indigo-600 hover:underline dark:text-indigo-400">
              <Download className="h-3 w-3" /> menu_preparation.csv
            </button>
            <button onClick={() => downloadCsv('calendar.csv', raw.calendar)} className="inline-flex items-center gap-1 text-indigo-600 hover:underline dark:text-indigo-400">
              <Download className="h-3 w-3" /> calendar.csv
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
}

export function AssumptionsModal({ open, onClose, model, bt }) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
      <div className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-600 dark:bg-amber-950 dark:text-amber-400">
              <BookOpen className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-base font-semibold">Domain Assumptions &amp; Logic</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                100% browser-only · No backend, no paid keys, no logins
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            aria-label="Close assumptions modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 space-y-3 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
          <div className="rounded-xl bg-slate-50 p-3.5 dark:bg-slate-800/50">
            <h3 className="font-semibold text-slate-900 dark:text-white">
              1. Train / Test Split ({model?.cut ? `Train <= ${model.cut}` : 'Oct 1–31 / Nov 1–14'})
            </h3>
            <p className="mt-1">
              Baselines, item shares, wastage rates, and stockout frequencies are learned strictly from{' '}
              <b>Oct 1 – {bt?.cut || '2026-10-31'}</b> and tested across all <b>{bt?.testSlotsCount || 56}</b> periods in{' '}
              <b>Nov 1 – Nov 14</b>.
            </p>
          </div>

          <div className="rounded-xl bg-slate-50 p-3.5 dark:bg-slate-800/50">
            <h3 className="font-semibold text-slate-900 dark:text-white">
              2. Stockout-Censored Demand Proxy
            </h3>
            <p className="mt-1">
              In historical records, fulfilled <code className="rounded bg-slate-200 px-1 dark:bg-slate-700">quantity_ordered</code> equals{' '}
              <code className="rounded bg-slate-200 px-1 dark:bg-slate-700">quantity_sold</code> and never exceeds{' '}
              <code className="rounded bg-slate-200 px-1 dark:bg-slate-700">quantity_prepared</code>. When{' '}
              <code className="rounded bg-slate-200 px-1 dark:bg-slate-700">unsold_quantity = 0</code>, the item experienced stockout pressure.
              Backtesting evaluates avoidable waste on uncensored rows (<code className="rounded bg-slate-200 px-1 dark:bg-slate-700">unsold &gt; 0</code>)
              and stockouts mitigated on capped rows (<code className="rounded bg-slate-200 px-1 dark:bg-slate-700">unsold = 0</code>).
            </p>
          </div>

          <div className="rounded-xl bg-slate-50 p-3.5 dark:bg-slate-800/50">
            <h3 className="font-semibold text-slate-900 dark:text-white">
              3. Perishability &amp; Asymmetric Buffers
            </h3>
            <p className="mt-1">
              Prepared food does not carry forward between slots. Items with &gt;20% historical wastage (Chocolate Brownie, Veg Wrap, Cold Coffee)
              receive a tight <b>+2–6%</b> buffer, whereas high-demand / stockout-prone items (Chicken Biryani, Paneer Pizza) get a <b>+12%</b> buffer.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
