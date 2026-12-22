/* icons.js - PRESENTATION LAYER
   One small line icon per category and button. Each entry is the inside of an SVG. */
globalThis.PennyWise = globalThis.PennyWise || {};

PennyWise.icon = (function () {
  const SHAPES = {
    "home": '<path d="M3 11l9-8 9 8v10h-6v-6H9v6H3z"/>',
    "history": '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
    "chart": '<path d="M12 3a9 9 0 1 0 9 9h-9z"/><path d="M16 3.9A9 9 0 0 1 20.1 8H16z"/>',
    "settings": '<path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="3"/><circle cx="8" cy="17" r="3"/>',
    "plus": '<path d="M12 5v14M5 12h14"/>',
    "left": '<path d="M15 5l-7 7 7 7"/>',
    "right": '<path d="M9 5l7 7-7 7"/>',
    "Food": '<path d="M7 3v18M4 3v5a3 3 0 0 0 6 0V3M17 21v-7M17 14c-4-2-3-11 0-11z"/>',
    "Transport": '<rect x="4" y="4" width="16" height="13" rx="2"/><path d="M4 11h16M7 17v3M17 17v3M8 14h.01M16 14h.01"/>',
    "Data and Airtime": '<rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 18h2"/>',
    "Subscriptions": '<path d="M4 11a8 8 0 0 1 14-4l2 2M20 4v5h-5M20 13a8 8 0 0 1-14 4l-2-2M4 20v-5h5"/>',
    "Academics": '<path d="M12 6c-2-2-5-2-9-2v14c4 0 7 0 9 2 2-2 5-2 9-2V4c-4 0-7 0-9 2zM12 6v14"/>',
    "Rent and Utilities": '<path d="M13 2L5 14h6l-1 8 9-13h-6z"/>',
    "Entertainment": '<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>',
    "Health": '<path d="M12 20C5 15 3 12 3 8.500a4.500 4.500 0 0 1 9-1 4.500 4.500 0 0 1 9 1C21 12 19 15 12 20z"/>',
    "Allowance": '<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 10h18M16 15h2"/>',
    "Part-time Job": '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V4h6v3M3 13h18"/>',
    "Loan": '<path d="M3 9l9-6 9 6zM5 9v9M10 9v9M14 9v9M19 9v9M3 21h18"/>',
    "Other": '<path d="M5 12h.01M12 12h.01M19 12h.01"/>',
  };

  return function icon(name) {
    return '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">' + (SHAPES[name] || SHAPES.Other) + "</svg>";
  };
})();
