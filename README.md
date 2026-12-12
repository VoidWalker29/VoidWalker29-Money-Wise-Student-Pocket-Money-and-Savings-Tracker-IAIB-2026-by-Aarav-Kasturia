# MoneyWise — Pocket Money and Savings Tracker

MoneyWise is a responsive, student-friendly pocket-money tracker. It helps students record income and expenses, set a savings goal, watch a monthly budget, and understand spending patterns. It works without an account or backend: personal finance records are kept in the browser.

## Live app

The judges can open the live MoneyWise application here. No login is required:

[Open MoneyWise](https://dapper-fudge-8ca7a9.netlify.app)

## Problem statement

Students often receive pocket money but have no simple way to see where it goes, plan for a purchase, or build consistent saving habits. MoneyWise provides a clear and private way to practise those skills.

## Objectives

- Make it easy to record and review money in and money out.
- Make spending patterns and useful totals understandable.
- Encourage practical goals, budgets, and no-spend habits.
- Keep the app accessible on phones, tablets, and desktop computers.
- Keep personal records on the user's own device.

## Features

### Mandatory features (F1–F6)

- **F1 — Add an entry:** Add or edit money-in and money-out records with date, category, positive amount, optional note, and validation. Future transaction dates are blocked.
- **F2 — Saved history:** Newest-first transaction history is saved in LocalStorage. The first launch includes clearly marked fictional demo records, which can be removed from Settings.
- **F3 — Edit and delete:** Change an existing record without duplicating it, or confirm before deleting. Totals, charts, alerts, and recommendations recalculate from the same transaction list.
- **F4 — Filter and search:** Combine note/category search, type, category, and inclusive start/end date filters.
- **F5 — Savings goal:** Create or edit a goal and see its target, target date, remaining amount, completion percentage, and progress bar.
- **F6 — Smart alerts:** Insights calculate a daily savings pace, top expense category share, and current-month spending from actual saved data. Completed and expired goals are handled separately.

### Bonus features

- **B1 — Monthly budget:** Set a monthly limit and see current-calendar-month spending, remaining budget, usage percentage, and 80% / 100% / over-limit alerts.
- **B2 — No-spend streak:** See the current and longest consecutive local-calendar-day streak and latest no-spend day. A date with any personal expense breaks a streak; future dates and fictional demo entries are ignored.
- **B3 — Savings badges:** First Step, Halfway Hero, Almost There, and Goal Crusher unlock at 25%, 50%, 75%, and 100% goal progress. Fictional demo entries and the fictional demo goal never unlock personal achievements.
- **B4 — MoneyWise Coach:** A local, rule-based recommendation engine reviews personal category totals, income versus expenses, the current goal, and the budget. Fictional demo transactions and a demo goal are excluded. It uses no external AI API.

### Other details

- Dashboard with totals, an expense doughnut chart, recent transactions, weekly/monthly spend, active goal, and smart insights.
- Settings for loading/removing fictional demo data, clearing history, or resetting all app data.
- Responsive navigation, touch-friendly forms, confirmation prompts, and keyboard-operable controls.
- Indian Rupee formatting (`INR`, `₹`) throughout.

## Technologies and dependencies

- React and React DOM — interface.
- JavaScript — calculations and application behaviour.
- CSS — responsive visual design.
- Chart.js and `react-chartjs-2` — expense doughnut chart.
- Vite and `@vitejs/plugin-react` — local development and production build.
- Node.js built-in test runner — calculation tests.

No authentication, backend database, paid API, or server-side finance storage is used. The app uses no icon package or external font service.

## Storage and savings calculation

The app saves one structured state object under the `moneywise-finance-v1` LocalStorage key. It contains transactions, the active goal, and the monthly budget. Each transaction has a stable ID, date, type, category, amount, note, and optional demo marker. Data from the previous `octurex-finance-v1` key is migrated automatically when the app opens.

For this single-goal student demo, **current savings means a positive available balance**: total money in minus total money out, with negative balances counted as ₹0 saved. This is clearly shown in the Savings Goals page. It is an estimate of money available for the active goal, not a separate bank or savings-account balance. Goal progress is capped at 100%.

Browser LocalStorage is device/browser-specific. Clearing browser site data may remove records, and records do not automatically sync to another device. The app is an educational budgeting tool, not a bank account or financial adviser.

## Screenshots

The screenshots below were captured from the running app using fictional demo data.

### Dashboard — desktop

![MoneyWise dashboard at desktop size](docs/screenshots/dashboard.png)

### Transactions — desktop

![MoneyWise transaction history at desktop size](docs/screenshots/transactions.png)

### Dashboard — small mobile

![MoneyWise dashboard at 390px mobile width](docs/screenshots/mobile-dashboard.png)

## Run locally (optional)

The live app link above is the version for judges and visitors. You do not need to run Vite locally to open that deployed site. These steps are included so the project can be developed or run from its source code.

Requirements: Node.js 18+ and npm.

```bash
npm install
npm run dev
```

Open the local address printed by Vite (normally `http://localhost:5173`). No account or API key is needed.

To create and preview a production build:

```bash
npm run build
npm run preview
```

## Testing

Run the calculation test suite:

```bash
npm test
```

Tests cover date validation, totals, category aggregation, goal progress and deadlines, inclusive weekly/monthly totals, budget thresholds, no-spend streaks, combined filters, and rejection of invalid/future stored transactions.

For the final demonstration, open the live app link in a private/incognito window and check it on a phone-sized screen. For development, you can also run the following manual checks locally:

1. Add valid income and expense entries; confirm blank, zero, negative, impossible, and future dates are rejected.
2. Refresh and reopen the app to check persistence and newest-first ordering.
3. Edit and delete entries, confirming the dashboard and recommendations change.
4. Combine search, type, category, and inclusive date filters.
5. Create and edit a goal; check completed and expired goal behaviour.
6. Test a budget at 80%, 100%, and over 100%; check streak and achievement updates.
7. Review the app at desktop, tablet, and small-phone widths.

## AI tools and app builders

**Emergent AI was used to help build the project**, as required for the competition submission. Codex also assisted with implementation and code review. All financial calculations and recommendations run locally in JavaScript; no AI service receives user transaction data.
