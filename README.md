# QSR Order Rush Predictor

> **TCS Technology Day Mini-Hackathon** · 100% Browser-Only · Next.js 14 Static Export + Tailwind CSS + Recharts + Optional Gemini AI

An interactive Quick Service Restaurant (QSR) demand forecasting and kitchen prep planning dashboard that runs **entirely in the browser** — no backend, no logins, and no paid API keys required.

It studies historical order patterns, calendar events, and preparation logs to predict upcoming rushes (`Low` / `Normal` / `High`), recommend item-level prep quantities with asymmetric wastage/stockout buffers, alert kitchen staff ahead of bottlenecks, and validate every recommendation against historical test periods.

---

## Highlights & Backtest Results

Evaluated across **56 test periods** (Nov 1 – Nov 14, trained strictly on Oct 1 – Oct 31):

| Metric | Outcome |
|:-------|:--------|
| **Uncensored Forecast Accuracy** | **93.2%** (vs **88.2%** naive same-day-last-week baseline) |
| **Avoidable Over-Prep Waste** | **−49%** (`1,280 → 649` units on non-stockout slots) |
| **Stockout Incidents Mitigated** | **170 / 210** (**81%** caught on capped rush slots) |
| **Runtime Footprint** | **100% client-side** (`output: 'export'`, ~93 KB source) |

---

## Key Features

- **2-Tab Minimal Dashboard**
  - **Forecast & Prep:** Date & time-slot selector (`Breakfast`, `Lunch`, `Evening`, `Dinner`), 4 one-click scenario presets (`Quiet Tue`, `Promo Wed`, `Diwali Rush`, `Concert`), 6 live context toggles (`Weekend`, `Holiday`, `Festival`, `Promotion`, `Local Event`, `Unusual Spike`), staff alert banner, 4 KPI cards, sortable/filterable menu prep matrix, reasoning bullets, and order channel split (`Counter`, `Takeaway`, `Delivery`).
  - **Backtest & Wastage:** Predicted vs. Actual vs. Kitchen Prepared trend chart with slot filters, High-Wastage & Stockout item leaderboard, and Actual Kitchen vs. Model impact comparison.
- **Asymmetric Safety Buffers:** High-wastage items (`Chocolate Brownie` 27.6%, `Veg Wrap` 27.6%, `Cold Coffee` 22.6%) receive a tight `+2–6%` buffer to curb spoilage, while stockout-prone / rush items (`Chicken Biryani` 65.3% past stockouts, `Paneer Pizza` 63.7%) receive a `+12%` protective buffer and early prep-time warnings.
- **Custom CSV Support & Synthetic Fallback:** Auto-loads bundled hackathon CSVs from `public/data/`, supports uploading your own `orders.csv`, `menu_preparation.csv`, and `calendar.csv` via **Data & Settings**, or switching to a 45-day synthetic generator (`lib/data.js`).
- **Optional Free Gemini AI Overlay:** Works 100% offline with deterministic heuristics. Optionally paste a free Google AI Studio key in **Data & Settings** (stored only in browser `localStorage`) to enable **AI Refine** using `gemini-3.5-flash-lite` or `gemini-3.1-flash-lite` with automatic fallback on timeout or error.
- **Dark Mode & Domain Transparency:** Includes light/dark theme toggle and an **Assumptions** modal documenting the train/test split, stockout-censored demand handling, and perishability rules.

---

## Quick Start

### Prerequisites
- Node.js 18+ and npm

### Run Locally
```bash
npm install
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

### Build Static Site (Zero Backend)
```bash
npm run build
```
Generates a pure static bundle in `out/` (`output: 'export'` in `next.config.js`), ready to host on GitHub Pages, Vercel, Netlify, or serve locally via:
```bash
npm start
```

### Optional: Enable Live Gemini Narrative
1. Click **Data & Settings** in the top bar.
2. Paste a free Google AI Studio API key (`AIza...`) and choose `gemini-3.5-flash-lite` (default) or `gemini-3.1-flash-lite`.
3. Click **AI Refine** in the forecast controls bar. Only a compact ~1 KB aggregated JSON summary is sent—raw CSVs never leave your browser.

---

## Project Structure

```text
rush-predictor/
├── app/
│   ├── globals.css            # Tailwind base/components/utilities
│   ├── layout.js              # Root layout & metadata
│   └── page.js                # Main dashboard orchestrator
├── components/
│   ├── BacktestSection.js     # Backtest KPIs & 3 Recharts visualizations
│   ├── ForecastControls.js    # Date/slot picker, presets, context toggles, AI trigger
│   ├── InsightsPanel.js       # "Why This Prediction" reasoning & channel split
│   ├── KpiStrip.js            # Staff alert banner & 4 KPI cards
│   ├── Modals.js              # Data & Settings (CSV upload + API key) & Assumptions
│   ├── PrepTable.js           # Sortable/filterable item prep plan & risk badges
│   └── TopBar.js              # Sticky header & 2-tab navigation
├── lib/
│   ├── ai.js                  # Gemini REST client & offline narrative fallback
│   ├── data.js                # Synthetic 45-day QSR dataset generator
│   └── engine.js              # Deterministic prepare(), train(), predict(), backtest()
├── public/data/
│   ├── calendar.csv           # 45 calendar days (weekends, holidays, festivals, promos, events)
│   ├── menu_preparation.csv   # 1,440 item-slot preparation, sold & unsold records
│   └── orders.csv             # 4,152 historical order rows across 3 channels
├── next.config.js             # Static export config (output: 'export')
├── tailwind.config.js         # Tailwind configuration (class-based dark mode)
└── package.json
```

---

## Architecture & Design

### 1. High-Level System Architecture

```mermaid
flowchart TD
    subgraph DATA["📂 Layer 1 — Data Ingestion"]
        CSV1["orders.csv<br/>4,152 rows"]
        CSV2["menu_preparation.csv<br/>1,440 rows"]
        CSV3["calendar.csv<br/>45 days"]
        SYN["Synthetic Fallback<br/>lib/data.js"]
        PP["PapaParse<br/>CSV → JSON"]
    end

    subgraph ENGINE["⚙️ Layer 2 — Deterministic Analytics Engine"]
        PREP["prepare()<br/>Normalize & Merge"]
        TRAIN["train()<br/>Build Baselines"]
        PREDICT["predict()<br/>Forecast & Recommend"]
        BACKTEST["backtest()<br/>Historical Validation"]
    end

    subgraph AI["🤖 Layer 3 — Gen AI Reasoning (Optional)"]
        PAYLOAD["buildGeminiPayload()<br/>~1 KB summary"]
        GEMINI["Gemini 3.5 Flash-Lite<br/>REST API"]
        OFFLINE["buildOfflineNarrative()<br/>Deterministic Fallback"]
    end

    subgraph UI["🖥️ Layer 4 — Interactive Dashboard"]
        PAGE["page.js<br/>Orchestrator"]
        TOPBAR["TopBar"]
        FC["ForecastControls"]
        KPI["KpiStrip"]
        PT["PrepTable"]
        IP["InsightsPanel"]
        BT["BacktestSection"]
        MOD["Modals"]
    end

    CSV1 & CSV2 & CSV3 --> PP
    SYN -.->|"if CSVs unavailable"| PP
    PP --> PREP
    PREP --> TRAIN
    TRAIN --> PREDICT
    TRAIN --> BACKTEST
    PREDICT -->|"forecast + items"| PAYLOAD
    PAYLOAD -->|"API key provided"| GEMINI
    PAYLOAD -.->|"no key / error"| OFFLINE
    GEMINI -->|"JSON override"| PREDICT
    OFFLINE -->|"narrative"| PAGE

    PREDICT --> PAGE
    BACKTEST --> PAGE
    PAGE --> TOPBAR & FC & KPI & PT & IP & BT & MOD
```

---

### 2. Data Flow Pipeline

```mermaid
flowchart LR
    subgraph INGEST["Ingestion"]
        A["Raw CSV text"]
        B["PapaParse<br/>header: true"]
        C["lower() normalize<br/>column keys"]
    end

    subgraph SPLIT["Train / Test Split"]
        D["Oct 1 – Oct 31<br/>(31 days TRAIN)"]
        E["Nov 1 – Nov 14<br/>(14 days TEST)"]
    end

    subgraph TRAIN_PHASE["Training Phase"]
        F["Day-of-Week<br/>Baselines"]
        G["Item Demand<br/>Shares"]
        H["Promo Lift<br/>Factors"]
        I["Channel Mix<br/>Splits"]
        J["Wastage &<br/>Stockout Rates"]
    end

    subgraph PREDICT_PHASE["Prediction Phase"]
        K["Calendar Event<br/>Multiplier"]
        L["Demand Forecast<br/>& Classification"]
        M["Item-Level Prep<br/>+ Safety Buffers"]
        N["Risk Badges &<br/>Staff Alerts"]
    end

    subgraph VALIDATE["Backtest Loop"]
        O["For each test slot"]
        P["Compare Forecast<br/>vs Actual"]
        Q["Accuracy, Waste<br/>Saved, Stockouts"]
    end

    A --> B --> C --> D & E
    D --> F & G & H & I & J
    E --> O
    F & G & H & I & J --> K
    K --> L --> M --> N
    O --> P --> Q
```

---

### 3. Component Dependency Tree

```mermaid
flowchart TD
    PAGE["app/page.js<br/>Main Orchestrator<br/>7,949 bytes"]

    PAGE --> TB["TopBar.js<br/>Header + 2-Tab Nav<br/>3,265 bytes"]
    PAGE --> FC["ForecastControls.js<br/>Date/Slot/Presets<br/>5,458 bytes"]
    PAGE --> KPI["KpiStrip.js<br/>4 KPI Cards + Alerts<br/>5,905 bytes"]
    PAGE --> PT["PrepTable.js<br/>Sortable Prep Matrix<br/>7,927 bytes"]
    PAGE --> IP["InsightsPanel.js<br/>Reasoning + Channels<br/>3,293 bytes"]
    PAGE --> BT["BacktestSection.js<br/>Charts + Leaderboard<br/>9,385 bytes"]
    PAGE --> MOD["Modals.js<br/>Upload + Assumptions<br/>12,745 bytes"]

    PAGE --> ENG["lib/engine.js<br/>Core Analytics<br/>25,189 bytes"]
    PAGE --> AIM["lib/ai.js<br/>Gemini + Offline<br/>7,356 bytes"]
    PAGE --> DAT["lib/data.js<br/>Synthetic Fallback<br/>3,999 bytes"]

    ENG -.->|"prepare, train,<br/>predict, backtest"| PAGE
    AIM -.->|"fetchGeminiInsights,<br/>buildOfflineNarrative"| PAGE
    DAT -.->|"generate()"| PAGE

    style ENG fill:#4f46e5,color:#fff
    style AIM fill:#7c3aed,color:#fff
    style DAT fill:#059669,color:#fff
```

---

### 4. Engine Internal Architecture

```mermaid
flowchart TD
    subgraph PREPARE["prepare()"]
        P1["Lowercase all column keys"]
        P2["Flexible column picker<br/>pick(row, aliases[])"]
        P3["Parse orders → {date,slot,item,qty,channel}"]
        P4["Parse prep → {prepared,sold,unsold,prepTime}"]
        P5["Parse calendar → {holiday,festival,promo,event}"]
        P6["Detect hackathon train/test split"]
    end

    subgraph TRAIN_FN["train()"]
        T1["Filter data ≤ cut date"]
        T2["Day-of-week baselines<br/>(plain days only)"]
        T3["Weekend-group fallback"]
        T4["Slot-overall fallback"]
        T5["Item shares + promo lift"]
        T6["Channel splits per slot/item"]
        T7["Wastage rates per item-slot"]
        T8["Stockout frequencies"]
        T9["Item leaderboard ranking"]
    end

    subgraph PREDICT_FN["predict()"]
        PR1["Calendar event flags →<br/>de-duplicated lift"]
        PR2["Cap multiplier at 1.6x"]
        PR3["AI override merge<br/>(if Gemini available)"]
        PR4["Low / Normal / High<br/>classification"]
        PR5["Per-item forecast<br/>= baseline × mult × share"]
        PR6["Asymmetric safety buffers<br/>2-6% waste · 12% stockout"]
        PR7["Shortage / Wastage<br/>risk badges"]
        PR8["Kitchen tips generation"]
        PR9["Staff alerts pipeline"]
    end

    subgraph BACKTEST_FN["backtest()"]
        BT1["Iterate all test slots > cut"]
        BT2["Run predict() per slot"]
        BT3["Separate uncensored waste<br/>(unsold > 0)"]
        BT4["Count stockouts mitigated<br/>(unsold = 0, model > kitchen)"]
        BT5["MAPE accuracy calculation"]
        BT6["Waste saved % · Stockouts caught %"]
    end

    P1 --> P2 --> P3 & P4 & P5 --> P6
    P6 --> T1
    T1 --> T2 & T5 & T6 & T7 & T8
    T2 --> T3 --> T4
    T8 --> T9
    T9 --> PR1
    PR1 --> PR2 --> PR3 --> PR4
    PR4 --> PR5 --> PR6 --> PR7 --> PR8 --> PR9
    P6 --> BT1
    BT1 --> BT2 --> BT3 & BT4 --> BT5 --> BT6
```

---

### 5. AI Layer Architecture

```mermaid
flowchart TD
    Q["User Query<br/>(date, slot, context flags)"]
    DET["Deterministic predict()"]
    
    Q --> DET
    DET --> BUILD["buildGeminiPayload()<br/>~1 KB compact JSON"]
    
    BUILD --> CHECK{API Key<br/>provided?}
    CHECK -->|Yes| CALL["REST POST to<br/>generativelanguage.googleapis.com<br/>gemini-3.5-flash-lite"]
    CHECK -->|No| FALL["buildOfflineNarrative()<br/>Deterministic reasoning"]
    
    CALL --> PARSE{Response<br/>valid?}
    PARSE -->|Yes| MERGE["Merge AI overrides:<br/>• demand_level<br/>• event_multiplier<br/>• staff_alert_message<br/>• item_recommendations"]
    PARSE -->|No / Timeout| FALL
    
    MERGE --> RERUN["Re-run predict()<br/>with aiOverride"]
    FALL --> NARRATIVE["Display offline<br/>reasoning narrative"]
    
    RERUN --> DASH["Dashboard renders<br/>AI-enhanced results"]
    NARRATIVE --> DASH

    style CALL fill:#4285f4,color:#fff
    style FALL fill:#059669,color:#fff
```

---

### 6. File Structure & Sizes

| File | Size | Layer | Responsibility |
|:-----|-----:|:------|:---------------|
| `lib/engine.js` | 25,189 B | Analytics Engine | `prepare()`, `train()`, `predict()`, `backtest()` — all deterministic |
| `components/Modals.js` | 12,745 B | UI | Upload/Settings modal + Assumptions modal + API key input |
| `components/BacktestSection.js` | 9,385 B | UI | 3 KPI cards + Predicted vs Actual chart + Leaderboard + Impact chart |
| `app/page.js` | 7,949 B | Orchestrator | State management, data loading, component composition |
| `components/PrepTable.js` | 7,927 B | UI | Sortable/filterable prep table with risk badges |
| `lib/ai.js` | 7,356 B | AI Layer | Gemini REST client + offline narrative fallback |
| `components/KpiStrip.js` | 5,905 B | UI | Staff alert banner + 4 KPI summary cards |
| `components/ForecastControls.js` | 5,458 B | UI | Date picker, slot pills, 4 scenario presets, context toggles |
| `lib/data.js` | 3,999 B | Data | Synthetic 45-day fallback generator |
| `components/TopBar.js` | 3,265 B | UI | Header with 2-tab nav, settings + assumptions buttons |
| `components/InsightsPanel.js` | 3,293 B | UI | "Why This Prediction" reasoning + Channel Split bar |
| `app/globals.css` | 307 B | Styles | Tailwind directives |
| **Total Source** | **~93 KB** | | |

---

### 7. Data Statistics

| Metric | Value |
|:-------|------:|
| Order rows | 4,152 |
| Menu preparation rows | 1,440 |
| Calendar days | 45 (Oct 1 – Nov 14) |
| Menu items | 8 |
| Time slots | 4 (Breakfast, Lunch, Evening, Dinner) |
| Order channels | 3 (Counter, Takeaway, Delivery) |
| Training days | 31 (Oct 1–31) |
| Test periods | 56 (Nov 1–14, 4 slots each) |

#### High-Wastage Items (>20% unsold)
| Item | Wastage Rate |
|:-----|:-------------|
| Chocolate Brownie | 27.6% |
| Veg Wrap | 27.6% |
| Cold Coffee | 22.6% |

#### High-Stockout Items (>50% zero-unsold slots)
| Item | Stockout Rate |
|:-----|:-------------|
| Chicken Biryani | 65.3% |
| Paneer Pizza | 63.7% |
| Masala Fries | 54.8% |
| Paneer Burger | 54.0% |

---

### 8. Backtest Performance

```mermaid
flowchart LR
    subgraph ACCURACY["Forecast Accuracy"]
        A1["Model: 93.2%"]
        A2["Naive Baseline: 88.2%"]
        A3["+5.0pp improvement"]
    end
    
    subgraph WASTE["Waste Reduction"]
        W1["Kitchen: 1,280 units"]
        W2["Model: 649 units"]
        W3["-49% avoidable waste"]
    end
    
    subgraph STOCK["Stockout Prevention"]
        S1["Total stockout slots: 210"]
        S2["Model prevents: 170"]
        S3["81% mitigation rate"]
    end

    A1 --> A3
    A2 --> A3
    W1 --> W3
    W2 --> W3
    S1 --> S3
    S2 --> S3
```

---

### 9. Tech Stack

```mermaid
flowchart LR
    subgraph FRAMEWORK["Framework"]
        NEXT["Next.js 14<br/>Static Export"]
        REACT["React 18.3"]
    end

    subgraph STYLING["Styling"]
        TW["Tailwind CSS 3.4"]
        LUCIDE["Lucide React<br/>Icons"]
    end

    subgraph LIBS["Libraries"]
        PAPA["PapaParse 5.4<br/>CSV Parsing"]
        RECH["Recharts 2.12<br/>Data Viz"]
    end

    subgraph OPTIONAL["Optional AI"]
        GEM["Gemini 3.5 Flash-Lite<br/>Free REST API"]
    end

    NEXT --> REACT
    REACT --> TW & LUCIDE
    REACT --> PAPA & RECH
    REACT -.-> GEM
```

---

### 10. Requirement Fulfillment Map

| # | TCS Requirement | Implementation | Component |
|:-:|:----------------|:---------------|:----------|
| 1 | Predict expected customer demand | `predict()` → forecast per slot | `KpiStrip`, `ForecastControls` |
| 2 | Low / Normal / High classification | Ratio-to-baseline + z-score thresholds | `KpiStrip` (demand badge) |
| 3 | Predict high-demand menu items | Item share × multiplier → `highDemand` flag | `PrepTable` (High badge) |
| 4 | Recommend prep quantities | Asymmetric buffer algorithm | `PrepTable` ("Prepare" column) |
| 5 | Identify high-wastage items | Historical `unsold/prepared > 20%` | `BacktestSection` leaderboard |
| 6 | Respond to lunch/dinner, weekends, holidays, promos, events, unusual spikes | 6 context toggles + calendar auto-sync | `ForecastControls` context pills |
| 7 | Shortage / wastage risk per item | Deterministic risk engine + AI override | `PrepTable` risk badges |
| 8 | Alert staff on demand spikes | Multi-level alert pipeline (red/amber/green) | `KpiStrip` alert banner |
| 9 | Explain prediction reasoning | 4-bullet deterministic `why[]` + AI narrative | `InsightsPanel` |
| 10 | Compare vs actual historical outcomes | Full backtest across all 56 test periods | `BacktestSection` |
| 11 | Test against all relevant test periods | Automated sweep Nov 1–14, all 4 slots | `BacktestSection` charts |
| 12 | Gen AI / ML integration (compulsory) | Gemini 3.5 Flash-Lite REST + offline fallback | `lib/ai.js` |
| 13 | Browser-only, no paid keys, no backend | Static export, `localStorage` only, free-tier | `next.config.js` `output: 'export'` |

> [!TIP]
> All 13 requirements from the TCS problem statement are fulfilled with specific, traceable implementations.

---

### 11. Key Design Decisions

| Decision | Rationale |
|:---------|:----------|
| **De-duplicated event multipliers** | Holiday + Festival flags are collinear in real data; additive lift capped at `1.6x` avoids runaway predictions |
| **Asymmetric safety buffers** | High-wastage items (Brownie, Wrap, Coffee) get a tight `2–6%` cap; stockout-prone items (Biryani, Pizza) get a generous `12%` |
| **Censored-demand-aware backtest** | `qty_ordered = qty_sold` everywhere; on stockout slots demand was clipped — separating evaluation prevents the model looking worse for adding protective units |
| **Baselines on plain days only** | Training baselines exclude holiday/festival/promo/event days to avoid inflating normal-day estimates |
| **Offline-first AI** | Full deterministic engine runs without any API key; Gemini is a narrative enhancement overlay, never a dependency |
| **Static export** | `output: 'export'` produces a pure HTML/JS bundle deployable on any host (GitHub Pages, Vercel, Netlify, USB stick) |
