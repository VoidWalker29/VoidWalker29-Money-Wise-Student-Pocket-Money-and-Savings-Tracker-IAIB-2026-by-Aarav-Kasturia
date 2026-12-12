import test from "node:test";
import assert from "node:assert/strict";
import {
  calculateAchievements,
  calculateBudgetStatus,
  calculateCategorySpend,
  calculateGoal,
  calculateStreak,
  calculateSummary,
  dateKey,
  dateOffset,
  filterTransactions,
  getCoachRecommendations,
  getInsights,
  getSavingsMilestones,
  isValidDateKey,
  loadState,
  monthlyExpenses,
  normalizeState,
  STORAGE_KEY,
  weeklyExpenses,
} from "../src/logic.js";

const records = [
  { id: "1", date: "2026-12-09", type: "income", category: "Pocket Money", amount: 2000, note: "Allowance" },
  { id: "2", date: "2026-12-09", type: "expense", category: "Food & Snacks", amount: 150, note: "Lunch" },
  { id: "3", date: "2026-12-03", type: "expense", category: "Travel", amount: 50, note: "Bus" },
  { id: "4", date: "2026-12-02", type: "expense", category: "Food & Snacks", amount: 100, note: "Snack" },
  { id: "5", date: "2026-11-30", type: "expense", category: "Books & Education", amount: 300, note: "Workbook" },
];

test("strict local calendar date validation rejects impossible dates", () => {
  assert.equal(isValidDateKey("2026-12-09"), true);
  assert.equal(isValidDateKey("2026-02-29"), false);
  assert.equal(isValidDateKey("2026-13-01"), false);
  assert.equal(isValidDateKey("09-12-2026"), false);
});

test("existing OCTUREX browser data migrates to the MoneyWise storage key", () => {
  const previousStorage = globalThis.localStorage;
  const values = new Map([
    ["octurex-finance-v1", JSON.stringify({ transactions: [], goal: null, budget: 0 })],
  ]);
  globalThis.localStorage = {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
  };

  try {
    assert.deepEqual(loadState(), {
      transactions: [],
      goal: null,
      goalIsSample: false,
      budget: 0,
      hasLoadedSample: false,
    });
    assert.ok(values.has(STORAGE_KEY));
  } finally {
    if (previousStorage === undefined) delete globalThis.localStorage;
    else globalThis.localStorage = previousStorage;
  }
});

test("income, expenses, balance and category totals use the correct transaction types", () => {
  assert.deepEqual(calculateSummary(records), { income: 2000, expenses: 600, balance: 1400 });
  assert.deepEqual(
    calculateSummary([
      { type: "income", amount: 0.1 },
      { type: "income", amount: 0.2 },
      { type: "expense", amount: 0.1 },
    ]),
    { income: 0.3, expenses: 0.1, balance: 0.2 },
  );
  assert.deepEqual(calculateCategorySpend(records), {
    "Pocket Money": 0,
    "Food & Snacks": 250,
    Travel: 50,
    "Books & Education": 300,
    Entertainment: 0,
    Shopping: 0,
    Other: 0,
  });
});

test("goal savings use positive available balance and cap progress at 100 percent", () => {
  const goal = { name: "Headphones", target: 2000, date: "2026-12-19" };
  const result = calculateGoal(goal, records, "2026-12-09");
  assert.equal(result.saved, 1400);
  assert.equal(result.remaining, 600);
  assert.equal(result.percent, 70);
  assert.equal(result.daysRemaining, 10);
  assert.equal(result.daily, 60);

  const completed = calculateGoal({ ...goal, target: 1000 }, records, "2026-12-09");
  assert.equal(completed.complete, true);
  assert.equal(completed.percent, 100);
  assert.equal(completed.remaining, 0);

  const expired = calculateGoal({ ...goal, date: "2026-12-08" }, records, "2026-12-09");
  assert.equal(expired.expired, true);
  assert.equal(expired.daily, 0);

  const negative = calculateGoal(goal, [{ ...records[0], amount: 10 }, { ...records[1], amount: 100 }], "2026-12-09");
  assert.equal(negative.saved, 0);
  assert.equal(negative.percent, 0);
});

test("monthly and seven-calendar-day expenses use inclusive local date keys", () => {
  assert.equal(monthlyExpenses(records, new Date(2026, 11, 15)), 300);
  assert.equal(weeklyExpenses(records, "2026-12-09"), 200);
});

test("monthly budget thresholds distinguish 80 percent, exactly 100 percent and over budget", () => {
  assert.equal(calculateBudgetStatus(800, 1000).state, "warning");
  assert.equal(calculateBudgetStatus(1000, 1000).state, "reached");
  assert.equal(calculateBudgetStatus(1001, 1000).state, "over");
  assert.equal(calculateBudgetStatus(500, 0).state, "unset");
});

test("savings milestones unlock at the exact requested percentages", () => {
  assert.equal(getSavingsMilestones(24.99).unlocked.length, 0);
  assert.equal(getSavingsMilestones(25).unlocked.length, 1);
  assert.equal(getSavingsMilestones(50).unlocked.length, 2);
  assert.equal(getSavingsMilestones(75).unlocked.length, 3);
  assert.equal(getSavingsMilestones(100).unlocked.length, 4);
  assert.equal(getSavingsMilestones(150).unlocked.length, 4);
  assert.equal(getSavingsMilestones(50).next.name, "Almost There");
});

test("fictional demo transactions and demo goals never unlock personal achievements", () => {
  const goal = { name: "Personal goal", target: 1000, date: "2027-01-01" };
  const mixed = [
    { ...records[0], sample: true, amount: 100000 },
    { ...records[0], id: "personal-income", sample: false, amount: 300 },
    { ...records[1], id: "personal-expense", sample: false, amount: 100 },
  ];
  const personal = calculateAchievements(goal, mixed);
  assert.equal(personal.progress, 20);
  assert.equal(personal.unlocked.length, 0);
  assert.equal(personal.transactions.length, 2);

  const demoGoal = calculateAchievements(goal, mixed, true);
  assert.equal(demoGoal.goal, null);
  assert.equal(demoGoal.progress, 0);
  assert.equal(demoGoal.unlocked.length, 0);
});

test("insights and Money Coach use recorded category totals and transactions", () => {
  const goal = { name: "Headphones", target: 2000, date: "2026-12-19" };
  const insights = getInsights(records, goal);
  assert.ok(insights.some((item) => item.text.includes("Books & Education") && item.text.includes("50%")));
  const advice = getCoachRecommendations(records, goal, 1000);
  assert.ok(advice.some((item) => item.text.includes("Books & Education is 50%")));
  assert.ok(advice.some((item) => item.title === "Income and spending" && item.text.includes("30%")));
  assert.ok(advice.some((item) => item.title === "Your goal pace" && item.text.includes("₹60.00")));
  assert.ok(advice.some((item) => item.title === "Monthly budget check"));
  assert.ok(getCoachRecommendations([], null, 0).length > 0);
  const demoAdvice = getCoachRecommendations(records.map((item) => ({ ...item, sample: true })), goal, 1000, true);
  assert.ok(demoAdvice.some((item) => item.title === "Start with one entry"));
  assert.ok(demoAdvice.every((item) => !item.title.includes("spending area") && !item.title.includes("Goal reached")));
});

test("dashboard smart alerts match the required wording with calculated values", () => {
  const expenses = [
    { id: "snacks", date: dateKey(), type: "expense", category: "Food & Snacks", amount: 45 },
    { id: "travel", date: dateKey(), type: "expense", category: "Travel", amount: 30 },
    { id: "fun", date: dateKey(), type: "expense", category: "Entertainment", amount: 25 },
  ];
  const goal = { name: "Headphones", target: 1100, date: dateOffset(20) };
  const insights = getInsights(expenses, goal);

  assert.ok(insights.some((item) => item.text === "Save ₹55 a day to reach your goal in 20 days."));
  assert.ok(insights.some((item) => item.text === "Snacks are 45% of your spending."));
});

test("no-spend streak uses local date strings and ignores future transactions", () => {
  const streak = calculateStreak(
    [
      { id: "a", date: "2026-12-05", type: "expense" },
      { id: "b", date: "2026-12-07", type: "expense" },
      { id: "c", date: "2026-12-10", type: "expense" },
    ],
    "2026-12-09",
  );
  assert.equal(streak.current, 2);
  assert.equal(streak.longest, 2);
  assert.equal(streak.lastNoSpendDate, "2026-12-09");
});

test("filters combine note, category, type and inclusive date range, newest first", () => {
  const result = filterTransactions(records, {
    query: "food",
    type: "expense",
    category: "Food & Snacks",
    startDate: "2026-12-02",
    endDate: "2026-12-09",
  });
  assert.deepEqual(result.map((item) => item.id), ["2", "4"]);

  const sameDay = filterTransactions(
    [
      { ...records[1], id: "older", createdAt: 100 },
      { ...records[1], id: "newer", createdAt: 200 },
    ],
    { query: "", type: "", category: "", startDate: "", endDate: "" },
  );
  assert.deepEqual(sameDay.map((item) => item.id), ["newer", "older"]);
});

test("state normalization rejects future, invalid, zero and unsupported records", () => {
  const safe = normalizeState({
    transactions: [
      ...records,
      { id: "future", date: "2026-12-10", type: "expense", category: "Travel", amount: 5 },
      { id: "zero", date: "2026-12-09", type: "expense", category: "Travel", amount: 0 },
      { id: "rounds-to-zero", date: "2026-12-09", type: "expense", category: "Travel", amount: 0.001 },
      { id: "invalid", date: "2026-02-30", type: "expense", category: "Travel", amount: 8 },
      { id: "bad-category", date: "2026-12-09", type: "expense", category: "Pocket Money", amount: 5 },
    ],
    goal: { name: "Goal", target: 100, date: "2027-01-01" },
    budget: 2000,
  });
  assert.equal(safe.transactions.length, 5);
  assert.equal(safe.goal.target, 100);
  assert.equal(safe.budget, 2000);
});
