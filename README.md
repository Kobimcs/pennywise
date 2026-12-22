# PennyWise

Student budget tracker for CSM 399. Runs entirely in the browser: no sign-up, no server, no libraries.

## Run it

Open `index.html` in a browser, or run `node tests/serve.js` and go to http://localhost:5173.

## Files

| File | Layer | What it does |
|---|---|---|
| `index.html` | Presentation | The five screens |
| `css/style.css` | Presentation | Shared stylesheet, mobile first |
| `js/ui.js` | Presentation | Draws screens, handles taps and forms |
| `js/icons.js` | Presentation | Category and button icons |
| `js/transactions.js` | Logic | Add, edit, delete, validate |
| `js/history.js` | Logic | Search, filter, sort |
| `js/budget.js` | Logic | Limit, monthly totals, budget status |
| `js/charts.js` | Logic | Category totals, doughnut chart |
| `js/storage.js` | Storage | The only file that uses localStorage |

## Test it

    node tests/run-tests.js
