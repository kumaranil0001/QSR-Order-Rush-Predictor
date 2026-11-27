import { DAYS, wd } from './engine.js';

export const DEFAULT_GEMINI_MODEL = 'gemini-3.5-flash-lite';

/**
 * Builds a compact (~1 KB) JSON payload summarizing baseline forecast,
 * calendar events, and item risks so raw CSVs are never sent to the LLM.
 */
export function buildGeminiPayload(query, prediction) {
  return {
    target_date: query.date,
    time_period: query.slot,
    calendar_context: {
      day_of_week: query.dayOfWeek || DAYS[wd(query.date)],
      is_weekend: Boolean(query.isWeekend ?? (wd(query.date) === 0 || wd(query.date) === 6)),
      is_holiday: Boolean(query.holiday),
      festival_name: query.festivalName || 'None',
      promotion: query.promotionName || 'None',
      local_event: query.localEventName || 'None',
    },
    slot_baseline_orders: Math.round(prediction.base.m),
    overall_slot_average: Math.round(prediction.slotOverall.m),
    deterministic_multiplier: prediction.detMultiplier,
    channel_mix_pct: prediction.channelMix,
    top_items: prediction.items.slice(0, 8).map((i) => ({
      item: i.item,
      baseline_demand: Math.round(i.plainForecast),
      det_recommended_prep: i.detPrep,
      hist_wastage_pct: Number((i.ur * 100).toFixed(1)),
      stockout_rate_pct: Number((i.stockoutRate * 100).toFixed(1)),
      prep_time_mins: i.prepTimeMins,
      delivery_share_pct: i.deliverySharePct,
    })),
  };
}

/**
 * Generates deterministic, contextual narrative reasoning when no API key
 * is provided or when offline/rate-limited.
 */
export function buildOfflineNarrative(query, prediction) {
  const drivers = prediction.activeDrivers.map((d) => d.name);
  const topShortage = prediction.items
    .filter((i) => i.shortageRisk === 'High')
    .sort((a, b) => b.prepTimeMins - a.prepTimeMins)
    .slice(0, 3);
  const topWaste = prediction.items
    .filter((i) => i.isHighWastage)
    .slice(0, 3);

  const driverPhrase = drivers.length
    ? `Active triggers (${drivers.join(' + ')}) shift demand ${prediction.detMultiplier.toFixed(
        2
      )}x above the ${DAYS[wd(query.date)]} baseline.`
    : `No holidays, promos, or nearby events are scheduled; demand follows the ${
        DAYS[wd(query.date)]
      } ${query.slot} baseline.`;

  const shortagePhrase = topShortage.length
    ? `Prioritize early prep for ${topShortage
        .map((i) => `${i.item} (${i.prepTimeMins}m prep, ${Math.round(i.stockoutRate * 100)}% past stockouts)`)
        .join(', ')}.`
    : `No severe item stockout bottlenecks are projected for this slot.`;

  const wastePhrase = topWaste.length
    ? `Keep tight batch caps on high-wastage items (${topWaste
        .map((i) => `${i.item} ${Math.round(i.ur * 100)}% waste`)
        .join(', ')}).`
    : '';

  return {
    mode: 'offline',
    demand_level: prediction.level,
    event_multiplier: prediction.detMultiplier,
    alert_triggered: prediction.level === 'High' || topShortage.length > 0,
    staff_alert_message:
      prediction.level === 'High'
        ? `RUSH ALERT (${query.slot}): Expect ~${Math.round(
            prediction.forecast
          )} orders. Start long-prep items 25 mins ahead and stage Delivery (${
            prediction.channelMix.Delivery
          }% share).`
        : topWaste.length && prediction.level === 'Low'
        ? `QUIET SLOT: Trim batch sizes on ${topWaste.map((i) => i.item).join(', ')} to cut waste.`
        : `Normal flow expected (~${Math.round(prediction.forecast)} orders).`,
    reasoning: `${driverPhrase} ${shortagePhrase} ${wastePhrase}`.trim(),
    item_recommendations: [],
  };
}

/**
 * Calls Google Gemini REST API in strict JSON mode directly from the browser.
 * Automatically falls back to offline deterministic narration on error/timeout.
 */
export async function fetchGeminiInsights({
  apiKey,
  model = DEFAULT_GEMINI_MODEL,
  query,
  prediction,
}) {
  const payload = buildGeminiPayload(query, prediction);
  const trimmedKey = String(apiKey || '').trim();

  if (!trimmedKey) {
    return {
      ...buildOfflineNarrative(query, prediction),
      payload,
      statusNote: 'No API key — Offline Heuristic Mode',
    };
  }

  const prompt = `You are an AI Kitchen Operations Advisor for a Quick Service Restaurant (QSR).
Analyze the following aggregated baseline forecast and calendar context for an upcoming service slot.
Note: Historical special days frequently experienced stockouts (unsold=0), capping observed orders.

INPUT JSON:
${JSON.stringify(payload, null, 2)}

TASKS:
1. Classify demand level ("Low", "Normal", or "High").
2. Determine an appropriate event demand multiplier (0.75 to 1.65) considering holiday/festival/promo/local_event synergy.
3. Generate an actionable Staff Alert if a rush, delivery spike, or slow-prep item shortage is expected.
4. Provide 2-3 concise operational reasoning sentences referencing the slot, calendar triggers, prep times, and wastage/stockout risks.
5. Return adjusted prep quantities, shortage/wastage risk levels, and short kitchen tips per item.

Respond ONLY in valid JSON matching this schema:
{
  "demand_level": "Low | Normal | High",
  "event_multiplier": 1.35,
  "alert_triggered": true,
  "staff_alert_message": "string",
  "reasoning": "string",
  "item_recommendations": [
    {
      "item": "string",
      "recommended_prep": 55,
      "shortage_risk": "Low | Medium | High",
      "wastage_risk": "Low | Medium | High",
      "note": "short kitchen tip"
    }
  ]
}`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 14000);

  try {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      model
    )}:generateContent?key=${encodeURIComponent(trimmedKey)}`;

    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          responseMimeType: 'application/json',
          temperature: 0.2,
        },
      }),
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      throw new Error(`HTTP ${res.status} ${errText.slice(0, 120)}`);
    }

    const data = await res.json();
    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    const cleaned = rawText
      .replace(/^```json\s*/i, '')
      .replace(/^```\s*/i, '')
      .replace(/```$/i, '')
      .trim();
    const parsed = JSON.parse(cleaned);

    return {
      mode: 'gemini',
      model,
      payload,
      statusNote: `Gemini Live (${model})`,
      demand_level: parsed.demand_level || prediction.level,
      event_multiplier: Number(parsed.event_multiplier) || prediction.detMultiplier,
      alert_triggered: Boolean(parsed.alert_triggered),
      staff_alert_message: parsed.staff_alert_message || '',
      reasoning: parsed.reasoning || '',
      item_recommendations: Array.isArray(parsed.item_recommendations)
        ? parsed.item_recommendations
        : [],
    };
  } catch (err) {
    return {
      ...buildOfflineNarrative(query, prediction),
      payload,
      statusNote: `Fallback Heuristic (${err?.name === 'AbortError' ? 'Timeout' : 'API Error'})`,
      error: err?.message || 'Gemini request failed',
    };
  } finally {
    clearTimeout(timer);
  }
}
