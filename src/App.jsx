import React, { useEffect, useMemo, useRef, useState } from "react";
import { Doughnut } from "react-chartjs-2";
import { ArcElement, Chart as ChartJS, Legend, Tooltip } from "chart.js";
import {
  BADGES,
  CHART_CATEGORIES,
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  STORAGE_KEY,
  calculateCategorySpend,
  calculateBudgetStatus,
  calculateAchievements,
  calculateGoal,
  calculateSummary,
  createSampleGoal,
  createSampleTransactions,
  dateKey,
  emptyState,
  filterTransactions,
  formatDate,
  formatMoney,
  getCoachRecommendations,
  getInsights,
  loadState,
  monthlyExpenses,
  normalizeState,
  roundMoney,
  weeklyExpenses,
} from "./logic.js";
import {
  Brand,
  EmptyState,
  FormError,
  Icon,
  Modal,
  PageHeading,
  PanelTitle,
  ProgressBar,
  StatCard,
  Toast,
  TransactionList,
} from "./components.jsx";

ChartJS.register(ArcElement, Tooltip, Legend);

const NAV_ITEMS = [
  { id: "dashboard", label: "Dashboard", icon: "dashboard" },
  { id: "transactions", label: "Transactions", icon: "transactions" },
  { id: "goals", label: "Savings goals", icon: "target" },
  { id: "budget", label: "Budget", icon: "budget" },
  { id: "coach", label: "Money coach", icon: "coach" },
  { id: "achievements", label: "Achievements", icon: "achievements" },
  { id: "settings", label: "Settings", icon: "settings" },
];

const PAGE_COPY = {
  dashboard: ["YOUR MONEY, IN FOCUS", "Dashboard", "A clear view of your money and the momentum you are building."],
  transactions: ["YOUR ACTIVITY", "Transactions", "Every entry, organised and ready to review."],
  goals: ["MAKE IT HAPPEN", "Savings goals", "Turn a big idea into a practical savings plan."],
  budget: ["SPEND WITH INTENTION", "Monthly budget", "A simple guardrail for this month's spending."],
  coach: ["A LITTLE MORE CLARITY", "Money coach", "Personalised observations based on your own records."],
  achievements: ["SMALL WINS ADD UP", "Achievements", "Celebrate progress, not perfection."],
  settings: ["YOUR DEVICE, YOUR DATA", "Settings", "Manage your local demo data and privacy preferences."],
};

function App() {
  const [data, setData] = useState(loadState);
  const [page, setPage] = useState("dashboard");
  const [modal, setModal] = useState(null);
  const [toast, setToast] = useState(null);
  const toastTimer = useRef(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(normalizeState(data)));
    } catch {
      showToast("Browser storage is unavailable. Your latest changes may not persist.", "error");
    }
    // The storage key is shared with loadState; keeping it here makes the save path easy to find.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data]);

  useEffect(() => {
    if (!modal) return undefined;
    const onKeyDown = (event) => {
      if (event.key === "Escape") setModal(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [modal]);

  function showToast(message, type = "success") {
    setToast({ message, type });
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 3800);
  }

  function startAdd() {
    setModal({ mode: "add", transaction: null });
  }

  function startEdit(transaction) {
    setModal({ mode: "edit", transaction });
  }

  function saveTransaction(formData) {
    const isEdit = modal?.mode === "edit";
    setData((current) => ({
      ...current,
      transactions: isEdit
        ? current.transactions.map((item) =>
            item.id === modal.transaction.id ? { ...item, ...formData, sample: false } : item,
          )
        : [{ ...formData, id: createId(), createdAt: Date.now(), sample: false }, ...current.transactions],
    }));
    setModal(null);
    showToast(isEdit ? "Transaction updated." : "Transaction added.");
  }

  function deleteTransaction(transaction) {
    const label = transaction.note || transaction.category;
    if (!window.confirm(`Delete “${label}” from your history? This cannot be undone.`)) return;
    setData((current) => ({
      ...current,
      transactions: current.transactions.filter((item) => item.id !== transaction.id),
    }));
    showToast("Transaction deleted.");
  }

  function saveGoal(goal) {
    setData((current) => ({ ...current, goal, goalIsSample: false }));
    showToast("Savings goal saved.");
  }

  function saveBudget(budget) {
    setData((current) => ({ ...current, budget }));
    showToast("Monthly budget saved.");
  }

  function clearSampleData() {
    const count = data.transactions.filter((item) => item.sample).length;
    const hasSampleGoal = Boolean(data.goal && data.goalIsSample);
    if (!count && !hasSampleGoal) {
      showToast("There are no fictional demo transactions to remove.", "error");
      return;
    }
    const detail = [
      count ? `${count} fictional demo transaction${count === 1 ? "" : "s"}` : "",
      hasSampleGoal ? "the fictional savings goal" : "",
    ].filter(Boolean).join(" and ");
    if (!window.confirm(`Remove ${detail}? Your own entries and goals will stay.`)) return;
    setData((current) => ({
      ...current,
      transactions: current.transactions.filter((item) => !item.sample),
      goal: current.goalIsSample ? null : current.goal,
      goalIsSample: false,
      hasLoadedSample: false,
    }));
    showToast("Fictional sample data removed.");
  }

  function loadDemoData() {
    if (data.transactions.some((item) => item.sample)) {
      showToast("Fictional sample transactions are already loaded.", "error");
      return;
    }
    setData((current) => ({
      ...current,
      transactions: [...createSampleTransactions(), ...current.transactions],
      goal: current.goal || createSampleGoal(),
      goalIsSample: current.goal ? current.goalIsSample : true,
      hasLoadedSample: true,
    }));
    showToast("Fictional sample data loaded.");
  }

  function clearAllTransactions() {
    if (!window.confirm("Clear all transaction history, including your own entries and demo data?")) return;
    setData((current) => ({ ...current, transactions: [], hasLoadedSample: false }));
    showToast("Transaction history cleared.");
  }

  function resetApplication() {
    if (!window.confirm("Reset all MoneyWise data on this browser? Transactions, goal, and budget will be cleared.")) return;
    setData(emptyState());
    showToast("Application data reset.");
    setPage("dashboard");
  }

  const totals = useMemo(() => calculateSummary(data.transactions), [data.transactions]);
  const copy = PAGE_COPY[page] || PAGE_COPY.dashboard;

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <Brand />
        <div className="sidebar-divider" />
        <p className="nav-caption">WORKSPACE</p>
        <nav className="side-nav" aria-label="Main navigation">
          {NAV_ITEMS.map((item) => (
            <button
              className={`nav-item${page === item.id ? " nav-item-active" : ""}`}
              key={item.id}
              type="button"
              onClick={() => setPage(item.id)}
              aria-current={page === item.id ? "page" : undefined}
            >
              <Icon name={item.icon} size={18} />
              <span>{item.label}</span>
              {page === item.id && <span className="nav-active-dot" />}
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="privacy-card">
            <span className="privacy-icon"><Icon name="shield" size={17} /></span>
            <div><strong>Private by design</strong><small>Your data stays on this device.</small></div>
          </div>
          <p className="sidebar-version">MONEYWISE <span>·</span> LOCAL EDITION</p>
        </div>
      </aside>

      <div className="app-main">
        <header className="topbar">
          <div className="mobile-brand"><Brand compact /></div>
          <div className="topbar-context">
            <span className="topbar-dot" />
            <span>PERSONAL FINANCE SPACE</span>
          </div>
          <div className="topbar-right">
            <span className="today-date">{new Intl.DateTimeFormat("en-IN", { weekday: "short", day: "numeric", month: "short" }).format(new Date())}</span>
            <button className="button button-primary button-small topbar-add" type="button" onClick={startAdd}>
              <Icon name="plus" size={16} /><span>Add transaction</span>
            </button>
          </div>
        </header>

        <nav className="mobile-nav" aria-label="Main navigation">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`mobile-nav-item${page === item.id ? " mobile-nav-active" : ""}`}
              aria-label={item.label}
              aria-current={page === item.id ? "page" : undefined}
              onClick={() => setPage(item.id)}
            >
              <Icon name={item.icon} size={18} />
              <span>{item.label}</span>
            </button>
          ))}
        </nav>

        <main className="main-content" key={page}>
          <PageHeading eyebrow={copy[0]} title={copy[1]} description={copy[2]} />
          {page === "dashboard" && <Dashboard data={data} totals={totals} onAdd={startAdd} onNavigate={setPage} onEdit={startEdit} onDelete={deleteTransaction} />}
          {page === "transactions" && <TransactionsPage transactions={data.transactions} onAdd={startAdd} onEdit={startEdit} onDelete={deleteTransaction} />}
          {page === "goals" && <GoalsPage data={data} totals={totals} onSave={saveGoal} />}
          {page === "budget" && <BudgetPage data={data} onSave={saveBudget} />}
          {page === "coach" && <CoachPage data={data} />}
          {page === "achievements" && <AchievementsPage data={data} />}
          {page === "settings" && (
            <SettingsPage
              data={data}
              onClearSamples={clearSampleData}
              onLoadSamples={loadDemoData}
              onClearTransactions={clearAllTransactions}
              onReset={resetApplication}
            />
          )}
          <footer className="page-footer">
            <span>MONEYWISE</span><span>{formatMoney(totals.balance)} available balance</span>
          </footer>
        </main>
      </div>

      {modal && (
        <TransactionModal
          mode={modal.mode}
          transaction={modal.transaction}
          onClose={() => setModal(null)}
          onSave={saveTransaction}
        />
      )}
      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}

function createId() {
  return globalThis.crypto?.randomUUID?.() || `tx-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function Dashboard({ data, totals, onAdd, onNavigate, onEdit, onDelete }) {
  const goal = calculateGoal(data.goal, data.transactions);
  const categories = calculateCategorySpend(data.transactions);
  const activeCategoryEntries = Object.entries(categories).filter(([, value]) => value > 0);
  const insights = getInsights(data.transactions, data.goal);
  const recent = [...data.transactions]
    .sort((a, b) => b.date.localeCompare(a.date) || (b.createdAt || 0) - (a.createdAt || 0) || b.id.localeCompare(a.id))
    .slice(0, 5);
  const monthSpend = monthlyExpenses(data.transactions);
  const weekSpend = weeklyExpenses(data.transactions);

  const chartData = {
    labels: activeCategoryEntries.map(([category]) => category),
    datasets: [{
      data: activeCategoryEntries.map(([, value]) => value),
      backgroundColor: ["#b9f45e", "#65d6aa", "#5599d1", "#a18be5", "#efb967", "#e57c8d", "#64748b"],
      borderColor: "#111c1b",
      borderWidth: 4,
      hoverOffset: 5,
    }],
  };
  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    cutout: "76%",
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: "#172321",
        borderColor: "#2b3a36",
        borderWidth: 1,
        titleColor: "#f2f5f0",
        bodyColor: "#c4d0cb",
        padding: 12,
        callbacks: { label: (context) => ` ${formatMoney(context.raw)}` },
      },
    },
  };

  return (
    <div className="page-content">
      <section className="welcome-banner">
        <div className="welcome-copy">
          <span className="welcome-kicker"><Icon name="sparkles" size={14} /> YOUR MONEY. YOUR MOMENTUM.</span>
          {(data.transactions.some((item) => item.sample) || data.goalIsSample) && <span className="demo-flag">FICTIONAL DEMO DATA</span>}
          <h2>Make every rupee <em>count.</em></h2>
          <p>Small choices today can create more room for what matters tomorrow.</p>
        </div>
        <button className="button button-light" type="button" onClick={onAdd}><Icon name="plus" size={17} /> Add a transaction</button>
        <div className="welcome-orbit" aria-hidden="true"><span /><span /><i /></div>
      </section>

      <section className="stats-grid" aria-label="Financial summary">
        <StatCard label="Money received" amount={formatMoney(totals.income)} icon="down" tone="mint" note="ALL TIME" />
        <StatCard label="Money spent" amount={formatMoney(totals.expenses)} icon="up" tone="coral" note="ALL TIME" />
        <StatCard label="Available balance" amount={formatMoney(totals.balance)} icon="wallet" tone="blue" note="IN − OUT" />
        <StatCard
          label="Goal progress"
          amount={goal ? `${Math.round(goal.percent)}%` : "—"}
          icon="target"
          tone="violet"
          note={goal ? `${goal.complete ? "GOAL REACHED" : "ACTIVE GOAL"}` : "NO GOAL YET"}
          progress={goal?.percent ?? 0}
        />
      </section>

      <section className="dashboard-grid">
        <article className="panel spending-panel">
          <PanelTitle title="Where it goes" subtitle="Expense breakdown by category" action={<button className="text-button" type="button" onClick={() => onNavigate("transactions")}>View activity <Icon name="arrow" size={14} /></button>} />
          {activeCategoryEntries.length ? (
            <div className="spending-content">
              <div className="chart-wrap">
                <Doughnut data={chartData} options={chartOptions} />
                <div className="chart-center"><span>TOTAL SPENT</span><strong>{formatMoney(totals.expenses)}</strong></div>
              </div>
              <div className="category-legend">
                {activeCategoryEntries
                  .sort((a, b) => b[1] - a[1])
                  .map(([category, amount], index) => (
                    <div className="legend-row" key={category}>
                      <span className="legend-dot" style={{ "--legend-color": chartData.datasets[0].backgroundColor[CHART_CATEGORIES.indexOf(category)] || chartData.datasets[0].backgroundColor[index] }} />
                      <span className="legend-category">{category}</span>
                      <strong>{formatMoney(amount)}</strong>
                    </div>
                  ))}
              </div>
            </div>
          ) : (
            <EmptyState title="Your chart starts here" text="Once you record an expense, you will see the categories that make up your spending." icon="budget" action={<button className="button button-secondary button-small" type="button" onClick={onAdd}><Icon name="plus" size={15} /> Add expense</button>} />
          )}
        </article>

        <article className="panel insight-panel">
          <PanelTitle title="Smart insights" subtitle="A few useful signals from your data" icon="sparkles" />
          <div className="insights-list">
            {insights.map((insight) => (
              <div className="insight-item" key={insight.title}>
                <span className={`insight-marker insight-marker-${insight.tone}`}><Icon name={insight.tone === "amber" ? "info" : "sparkles"} size={15} /></span>
                <div><strong>{insight.title}</strong><p>{insight.text}</p></div>
              </div>
            ))}
          </div>
          <button className="coach-link" type="button" onClick={() => onNavigate("coach")}>Explore your Money Coach <Icon name="arrow" size={15} /></button>
        </article>
      </section>

      <section className="dashboard-grid dashboard-grid-lower">
        <article className="panel recent-panel">
          <PanelTitle title="Recent transactions" subtitle="Your latest money moves" action={<button className="text-button" type="button" onClick={() => onNavigate("transactions")}>See all <Icon name="arrow" size={14} /></button>} />
          {recent.length ? <TransactionList transactions={recent} onEdit={onEdit} onDelete={onDelete} compact /> : (
            <EmptyState title="No transactions yet" text="Add your first entry to get a clearer picture of your money." action={<button className="button button-secondary button-small" type="button" onClick={onAdd}>Add transaction</button>} />
          )}
        </article>
        <article className="panel momentum-panel">
          <PanelTitle title="Your momentum" subtitle="A quick look at this week and month" icon="trend" />
          <div className="momentum-metrics">
            <div><span>THIS WEEK <small>LAST 7 DAYS</small></span><strong>{formatMoney(weekSpend)}</strong><i><Icon name="calendar" size={15} /> Spending</i></div>
            <div><span>THIS MONTH <small>CURRENT MONTH</small></span><strong>{formatMoney(monthSpend)}</strong><i><Icon name="budget" size={15} /> Spending</i></div>
          </div>
          <div className="momentum-note"><span className="momentum-note-icon"><Icon name="shield" size={16} /></span><p>These totals use recorded expenses only. Your information stays in this browser.</p></div>
          {data.goal && (
            <button className="goal-mini" type="button" onClick={() => onNavigate("goals")}>
              <span className="goal-mini-icon"><Icon name="target" size={17} /></span>
              <span className="goal-mini-copy"><small>{data.goalIsSample ? "FICTIONAL DEMO GOAL" : "ACTIVE SAVINGS GOAL"}</small><strong>{data.goal.name}</strong></span>
              <span className="goal-mini-percent">{Math.round(goal.percent)}%</span>
              <Icon name="chevron" size={16} />
            </button>
          )}
        </article>
      </section>
    </div>
  );
}

function TransactionModal({ mode, transaction, onClose, onSave }) {
  const [type, setType] = useState(transaction?.type || "expense");
  const [date, setDate] = useState(transaction?.date || dateKey());
  const [category, setCategory] = useState(transaction?.category || EXPENSE_CATEGORIES[0]);
  const [amount, setAmount] = useState(transaction ? String(transaction.amount) : "");
  const [note, setNote] = useState(transaction?.note || "");
  const [error, setError] = useState("");
  const categories = type === "income" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;

  function changeType(nextType) {
    setType(nextType);
    const nextOptions = nextType === "income" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
    if (!nextOptions.includes(category)) setCategory(nextOptions[0]);
  }

  function submit(event) {
    event.preventDefault();
    if (!date) return setError("Please choose a transaction date.");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !isDateReal(date)) return setError("Enter a real calendar date.");
    if (date > dateKey()) return setError("Future transactions are not allowed.");
    if (!type) return setError("Choose whether this is money in or money out.");
    if (!category || !categories.includes(category)) return setError("Choose a category.");
    const number = Number(amount);
    if (!amount.trim() || !Number.isFinite(number)) return setError("Enter an amount in rupees.");
    const roundedAmount = roundMoney(number);
    if (roundedAmount < 0.01) return setError("Amount must be at least ₹0.01.");
    if (note.length > 140) return setError("Keep the note under 140 characters.");
    onSave({ date, type, category, amount: roundedAmount, note: note.trim() });
  }

  return (
    <Modal
      title={mode === "edit" ? "Edit transaction" : "Add transaction"}
      subtitle={mode === "edit" ? "Update the details. This will change the existing record." : "Capture a money move while it is fresh."}
      onClose={onClose}
    >
      <form className="transaction-form" onSubmit={submit} noValidate>
        <div className="field-group">
          <label>Transaction type <span className="required">*</span></label>
          <div className="segmented-control">
            <button type="button" className={type === "income" ? "segment-active segment-income" : ""} onClick={() => changeType("income")} aria-pressed={type === "income"}>
              <Icon name="down" size={16} /> Money in
            </button>
            <button type="button" className={type === "expense" ? "segment-active segment-expense" : ""} onClick={() => changeType("expense")} aria-pressed={type === "expense"}>
              <Icon name="up" size={16} /> Money out
            </button>
          </div>
        </div>
        <div className="form-two-col">
          <div className="field-group">
            <label htmlFor="transaction-date">Date <span className="required">*</span></label>
            <input id="transaction-date" type="date" max={dateKey()} value={date} onChange={(event) => setDate(event.target.value)} required />
          </div>
          <div className="field-group">
            <label htmlFor="transaction-category">Category <span className="required">*</span></label>
            <select id="transaction-category" value={category} onChange={(event) => setCategory(event.target.value)} required>
              {categories.map((option) => <option key={option} value={option}>{option}</option>)}
            </select>
          </div>
        </div>
        <div className="field-group">
          <label htmlFor="transaction-amount">Amount <span className="required">*</span></label>
          <div className="money-input"><span>₹</span><input id="transaction-amount" type="number" min="0.01" step="0.01" inputMode="decimal" placeholder="0.00" value={amount} onChange={(event) => setAmount(event.target.value)} required /></div>
        </div>
        <div className="field-group">
          <label htmlFor="transaction-note">Note <span className="optional">OPTIONAL</span></label>
          <input id="transaction-note" type="text" maxLength="140" placeholder="e.g. Lunch with friends" value={note} onChange={(event) => setNote(event.target.value)} />
        </div>
        <FormError>{error}</FormError>
        <div className="modal-actions">
          <button className="button button-secondary" type="button" onClick={onClose}>Cancel</button>
          <button className="button button-primary" type="submit"><Icon name={mode === "edit" ? "check" : "plus"} size={16} />{mode === "edit" ? "Save changes" : "Save transaction"}</button>
        </div>
        <p className="form-footnote"><Icon name="shield" size={14} /> Saved only in this browser · No account needed</p>
      </form>
    </Modal>
  );
}

function isDateReal(value) {
  const [year, month, day] = value.split("-").map(Number);
  const test = new Date(year, month - 1, day, 12);
  return test.getFullYear() === year && test.getMonth() === month - 1 && test.getDate() === day;
}

function TransactionsPage({ transactions, onAdd, onEdit, onDelete }) {
  const [filters, setFilters] = useState({ query: "", type: "", category: "", startDate: "", endDate: "" });
  const visible = useMemo(() => filterTransactions(transactions, filters), [transactions, filters]);
  const hasFilters = Object.values(filters).some(Boolean);
  const dateError = filters.startDate && filters.endDate && filters.startDate > filters.endDate;
  const categories = [...new Set(transactions.map((item) => item.category))].sort();

  function updateFilter(key, value) {
    setFilters((current) => ({ ...current, [key]: value }));
  }

  function clearFilters() {
    setFilters({ query: "", type: "", category: "", startDate: "", endDate: "" });
  }

  return (
    <div className="page-content">
      <section className="panel transactions-panel">
        <PanelTitle
          title="Transaction history"
          subtitle={`${transactions.length} ${transactions.length === 1 ? "record" : "records"} saved on this device`}
          action={<button className="button button-primary button-small" type="button" onClick={onAdd}><Icon name="plus" size={15} /> Add entry</button>}
        />
        <div className="filter-toolbar">
          <label className="search-field"><Icon name="search" size={17} /><input type="search" placeholder="Search note or category" value={filters.query} onChange={(event) => updateFilter("query", event.target.value)} aria-label="Search note or category" /></label>
          <label className="filter-select"><span className="sr-only">Transaction type</span><select value={filters.type} onChange={(event) => updateFilter("type", event.target.value)}><option value="">All types</option><option value="income">Money in</option><option value="expense">Money out</option></select></label>
          <label className="filter-select"><span className="sr-only">Category</span><select value={filters.category} onChange={(event) => updateFilter("category", event.target.value)}><option value="">All categories</option>{categories.map((item) => <option value={item} key={item}>{item}</option>)}</select></label>
          <label className="filter-date"><span>FROM</span><input aria-label="Start date" type="date" value={filters.startDate} onChange={(event) => updateFilter("startDate", event.target.value)} /></label>
          <label className="filter-date"><span>TO</span><input aria-label="End date" type="date" value={filters.endDate} onChange={(event) => updateFilter("endDate", event.target.value)} /></label>
          <button className="clear-filter-button" type="button" onClick={clearFilters} disabled={!hasFilters}>Clear filters</button>
        </div>
        {dateError && <p className="filter-error" role="alert">The start date must be on or before the end date.</p>}
        <div className="results-line"><span>{dateError ? 0 : visible.length} matching {visible.length === 1 ? "entry" : "entries"}</span>{hasFilters && <span>Filters update as you type</span>}</div>
        {transactions.length === 0 && !hasFilters ? (
          <EmptyState title="Your history is ready" text="Add your first transaction to start understanding where your money comes from and where it goes." icon="transactions" action={<button className="button button-primary button-small" type="button" onClick={onAdd}><Icon name="plus" size={15} /> Add your first entry</button>} />
        ) : dateError ? (
          <EmptyState title="Check the date range" text="Adjust the start and end dates to see matching transactions." icon="calendar" />
        ) : (
          <TransactionList transactions={visible} onEdit={onEdit} onDelete={onDelete} />
        )}
      </section>
      <div className="info-strip"><Icon name="info" size={16} /><p>Transactions are sorted newest first. Editing a record updates all totals and insights automatically.</p></div>
    </div>
  );
}

function GoalsPage({ data, totals, onSave }) {
  const existing = data.goal;
  const [name, setName] = useState(existing?.name || "");
  const [target, setTarget] = useState(existing ? String(existing.target) : "");
  const [date, setDate] = useState(existing?.date || "");
  const [error, setError] = useState("");
  const stats = calculateGoal(existing, data.transactions);

  useEffect(() => {
    setName(existing?.name || "");
    setTarget(existing ? String(existing.target) : "");
    setDate(existing?.date || "");
  }, [existing?.name, existing?.target, existing?.date]);

  function submit(event) {
    event.preventDefault();
    if (!name.trim()) return setError("Give your goal a name.");
    const amount = Number(target);
    if (!target.trim() || !Number.isFinite(amount) || roundMoney(amount) < 0.01) return setError("Target amount must be at least ₹0.01.");
    if (!date || !isDateReal(date)) return setError("Choose a valid target date.");
    setError("");
    onSave({ name: name.trim(), target: roundMoney(amount), date });
  }

  return (
    <div className="page-content">
      <section className="goal-feature panel">
        <div className="goal-feature-top">
          <span className="goal-symbol"><Icon name="target" size={24} /></span>
          <span className={`goal-status${stats?.complete ? " goal-status-done" : ""}`}>{data.goalIsSample ? "FICTIONAL DEMO GOAL" : existing ? (stats?.complete ? "TARGET REACHED" : stats?.expired ? "DATE PASSED" : "IN PROGRESS") : "READY WHEN YOU ARE"}</span>
        </div>
        {existing ? (
          <>
            <div className="goal-feature-title"><div><p className="eyebrow">CURRENT SAVINGS GOAL</p><h2>{existing.name}</h2></div><strong>{Math.round(stats.percent)}<span>%</span></strong></div>
            <ProgressBar value={stats.percent} label="Savings goal progress" />
            <div className="goal-amount-grid">
              <div><span>CURRENT SAVINGS</span><strong>{formatMoney(stats.saved)}</strong></div>
              <div><span>TARGET AMOUNT</span><strong>{formatMoney(existing.target)}</strong></div>
              <div><span>STILL TO GO</span><strong>{formatMoney(stats.remaining)}</strong></div>
              <div><span>TARGET DATE</span><strong>{formatDate(existing.date)}</strong></div>
            </div>
            <div className={`goal-plan-note${stats.expired ? " goal-plan-note-warn" : ""}`}>
              <span><Icon name={stats.complete ? "check" : stats.expired ? "info" : "calendar"} size={17} /></span>
              <p>
                {stats.complete
                  ? `Well done — your available savings meet the ${existing.name} target.`
                  : stats.expired
                    ? `The target date has passed. Update your plan; ${formatMoney(stats.remaining)} remains.`
                    : stats.daysRemaining === 0
                      ? `Your plan calls for ${formatMoney(stats.daily)} more today to reach this goal.`
                      : `To reach this goal by ${formatDate(existing.date)}, aim for about ${formatMoney(stats.daily)} per day.`}
              </p>
            </div>
          </>
        ) : (
          <div className="goal-empty-copy"><p className="eyebrow">A GOAL MAKES SAVING FEEL REAL</p><h2>What are you working towards?</h2><p>Set a target and see the next step clearly. Your progress starts at ₹0 until your available balance grows.</p></div>
        )}
      </section>

      <section className="goal-editor-grid">
        <article className="panel goal-form-panel">
          <PanelTitle title={existing ? "Adjust your plan" : "Create a savings goal"} subtitle="Change any detail whenever your plan changes." icon="edit" />
          <form className="standard-form" onSubmit={submit} noValidate>
            <div className="field-group"><label htmlFor="goal-name">Goal name <span className="required">*</span></label><input id="goal-name" maxLength="48" placeholder="e.g. New headphones" value={name} onChange={(event) => setName(event.target.value)} /></div>
            <div className="field-group"><label htmlFor="goal-target">Target amount <span className="required">*</span></label><div className="money-input"><span>₹</span><input id="goal-target" type="number" min="0.01" step="0.01" inputMode="decimal" placeholder="3,000" value={target} onChange={(event) => setTarget(event.target.value)} /></div></div>
            <div className="field-group"><label htmlFor="goal-date">Target date <span className="required">*</span></label><input id="goal-date" type="date" value={date} onChange={(event) => setDate(event.target.value)} /></div>
            <FormError>{error}</FormError>
            <button className="button button-primary" type="submit"><Icon name="check" size={16} /> Save goal</button>
          </form>
        </article>
        <article className="panel goal-method-panel">
          <PanelTitle title="How progress is calculated" subtitle="A transparent, simple rule" icon="info" />
          <div className="method-highlight"><span className="method-equals">₹</span><p><strong>Current savings</strong><br />Positive available balance = total money in minus total money out. A negative balance counts as ₹0 saved.</p></div>
          <p className="method-text">For this single-goal demo, the app treats any positive available balance as money available for your active goal. This is an estimate, not a separate bank balance. Progress is capped at 100%.</p>
          <div className="method-example"><span>YOUR CURRENT AVAILABLE BALANCE</span><strong>{formatMoney(totals.balance)}</strong><small>Only a positive balance contributes to goal progress.</small></div>
        </article>
      </section>
    </div>
  );
}

function BudgetPage({ data, onSave }) {
  const [amount, setAmount] = useState(data.budget ? String(data.budget) : "");
  const [error, setError] = useState("");
  useEffect(() => setAmount(data.budget ? String(data.budget) : ""), [data.budget]);
  const { spent, percent, remaining, state: budgetState } = calculateBudgetStatus(monthlyExpenses(data.transactions), data.budget);

  function submit(event) {
    event.preventDefault();
    const value = Number(amount);
    if (!amount.trim() || !Number.isFinite(value) || roundMoney(value) < 0.01) return setError("Enter a budget of at least ₹0.01.");
    setError("");
    onSave(roundMoney(value));
  }

  let alert = null;
  if (data.budget > 0) {
    if (budgetState === "over") alert = { tone: "danger", title: "Over your monthly limit", text: `You've gone ${formatMoney(spent - data.budget)} over this month's budget.` };
    else if (budgetState === "reached") alert = { tone: "danger", title: "Budget fully used", text: "Your recorded expenses have reached the monthly limit." };
    else if (budgetState === "warning") alert = { tone: "amber", title: "Approaching your limit", text: "You have used at least 80% of the monthly budget. Check what remains before spending more." };
    else alert = { tone: "green", title: "You're within your plan", text: "Your current recorded expenses are below 80% of the monthly budget." };
  }

  return (
    <div className="page-content">
      <section className="budget-hero panel">
        <div className="budget-hero-copy">
          <span className="eyebrow">CURRENT CALENDAR MONTH</span>
          <h2>{new Intl.DateTimeFormat("en-IN", { month: "long", year: "numeric" }).format(new Date())}</h2>
          <p>Only money-out transactions dated in this month count toward your budget.</p>
        </div>
        <div className="budget-hero-total"><span>MONTHLY SPENDING</span><strong>{formatMoney(spent)}</strong></div>
      </section>

      <div className="budget-page-grid">
        <article className="panel budget-tracker">
          <PanelTitle title="Budget tracker" subtitle="Your plan against recorded spending" icon="budget" />
          {data.budget > 0 ? (
            <>
              <div className="budget-amount-row"><div><span>SPENT SO FAR</span><strong>{formatMoney(spent)}</strong></div><div><span>MONTHLY LIMIT</span><strong>{formatMoney(data.budget)}</strong></div></div>
              <div className="budget-progress-label"><span>{Math.min(999, percent).toFixed(0)}% used</span><span>{remaining >= 0 ? `${formatMoney(remaining)} left` : `${formatMoney(Math.abs(remaining))} over`}</span></div>
              <ProgressBar value={percent} label="Monthly budget used" />
              {alert && <div className={`budget-alert budget-alert-${alert.tone}`}><span><Icon name={alert.tone === "danger" ? "info" : alert.tone === "amber" ? "calendar" : "check"} size={17} /></span><div><strong>{alert.title}</strong><p>{alert.text}</p></div></div>}
              <div className="budget-footnote"><Icon name="info" size={15} /> Budget percentage can exceed 100% when you spend over the limit.</div>
            </>
          ) : (
            <EmptyState title="Set your first limit" text="Choose a monthly spending amount and MoneyWise will track how much you have used." icon="budget" />
          )}
        </article>
        <article className="panel budget-edit-panel">
          <PanelTitle title={data.budget ? "Edit monthly limit" : "Set monthly limit"} subtitle="A flexible guide, not a restriction." icon="edit" />
          <form className="standard-form" onSubmit={submit} noValidate>
            <div className="field-group"><label htmlFor="monthly-budget">Monthly spending limit</label><div className="money-input"><span>₹</span><input id="monthly-budget" type="number" min="0.01" step="0.01" inputMode="decimal" placeholder="5,000" value={amount} onChange={(event) => setAmount(event.target.value)} /></div></div>
            <FormError>{error}</FormError>
            <button className="button button-primary" type="submit"><Icon name="check" size={16} /> Save budget</button>
          </form>
          <div className="budget-rule"><span className="budget-rule-icon"><Icon name="shield" size={17} /></span><p>Your budget and spending details are stored only in this browser.</p></div>
        </article>
      </div>
    </div>
  );
}

function CoachPage({ data }) {
  const personalTransactions = data.transactions.filter((item) => !item.sample);
  const recommendations = getCoachRecommendations(data.transactions, data.goal, data.budget, data.goalIsSample);
  const { income, expenses, balance } = calculateSummary(personalTransactions);
  return (
    <div className="page-content">
      <section className="coach-intro panel">
        <div className="coach-avatar"><Icon name="coach" size={25} /></div>
        <div><span className="coach-label"><span className="online-dot" /> MONEYWISE COACH · RULE-BASED</span><h2>Here’s what your numbers are telling you.</h2><p>Practical suggestions from your own entries; fictional demo data is excluded.</p></div>
        <span className="coach-private"><Icon name="shield" size={15} /> PRIVATE</span>
      </section>

      <section className="coach-summary-grid">
        <div className="coach-summary"><span>RECORDED INCOME</span><strong>{formatMoney(income)}</strong></div>
        <div className="coach-summary"><span>RECORDED EXPENSES</span><strong>{formatMoney(expenses)}</strong></div>
        <div className="coach-summary"><span>AVAILABLE BALANCE</span><strong className={balance < 0 ? "negative-text" : ""}>{formatMoney(balance)}</strong></div>
      </section>

      <section className="panel coach-conversation">
        <PanelTitle title="Your money check-in" subtitle="Suggestions only — not financial guarantees." icon="sparkles" />
        <div className="coach-messages">
          <div className="coach-message coach-message-assistant">
            <span className="message-avatar"><Icon name="coach" size={16} /></span>
            <div className="message-content">
              <span className="message-author">MONEYWISE COACH <small>JUST NOW · BASED ON SAVED DATA</small></span>
              <p>{personalTransactions.length ? "I reviewed your recorded activity. Here are a few patterns and ideas you may find useful." : "Add a personal transaction to explore your patterns. Fictional demo entries are ignored; your data stays on this device."}</p>
            </div>
          </div>
          {recommendations.map((item, index) => (
            <div className="coach-message coach-recommendation" key={`${item.title}-${index}`}>
              <span className="recommendation-icon"><Icon name={item.icon} size={17} /></span>
              <div className="message-content"><strong>{item.title}</strong><p>{item.text}</p><small>BASED ON YOUR SAVED RECORDS · SUGGESTION ONLY</small></div>
            </div>
          ))}
          <div className="coach-disclaimer"><Icon name="info" size={15} /><span>This is a simple on-device rules engine, not a person or a financial adviser. It does not guarantee savings or future results.</span></div>
        </div>
      </section>
      <div className="info-strip"><Icon name="shield" size={16} /><p>No external AI API is used. Your personal finance data is not sent to a server.</p></div>
    </div>
  );
}

function AchievementsPage({ data }) {
  const achievementData = calculateAchievements(data.goal, data.transactions, data.goalIsSample);
  const { goal, progress: percent, streak, unlocked, next: nextBadge, nextProgress } = achievementData;
  const streakMilestones = [3, 7, 14, 30];
  const nextStreak = streakMilestones.find((milestone) => streak.current < milestone);

  return (
    <div className="page-content">
      <section className="achievement-overview panel">
        <div className="achievement-overview-copy"><span className="eyebrow">PROGRESS THAT ADDS UP</span><h2>{unlocked.length ? `${unlocked.length} milestone${unlocked.length === 1 ? "" : "s"} unlocked` : "Every goal starts with a first step"}</h2><p>{goal ? `Your ${goal.name} goal is ${Math.round(percent)}% complete.` : "Set your own savings goal to start unlocking progress milestones."}</p></div>
        <div className="achievement-ring"><strong>{Math.round(percent)}<small>%</small></strong><span>GOAL</span></div>
      </section>

      <section className="panel badges-panel">
        <PanelTitle title="Savings milestones" subtitle="Badges unlock automatically as your goal progresses" icon="achievements" />
        {goal ? (
          <div className="badge-grid">
            {BADGES.map((badge, index) => {
              const isUnlocked = percent >= badge.percent;
              return (
                <article className={`badge-card${isUnlocked ? " badge-card-unlocked" : ""}`} key={badge.name}>
                  <div className="badge-art"><span>{isUnlocked ? <Icon name="check" size={23} /> : <Icon name="shield" size={22} />}</span><small>{String(index + 1).padStart(2, "0")}</small></div>
                  <span className={`badge-state${isUnlocked ? " badge-state-unlocked" : ""}`}>{isUnlocked ? "UNLOCKED" : `${badge.percent}% MILESTONE`}</span>
                  <h3>{badge.name}</h3><p>{badge.description}</p>
                </article>
              );
            })}
          </div>
        ) : <EmptyState title="Set a savings goal to begin" text="Achievements use your own goal and non-demo entries only. Fictional sample data never unlocks badges." icon="achievements" />}
        {goal && nextBadge && <div className="next-achievement"><span className="next-achievement-icon"><Icon name="target" size={17} /></span><p><strong>Next up: {nextBadge.name}</strong><br />Keep building toward {nextBadge.percent}% progress. Current progress: {percent.toFixed(1)}%.</p><ProgressBar value={nextProgress} label="Progress to next badge" /></div>}
        {goal && !nextBadge && <div className="all-unlocked"><Icon name="check" size={16} /> All savings milestones unlocked. Wonderful work.</div>}
      </section>

      <section className="panel streak-panel">
        <PanelTitle title="No-spend streak" subtitle="Calendar days with no recorded expense" icon="moon" />
        <div className="streak-stats">
          <div className="streak-number"><strong>{streak.current}</strong><span>CURRENT<br />DAYS</span></div>
          <div><span className="streak-stat-label">LONGEST STREAK</span><strong>{streak.longest} days</strong></div>
          <div><span className="streak-stat-label">LATEST NO-SPEND DAY</span><strong>{streak.lastNoSpendDate ? formatDate(streak.lastNoSpendDate) : "—"}</strong></div>
          <div className="streak-next"><span className="streak-stat-label">NEXT MILESTONE</span><strong>{nextStreak ? `${nextStreak} days` : "30+ reached"}</strong></div>
        </div>
        <div className="streak-milestones">{streakMilestones.map((milestone) => <span className={streak.longest >= milestone ? "milestone-done" : ""} key={milestone}><Icon name={streak.longest >= milestone ? "check" : "moon"} size={14} /> {milestone} days</span>)}</div>
        <p className="streak-note">A day with a personal money-out entry breaks the streak. Fictional demo entries and future days are never counted.</p>
      </section>
    </div>
  );
}

function SettingsPage({ data, onClearSamples, onLoadSamples, onClearTransactions, onReset }) {
  const sampleCount = data.transactions.filter((item) => item.sample).length;
  const hasSampleData = sampleCount > 0 || Boolean(data.goal && data.goalIsSample);
  return (
    <div className="page-content settings-content">
      <section className="settings-privacy panel">
        <span className="settings-shield"><Icon name="shield" size={25} /></span>
        <div><span className="eyebrow">LOCAL-FIRST FINANCE</span><h2>Your money details stay close to home.</h2><p>MoneyWise does not need an account. Your transactions, goal and budget are saved in this browser’s LocalStorage.</p></div>
        <span className="local-status"><i /> ON THIS DEVICE</span>
      </section>

      <section className="settings-grid">
        <article className="panel settings-card">
          <PanelTitle title="Preferences" subtitle="How values are displayed" icon="settings" />
          <div className="setting-row"><div><strong>Currency</strong><small>Used for every amount in the application.</small></div><span className="setting-value">INR <b>₹</b></span></div>
          <div className="setting-row"><div><strong>Storage</strong><small>Browser LocalStorage on this device.</small></div><span className="storage-chip"><Icon name="shield" size={14} /> LOCAL</span></div>
          <div className="setting-row"><div><strong>Account</strong><small>No login or registration is required.</small></div><span className="storage-chip">NOT REQUIRED</span></div>
        </article>

        <article className="panel settings-card">
          <PanelTitle title="Fictional demo data" subtitle="Clearly marked examples for a first look" icon="sparkles" />
          <div className="sample-summary"><span className="sample-summary-icon"><Icon name="transactions" size={17} /></span><p><strong>{sampleCount} demo {sampleCount === 1 ? "entry" : "entries"}{data.goalIsSample ? " + sample goal" : ""} loaded</strong><small>Fictional transactions are marked DEMO in your history.</small></p></div>
          <div className="settings-button-row">
            <button className="button button-secondary" type="button" onClick={onLoadSamples} disabled={hasSampleData}><Icon name="plus" size={15} /> Load demo data</button>
            <button className="button button-quiet-danger" type="button" onClick={onClearSamples} disabled={!hasSampleData}>Remove demo data</button>
          </div>
        </article>

        <article className="panel settings-card settings-danger-card">
          <PanelTitle title="Data controls" subtitle="These actions cannot be undone" icon="trash" />
          <div className="setting-row"><div><strong>Clear transaction history</strong><small>Removes all transactions, but keeps your goal and budget.</small></div><button className="button button-outline-danger button-small" type="button" disabled={!data.transactions.length} onClick={onClearTransactions}>Clear history</button></div>
          <div className="setting-row"><div><strong>Reset all application data</strong><small>Clears every transaction, goal and monthly budget.</small></div><button className="button button-danger button-small" type="button" onClick={onReset}>Reset app</button></div>
        </article>

        <article className="panel settings-card storage-explainer">
          <PanelTitle title="About browser storage" subtitle="A few things worth knowing" icon="info" />
          <ul>
            <li><Icon name="check" size={15} /><span>Data remains after refreshes and browser restarts on this device.</span></li>
            <li><Icon name="check" size={15} /><span>Clearing browser site data may remove your MoneyWise records.</span></li>
            <li><Icon name="check" size={15} /><span>Other devices do not automatically share this data.</span></li>
            <li><Icon name="check" size={15} /><span>Do not use this student budgeting demo as a bank account.</span></li>
          </ul>
        </article>
      </section>
      <div className="info-strip"><Icon name="shield" size={16} /><p>No backend database, login, paid service or external AI API is used.</p></div>
    </div>
  );
}

export default App;
