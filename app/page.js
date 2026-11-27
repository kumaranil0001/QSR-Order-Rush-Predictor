'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';
import Papa from 'papaparse';
import { generate } from '../lib/data';
import { prepare, train, predict, backtest, DAYS, wd } from '../lib/engine';
import {
  DEFAULT_GEMINI_MODEL,
  buildOfflineNarrative,
  fetchGeminiInsights,
} from '../lib/ai';
import TopBar from '../components/TopBar';
import ForecastControls from '../components/ForecastControls';
import KpiStrip from '../components/KpiStrip';
import PrepTable from '../components/PrepTable';
import InsightsPanel from '../components/InsightsPanel';
import BacktestSection from '../components/BacktestSection';
import { UploadModal, AssumptionsModal } from '../components/Modals';

const DEFAULT_QUERY = {
  date: '2026-11-08',
  slot: 'Dinner',
  isWeekend: true,
  holiday: true,
  festival: true,
  festivalName: 'Diwali',
  promo: true,
  promotionName: 'Diwali Feast Offer',
  event: true,
  localEventName: 'City Lights Fair',
  unusual: false,
};

async function parsePublicCsv(path) {
  const res = await fetch(path);
  if (!res.ok) throw new Error(`Failed to fetch ${path}`);
  const text = await res.text();
  return Papa.parse(text, { header: true, skipEmptyLines: true }).data;
}

export default function Home() {
  const [raw, setRaw] = useState(() => generate());
  const [datasetLabel, setDatasetLabel] = useState('Synthetic 45-day data');
  const [activeTab, setActiveTab] = useState('forecast');
  const [darkMode, setDarkMode] = useState(false);

  const [apiKey, setApiKey] = useState('');
  const [geminiModel, setGeminiModel] = useState(DEFAULT_GEMINI_MODEL);
  const [aiOverride, setAiOverride] = useState(null);
  const [aiResult, setAiResult] = useState(null);
  const [aiLoading, setAiLoading] = useState(false);

  const [settingsOpen, setSettingsOpen] = useState(false);
  const [assumptionsOpen, setAssumptionsOpen] = useState(false);

  const [query, setQuery] = useState(DEFAULT_QUERY);

  const loadBundledCsvs = useCallback(async () => {
    try {
      const [orders, prep, calendar] = await Promise.all([
        parsePublicCsv('/data/orders.csv'),
        parsePublicCsv('/data/menu_preparation.csv'),
        parsePublicCsv('/data/calendar.csv'),
      ]);
      if (orders.length && prep.length && calendar.length) {
        setRaw({ orders, prep, calendar });
        setDatasetLabel('Hackathon CSVs (Oct 1 – Nov 14)');
      }
    } catch {
      // Keep synthetic fallback
    }
  }, []);

  useEffect(() => {
    loadBundledCsvs();
    try {
      const savedKey = localStorage.getItem('qsr_gemini_api_key');
      const savedModel = localStorage.getItem('qsr_gemini_model');
      const savedTheme = localStorage.getItem('qsr_theme');
      if (savedKey) setApiKey(savedKey);
      if (savedModel) setGeminiModel(savedModel);
      if (savedTheme === 'dark') setDarkMode(true);
    } catch {}
  }, [loadBundledCsvs]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    try {
      localStorage.setItem('qsr_theme', darkMode ? 'dark' : 'light');
    } catch {}
  }, [darkMode]);

  const handleApiKeyChange = (val) => {
    setApiKey(val);
    try {
      localStorage.setItem('qsr_gemini_api_key', val);
    } catch {}
  };

  const handleModelChange = (val) => {
    setGeminiModel(val);
    try {
      localStorage.setItem('qsr_gemini_model', val);
    } catch {}
  };

  const D = useMemo(() => prepare(raw), [raw]);
  const M = useMemo(() => train(D), [D]);
  const bt = useMemo(() => backtest(D), [D]);

  const syncDateToCalendar = useCallback(
    (dateStr, slotOverride) => {
      const cal = D.cal[dateStr];
      const w = dateStr ? wd(dateStr) : 0;
      setAiOverride(null);
      setQuery((prev) => ({
        date: dateStr,
        slot: slotOverride || (D.slots.includes(prev.slot) ? prev.slot : D.slots[0] || 'Dinner'),
        dayOfWeek: cal?.dayOfWeek || DAYS[w],
        isWeekend: cal ? cal.isWeekend : w === 0 || w === 6,
        holiday: cal ? cal.holiday : false,
        festival: cal ? cal.festival : false,
        festivalName: cal ? cal.festivalName : '',
        promo: cal ? cal.promo : false,
        promotionName: cal ? cal.promotionName : '',
        event: cal ? cal.event : false,
        localEventName: cal ? cal.localEventName : '',
        unusual: false,
      }));
    },
    [D]
  );

  const handleQueryChange = (nextQuery) => {
    setAiOverride(null);
    if (nextQuery.date !== query.date && D.cal[nextQuery.date]) {
      syncDateToCalendar(nextQuery.date, nextQuery.slot);
      return;
    }
    if (nextQuery.date !== query.date && nextQuery.date) {
      const w = wd(nextQuery.date);
      setQuery({ ...nextQuery, isWeekend: w === 0 || w === 6, dayOfWeek: DAYS[w] });
      return;
    }
    setQuery(nextQuery);
  };

  const prediction = useMemo(() => {
    if (!query.date || !D.slots.includes(query.slot)) return null;
    return predict(M, query, aiOverride);
  }, [M, query, aiOverride]);

  const effectiveAiResult = useMemo(() => {
    if (!prediction) return null;
    if (aiOverride && aiResult) return aiResult;
    return buildOfflineNarrative(query, predict(M, query, null));
  }, [prediction, aiOverride, aiResult, M, query]);

  const handleRunAi = async () => {
    if (!prediction) return;
    setAiLoading(true);
    const res = await fetchGeminiInsights({
      apiKey,
      model: geminiModel,
      query,
      prediction: predict(M, query, null),
    });
    setAiResult(res);
    setAiOverride(res.mode === 'gemini' ? res : null);
    setAiLoading(false);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <TopBar
        activeTab={activeTab}
        onTabChange={setActiveTab}
        darkMode={darkMode}
        onToggleDark={() => setDarkMode((d) => !d)}
        onOpenSettings={() => setSettingsOpen(true)}
        onOpenAssumptions={() => setAssumptionsOpen(true)}
      />

      <main className="mx-auto max-w-6xl space-y-5 px-4 py-6 sm:px-6">
        {activeTab === 'forecast' ? (
          <>
            <ForecastControls
              query={query}
              slots={D.slots}
              onChangeQuery={handleQueryChange}
              onSelectPreset={(p) => syncDateToCalendar(p.date, p.slot)}
              onRunAi={handleRunAi}
              aiLoading={aiLoading}
              hasApiKey={Boolean(apiKey.trim())}
            />

            <KpiStrip prediction={prediction} query={query} />

            <div className="grid gap-5 lg:grid-cols-12">
              <div className="lg:col-span-8">
                <PrepTable prediction={prediction} slot={query.slot} />
              </div>
              <div className="lg:col-span-4">
                <InsightsPanel
                  prediction={prediction}
                  aiResult={effectiveAiResult}
                  query={query}
                />
              </div>
            </div>
          </>
        ) : (
          <BacktestSection bt={bt} model={M} slots={D.slots} />
        )}
      </main>

      <UploadModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        raw={raw}
        datasetLabel={datasetLabel}
        onApplyCustom={(customRaw) => {
          setRaw(customRaw);
          setDatasetLabel('Custom Uploaded CSVs');
          setAiOverride(null);
        }}
        onResetBundled={() => {
          loadBundledCsvs();
          setAiOverride(null);
        }}
        onUseSynthetic={() => {
          setRaw(generate());
          setDatasetLabel('Synthetic 45-day data');
          setAiOverride(null);
        }}
        apiKey={apiKey}
        onApiKeyChange={handleApiKeyChange}
        geminiModel={geminiModel}
        onModelChange={handleModelChange}
      />

      <AssumptionsModal
        open={assumptionsOpen}
        onClose={() => setAssumptionsOpen(false)}
        model={M}
        bt={bt}
      />
    </div>
  );
}
