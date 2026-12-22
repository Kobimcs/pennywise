/* Unit checks for the logic modules (section 9 of the design document).
   Run with:  node tests/run-tests.js */
const assert = require("node:assert/strict");
const path = require("node:path");

// A stand-in for the browser's localStorage.
let data = {}, blocked = false;
Object.defineProperty(globalThis, "localStorage", { configurable: true, value: {
  getItem(key) { if (blocked) throw new Error("blocked"); return key in data ? data[key] : null; },
  setItem(key, value) { if (blocked) throw new Error("full"); data[key] = value; },
} });

["storage", "transactions", "history", "budget", "charts"].forEach((name) =>
  require(path.join(__dirname, "..", "js", name + ".js")));
const { storage, transactions, history, budget, charts } = PennyWise;

let problems = [], passed = 0, failed = 0;
storage.onProblem((problem) => problems.push(problem));

function test(name, run) {
  data = {}; blocked = false; problems = [];
  transactions.init(); budget.init();
  try { run(); passed++; console.log("PASS  " + name); }
  catch (error) { failed++; console.log("FAIL  " + name + "\n      " + error.message); }
}
const lunch = { type: "expense", amount: "15", category: "Food", date: "2026-12-03", note: "Lunch" };
const make = (changes) => Object.assign({}, lunch, changes);

test("FR1 a valid transaction is added with the right types", () => {
  const { ok, transaction } = transactions.addTransaction(lunch);
  assert.ok(ok);
  assert.equal(transaction.amount, 15);
  assert.equal(typeof transaction.id, "string");
});
test("Validation rejects empty, zero, negative and tiny amounts", () => {
  ["", "0", "-5", "abc", "0.001"].forEach((amount) =>
    assert.ok(transactions.addTransaction(make({ amount })).errors.amount, "accepted " + amount));
  assert.equal(transactions.getTransactions().length, 0);
});
test("Validation rejects missing and impossible dates, wrong category, long notes", () => {
  ["", "2026-02-30", "03/12/2026"].forEach((date) =>
    assert.ok(transactions.addTransaction(make({ date })).errors.date));
  assert.ok(transactions.addTransaction(make({ category: "Loan" })).errors.category);
  assert.ok(transactions.addTransaction(make({ note: "x".repeat(101) })).errors.note);
});
test("FR2 edit keeps the id, delete removes only that entry", () => {
  const first = transactions.addTransaction(lunch).transaction;
  const second = transactions.addTransaction(make({ note: "Trotro", category: "Transport" })).transaction;
  transactions.updateTransaction(first.id, make({ amount: 20 }));
  assert.equal(transactions.getTransaction(first.id).amount, 20);
  transactions.deleteTransaction(first.id);
  assert.deepEqual(transactions.getTransactions().map((t) => t.id), [second.id]);
});
test("FR3 limit is saved; zero and negative limits are refused", () => {
  assert.ok(budget.setLimit(600));
  assert.ok(!budget.setLimit(0));
  assert.ok(!budget.setLimit(-1));
  budget.init();
  assert.equal(budget.getSettings().monthlyLimit, 600);
});
test("FR4 status changes exactly at 80% and above 100%", () => {
  const status = (spent) => budget.getBudgetStatus(spent, 600, 0.8).status;
  assert.equal(status(479.99), "safe");
  assert.equal(status(480), "warning");
  assert.equal(status(600), "warning");
  assert.equal(status(600.01), "over");
  assert.equal(budget.getBudgetStatus(100, 0, 0.8).status, "none");
});
test("FR5 category totals cover only the month's expenses", () => {
  transactions.addTransaction(lunch);
  transactions.addTransaction(make({ amount: 5 }));
  transactions.addTransaction(make({ amount: 20, category: "Transport" }));
  transactions.addTransaction(make({ amount: 99, date: "2026-11-30" }));
  transactions.addTransaction(make({ type: "income", category: "Allowance", amount: 400 }));
  const totals = charts.getCategoryTotals(transactions.getTransactions(), "2026-12");
  assert.deepEqual(totals.map((t) => [t.category, t.amount, t.share]), [["Food", 20, 0.5], ["Transport", 20, 0.5]]);
});
test("FR6 search and filters", () => {
  transactions.addTransaction(lunch);
  transactions.addTransaction(make({ note: "Trotro", category: "Transport", date: "2026-12-10" }));
  transactions.addTransaction(make({ type: "income", category: "Allowance", note: "", date: "2026-12-31" }));
  const all = transactions.getTransactions();
  assert.equal(history.searchTransactions(all, " LUNCH ").length, 1);
  assert.equal(history.searchTransactions(all, "transport").length, 1);
  assert.equal(history.filterTransactions(all, { type: "income" }).length, 1);
  assert.equal(history.filterTransactions(all, { category: "Food" }).length, 1);
  assert.equal(history.filterTransactions(all, { from: "2026-12-10", to: "2026-12-31" }).length, 2);
  assert.equal(history.sortNewestFirst(all)[0].category, "Allowance");
});
test("FR7 summary adds money without rounding errors", () => {
  transactions.addTransaction(make({ amount: 0.1 }));
  transactions.addTransaction(make({ amount: 0.2 }));
  transactions.addTransaction(make({ type: "income", category: "Loan", amount: 1 }));
  assert.deepEqual(budget.getMonthlySummary(transactions.getTransactions(), "2026-12"),
    { income: 1, expenses: 0.3, balance: 0.7 });
});
test("FR8 data is still there after a restart", () => {
  transactions.addTransaction(lunch);
  transactions.init();
  assert.equal(transactions.getTransactions()[0].note, "Lunch");
});
test("Damaged saved data gives a clean start, not a crash", () => {
  data = { pennywise_transactions: "{oops", pennywise_settings: "null" };
  transactions.init(); budget.init();
  assert.equal(transactions.getTransactions().length, 0);
  assert.equal(budget.getSettings().currency, "GHS");
  assert.deepEqual(problems, ["corrupted", "corrupted"]);
});
test("Blocked storage reports a problem and the session continues", () => {
  blocked = true;
  assert.ok(transactions.addTransaction(lunch).ok);
  assert.equal(transactions.getTransactions().length, 1);
  assert.ok(problems.includes("unavailable"));
});

console.log(`\n${passed} passed, ${failed} failed`);
process.exitCode = failed ? 1 : 0;
