/* charts.js - LOGIC LAYER
   Category totals and the doughnut chart, drawn as plain SVG (FR5). */
globalThis.PennyWise = globalThis.PennyWise || {};

PennyWise.charts = (function () {
  /* One fixed colour per category, in an order checked for colour-blind users.
     A category keeps its colour whatever else is on the chart. */
  const COLORS = {
    "Food": "#008a17",
    "Transport": "#6a4ce2",
    "Data and Airtime": "#ec4647",
    "Subscriptions": "#257de0",
    "Academics": "#f47230",
    "Rent and Utilities": "#00b894",
    "Entertainment": "#f2a600",
    "Health": "#ee7fac",
    "Other": "#757575",
  };

  /* Expense totals for a month, in fixed category order, skipping empty ones. */
  function getCategoryTotals(list, month) {
    const expenses = list.filter((item) => item.type === "expense" && item.date.startsWith(month));
    const total = PennyWise.budget.sum(expenses);
    return PennyWise.transactions.CATEGORIES.expense
      .map(function (category) {
        const amount = PennyWise.budget.sum(expenses.filter((item) => item.category === category));
        return { category, amount, share: total ? amount / total : 0, color: COLORS[category] };
      })
      .filter((entry) => entry.amount > 0);
  }

  function svg(name, attributes) {
    const node = document.createElementNS("http://www.w3.org/2000/svg", name);
    for (const key in attributes) node.setAttribute(key, attributes[key]);
    return node;
  }

  /* Draw the doughnut. Pointing at a slice shows its details in the middle. */
  function renderChart(container, totals, formatMoney) {
    const total = PennyWise.budget.sum(totals);
    const RADIUS = 80, WIDTH = 36, LENGTH = 2 * Math.PI * RADIUS;
    const chart = svg("svg", { viewBox: "0 0 220 220", role: "img",
      "aria-label": "Spending by category. The amounts are in the list next to the chart." });

    const value = svg("text", { x: 110, y: 108, "text-anchor": "middle", class: "chart-value" });
    const label = svg("text", { x: 110, y: 128, "text-anchor": "middle", class: "chart-label" });
    function showTotal() {
      setValue(total);
      label.textContent = "spent";
    }
    function setValue(amount) {
      value.textContent = formatMoney(amount);
      // Shrink long amounts so they stay inside the hole.
      value.style.fontSize = Math.min(17, 190 / value.textContent.length) + "px";
    }

    // Each slice is a circle whose dashed outline shows only its share.
    let start = 0;
    totals.forEach(function (entry) {
      const length = entry.share * LENGTH;
      const gap = totals.length > 1 ? Math.min(2, length / 2) : 0;
      const slice = svg("circle", {
        cx: 110, cy: 110, r: RADIUS, fill: "none", stroke: entry.color, "stroke-width": WIDTH,
        "stroke-dasharray": (length - gap) + " " + (LENGTH - length + gap),
        "stroke-dashoffset": -start, transform: "rotate(-90 110 110)", class: "slice",
      });
      slice.addEventListener("pointerenter", function () {
        setValue(entry.amount);
        label.textContent = entry.category;
      });
      slice.addEventListener("pointerleave", showTotal);
      chart.append(slice);
      start += length;
    });

    showTotal();
    chart.append(value, label);
    container.replaceChildren(chart);
  }

  return { COLORS, getCategoryTotals, renderChart };
})();
