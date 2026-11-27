import { addDay, wd, DAYS } from './engine.js';

export function rng(seed) {
  let s = seed;
  return () => ((s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296);
}

export const SLOTS = ['Breakfast', 'Lunch', 'Evening', 'Dinner'];

const ITEMS = [
  ['Paneer Burger', 'Main', 8, 2.2],
  ['Chicken Biryani', 'Main', 18, 2.5],
  ['Paneer Pizza', 'Main', 14, 2.0],
  ['Masala Fries', 'Side', 5, 2.4],
  ['Chole Kulche', 'Main', 10, 1.8],
  ['Veg Wrap', 'Side', 7, 1.4],
  ['Cold Coffee', 'Beverage', 4, 2.1],
  ['Chocolate Brownie', 'Dessert', 6, 1.2],
];

const CW = {
  Breakfast: { Main: 1.0, Side: 1.0, Beverage: 2.2, Dessert: 0.5 },
  Lunch: { Main: 1.5, Side: 1.1, Beverage: 1.0, Dessert: 0.8 },
  Evening: { Main: 0.8, Side: 1.5, Beverage: 1.8, Dessert: 1.6 },
  Dinner: { Main: 1.6, Side: 1.0, Beverage: 0.8, Dessert: 1.1 },
};

const BASE = { Breakfast: 90, Lunch: 205, Evening: 155, Dinner: 205 };
const CH = [
  ['Counter', 0.4],
  ['Takeaway', 0.27],
  ['Delivery', 0.33],
];

/**
 * Generates an emergency synthetic dataset matching the exact QSR schema
 * in case public/data CSVs are unavailable or reset is requested.
 */
export function generate(days = 45, seed = 7) {
  const r = rng(seed);
  const orders = [];
  const prep = [];
  const calendar = [];

  for (let i = 0; i < days; i++) {
    const date = addDay('2026-10-01', i);
    const w = wd(date);
    const wk = w === 0 || w === 6;
    const isHol = date === '2026-10-02' || date === '2026-10-20' || date === '2026-11-08' || date === '2026-11-09';
    const festName =
      date === '2026-10-02'
        ? 'Gandhi Jayanti'
        : date === '2026-10-20'
        ? 'Dussehra'
        : date === '2026-11-08'
        ? 'Diwali'
        : date === '2026-11-09'
        ? 'Govardhan Puja'
        : 'None';
    const promo = i % 10 === 4 || date === '2026-11-08' ? 'Festive Promo' : 'None';
    const localEv = date === '2026-11-13' ? 'Music Concert Nearby' : date === '2026-11-08' ? 'City Lights Fair' : 'None';

    calendar.push({
      date,
      day_of_week: DAYS[w],
      is_weekend: wk ? 1 : 0,
      is_holiday: isHol ? 1 : 0,
      festival_name: festName,
      promotion: promo,
      local_event: localEv,
    });

    const dowMult = w === 1 || w === 2 ? 0.88 : w === 0 || w === 6 ? 1.18 : 1.0;
    const m =
      dowMult *
      (isHol ? 1.32 : 1) *
      (promo !== 'None' ? 1.15 : 1) *
      (localEv !== 'None' ? 1.18 : 1);

    for (const slot of SLOTS) {
      const tot = ITEMS.reduce((a, x) => a + x[3] * CW[slot][x[1]], 0);
      const total = BASE[slot] * m * (0.9 + 0.2 * r());
      ITEMS.forEach(([item, cat, prepMins, pop]) => {
        const sh = (pop * CW[slot][cat]) / tot;
        const dem = Math.round(total * sh * (0.88 + 0.24 * r()));
        const isHighWaste = ['Chocolate Brownie', 'Veg Wrap', 'Cold Coffee'].includes(item);
        const prepared = Math.round(BASE[slot] * sh * (wk ? 1.12 : 1) * (isHighWaste ? 1.32 : 1.04));
        const sold = Math.min(prepared, dem);
        let remaining = sold;
        CH.forEach(([ch, s], idx) => {
          const share =
            slot === 'Dinner' && ch === 'Delivery'
              ? 0.5
              : slot === 'Dinner' && ch === 'Counter'
              ? 0.24
              : s;
          const q = idx === CH.length - 1 ? remaining : Math.min(remaining, Math.round(sold * share));
          remaining -= q;
          if (q > 0) {
            orders.push({
              date,
              time_period: slot,
              menu_item: item,
              item_category: cat,
              order_channel: ch,
              quantity_ordered: q,
            });
          }
        });
        prep.push({
          date,
          time_period: slot,
          menu_item: item,
          item_category: cat,
          prep_time_mins: prepMins,
          quantity_prepared: prepared,
          quantity_sold: sold,
          unsold_quantity: prepared - sold,
        });
      });
    }
  }
  return { orders, prep, calendar };
}
