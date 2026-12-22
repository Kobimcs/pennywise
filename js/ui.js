/* ui.js - PRESENTATION LAYER
   Draws the five screens and responds to the user. All calculations are done
   by the logic modules. The address (#home, #history, #edit/ID...) decides
   which screen is showing, so the browser's Back button works. */
globalThis.PennyWise = globalThis.PennyWise || {};

PennyWise.ui = (function () {
  const { storage, transactions, history, budget, charts, icon } = PennyWise;
  const $ = (id) => document.getElementById(id);

  const TITLES = { home: "PennyWise", history: "History", charts: "Spending Chart",
    settings: "Settings", add: "Add Transaction", edit: "Edit Transaction" };

  let selectedMonth = today().slice(0, 7); // shared by Dashboard and Charts
  let editingId = null;                    // null while adding
  let returnTo = "home";                   // where Cancel goes

  /* ---------- Helpers ---------- */

  function today() {
    const now = new Date();
    return now.getFullYear() + "-" + String(now.getMonth() + 1).padStart(2, "0") +
      "-" + String(now.getDate()).padStart(2, "0");
  }

  // Notes are typed by the user, so never put them into HTML unescaped.
  function escapeHtml(text) {
    const codes = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
    return String(text).replace(/[&<>"']/g, (character) => codes[character]);
  }

  function formatMoney(amount) {
    const number = Math.abs(amount).toLocaleString("en",
      { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    return (amount < 0 ? "-" : "") + budget.getSettings().currency + " " + number;
  }

  function formatDate(date) {
    return new Date(date + "T00:00:00").toLocaleDateString("en-GB",
      { day: "numeric", month: "short", year: "numeric" });
  }

  function formatMonth(month) {
    return new Date(month + "-01T00:00:00").toLocaleDateString("en-GB",
      { month: "long", year: "numeric" });
  }

  function shiftMonth(month, step) {
    const [year, number] = month.split("-").map(Number);
    const total = year * 12 + (number - 1) + step;
    return String(Math.floor(total / 12)).padStart(4, "0") + "-" + String((total % 12) + 1).padStart(2, "0");
  }

  function options(values, selected) {
    return values.map(function (value) {
      return `<option value="${escapeHtml(value)}"${value === selected ? " selected" : ""}>${escapeHtml(value)}</option>`;
    }).join("");
  }

  let toastTimer;
  function showToast(message, kind) {
    const toast = $("toast");
    toast.textContent = message;
    toast.className = "toast visible" + (kind ? " toast-" + kind : "");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toast.className = "toast"; }, 4500);
  }

  function askToConfirm(title, text, buttonLabel, onConfirm) {
    const dialog = $("confirm");
    $("confirm-title").textContent = title;
    $("confirm-text").textContent = text;
    $("confirm-ok").textContent = buttonLabel;
    dialog.returnValue = "cancel"; // pressing Escape counts as Cancel
    dialog.onclose = () => { if (dialog.returnValue === "ok") onConfirm(); };
    dialog.showModal();
  }

  /* Show the messages in `errors` under their fields and move to the first one.
     fields maps each error name to the id of its input. */
  function showErrors(errors, fields) {
    let first = null;
    for (const name in fields) {
      const input = $(fields[name]);
      $(fields[name] + "-error").textContent = errors[name] || "";
      input.toggleAttribute("aria-invalid", false);
      if (errors[name]) {
        input.setAttribute("aria-invalid", "true");
        first = first || input;
      }
    }
    if (first) first.focus();
  }

  function transactionRow(item, withActions) {
    const sign = item.type === "income" ? "+" : "-";
    const title = item.note || item.category;
    const actions = withActions ? `
      <span class="actions">
        <a href="#edit/${encodeURIComponent(item.id)}" aria-label="Edit ${escapeHtml(title)}">Edit</a>
        <button type="button" data-delete="${escapeHtml(item.id)}" aria-label="Delete ${escapeHtml(title)}">Delete</button>
      </span>` : "";
    return `
      <li class="transaction">
        <span class="category-icon ${item.type}">${icon(item.category)}</span>
        <span class="details">
          <span class="title">${escapeHtml(title)}</span>
          <span class="meta">${item.note ? escapeHtml(item.category) + " · " : ""}${formatDate(item.date)}</span>
        </span>
        <span class="amount ${item.type}">${sign}${formatMoney(item.amount)}</span>
        ${actions}
      </li>`;
  }

  /* ---------- Screens ---------- */

  function renderMonthPickers() {
    document.querySelectorAll("[data-month-picker]").forEach(function (picker) {
      if (!picker.children.length) {
        picker.innerHTML = `
          <button type="button" data-step="-1" aria-label="Previous month">${icon("left")}</button>
          <span role="status"></span>
          <button type="button" data-step="1" aria-label="Next month">${icon("right")}</button>`;
      }
      picker.querySelector("span").textContent = formatMonth(selectedMonth);
    });
  }

  function currentBudgetStatus() {
    const settings = budget.getSettings();
    const spent = budget.getMonthlySpend(transactions.getTransactions(), selectedMonth);
    return budget.getBudgetStatus(spent, settings.monthlyLimit, settings.warnThreshold);
  }

  function budgetMessage(state) {
    if (state.status === "over") return `Over budget by ${formatMoney(-state.remaining)}.`;
    if (state.status === "warning") {
      return state.remaining > 0
        ? `Careful: nearing your limit. ${formatMoney(state.remaining)} left.`
        : "Careful: you have used all of your limit.";
    }
    return "";
  }

  function renderDashboard() {
    const list = transactions.getTransactions();
    const summary = budget.getMonthlySummary(list, selectedMonth);
    renderMonthPickers();
    $("home-balance").textContent = formatMoney(summary.balance);
    $("home-income").textContent = formatMoney(summary.income);
    $("home-expenses").textContent = formatMoney(summary.expenses);

    const state = currentBudgetStatus();
    if (state.status === "none") {
      $("home-budget").innerHTML = `
        <p class="budget-empty">No monthly limit yet. <a href="#settings">Set a limit</a> to get a warning before you overspend.</p>`;
    } else {
      const names = { safe: "Safe", warning: "Warning", over: "Over budget" };
      const message = budgetMessage(state);
      $("home-budget").innerHTML = `
        <div class="budget ${state.status}">
          <div class="section-head">
            <h2>Monthly budget: ${state.percent}% used</h2>
            <span class="status-label">${names[state.status]}</span>
          </div>
          <div class="progress" role="progressbar" aria-label="Budget used" aria-valuemin="0" aria-valuemax="100"
            aria-valuenow="${Math.min(state.percent, 100)}" aria-valuetext="${state.percent}% used">
            <div style="width:${Math.min(state.percent, 100)}%"></div>
          </div>
          <p class="remaining">Budget remaining: <strong>${formatMoney(state.remaining)}</strong>
            of ${formatMoney(budget.getSettings().monthlyLimit)}</p>
          ${message ? `<p class="banner banner-${state.status}">${message}</p>` : ""}
        </div>`;
    }

    const inMonth = list.filter((item) => item.date.startsWith(selectedMonth));
    const recent = history.sortNewestFirst(inMonth).slice(0, 5);
    $("home-recent").innerHTML = recent.length
      ? recent.map((item) => transactionRow(item, false)).join("")
      : `<li class="empty">Nothing recorded in ${formatMonth(selectedMonth)}. <a href="#add">Add a transaction</a></li>`;
  }

  function renderFilterCategories() {
    const type = document.querySelector("[name=filter-type]:checked").value;
    const select = $("filter-category");
    const all = type ? transactions.CATEGORIES[type]
      : [...new Set([...transactions.CATEGORIES.expense, ...transactions.CATEGORIES.income])];
    const keep = all.includes(select.value) ? select.value : "";
    select.innerHTML = '<option value="">All categories</option>' + options(all, keep);
  }

  function renderHistory() {
    const all = transactions.getTransactions();
    const filters = {
      type: document.querySelector("[name=filter-type]:checked").value,
      category: $("filter-category").value,
      from: $("filter-from").value,
      to: $("filter-to").value,
    };
    const found = history.sortNewestFirst(
      history.filterTransactions(history.searchTransactions(all, $("search").value), filters));

    const filtering = Boolean($("search").value.trim() || filters.type || filters.category || filters.from || filters.to);
    $("reset-filters").hidden = !filtering;
    $("history-count").textContent = found.length === 1 ? "1 transaction" : found.length + " transactions";

    if (found.length) {
      $("history-list").innerHTML = found.map((item) => transactionRow(item, true)).join("");
    } else if (filters.from && filters.to && filters.from > filters.to) {
      $("history-list").innerHTML = '<li class="empty">The "From" date is after the "To" date.</li>';
    } else if (all.length) {
      $("history-list").innerHTML = '<li class="empty">No transactions match your search.</li>';
    } else {
      $("history-list").innerHTML = '<li class="empty">No transactions yet. <a href="#add">Add your first one</a></li>';
    }
  }

  function renderCharts() {
    const totals = charts.getCategoryTotals(transactions.getTransactions(), selectedMonth);
    renderMonthPickers();
    $("chart-area").hidden = !totals.length;
    $("chart-empty").hidden = Boolean(totals.length);
    if (!totals.length) {
      $("chart-empty").textContent = `No expenses recorded in ${formatMonth(selectedMonth)}.`;
      return;
    }
    charts.renderChart($("chart"), totals, formatMoney);
    $("chart-totals").innerHTML = totals.slice().sort((a, b) => b.amount - a.amount).map((entry) => `
      <li>
        <span class="swatch" style="background:${entry.color}"></span>
        <span class="name">${entry.category}</span>
        <span class="share">${entry.share < 0.01 ? "<1" : Math.round(entry.share * 100)}%</span>
        <strong>${formatMoney(entry.amount)}</strong>
      </li>`).join("");
  }

  function renderSettings() {
    const settings = budget.getSettings();
    $("limit").value = settings.monthlyLimit || "";
    $("threshold").value = Math.round(settings.warnThreshold * 100);
    $("currency").innerHTML = Object.entries(budget.CURRENCIES).map(([code, name]) =>
      `<option value="${code}"${code === settings.currency ? " selected" : ""}>${code} - ${name}</option>`).join("");
    showErrors({}, { limit: "limit", threshold: "threshold" });
  }

  function renderForm(item) {
    const form = $("transaction-form");
    form.reset();
    const type = item ? item.type : "expense";
    form.elements.type.value = type;
    $("category").innerHTML = options(transactions.CATEGORIES[type], item && item.category);
    $("amount").value = item ? item.amount : "";
    $("date").value = item ? item.date : today();
    $("note").value = item ? item.note : "";
    showErrors({}, FORM_FIELDS);
  }

  /* ---------- Navigation ---------- */

  function showScreen() {
    const [route, id] = location.hash.slice(1).split("/");
    const name = Object.hasOwn(TITLES, route) ? route : "home";
    const isForm = name === "add" || name === "edit";

    let item = null;
    if (name === "edit") {
      item = transactions.getTransaction(decodeURIComponent(id || ""));
      if (!item) {
        location.replace("#history");
        return;
      }
    }

    document.querySelectorAll(".screen").forEach(function (screen) {
      screen.hidden = screen.id !== "screen-" + (isForm ? "form" : name);
    });
    document.querySelectorAll("[data-nav]").forEach(function (link) {
      if (link.dataset.nav === name) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    });
    document.querySelectorAll("[data-currency]").forEach(function (label) {
      label.textContent = budget.getSettings().currency;
    });
    $("screen-title").textContent = TITLES[name];
    document.title = name === "home" ? "PennyWise - Student Budget Tracker" : TITLES[name] + " - PennyWise";
    $("add-button").hidden = isForm;

    if (isForm) {
      $("toast").className = "toast"; // do not cover the Save button
      editingId = item ? item.id : null;
      renderForm(item);
      $("amount").focus();
    } else {
      returnTo = name;
      if (name === "home") renderDashboard();
      if (name === "history") renderHistory();
      if (name === "charts") renderCharts();
      if (name === "settings") renderSettings();
    }
    window.scrollTo(0, 0);
  }

  function goTo(name) {
    if (location.hash === "#" + name) showScreen();
    else location.hash = name;
  }

  /* ---------- User actions ---------- */

  const FORM_FIELDS = { amount: "amount", category: "category", date: "date", note: "note" };

  function saveTransaction(event) {
    event.preventDefault();
    const form = $("transaction-form");
    const data = {
      type: form.elements.type.value,
      amount: $("amount").value,
      category: $("category").value,
      date: $("date").value,
      note: $("note").value,
    };
    const result = editingId
      ? transactions.updateTransaction(editingId, data)
      : transactions.addTransaction(data);
    if (!result.ok) {
      showErrors(result.errors, FORM_FIELDS);
      if (result.errors.form) showToast(result.errors.form, "over");
      return;
    }

    // Show the month the entry belongs to, then recheck that month's budget.
    selectedMonth = result.transaction.date.slice(0, 7);
    const state = currentBudgetStatus();
    const saved = editingId ? "Changes saved." : "Transaction saved.";
    const warn = result.transaction.type === "expense" ? budgetMessage(state) : "";
    showToast(warn ? saved + " " + warn : saved, warn ? state.status : "");
    goTo(editingId ? returnTo : "home");
  }

  function saveSettings(event) {
    event.preventDefault();
    const errors = {};
    const limit = Number($("limit").value);
    const threshold = Number($("threshold").value);
    if (!(limit >= 0.01 && limit <= 9999999.99)) errors.limit = "Enter a limit greater than 0.";
    if (!Number.isInteger(threshold) || threshold < 1 || threshold > 100) {
      errors.threshold = "Enter a whole number from 1 to 100.";
    }
    showErrors(errors, { limit: "limit", threshold: "threshold" });
    if (Object.keys(errors).length) return;

    budget.setPreferences($("currency").value, threshold / 100);
    budget.setLimit(limit);
    showScreen();
    const warn = budgetMessage(currentBudgetStatus());
    showToast(warn ? "Settings saved. " + warn : "Settings saved.", warn ? currentBudgetStatus().status : "");
  }

  function confirmDelete(id) {
    const item = transactions.getTransaction(id);
    if (!item) return;
    askToConfirm("Delete this transaction?",
      `${item.note || item.category}, ${formatMoney(item.amount)}, ${formatDate(item.date)}. This cannot be undone.`,
      "Delete", function () {
        transactions.deleteTransaction(id);
        renderHistory();
        $("screen-title").focus();
        showToast("Transaction deleted.");
      });
  }

  function confirmClear() {
    askToConfirm("Clear all data?",
      "This deletes every transaction and resets your settings. It cannot be undone.",
      "Clear everything", function () {
        transactions.clearTransactions();
        budget.resetSettings();
        showScreen();
        showToast("All data cleared.");
      });
  }

  function loadData() {
    transactions.init();
    budget.init();
  }

  function start() {
    storage.onProblem(function (problem) {
      const messages = {
        unavailable: "Your browser is not letting PennyWise save. You can keep using it, but new changes will be lost when you close this page.",
        corrupted: "Some saved data was damaged and could not be read, so PennyWise started that part fresh.",
      };
      $("storage-message").textContent = messages[problem];
      $("storage-message").hidden = false;
    });

    document.querySelectorAll("[data-icon]").forEach(function (holder) {
      holder.innerHTML = icon(holder.dataset.icon);
    });

    $("transaction-form").addEventListener("submit", saveTransaction);
    $("transaction-form").addEventListener("change", function (event) {
      if (event.target.name === "type") {
        $("category").innerHTML = options(transactions.CATEGORIES[event.target.value]);
      }
    });
    $("cancel-form").addEventListener("click", () => goTo(returnTo));

    $("filters").addEventListener("submit", (event) => event.preventDefault());
    $("filters").addEventListener("input", function (event) {
      if (event.target.name === "filter-type") renderFilterCategories();
      renderHistory();
    });
    $("reset-filters").addEventListener("click", function () {
      $("filters").reset();
      renderFilterCategories();
      renderHistory();
      $("search").focus();
    });
    $("history-list").addEventListener("click", function (event) {
      const button = event.target.closest("[data-delete]");
      if (button) confirmDelete(button.dataset.delete);
    });

    document.querySelectorAll("[data-month-picker]").forEach(function (picker) {
      picker.addEventListener("click", function (event) {
        const button = event.target.closest("[data-step]");
        if (!button) return;
        selectedMonth = shiftMonth(selectedMonth, Number(button.dataset.step));
        if (returnTo === "charts") renderCharts();
        else renderDashboard();
      });
    });

    $("settings-form").addEventListener("submit", saveSettings);
    $("clear-data").addEventListener("click", confirmClear);

    window.addEventListener("hashchange", function () {
      showScreen();
      // Tell keyboard and screen-reader users that the screen changed.
      if ($("screen-form").hidden) $("screen-title").focus({ preventScroll: true });
    });
    // If PennyWise is open in two tabs, pick up changes made in the other one.
    window.addEventListener("storage", function () {
      loadData();
      if ($("screen-form").hidden && $("screen-settings").hidden) showScreen();
    });

    loadData();
    renderFilterCategories();
    showScreen();
  }

  start();
  return { renderDashboard, renderHistory, renderCharts, renderSettings, showToast };
})();
