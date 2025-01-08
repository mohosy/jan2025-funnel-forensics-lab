const sessionsEl = document.getElementById("sessions");
const adQualityEl = document.getElementById("adQuality");
const frictionEl = document.getElementById("friction");
const checkoutEl = document.getElementById("checkout");

const barsEl = document.getElementById("bars");
const heatmapEl = document.getElementById("heatmap");
const insightsEl = document.getElementById("insights");
const cacEl = document.getElementById("cac");
const ltvEl = document.getElementById("ltv");
const ratioEl = document.getElementById("ratio");

const canvas = document.getElementById("trend");
const ctx = canvas.getContext("2d");

const trend = [];
const cohorts = [];

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function simulateDay() {
  const sessions = Number(sessionsEl.value);
  const adQuality = Number(adQualityEl.value) / 100;
  const friction = Number(frictionEl.value) / 100;
  const checkout = Number(checkoutEl.value) / 100;

  const view = sessions;
  const signup = Math.round(view * clamp(0.19 + adQuality * 0.24 - friction * 0.2 + Math.random() * 0.03, 0.04, 0.72));
  const activate = Math.round(signup * clamp(0.62 - friction * 0.36 + Math.random() * 0.04, 0.06, 0.93));
  const purchase = Math.round(activate * clamp(0.48 - checkout * 0.26 + Math.random() * 0.06, 0.04, 0.89));
  const retained = Math.round(purchase * clamp(0.38 + adQuality * 0.18 - checkout * 0.08 + Math.random() * 0.05, 0.02, 0.88));

  const cpa = clamp(5.4 - adQuality * 2.8 + Math.random(), 1.3, 7.8);
  const spend = sessions * cpa * 0.01;
  const revenue = retained * clamp(42 + Math.random() * 16, 30, 62);
  const cac = retained ? spend / retained : 0;
  const ltv = retained ? revenue / retained : 0;

  trend.push({ view, signup, activate, purchase, retained });
  if (trend.length > 40) trend.shift();

  cohorts.unshift(buildCohort(retained, adQuality, friction));
  if (cohorts.length > 8) cohorts.pop();

  renderBars({ view, signup, activate, purchase, retained });
  renderTrend();
  renderHeatmap();
  renderInsights({ view, signup, activate, purchase, retained });

  cacEl.textContent = `$${cac.toFixed(2)}`;
  ltvEl.textContent = `$${ltv.toFixed(2)}`;
  ratioEl.textContent = cac > 0 ? (ltv / cac).toFixed(2) : "0.00";
}

function buildCohort(retained, adQuality, friction) {
  const base = clamp(0.76 + adQuality * 0.1 - friction * 0.24, 0.42, 0.95);
  const weeks = Array.from({ length: 8 }, (_, w) => {
    const decay = Math.pow(base, w + 1) * (0.92 + Math.random() * 0.1);
    return Math.round(retained * clamp(decay, 0.04, 1));
  });
  return weeks;
}

function renderBars(x) {
  const steps = [
    ["Visited", x.view],
    ["Signed Up", x.signup],
    ["Activated", x.activate],
    ["Purchased", x.purchase],
    ["Retained", x.retained]
  ];
  const max = steps[0][1] || 1;

  barsEl.innerHTML = steps
    .map(([label, value]) => `
      <article class="step">
        <div>${label}: <strong>${value.toLocaleString()}</strong></div>
        <div class="track"><div class="fill" style="width:${(value / max) * 100}%"></div></div>
      </article>`)
    .join("");
}

function renderTrend() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#19130c";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const pad = 24;
  const w = canvas.width - pad * 2;
  const h = canvas.height - pad * 2;

  ctx.strokeStyle = "#4b4033";
  ctx.strokeRect(pad, pad, w, h);

  if (!trend.length) return;

  const maxY = Math.max(...trend.map((d) => d.retained), 1);
  const series = trend.map((d) => d.retained / maxY);

  ctx.beginPath();
  ctx.strokeStyle = "#5ca5ff";
  ctx.lineWidth = 2;
  series.forEach((v, i) => {
    const x = pad + (w * i) / Math.max(series.length - 1, 1);
    const y = pad + h * (1 - v);
    i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
  });
  ctx.stroke();
}

function renderHeatmap() {
  heatmapEl.innerHTML = "";
  for (let r = 0; r < 8; r += 1) {
    for (let c = 0; c < 8; c += 1) {
      const val = cohorts[r]?.[c] ?? 0;
      const norm = Math.min(1, val / 1000);
      const hue = 200 - norm * 170;
      const cell = document.createElement("div");
      cell.className = "cell";
      cell.style.background = `hsl(${hue} 82% ${30 + norm * 34}%)`;
      cell.textContent = val;
      heatmapEl.appendChild(cell);
    }
  }
}

function renderInsights(x) {
  const signupConv = (x.signup / x.view) * 100;
  const activationConv = (x.activate / Math.max(x.signup, 1)) * 100;
  const checkoutConv = (x.purchase / Math.max(x.activate, 1)) * 100;

  const items = [
    `Top funnel conversion is ${signupConv.toFixed(1)}%.`,
    `Onboarding activation is ${activationConv.toFixed(1)}%; improve first-session guidance to lift this stage.`,
    `Checkout completion is ${checkoutConv.toFixed(1)}%; simplifying payment flow likely yields biggest revenue gain.`
  ];

  insightsEl.innerHTML = items.map((text) => `<li>${text}</li>`).join("");
}

document.getElementById("simulate").addEventListener("click", simulateDay);
document.getElementById("simulateWeek").addEventListener("click", () => {
  for (let i = 0; i < 7; i += 1) simulateDay();
});
document.getElementById("reset").addEventListener("click", () => {
  trend.length = 0;
  cohorts.length = 0;
  barsEl.innerHTML = "";
  heatmapEl.innerHTML = "";
  insightsEl.innerHTML = "";
  cacEl.textContent = "$0";
  ltvEl.textContent = "$0";
  ratioEl.textContent = "0";
  renderTrend();
});

simulateDay();
