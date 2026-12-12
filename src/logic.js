export const STORAGE_KEY = "moneywise-finance-v1";
const LEGACY_STORAGE_KEY = "octurex-finance-v1";

export const EXPENSE_CATEGORIES = [
  "Food & Snacks",
  "Travel",
  "Books & Education",
  "Entertainment",
  "Shopping",
  "Other",
];

export const INCOME_CATEGORIES = ["Pocket Money", "Gift", "Allowance", "Other"];
export const CHART_CATEGORIES = [...INCOME_CATEGORIES.slice(0, 1), ...EXPENSE_CATEGORIES];

export const BADGES = [
  { name: "First Step", percent: 25, description: "Reach 25% of a savings goal." },
  { name: "Halfway Hero", percent: 50, description: "Reach the halfway point." },
  { name: "Almost There", percent: 75, description: "Complete three quarters of your goal." },
  { name: "Goal Crusher", percent: 100, description: "Reach your savings target." },
];

export function getSavingsMilestones(progress) {
  const percent = Math.min(100, Math.max(0, Number.isFinite(progress) ? progress : 0));
  const unlocked = BADGES.filter((badge) => percent >= badge.percent);
  const next = BADGES.find((badge) => percent < badge.percent) || null;
  return {
    unlocked,
    next,
    nextProgress: next ? Math.min(100, (percent / next.percent) * 100) : 100,
  };
}

export function calculateAchievements(goal, transactions, goalIsSample = false) {
  const personalTransactions = transactions.filter((item) => !item.sample);
  const personalGoal = goalIsSample ? null : goal;
  const goalStats = calculateGoal(personalGoal, personalTransactions);
  const progress = goalStats?.percent || 0;
  return {
    transactions: personalTransactions,
    goal: personalGoal,
    goalStats,
    progress,
    ...getSavingsMilestones(progress),
    streak: calculateStreak(personalTransactions),
  };
}

export function dateKey(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function dateOffset(days) {
  return shiftDateKey(dateKey(), days);
}

export function shiftDateKey(value, days) {
  if (!isValidDateKey(value)) return dateKey();
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day + days));
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}-${String(date.getUTCDate()).padStart(2, "0")}`;
}

export function isValidDateKey(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(year, month - 1, day, 12);
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
}

export function calendarDayDifference(fromKey, toKey) {
  if (!isValidDateKey(fromKey) || !isValidDateKey(toKey)) return 0;
  const [fy, fm, fd] = fromKey.split("-").map(Number);
  const [ty, tm, td] = toKey.split("-").map(Number);
  const from = Date.UTC(fy, fm - 1, fd);
  const to = Date.UTC(ty, tm - 1, td);
  return Math.round((to - from) / 86400000);
}

export function formatDate(value, options = { day: "numeric", month: "short", year: "numeric" }) {
  if (!isValidDateKey(value)) return "—";
  const [year, month, day] = value.split("-").map(Number);
  return new Intl.DateTimeFormat("en-IN", options).format(new Date(year, month - 1, day, 12));
}

export function formatMoney(value, compact = false) {
  const amount = Number.isFinite(Number(value)) ? Number(value) : 0;
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
    notation: compact && Math.abs(amount) >= 100000 ? "compact" : "standard",
  }).format(amount);
}

function formatAlertMoney(value) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(roundMoney(value));
}

export function roundMoney(value) {
  return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
}

function sumAmounts(items) {
  const cents = items.reduce((sum, item) => sum + Math.round(Number(item.amount) * 100), 0);
  return cents / 100;
}

export function createSampleTransactions() {
  return [
    { id: "demo-income-1", date: dateOffset(-12), type: "income", category: "Pocket Money", amount: 2000, note: "Monthly pocket money", sample: true },
    { id: "demo-income-2", date: dateOffset(-8), type: "income", category: "Gift", amount: 500, note: "Birthday gift", sample: true },
    { id: "demo-income-3", date: dateOffset(-3), type: "income", category: "Allowance", amount: 1000, note: "Extra allowance", sample: true },
    { id: "demo-expense-1", date: dateOffset(-7), type: "expense", category: "Food & Snacks", amount: 350, note: "Snacks after class", sample: true },
    { id: "demo-expense-2", date: dateOffset(-5), type: "expense", category: "Travel", amount: 250, note: "Bus fare", sample: true },
    { id: "demo-expense-3", date: dateOffset(-4), type: "expense", category: "Books & Education", amount: 400, note: "Notebook and pens", sample: true },
    { id: "demo-expense-4", date: dateOffset(-2), type: "expense", category: "Entertainment", amount: 200, note: "Movie rental", sample: true },
    { id: "demo-expense-5", date: dateOffset(-1), type: "expense", category: "Food & Snacks", amount: 180, note: "Juice with friends", sample: true },
  ].map((item) => ({
    ...item,
    createdAt: new Date(`${item.date}T12:00:00`).getTime(),
  }));
}

export function createSampleGoal() {
  return { name: "New Headphones", target: 3000, date: dateOffset(55) };
}

export function emptyState() {
  return { transactions: [], goal: null, goalIsSample: false, budget: 0, hasLoadedSample: false };
}

function validTransaction(item) {
  const categories = item?.type === "income" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
  return Boolean(
    item &&
      typeof item.id === "string" &&
      item.id &&
      isValidDateKey(item.date) &&
      item.date <= dateKey() &&
      ["income", "expense"].includes(item.type) &&
      categories.includes(item.category) &&
      Number.isFinite(Number(item.amount)) &&
      roundMoney(Number(item.amount)) >= 0.01 &&
      (!item.note || typeof item.note === "string"),
  );
}

export function normalizeState(value) {
  if (!value || typeof value !== "object") return emptyState();
  const transactions = Array.isArray(value.transactions)
    ? value.transactions.filter(validTransaction).map((item) => ({
        id: item.id,
        date: item.date,
        type: item.type,
        category: item.category,
        amount: roundMoney(Number(item.amount)),
        note: String(item.note || "").slice(0, 140),
        createdAt: Number.isFinite(Number(item.createdAt)) ? Number(item.createdAt) : 0,
        sample: Boolean(item.sample),
      }))
    : [];
  const goalIsValid =
    value.goal &&
    typeof value.goal.name === "string" &&
    value.goal.name.trim() &&
    Number.isFinite(Number(value.goal.target)) &&
    roundMoney(Number(value.goal.target)) >= 0.01 &&
    isValidDateKey(value.goal.date);

  return {
    transactions,
    goal: goalIsValid
      ? { name: value.goal.name.trim().slice(0, 48), target: roundMoney(Number(value.goal.target)), date: value.goal.date }
      : null,
    goalIsSample: Boolean(goalIsValid && value.goalIsSample),
    budget: Number.isFinite(Number(value.budget)) && roundMoney(Number(value.budget)) >= 0.01 ? roundMoney(Number(value.budget)) : 0,
    hasLoadedSample: Boolean(value.hasLoadedSample),
  };
}

export function loadState() {
  try {
    let raw = localStorage.getItem(STORAGE_KEY);
    if (raw === null) {
      // Keep existing browser data when upgrading from the previous OCTUREX name.
      raw = localStorage.getItem(LEGACY_STORAGE_KEY);
      if (raw !== null) {
        const migratedState = normalizeState(JSON.parse(raw));
        localStorage.setItem(STORAGE_KEY, JSON.stringify(migratedState));
        return migratedState;
      }
      return {
        transactions: createSampleTransactions(),
        goal: createSampleGoal(),
        goalIsSample: true,
        budget: 0,
        hasLoadedSample: true,
      };
    }
    return normalizeState(JSON.parse(raw));
  } catch {
    return emptyState();
  }
}

export function calculateSummary(transactions) {
  const income = sumAmounts(transactions.filter((item) => item.type === "income"));
  const expenses = sumAmounts(transactions.filter((item) => item.type === "expense"));
  return {
    income,
    expenses,
    balance: (Math.round(income * 100) - Math.round(expenses * 100)) / 100,
  };
}

export function calculateCategorySpend(transactions) {
  const cents = Object.fromEntries(CHART_CATEGORIES.map((category) => [category, 0]));
  transactions
    .filter((item) => item.type === "expense")
    .forEach((item) => {
      const category = cents[item.category] === undefined ? "Other" : item.category;
      cents[category] += Math.round(item.amount * 100);
    });
  const totals = Object.fromEntries(Object.entries(cents).map(([category, value]) => [category, value / 100]));
  return totals;
}

export function calculateGoal(goal, transactions, today = dateKey()) {
  if (!goal) return null;
  const { balance } = calculateSummary(transactions);
  // This app explicitly treats a positive available balance as money available to fund the one active goal.
  const saved = Math.max(0, balance);
  const remaining = roundMoney(Math.max(0, goal.target - saved));
  const percent = goal.target > 0 ? Math.min(100, (saved / goal.target) * 100) : 0;
  const daysRemaining = calendarDayDifference(today, goal.date);
  return {
    saved,
    remaining,
    percent,
    complete: remaining === 0,
    expired: remaining > 0 && daysRemaining < 0,
    daysRemaining,
    daily: remaining > 0 && daysRemaining >= 0 ? roundMoney(remaining / Math.max(1, daysRemaining)) : 0,
  };
}

export function monthlyExpenses(transactions, monthDate = new Date()) {
  const year = monthDate.getFullYear();
  const month = monthDate.getMonth();
  return sumAmounts(transactions
    .filter((item) => {
      if (item.type !== "expense" || !isValidDateKey(item.date)) return false;
      const [txYear, txMonth] = item.date.split("-").map(Number);
      return txYear === year && txMonth - 1 === month;
    })
    );
}

export function calculateBudgetStatus(spent, budget) {
  const safeSpent = Number.isFinite(spent) ? roundMoney(spent) : 0;
  const safeBudget = Number.isFinite(budget) && budget > 0 ? roundMoney(budget) : 0;
  const percent = safeBudget ? (safeSpent / safeBudget) * 100 : 0;
  const state = !safeBudget ? "unset" : percent > 100 ? "over" : percent >= 100 ? "reached" : percent >= 80 ? "warning" : "within";
  return { spent: safeSpent, budget: safeBudget, percent, remaining: roundMoney(safeBudget - safeSpent), state };
}

export function weeklyExpenses(transactions, today = dateKey()) {
  const firstDate = shiftDateKey(today, -6);
  return sumAmounts(transactions
    .filter(
      (item) =>
        item.type === "expense" &&
        item.date >= firstDate &&
        item.date <= today,
    )
    );
}

export function calculateStreak(transactions, today = dateKey()) {
  const expenseDays = new Set(
    transactions.filter((item) => item.type === "expense" && item.date <= today).map((item) => item.date),
  );
  const allDates = transactions.filter((item) => item.date <= today).map((item) => item.date).sort();
  const start = allDates[0] || today;
  let current = 0;
  for (let offset = 0; ; offset += 1) {
    const day = shiftDateKey(today, -offset);
    if (day < start || expenseDays.has(day)) break;
    current += 1;
  }

  let longest = 0;
  let run = 0;
  const dayCount = Math.max(1, calendarDayDifference(start, today) + 1);
  for (let offset = dayCount - 1; offset >= 0; offset -= 1) {
    const day = shiftDateKey(today, -offset);
    if (expenseDays.has(day)) {
      run = 0;
    } else {
      run += 1;
      longest = Math.max(longest, run);
    }
  }

  let lastNoSpendDate = null;
  for (let offset = 0; ; offset += 1) {
    const day = shiftDateKey(today, -offset);
    if (day < start) break;
    if (!expenseDays.has(day)) {
      lastNoSpendDate = day;
      break;
    }
  }
  return { current, longest, lastNoSpendDate };
}

export function getInsights(transactions, goal) {
  const { expenses } = calculateSummary(transactions);
  const categories = calculateCategorySpend(transactions);
  const top = Object.entries(categories).sort((a, b) => b[1] - a[1])[0];
  const goalStats = calculateGoal(goal, transactions);
  const insights = [];

  if (goalStats) {
    if (goalStats.complete) {
      insights.push({ title: "Goal achieved", text: `You have enough available savings to reach ${goal.name}.`, tone: "green" });
    } else if (goalStats.expired) {
      insights.push({ title: "Goal date passed", text: `${goal.name} is short by ${formatMoney(goalStats.remaining)}. Update the target date to make a new plan.`, tone: "amber" });
    } else {
      const text = goalStats.daysRemaining === 0
        ? `Your goal is due today. Save ${formatAlertMoney(goalStats.daily)} today to reach it.`
        : `Save ${formatAlertMoney(goalStats.daily)} a day to reach your goal in ${goalStats.daysRemaining} days.`;
      insights.push({ title: "Daily savings pace", text, tone: "green" });
    }
  } else {
    insights.push({ title: "Choose a goal", text: "Add a savings goal to turn your plans into a clear daily target.", tone: "neutral" });
  }

  if (expenses > 0 && top?.[1] > 0) {
    const share = (top[1] / expenses) * 100;
    const categoryName = top[0] === "Food & Snacks" ? "Snacks" : top[0];
    const verb = categoryName === "Snacks" ? "are" : "is";
    insights.push({ title: "Top spending category", text: `${categoryName} ${verb} ${share.toFixed(0)}% of your spending.`, tone: "amber" });
  } else {
    insights.push({ title: "No spending recorded", text: "Add an expense to see how your spending is divided by category.", tone: "neutral" });
  }

  const monthSpend = monthlyExpenses(transactions);
  insights.push(
    monthSpend > 0
      ? { title: "This month so far", text: `You have recorded ${formatMoney(monthSpend)} in expenses this calendar month.`, tone: "neutral" }
      : { title: "A fresh month", text: "No expenses are recorded for this month yet.", tone: "green" },
  );
  return insights;
}

export function getCoachRecommendations(transactions, goal, budget, goalIsSample = false) {
  const personalTransactions = transactions.filter((item) => !item.sample);
  const personalGoal = goalIsSample ? null : goal;

  if (!personalTransactions.length) {
    const recommendations = [
      { title: "Start with one entry", text: "Add an income or expense to give your Money Coach real information to work with. Fictional demo entries are ignored.", icon: "sparkles" },
      { title: "Your data stays yours", text: "Recommendations are calculated on this device from your own saved entries. Nothing is sent to an AI service.", icon: "shield" },
    ];
    const goalStats = calculateGoal(personalGoal, personalTransactions);
    if (goalStats) {
      recommendations.push({
        title: "Your goal plan",
        text: goalStats.complete
          ? `Your available balance meets ${personalGoal.name}, based on your own non-demo entries.`
          : goalStats.expired
            ? `${personalGoal.name} is past its target date with ${formatMoney(goalStats.remaining)} remaining. Update the plan when you are ready.`
            : `${personalGoal.name} needs about ${formatMoney(goalStats.daily)} per day${goalStats.daysRemaining === 0 ? " today" : ` for ${goalStats.daysRemaining} days`}. Add your own transactions to compare that target with a spending pace.`,
        icon: "target",
      });
    }
    return recommendations;
  }

  const recommendations = [];
  const { income, expenses, balance } = calculateSummary(personalTransactions);
  const spendByCategory = calculateCategorySpend(personalTransactions);
  const top = Object.entries(spendByCategory).sort((a, b) => b[1] - a[1])[0];
  const expenseTotal = Object.values(spendByCategory).reduce((sum, value) => sum + value, 0);
  const monthSpend = monthlyExpenses(personalTransactions);
  const currentMonth = dateKey().slice(0, 7);
  const monthIncome = sumAmounts(personalTransactions
    .filter((item) => item.type === "income" && item.date.startsWith(currentMonth))
  );
  const hasCurrentMonthRecords = personalTransactions.some((item) => item.date.startsWith(currentMonth));
  const monthDailyNet = roundMoney(monthIncome - monthSpend) / new Date().getDate();

  if (top?.[1] > 0 && expenseTotal > 0) {
    const percent = (top[1] / expenseTotal) * 100;
    const monthlyCategory = sumAmounts(personalTransactions
      .filter((item) => item.type === "expense" && item.category === top[0] && item.date.startsWith(currentMonth))
    );
    const possibleCut = roundMoney(monthlyCategory * 0.1);
    recommendations.push({
      title: "Your biggest spending area",
      text: `${top[0]} is ${percent.toFixed(0)}% of all recorded expenses (${formatMoney(top[1])}). ${
        monthlyCategory > 0
          ? `A 10% reduction in this month's ${top[0].toLowerCase()} spending would keep about ${formatMoney(possibleCut)} available.`
          : "Check whether any purchases in this category are optional before spending."
      }`,
      icon: "chart",
    });
  }

  if (income > 0) {
    const ratio = (expenses / income) * 100;
    recommendations.push({
      title: balance >= 0 ? "Income and spending" : "Spending is above income",
      text:
        balance >= 0
          ? `Recorded expenses are ${ratio.toFixed(0)}% of recorded income, leaving ${formatMoney(balance)} as an available balance.`
          : `Recorded expenses exceed recorded income by ${formatMoney(Math.abs(balance))}. Consider pausing optional purchases and reviewing recent entries.`,
      icon: balance >= 0 ? "trend" : "alert",
    });
  } else if (expenses > 0) {
    recommendations.push({
      title: "Add income for a fuller picture",
      text: `You have recorded ${formatMoney(expenses)} in expenses but no income yet, so a spending-to-income comparison is not available.`,
      icon: "wallet",
    });
  }

  const goalStats = calculateGoal(personalGoal, personalTransactions);
  if (goalStats) {
    if (goalStats.complete) {
      recommendations.push({ title: "Goal reached", text: `Your available balance meets the ${personalGoal.name} target. You can set a new goal whenever you are ready.`, icon: "target" });
    } else if (goalStats.expired) {
      recommendations.push({ title: "Refresh your goal plan", text: `${personalGoal.name} needs ${formatMoney(goalStats.remaining)} more, and its target date has passed. Choose a new date and a pace that feels realistic.`, icon: "calendar" });
    } else {
      let paceNote = "There are no entries for this calendar month yet, so I cannot assess a recent pace.";
      if (hasCurrentMonthRecords && goalStats.daysRemaining > 0) {
        const onTrack = monthDailyNet >= goalStats.daily;
        paceNote = `This month's recorded net flow averages ${formatMoney(monthDailyNet)} per calendar day so far; the goal requires ${formatMoney(goalStats.daily)} per day. Based on this rough snapshot, you are ${onTrack ? "on pace" : "not yet on pace"}.`;
      }
      recommendations.push({
        title: "Your goal pace",
        text: `${personalGoal.name} needs ${formatMoney(goalStats.daily)} per day${goalStats.daysRemaining === 0 ? " today" : ` for ${goalStats.daysRemaining} days`}. ${paceNote} This is a planning estimate, not a guarantee.`,
        icon: "target",
      });
    }
  }

  if (budget > 0) {
    const percent = (monthSpend / budget) * 100;
    recommendations.push({
      title: "Monthly budget check",
      text: `${formatMoney(monthSpend)} of your ${formatMoney(budget)} monthly limit is used (${percent.toFixed(0)}%).`,
      icon: percent >= 100 ? "alert" : "calendar",
    });
  }

  return recommendations;
}

export function filterTransactions(transactions, filters) {
  const query = filters.query.trim().toLowerCase();
  return [...transactions]
    .filter((item) => {
      const searchable = `${item.note} ${item.category}`.toLowerCase();
      if (query && !searchable.includes(query)) return false;
      if (filters.type && item.type !== filters.type) return false;
      if (filters.category && item.category !== filters.category) return false;
      if (filters.startDate && item.date < filters.startDate) return false;
      if (filters.endDate && item.date > filters.endDate) return false;
      return true;
    })
    .sort((a, b) => b.date.localeCompare(a.date) || (b.createdAt || 0) - (a.createdAt || 0) || b.id.localeCompare(a.id));
}
