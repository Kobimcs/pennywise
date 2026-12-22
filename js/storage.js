/* storage.js - STORAGE LAYER
   The only file that touches localStorage. Everything else calls load() and save(). */
globalThis.PennyWise = globalThis.PennyWise || {};

PennyWise.storage = (function () {
  const KEYS = {
    transactions: "pennywise_transactions",
    settings: "pennywise_settings",
  };

  // The ui module replaces this so it can show the message on screen.
  let reportProblem = function () {};

  function onProblem(callback) {
    reportProblem = callback;
  }

  /* Read a value. Returns `fallback` if nothing is saved, if storage is
     blocked, or if the saved text is damaged (isValid returns false). */
  function load(key, fallback, isValid) {
    let text;
    try {
      text = localStorage.getItem(key);
    } catch (error) {
      reportProblem("unavailable");
      return fallback;
    }
    if (text === null) return fallback;

    try {
      const value = JSON.parse(text);
      if (isValid && !isValid(value)) throw new Error("Unexpected data");
      return value;
    } catch (error) {
      reportProblem("corrupted");
      return fallback;
    }
  }

  /* Save a value. Returns false if the browser refused (blocked or full).
     The modules keep their own copy in memory, so the session carries on. */
  function save(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (error) {
      reportProblem("unavailable");
      return false;
    }
  }

  return { KEYS, load, save, onProblem };
})();
