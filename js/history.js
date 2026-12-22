/* history.js - LOGIC LAYER
   Search, filter and sort transactions (FR6). These functions never change the
   list they are given; they return a new one. */
globalThis.PennyWise = globalThis.PennyWise || {};

PennyWise.history = (function () {
  /* Match text against the note or the category, ignoring capitals. */
  function searchTransactions(list, text) {
    const query = String(text || "").trim().toLowerCase();
    if (!query) return list.slice();
    return list.filter(function (item) {
      return item.note.toLowerCase().includes(query) ||
        item.category.toLowerCase().includes(query);
    });
  }

  /* Any filter left empty is ignored. Both dates are inclusive.
     ISO dates (YYYY-MM-DD) sort correctly as plain text. */
  function filterTransactions(list, filters) {
    return list.filter(function (item) {
      if (filters.type && item.type !== filters.type) return false;
      if (filters.category && item.category !== filters.category) return false;
      if (filters.from && item.date < filters.from) return false;
      if (filters.to && item.date > filters.to) return false;
      return true;
    });
  }

  /* Newest date first; for the same date, the latest added comes first. */
  function sortNewestFirst(list) {
    return list
      .map((item, index) => ({ item, index }))
      .sort((a, b) => b.item.date.localeCompare(a.item.date) || b.index - a.index)
      .map((entry) => entry.item);
  }

  return { searchTransactions, filterTransactions, sortNewestFirst };
})();
