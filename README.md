# TRIGGERXBT — Trading Journal & Analytics Terminal

A 100% client-side, local-first trading journal and performance analytics dashboard built with a **Modern Dark Terminal** interface. All trade logs and settings are stored locally in `localStorage` with optional cross-device synchronization via **Puter.js**.

## Key Features

- **Advanced Trade Logging & Editing**:
  - Instrument presets, Direction (`LONG` / `SHORT`), Market Session (`London`, `New York`, `Overlap`, `Asia`, `Crypto 24/7`), Timeframe, Order Type, and Market Condition.
  - Multi-target Take Profits (`TP1`, `TP2`, `TP3`) with allocation `%`, hit checkboxes, live planned/exit R-multiple calculations, and Fee `%` tracking.
  - Strategy / Setup tags, Confluence checklist, Emotional state & Mistake tags, and 1–5★ execution rating.
  - Pre-trade thesis, post-trade review, TradingView chart links, and auto-compressed Before/After chart screenshot attachments.
- **Performance Analytics Dashboard**:
  - Net R-Multiples, Net % Gain, Win Rate, Profit Factor, Expectancy, Max Drawdown, Win/Loss streaks, and execution rating averages.
  - Cumulative Equity Curve (`R` or `%`), Outcome Donut, Recent Trade Returns bar chart, and Edge Attribution breakdowns by Pair, Setup, Session, and Direction.
- **Monthly Reports & PNG Studio**:
  - **Full Journal PDF**: A4 landscape execution ledger with monthly KPI cards and all logged trade parameters.
  - **Aesthetic Performance Analysis PNG**: High-DPI (`1600x900` 16:9 Wide or `1080x1350` 4:5 Portrait) social-ready recap card with live preview, customizable handle/theme, and vector equity curve.
- **Seamless Legacy Data Preservation**:
  - Automatically loads and upgrades existing `txbt_tr` (`localStorage`) and `txbt_data` (Puter KV) records without losing historical trades or PIN (`txbt_pw`), and supports importing legacy JSON backups.

## Local Execution

```bash
npx http-server
```
Then open `http://localhost:8080`.
