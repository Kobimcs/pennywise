/* transactions.js - LOGIC LAYER
   Add, edit, delete and list transactions (FR1, FR2). */
globalThis.PennyWise = globalThis.PennyWise || {};

PennyWise.transactions = (function () {
  const storage = PennyWise.storage;

  const CATEGORIES = {
    expense: ["Food", "Transport", "Data and Airtime", "Subscriptions", "Academics",
      "Rent and Utilities", "Entertainment", "Health", "Other"],
    income: ["Allowance", "Part-time Job", "Loan", "Other"],
  };
  const MAX_AMOUNT = 9999999.99;
  const MAX_NOTE = 100;

  let list = [];

  function init() {
    const saved = storage.load(storage.KEYS.transactions, [], Array.isArray);
    // Skip any single damaged entry instead of losing the whole list.
    list = saved.filter(function (item) {
      return item && typeof item.id === "string" && Object.keys(validate(item)).length === 0;
    }).map((item) => Object.assign({ id: item.id }, clean(item)));
  }

  // "2026-02-30" looks like a date but is not one, so check it really exists.
  function isValidDate(text) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return false;
    const date = new Date(text + "T00:00:00Z");
    return !isNaN(date) && date.toISOString().slice(0, 10) === text;
  }

  /* Returns an object of error messages by field. Empty object = valid. */
  function validate(data) {
    const errors = {};
    const amount = Math.round(Number(data.amount) * 100) / 100;
    if (!(amount > 0)) errors.amount = "Enter an amount greater than 0.";
    else if (amount > MAX_AMOUNT) errors.amount = "That amount is too large.";

    if (!CATEGORIES[data.type]) errors.type = "Choose expense or income.";
    else if (!CATEGORIES[data.type].includes(data.category)) errors.category = "Choose a category.";

    if (!isValidDate(data.date)) errors.date = "Enter a valid date.";
    if (String(data.note || "").trim().length > MAX_NOTE) {
      errors.note = "Keep the note to " + MAX_NOTE + " characters.";
    }
    return errors;
  }

  function clean(data) {
    return {
      type: data.type,
      amount: Math.round(Number(data.amount) * 100) / 100,
      category: data.category,
      date: data.date,
      note: String(data.note || "").trim(),
    };
  }

  function createId() {
    return Date.now().toString() + "-" + Math.random().toString(36).slice(2, 8);
  }

  function persist() {
    storage.save(storage.KEYS.transactions, list);
  }

  function addTransaction(data) {
    const errors = validate(data);
    if (Object.keys(errors).length) return { ok: false, errors };
    const transaction = Object.assign({ id: createId() }, clean(data));
    list.push(transaction);
    persist();
    return { ok: true, transaction };
  }

  function updateTransaction(id, data) {
    const index = list.findIndex((item) => item.id === id);
    if (index === -1) return { ok: false, errors: { form: "This transaction no longer exists." } };
    const errors = validate(data);
    if (Object.keys(errors).length) return { ok: false, errors };
    list[index] = Object.assign({ id }, clean(data));
    persist();
    return { ok: true, transaction: list[index] };
  }

  function deleteTransaction(id) {
    const before = list.length;
    list = list.filter((item) => item.id !== id);
    if (list.length === before) return false;
    persist();
    return true;
  }

  function clearTransactions() {
    list = [];
    persist();
  }

  function getTransaction(id) {
    return list.find((item) => item.id === id);
  }

  function getTransactions() {
    return list.slice();
  }

  return { CATEGORIES, init, isValidDate, validate, addTransaction, updateTransaction,
    deleteTransaction, clearTransactions, getTransaction, getTransactions };
})();
