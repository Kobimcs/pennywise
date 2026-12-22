/* budget.js - LOGIC LAYER
   Settings, monthly totals and budget warnings (FR3, FR4, FR7).
   A month is written as "YYYY-MM", for example "2026-12". */
globalThis.PennyWise = globalThis.PennyWise || {};

PennyWise.budget = (function () {
  const storage = PennyWise.storage;
  const DEFAULTS = { monthlyLimit: 0, currency: "GHS", warnThreshold: 0.8 }; // limit 0 = not set
  const CURRENCIES = { GHS: "Ghana Cedi", NGN: "Nigerian Naira", USD: "US Dollar",
    GBP: "British Pound", EUR: "Euro" };

  let settings = Object.assign({}, DEFAULTS);

  function isValidLimit(value) {
    return typeof value === "number" && value > 0 && value <= 9999999.99;
  }
  function isValidThreshold(value) {
    return typeof value === "number" && value >= 0.01 && value <= 1;
  }

  function init() {
    const saved = storage.load(storage.KEYS.settings, {}, function (value) {
      return value !== null && typeof value === "object" && !Array.isArray(value);
    });
    settings = {
      monthlyLimit: isValidLimit(saved.monthlyLimit) ? saved.monthlyLimit : DEFAULTS.monthlyLimit,
      currency: Object.hasOwn(CURRENCIES, saved.currency) ? saved.currency : DEFAULTS.currency,
      warnThreshold: isValidThreshold(saved.warnThreshold) ? saved.warnThreshold : DEFAULTS.warnThreshold,
    };
  }

  function getSettings() {
    return Object.assign({}, settings);
  }

  function setLimit(amount) {
    const limit = Math.round(Number(amount) * 100) / 100;
    if (!isValidLimit(limit)) return false;
    settings.monthlyLimit = limit;
    storage.save(storage.KEYS.settings, settings);
    return true;
  }

  function setPreferences(currency, warnThreshold) {
    if (!Object.hasOwn(CURRENCIES, currency) || !isValidThreshold(warnThreshold)) return false;
    settings.currency = currency;
    settings.warnThreshold = warnThreshold;
    storage.save(storage.KEYS.settings, settings);
    return true;
  }

  function resetSettings() {
    settings = Object.assign({}, DEFAULTS);
    storage.save(storage.KEYS.settings, settings);
  }

  /* Add in whole pesewas, because 0.1 + 0.2 is not exactly 0.3 in JavaScript. */
  function sum(list) {
    return list.reduce((total, item) => total + Math.round(item.amount * 100), 0) / 100;
  }

  function monthTotal(list, month, type) {
    return sum(list.filter((item) => item.type === type && item.date.startsWith(month)));
  }

  function getMonthlySpend(list, month) {
    return monthTotal(list, month, "expense");
  }

  function getMonthlySummary(list, month) {
    const income = monthTotal(list, month, "income");
    const expenses = getMonthlySpend(list, month);
    return { income, expenses, balance: Math.round((income - expenses) * 100) / 100 };
  }

  /* Section 5.1 of the design document:
     below the warning level = safe, up to and including 100% = warning, above = over. */
  function getBudgetStatus(spent, limit, warnThreshold) {
    if (!(limit > 0)) return { status: "none", percent: 0, remaining: 0 };
    const spentPesewas = Math.round(spent * 100);
    const limitPesewas = Math.round(limit * 100);
    const used = spentPesewas / limitPesewas;

    let status = "safe";
    if (used > 1) status = "over";
    else if (used >= warnThreshold) status = "warning";

    // Round away from the boundary so 100.2% never reads "100%" while over budget.
    const exact = (spentPesewas * 100) / limitPesewas;
    const percent = status === "over" ? Math.ceil(exact) : Math.floor(exact);
    return { status, percent, remaining: (limitPesewas - spentPesewas) / 100 };
  }

  return { CURRENCIES, init, getSettings, setLimit, setPreferences, resetSettings, sum,
    getMonthlySpend, getMonthlySummary, getBudgetStatus };
})();
