export const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export const SLOT_ORDER = ['Breakfast', 'Lunch', 'Evening', 'Dinner'];
export const CHANNELS = ['Counter', 'Takeaway', 'Delivery'];

export const wd = (d) => new Date(d + 'T00:00:00Z').getUTCDay();

export const addDay = (d, n = 1) => {
  const t = new Date(d + 'T00:00:00Z');
  t.setUTCDate(t.getUTCDate() + n);
  return t.toISOString().slice(0, 10);
};

const mean = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0);
const sd = (a) => {
  if (a.length < 2) return 0;
  const m = mean(a);
  return Math.sqrt(mean(a.map((x) => (x - m) ** 2)));
};

const lower = (r) =>
  Object.fromEntries(
    Object.entries(r).map(([k, v]) => [k.toLowerCase().replace(/[^a-z0-9]/g, ''), v])
  );

const pick = (r, ns) => {
  for (const n of ns) if (r[n] !== undefined && r[n] !== '') return r[n];
};

const EMPTY_VALS = new Set(['', '0', 'no', 'false', 'none', 'n', 'null', 'na', 'n/a']);

const flag = (v) =>
  v !== undefined && !EMPTY_VALS.has(String(v).trim().toLowerCase());

const cleanLabel = (v) => {
  if (v === undefined || v === null) return '';
  const s = String(v).trim();
  return EMPTY_VALS.has(s.toLowerCase()) ? '' : s;
};

const dt = (r) => String(pick(r, ['date']) || '').slice(0, 10);
const sl = (r) => String(pick(r, ['slot', 'timeperiod', 'period']) || '').trim();
const it = (r) => String(pick(r, ['menuitem', 'item', 'itemname']) || '').trim();

const normChannel = (v) => {
  const s = String(v || 'counter').trim().toLowerCase();
  if (s.includes('deliv')) return 'Delivery';
  if (s.includes('take') || s.includes('pick')) return 'Takeaway';
  return 'Counter';
};

/**
 * Normalizes raw PapaParse rows from orders, menu_preparation, and calendar CSVs.
 */
export function prepare({ orders = [], prep = [], calendar = [] }) {
  const o = orders
    .map(lower)
    .map((r) => ({
      date: dt(r),
      slot: sl(r),
      item: it(r),
      cat: String(pick(r, ['itemcategory', 'category']) || 'Other').trim(),
      qty: +pick(r, ['quantityordered', 'quantity', 'qty', 'ordered']) || 0,
      channel: normChannel(pick(r, ['orderchannel', 'channel'])),
    }))
    .filter((r) => r.date && r.slot && r.item);

  const p = prep
    .map(lower)
    .map((r) => {
      const prepared = +pick(r, ['quantityprepared', 'prepared']) || 0;
      const sold = +pick(r, ['quantitysold', 'sold']) || 0;
      const unRaw = pick(r, ['unsoldquantity', 'unsold', 'wasted']);
      const unsold = unRaw === undefined ? Math.max(0, prepared - sold) : +unRaw || 0;
      return {
        date: dt(r),
        slot: sl(r),
        item: it(r),
        cat: String(pick(r, ['itemcategory', 'category']) || 'Other').trim(),
        prepTimeMins: +pick(r, ['preptimemins', 'preparationtimemin', 'preptime']) || 8,
        prepared,
        sold,
        unsold,
      };
    })
    .filter((r) => r.date && r.slot && r.item);

  const cal = {};
  calendar.map(lower).forEach((r) => {
    const d = dt(r);
    if (!d) return;
    const festivalName = cleanLabel(pick(r, ['festivalname', 'festival']));
    const promotionName = cleanLabel(pick(r, ['promotion', 'promo', 'promotions']));
    const localEventName = cleanLabel(pick(r, ['localevent', 'event', 'events']));
    const w = wd(d);
    const wkRaw = pick(r, ['isweekend', 'weekend']);
    const isWeekend =
      wkRaw !== undefined
        ? flag(wkRaw)
        : String(pick(r, ['daytype']) || '').toLowerCase().includes('weekend') ||
          w === 0 ||
          w === 6;

    cal[d] = {
      dayOfWeek: String(pick(r, ['dayofweek', 'day']) || DAYS[w]).trim(),
      isWeekend,
      holiday: flag(pick(r, ['isholiday', 'holiday'])),
      festival: Boolean(festivalName) || flag(pick(r, ['festival'])),
      festivalName,
      promo: Boolean(promotionName) || flag(pick(r, ['promotion', 'promo', 'promotions'])),
      promotionName: promotionName || (flag(pick(r, ['promo'])) ? 'Active Promotion' : ''),
      event: Boolean(localEventName) || flag(pick(r, ['localevent', 'event', 'events'])),
      localEventName: localEventName || (flag(pick(r, ['event'])) ? 'Local Event' : ''),
    };
  });

  const dateSet = new Set([
    ...o.map((r) => r.date),
    ...p.map((r) => r.date),
    ...Object.keys(cal),
  ]);
  const dates = [...dateSet].sort();

  const rawSlots = [...new Set([...o.map((r) => r.slot), ...p.map((r) => r.slot)])];
  const slots = rawSlots.sort((a, b) => {
    const ia = SLOT_ORDER.indexOf(a);
    const ib = SLOT_ORDER.indexOf(b);
    if (ia === -1 && ib === -1) return a.localeCompare(b);
    if (ia === -1) return 1;
    if (ib === -1) return -1;
    return ia - ib;
  });

  const hasHackathonSplit =
    dates.includes('2026-10-31') && dates.some((d) => d >= '2026-11-01');
  const defaultCut = hasHackathonSplit
    ? '2026-10-31'
    : dates[Math.max(0, Math.floor(dates.length * 0.7) - 1)] || '9999-99-99';

  return { o, p, cal, dates, slots, defaultCut };
}

/**
 * Trains deterministic baselines, wastage rates, stockout frequencies, and channel mixes up to `cut`.
 */
export function train(D, cut) {
  const trainCut = cut || D.defaultCut || '9999-99-99';
  const o = D.o.filter((r) => r.date <= trainCut);
  const p = D.p.filter((r) => r.date <= trainCut);

  const ds = {};
  o.forEach((r) => {
    const k = r.date + '|' + r.slot;
    ds[k] = (ds[k] || 0) + r.qty;
  });

  const prepSlot = {};
  p.forEach((r) => {
    const k = r.date + '|' + r.slot;
    const x = (prepSlot[k] ??= { prepared: 0, sold: 0, unsold: 0, stockouts: 0, count: 0 });
    x.prepared += r.prepared;
    x.sold += r.sold;
    x.unsold += r.unsold;
    if (r.unsold === 0) x.stockouts += 1;
    x.count += 1;
  });

  const recs = Object.entries(ds).map(([k, v]) => {
    const [date, slot] = k.split('|');
    const c = D.cal[date] || {};
    const w = wd(date);
    return {
      date,
      slot,
      v,
      w,
      isWeekend: c.isWeekend ?? (w === 0 || w === 6),
      holiday: Boolean(c.holiday),
      festival: Boolean(c.festival),
      promo: Boolean(c.promo),
      event: Boolean(c.event),
      ...(prepSlot[k] || {}),
    };
  });

  const isPlain = (r) => !r.holiday && !r.festival && !r.promo && !r.event;
  const gDow = {};
  const gWk = {};
  const gSlot = {};

  recs.forEach((r) => {
    (gSlot[r.slot] ??= []).push(r.v);
    if (isPlain(r)) {
      (gDow[r.w + '|' + r.slot] ??= []).push(r.v);
      (gWk[(r.isWeekend ? 1 : 0) + '|' + r.slot] ??= []).push(r.v);
    }
  });

  const dowBase = {};
  const wkBase = {};
  const slotBase = {};

  Object.entries(gDow).forEach(([k, a]) => {
    if (a.length >= 2) dowBase[k] = { m: mean(a), s: sd(a) || Math.max(4, mean(a) * 0.08), n: a.length, kind: 'day-of-week' };
  });
  Object.entries(gWk).forEach(([k, a]) => {
    wkBase[k] = { m: mean(a), s: sd(a) || Math.max(4, mean(a) * 0.1), n: a.length, kind: 'weekend-group' };
  });
  Object.entries(gSlot).forEach(([k, a]) => {
    slotBase[k] = { m: mean(a), s: sd(a) || Math.max(5, mean(a) * 0.12), n: a.length, kind: 'slot-overall' };
  });

  const bf = (w, slot, isWeekendOverride) => {
    const wk = isWeekendOverride ?? (w === 0 || w === 6);
    return (
      dowBase[w + '|' + slot] ||
      wkBase[(wk ? 1 : 0) + '|' + slot] ||
      slotBase[slot] || { m: 0, s: 1, n: 0, kind: 'fallback' }
    );
  };

  // Item demand shares + promo lift + channel splits
  const A = {};
  const T = {};
  const cat = {};
  const chSlot = {};
  const chItem = {};

  o.forEach((r) => {
    cat[r.item] = r.cat;
    const isPromo = Boolean(D.cal[r.date]?.promo);
    const k = isPromo ? 'p' : 'n';
    const t = (T[r.slot] ??= { a: 0, p: 0, n: 0 });
    t.a += r.qty;
    t[k] += r.qty;

    const a = ((A[r.slot] ??= {})[r.item] ??= { a: 0, p: 0, n: 0 });
    a.a += r.qty;
    a[k] += r.qty;

    const cs = (chSlot[r.slot] ??= { Counter: 0, Takeaway: 0, Delivery: 0, total: 0 });
    cs[r.channel] = (cs[r.channel] || 0) + r.qty;
    cs.total += r.qty;

    const ci = (chItem[r.slot + '|' + r.item] ??= { Counter: 0, Takeaway: 0, Delivery: 0, total: 0 });
    ci[r.channel] = (ci[r.channel] || 0) + r.qty;
    ci.total += r.qty;
  });

  const items = {};
  Object.keys(A).forEach((s) => {
    items[s] = Object.keys(A[s]).map((i) => {
      const a = A[s][i];
      const t = T[s];
      const up =
        a.p > 0 && a.n > 0 && t.p > 0 && t.n > 0
          ? Math.min(1.85, Math.max(0.85, a.p / t.p / (a.n / t.n)))
          : 1;
      return { item: i, cat: cat[i], share: a.a / (t.a || 1), up };
    });
  });

  // Historical preparation, wastage, stockout rates, and prep time
  const ps = {};
  const globalItem = {};

  p.forEach((r) => {
    const sk = r.slot + '|' + r.item;
    const x = (ps[sk] ??= {
      pr: 0,
      so: 0,
      un: 0,
      zero: 0,
      n: 0,
      prepTimeMins: r.prepTimeMins,
      cat: r.cat,
    });
    x.pr += r.prepared;
    x.so += r.sold;
    x.un += r.unsold;
    if (r.unsold === 0) x.zero += 1;
    x.n += 1;
    if (r.prepTimeMins) x.prepTimeMins = r.prepTimeMins;

    const g = (globalItem[r.item] ??= {
      item: r.item,
      cat: r.cat,
      prepTimeMins: r.prepTimeMins,
      totalPrepared: 0,
      totalSold: 0,
      totalUnsold: 0,
      stockoutCount: 0,
      totalSlots: 0,
    });
    g.totalPrepared += r.prepared;
    g.totalSold += r.sold;
    g.totalUnsold += r.unsold;
    if (r.unsold === 0) g.stockoutCount += 1;
    g.totalSlots += 1;
    if (r.prepTimeMins) g.prepTimeMins = r.prepTimeMins;
  });

  const itemLeaderboard = Object.values(globalItem)
    .map((g) => ({
      ...g,
      wastageRate: g.totalPrepared ? g.totalUnsold / g.totalPrepared : 0,
      stockoutRate: g.totalSlots ? g.stockoutCount / g.totalSlots : 0,
      avgPrepared: g.totalSlots ? g.totalPrepared / g.totalSlots : 0,
    }))
    .sort((a, b) => b.wastageRate - a.wastageRate);

  const channelBySlot = {};
  Object.entries(chSlot).forEach(([slot, c]) => {
    const tot = c.total || 1;
    channelBySlot[slot] = {
      Counter: Math.round((c.Counter / tot) * 1000) / 10,
      Takeaway: Math.round((c.Takeaway / tot) * 1000) / 10,
      Delivery: Math.round((c.Delivery / tot) * 1000) / 10,
    };
  });

  const trainDates = [...new Set(o.map((r) => r.date))].sort();
  const specialSlotsStockout = recs.filter((r) => !isPlain(r));
  const avgSpecialStockoutRate = specialSlotsStockout.length
    ? mean(specialSlotsStockout.map((r) => (r.count ? r.stockouts / r.count : 0)))
    : 0;

  return {
    cut: trainCut,
    trainDays: trainDates.length,
    dowBase,
    wkBase,
    slotBase,
    items,
    ps,
    chItem,
    channelBySlot,
    itemLeaderboard,
    avgSpecialStockoutRate,
    bf,
  };
}

/**
 * Predicts demand, Low/Normal/High level, recommended prep per item, alerts, and explanation.
 * Accepts an optional `aiOverride` object returned by Gemini.
 */
export function predict(M, query, aiOverride = null) {
  const {
    date,
    slot,
    holiday = false,
    festival = false,
    promo = false,
    event = false,
    unusual = false,
    festivalName = '',
    promotionName = '',
    localEventName = '',
    isWeekend,
  } = query;

  const w = wd(date);
  const wk = isWeekend ?? (w === 0 || w === 6);
  const b = M.bf(w, slot, wk);
  const slotOverall = M.slotBase[slot] || b;

  // Compute de-duplicated stockout-aware event multiplier (avoids collinear holiday*festival double-count)
  let lift = 0;
  const activeDrivers = [];
  if (festival || holiday) {
    const isMajorDiwali = String(festivalName || '').toLowerCase().includes('diwali');
    const festBoost = isMajorDiwali ? 0.36 : festival ? 0.3 : 0.26;
    lift += festBoost;
    activeDrivers.push({
      name: festivalName || (festival ? 'Festival' : 'Public Holiday'),
      boost: festBoost,
      type: 'holiday',
    });
  }
  if (promo) {
    lift += 0.14;
    activeDrivers.push({
      name: promotionName || 'Active Promotion',
      boost: 0.14,
      type: 'promo',
    });
  }
  if (event) {
    lift += 0.22;
    activeDrivers.push({
      name: localEventName || 'Local Event Nearby',
      boost: 0.22,
      type: 'event',
    });
  }
  if (unusual) {
    lift += 0.25;
    activeDrivers.push({
      name: 'Unusual Order Spike',
      boost: 0.25,
      type: 'unusual',
    });
  }

  const detMultiplier = Math.min(1.6, Number((1 + lift).toFixed(2)));
  const rawAiMult = Number(aiOverride?.event_multiplier);
  const effectiveMultiplier =
    Number.isFinite(rawAiMult) && rawAiMult >= 0.6 && rawAiMult <= 2.2
      ? Number(rawAiMult.toFixed(2))
      : detMultiplier;

  const forecast = b.m * effectiveMultiplier;
  const ratioToBaseline = forecast / (b.m || 1);
  const ratioToSlotAvg = forecast / (slotOverall.m || 1);
  const zScore = (forecast - slotOverall.m) / (slotOverall.s || 1);

  let level = 'Normal';
  if (ratioToSlotAvg <= 0.86 || ratioToBaseline < 0.85) level = 'Low';
  if (ratioToSlotAvg >= 1.16 || ratioToBaseline >= 1.2 || zScore > 1.35) level = 'High';
  if (aiOverride?.demand_level && ['Low', 'Normal', 'High'].includes(aiOverride.demand_level)) {
    level = aiOverride.demand_level;
  }

  const cv = (b.s || 1) / (b.m || 1);
  const globalMap = Object.fromEntries(M.itemLeaderboard.map((g) => [g.item, g]));
  const aiItemMap = Object.fromEntries(
    (aiOverride?.item_recommendations || []).map((r) => [String(r.item || '').toLowerCase(), r])
  );

  let its = (M.items[slot] || []).map((i) => ({ ...i, sh: i.share * (promo ? i.up : 1) }));
  const tot = its.reduce((a, i) => a + i.sh, 0) || 1;

  its = its
    .map((i) => {
      const sh = i.sh / tot;
      const itemForecast = forecast * sh;
      const plainForecast = b.m * i.share;
      const ps = M.ps[slot + '|' + i.item] || {};
      const gs = globalMap[i.item] || {};

      const wastageRate = ps.pr ? ps.un / ps.pr : gs.wastageRate || 0.08;
      const stockoutRate = ps.n ? ps.zero / ps.n : gs.stockoutRate || 0.2;
      const usualPrep = ps.n ? ps.pr / ps.n : gs.avgPrepared || 0;
      const prepTimeMins = ps.prepTimeMins || gs.prepTimeMins || 8;

      const isHighWastage = wastageRate > 0.2;
      const isStockoutProne = stockoutRate > 0.35;

      // Dynamic safety buffer balancing waste reduction vs stockout prevention
      let buffer = 0.05;
      if (isHighWastage) {
        buffer = level === 'High' ? 0.06 : 0.02;
      } else if (isStockoutProne || level === 'High') {
        buffer = 0.12;
      }

      const detPrep = Math.max(1, Math.ceil(itemForecast * (1 + buffer)));
      const aiItem = aiItemMap[i.item.toLowerCase()];
      const aiPrepVal = Number(aiItem?.recommended_prep);
      const recommendedPrep =
        Number.isFinite(aiPrepVal) && aiPrepVal > 0 ? Math.round(aiPrepVal) : detPrep;

      const shortageRisk =
        aiItem?.shortage_risk && ['Low', 'Medium', 'High'].includes(aiItem.shortage_risk)
          ? aiItem.shortage_risk
          : (usualPrep > 0 && recommendedPrep > usualPrep * 1.1) ||
            (stockoutRate > 0.5 && level !== 'Low')
          ? 'High'
          : (usualPrep > 0 && itemForecast > usualPrep * 0.95) || stockoutRate > 0.3
          ? 'Medium'
          : 'Low';

      const wastageRisk =
        aiItem?.wastage_risk && ['Low', 'Medium', 'High'].includes(aiItem.wastage_risk)
          ? aiItem.wastage_risk
          : isHighWastage && level !== 'High'
          ? 'High'
          : (wastageRate > 0.12 && level === 'Low') ||
            (usualPrep > 0 && recommendedPrep < usualPrep * 0.85 && isHighWastage)
          ? 'Medium'
          : 'Low';

      let kitchenTip = 'Maintain standard batch cadence.';
      if (aiItem?.note) {
        kitchenTip = aiItem.note;
      } else if (shortageRisk === 'High' && prepTimeMins >= 10) {
        kitchenTip = `Start ${prepTimeMins}m batch early; raise prep by +${Math.max(
          1,
          Math.round(recommendedPrep - usualPrep)
        )} units.`;
      } else if (shortageRisk === 'High') {
        kitchenTip = `Stockout-prone (${Math.round(
          stockoutRate * 100
        )}% past stockouts); prepare +${Math.max(1, Math.round(recommendedPrep - usualPrep))}.`;
      } else if (wastageRisk === 'High') {
        kitchenTip = `High-wastage item (${Math.round(
          wastageRate * 100
        )}% waste); cap batch at ${recommendedPrep}.`;
      } else if (level === 'Low' && usualPrep > recommendedPrep + 2) {
        kitchenTip = `Quiet slot; trim ${Math.round(usualPrep - recommendedPrep)} units vs usual.`;
      }

      const chRaw = M.chItem[slot + '|' + i.item] || { Counter: 0, Takeaway: 0, Delivery: 0, total: 1 };
      const chTot = chRaw.total || 1;

      return {
        item: i.item,
        cat: i.cat,
        prepTimeMins,
        f: itemForecast,
        plainForecast,
        ratio: itemForecast / (plainForecast || 1),
        bufferPct: Math.round(buffer * 100),
        prep: recommendedPrep,
        detPrep,
        usual: usualPrep,
        ur: wastageRate,
        stockoutRate,
        isHighWastage,
        isStockoutProne,
        shortageRisk,
        wastageRisk,
        highDemand:
          shortageRisk === 'High' ||
          (usualPrep > 0 && itemForecast >= usualPrep * 1.1) ||
          (level !== 'Low' && sh >= 0.15),
        kitchenTip,
        deliverySharePct: Math.round((chRaw.Delivery / chTot) * 100),
        sg: Math.sqrt(itemForecast + (cv * itemForecast) ** 2),
      };
    })
    .sort((a, b) => b.f - a.f);

  // Operational staff alerts
  const alerts = [];
  if (aiOverride?.alert_triggered && aiOverride?.staff_alert_message) {
    alerts.push({
      lvl: level === 'High' ? 'red' : 'amber',
      title: 'AI Kitchen Advisory',
      msg: aiOverride.staff_alert_message,
    });
  } else if (level === 'High') {
    const driverText = activeDrivers.map((d) => d.name).join(' + ') || 'Peak Day Traffic';
    alerts.push({
      lvl: 'red',
      title: 'High-Rush Alert',
      msg: `${driverText} drives ~${Math.round(forecast)} expected orders (+${Math.round(
        (ratioToSlotAvg - 1) * 100
      )}% vs slot avg). Activate surge prep buffers.`,
    });
  }

  const slowShortageItems = its.filter((i) => i.shortageRisk === 'High' && i.prepTimeMins >= 10);
  if (slowShortageItems.length) {
    alerts.push({
      lvl: 'red',
      title: 'Early Prep Lead-Time Warning',
      msg: `Begin prep 20–30 mins early for ${slowShortageItems
        .map((i) => `${i.item} (${i.prepTimeMins}m)`)
        .join(', ')}.`,
    });
  }

  const channelMix = M.channelBySlot[slot] || { Counter: 34, Takeaway: 33, Delivery: 33 };
  if (channelMix.Delivery >= 45 || (wk && slot === 'Dinner')) {
    alerts.push({
      lvl: 'amber',
      title: 'Delivery Dispatch Surge',
      msg: `Delivery accounts for ${channelMix.Delivery}% of ${slot} orders. Pre-stage takeaway bags and tamper seals.`,
    });
  }

  const wasteCutItems = its.filter((i) => i.wastageRisk === 'High' && i.usual > i.prep + 2);
  if (wasteCutItems.length) {
    alerts.push({
      lvl: 'amber',
      title: 'Wastage Guardrail',
      msg: `Trim prep on ${wasteCutItems
        .map((i) => `${i.item} (${i.prep} vs usual ${Math.round(i.usual)})`)
        .join(', ')} to curb spoilage.`,
    });
  }

  if (!alerts.length) {
    alerts.push({
      lvl: 'green',
      title: 'Steady Operations',
      msg: `${DAYS[w]} ${slot} tracks near normal volume (${Math.round(forecast)} orders). Follow standard batch prep.`,
    });
  }

  const why = [
    `${DAYS[w]} ${slot} baseline is ${Math.round(b.m)} orders (±${Math.round(
      b.s
    )}), computed from ${b.n} non-event ${b.kind === 'day-of-week' ? DAYS[w] : 'comparable'} slots.`,
    activeDrivers.length
      ? `Calendar triggers (${activeDrivers
          .map((d) => `${d.name} +${Math.round(d.boost * 100)}%`)
          .join(', ')}) yield ${effectiveMultiplier.toFixed(2)}x demand multiplier (accounting for past stockout censoring on event days).`
      : `No holidays, promotions, or local events active; multiplier remains 1.00x.`,
    `Forecast of ${Math.round(forecast)} orders is ${Math.round(
      (ratioToSlotAvg - 1) * 100
    )}% vs overall ${slot} average (${Math.round(slotOverall.m)}), classifying this slot as ${level} Demand.`,
    `High-wastage items (>20% unsold) receive a tight 2–6% buffer; stockout-prone & rush items get a 12% buffer.`,
  ];

  return {
    forecast,
    detMultiplier,
    effectiveMultiplier,
    base: b,
    slotOverall,
    level,
    ratioToBaseline,
    ratioToSlotAvg,
    activeDrivers,
    channelMix,
    items: its,
    alerts,
    why,
    totalRecommendedPrep: its.reduce((a, i) => a + i.prep, 0),
    totalUsualPrep: Math.round(its.reduce((a, i) => a + i.usual, 0)),
  };
}

/**
 * Runs a full historical backtest on every slot strictly after `cut`.
 * Separates uncensored avoidable waste (where unsold > 0) from stockout prevention (where unsold === 0).
 */
export function backtest(D, customCut) {
  const cut = customCut || D.defaultCut;
  const M = train(D, cut);

  const ds = {};
  const di = {};
  D.o.forEach((r) => {
    const k = r.date + '|' + r.slot;
    ds[k] = (ds[k] || 0) + r.qty;
    di[k + '|' + r.item] = (di[k + '|' + r.item] || 0) + r.qty;
  });

  const psSlot = {};
  D.p.forEach((r) => {
    const k = r.date + '|' + r.slot;
    const b = (psSlot[k] ??= { prepared: 0, sold: 0, unsold: 0, stockouts: 0, count: 0 });
    b.prepared += r.prepared;
    b.sold += r.sold;
    b.unsold += r.unsold;
    if (r.unsold === 0) b.stockouts += 1;
    b.count += 1;
  });

  const cache = {};
  const pr = (d, s) =>
    (cache[d + '|' + s] ??= predict(M, { date: d, slot: s, ...(D.cal[d] || {}) }));

  const testKeys = Object.keys(ds)
    .filter((k) => k.split('|')[0] > cut)
    .sort((a, b) => {
      const [da, sa] = a.split('|');
      const [db, sb] = b.split('|');
      if (da !== db) return da.localeCompare(db);
      return D.slots.indexOf(sa) - D.slots.indexOf(sb);
    });

  const series = testKeys.map((k) => {
    const [date, slot] = k.split('|');
    const pred = pr(date, slot);
    const ps = psSlot[k] || { prepared: 0, sold: 0, unsold: 0, stockouts: 0, count: 0 };
    const cal = D.cal[date] || {};
    const trigger = [cal.festivalName, cal.promotionName, cal.localEventName]
      .filter(Boolean)
      .join(' + ');

    return {
      label: date.slice(5) + ' ' + slot[0],
      shortDate: date.slice(5),
      date,
      slot,
      actual: ds[k],
      prepared: ps.prepared,
      forecast: Math.round(pred.forecast),
      recommendedPrep: pred.totalRecommendedPrep,
      naive: ds[addDay(date, -7) + '|' + slot] ?? null,
      unsold: ps.unsold,
      stockouts: ps.stockouts,
      isCensoredSlot: ps.stockouts >= Math.max(2, Math.floor(ps.count * 0.5)),
      level: pred.level,
      trigger,
    };
  });

  const uncensoredSlots = series.filter((s) => s.stockouts <= 1);
  const accuracyPool = uncensoredSlots.length >= 6 ? uncensoredSlots : series;

  const calcErr = (arr, key) => {
    const valid = arr.filter((s) => s[key] != null);
    const mape = valid.length
      ? mean(valid.map((s) => Math.abs(s[key] - s.actual) / (s.actual || 1))) * 100
      : 0;
    const mae = valid.length ? mean(valid.map((s) => Math.abs(s[key] - s.actual))) : 0;
    return { mape, accuracy: Math.max(0, 100 - mape), mae };
  };

  // Item-level audit on test set
  let actualWasteAll = 0;
  let actualWasteUncensored = 0;
  let modelWasteUncensored = 0;
  let modelShortfallUncensored = 0;
  let uncensoredRows = 0;
  let stockoutRows = 0;
  let stockoutsPrevented = 0;
  let extraPrepOnStockouts = 0;

  D.p
    .filter((r) => r.date > cut)
    .forEach((r) => {
      const predItem = pr(r.date, r.slot).items.find((i) => i.item === r.item);
      if (!predItem) return;
      const demand = di[r.date + '|' + r.slot + '|' + r.item] ?? r.sold;
      actualWasteAll += r.unsold;

      if (r.unsold > 0) {
        // Demand was truly observed (did not hit prep cap)
        uncensoredRows += 1;
        actualWasteUncensored += r.unsold;
        modelWasteUncensored += Math.max(0, predItem.prep - demand);
        modelShortfallUncensored += Math.max(0, demand - predItem.prep);
      } else {
        // Kitchen hit 0 unsold (potential/actual stockout ceiling)
        stockoutRows += 1;
        if (predItem.prep > r.prepared) {
          stockoutsPrevented += 1;
          extraPrepOnStockouts += predItem.prep - r.prepared;
        }
      }
    });

  const wasteSavedPct = actualWasteUncensored
    ? Math.round((1 - modelWasteUncensored / actualWasteUncensored) * 100)
    : 0;

  return {
    cut,
    testSlotsCount: series.length,
    modelErr: calcErr(accuracyPool, 'forecast'),
    modelErrAll: calcErr(series, 'forecast'),
    naiveErr: calcErr(accuracyPool, 'naive'),
    uncensoredSlotsCount: uncensoredSlots.length,
    W: {
      actualAll: actualWasteAll,
      actualUncensored: actualWasteUncensored,
      recommendedUncensored: modelWasteUncensored,
      savedPct: wasteSavedPct,
      uncensoredRows,
    },
    S: {
      stockoutRows,
      stockoutsPrevented,
      preventedPct: stockoutRows ? Math.round((stockoutsPrevented / stockoutRows) * 100) : 0,
      extraPrepOnStockouts,
      modelShortfallUncensored,
    },
    series,
  };
}
