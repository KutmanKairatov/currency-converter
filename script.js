// ===== Конвертер валют =====
const API_URL = "https://open.er-api.com/v6/latest/USD";
// История курсов по дням (бесплатный API без ключа, есть KGS)
const HIST_URL = (date) =>
  `https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@${date}/v1/currencies/usd.json`;

const KEYS = { history: "cc.history", favorites: "cc.favorites" };
const COMPARE_DEFAULT = ["USD", "EUR", "RUB", "KGS", "KZT", "CNY", "GBP", "TRY"];

const $ = (id) => document.getElementById(id);
const amountInput = $("amount");
const fromSelect = $("from");
const toSelect = $("to");
const form = $("converter-form");
const resultEl = $("result");
const rateInfoEl = $("rate-info");
const errorEl = $("error");
const swapBtn = $("swap");

let ratesData = null;       // { rates, date, loadedAt }
let favorites = load(KEYS.favorites, ["USD", "EUR", "KGS"]);
let history = load(KEYS.history, []);
let chartDays = 7;

// ---------- localStorage ----------
function load(key, fallback) {
  try {
    const v = JSON.parse(localStorage.getItem(key));
    return Array.isArray(v) ? v : fallback;
  } catch { return fallback; }
}
function save(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* хранилище выключено */ }
}

// ---------- API: курсы ----------
async function getRates() {
  // Кэш на 10 минут, чтобы не дёргать API при каждом нажатии
  if (ratesData && Date.now() - ratesData.loadedAt < 10 * 60 * 1000) return ratesData;
  const res = await fetch(API_URL);
  if (!res.ok) throw new Error("Ошибка сети");
  const data = await res.json();
  if (data.result !== "success") throw new Error("Ошибка API");
  ratesData = { rates: data.rates, date: data.time_last_update_utc, loadedAt: Date.now() };
  return ratesData;
}

function rateBetween(rates, from, to) {
  if (!rates[from] || !rates[to]) throw new Error("Неизвестная валюта");
  return rates[to] / rates[from];
}

// ---------- Список валют ----------
async function loadCurrencies() {
  try {
    clearError();
    const { rates } = await getRates();
    const list = Object.keys(rates).sort();
    window.__currencies = list;
    fillSelect(fromSelect, list, "USD");
    fillSelect(toSelect, list, "EUR");
    renderAll();
    drawChart();
  } catch (e) {
    showError("Не удалось загрузить список валют.");
    console.error(e);
  }
}

function fillSelect(select, list, defaultVal) {
  const current = select.value || defaultVal;
  select.innerHTML = "";
  const favs = favorites.filter((c) => list.includes(c));
  if (favs.length) {
    const g = document.createElement("optgroup");
    g.label = "★ Избранные";
    favs.forEach((c) => g.appendChild(new Option(c, c)));
    select.appendChild(g);
  }
  const g2 = document.createElement("optgroup");
  g2.label = "Все валюты";
  list.forEach((c) => g2.appendChild(new Option(c, c)));
  select.appendChild(g2);
  select.value = list.includes(current) ? current : defaultVal;
}

// ---------- 1. Конвертация ----------
form.addEventListener("submit", async (e) => {
  e.preventDefault();
  clearError();

  const amount = parseFloat(amountInput.value);
  const from = fromSelect.value;
  const to = toSelect.value;

  if (!amount || amount <= 0) return showError("Введите сумму больше 0");
  if (from === to) return showError("Выберите разные валюты");

  resultEl.textContent = "Конвертация...";
  rateInfoEl.textContent = "";

  try {
    const { rates, date } = await getRates();
    const rate = rateBetween(rates, from, to);
    const result = amount * rate;

    resultEl.textContent = `${amount.toFixed(2)} ${from} = ${result.toFixed(2)} ${to}`;
    rateInfoEl.textContent = `Курс: 1 ${from} = ${rate.toFixed(4)} ${to} (обновлено: ${date})`;

    addHistory({ amount, from, to, result, rate });
    drawChart();
  } catch (err) {
    resultEl.textContent = "";
    showError("Ошибка при загрузке курса");
    console.error(err);
  }
});

swapBtn.addEventListener("click", () => {
  const f = fromSelect.value;
  fromSelect.value = toSelect.value;
  toSelect.value = f;
  updateStars();
  drawChart();
});

fromSelect.addEventListener("change", () => { updateStars(); drawChart(); });
toSelect.addEventListener("change", () => { updateStars(); drawChart(); });

// ---------- 3. История (LocalStorage, можно удалять) ----------
function addHistory(item) {
  history.unshift({ ...item, id: Date.now(), time: new Date().toLocaleString("ru-RU") });
  history = history.slice(0, 20);
  save(KEYS.history, history);
  renderHistory();
}

function renderHistory() {
  const ul = $("history");
  ul.innerHTML = "";
  if (!history.length) {
    ul.innerHTML = '<li class="empty">Пока пусто. Сделайте первую конвертацию.</li>';
    return;
  }
  for (const h of history) {
    const li = document.createElement("li");
    const text = document.createElement("div");
    text.textContent = `${h.amount.toFixed(2)} ${h.from} = ${h.result.toFixed(2)} ${h.to}`;
    const small = document.createElement("small");
    small.textContent = h.time;
    text.appendChild(small);
    const del = document.createElement("button");
    del.className = "del";
    del.textContent = "✕";
    del.title = "Удалить";
    del.addEventListener("click", () => {
      history = history.filter((x) => x.id !== h.id);
      save(KEYS.history, history);
      renderHistory();
    });
    li.append(text, del);
    ul.appendChild(li);
  }
}

$("clear-history").addEventListener("click", () => {
  history = [];
  save(KEYS.history, history);
  renderHistory();
});

// ---------- 4. Избранные валюты ----------
function toggleFavorite(code) {
  favorites = favorites.includes(code)
    ? favorites.filter((c) => c !== code)
    : [...favorites, code];
  save(KEYS.favorites, favorites);
  refreshSelects();
  renderAll();
}

function refreshSelects() {
  if (!window.__currencies) return;
  fillSelect(fromSelect, window.__currencies, "USD");
  fillSelect(toSelect, window.__currencies, "EUR");
}

function renderFavorites() {
  const box = $("favorites");
  box.innerHTML = "";
  if (!favorites.length) {
    box.innerHTML = '<span class="empty">Нажмите ☆ рядом со списком валют, чтобы добавить.</span>';
    return;
  }
  for (const code of favorites) {
    const chip = document.createElement("span");
    chip.className = "chip";
    chip.textContent = code;
    chip.title = "Выбрать в поле «В»";
    chip.addEventListener("click", () => { toSelect.value = code; updateStars(); drawChart(); });
    const x = document.createElement("span");
    x.className = "x";
    x.textContent = "×";
    x.title = "Убрать из избранного";
    x.addEventListener("click", (e) => { e.stopPropagation(); toggleFavorite(code); });
    chip.appendChild(x);
    box.appendChild(chip);
  }
}

function updateStars() {
  $("star-from").textContent = favorites.includes(fromSelect.value) ? "★" : "☆";
  $("star-to").textContent = favorites.includes(toSelect.value) ? "★" : "☆";
}
$("star-from").addEventListener("click", () => toggleFavorite(fromSelect.value));
$("star-to").addEventListener("click", () => toggleFavorite(toSelect.value));

// ---------- 5. Сравнение валют ----------
const compareSelected = new Set(["EUR", "RUB", "KGS"]);

function renderCompareChips() {
  const box = $("compare-chips");
  box.innerHTML = "";
  const all = [...new Set([...COMPARE_DEFAULT, ...favorites])];
  for (const code of all) {
    const chip = document.createElement("button");
    chip.type = "button";
    chip.className = "chip" + (compareSelected.has(code) ? " on" : "");
    chip.textContent = code;
    chip.addEventListener("click", () => {
      compareSelected.has(code) ? compareSelected.delete(code) : compareSelected.add(code);
      chip.classList.toggle("on");
    });
    box.appendChild(chip);
  }
}

$("compare-btn").addEventListener("click", async () => {
  clearError();
  const amount = parseFloat(amountInput.value);
  const from = fromSelect.value;
  if (!amount || amount <= 0) return showError("Введите сумму больше 0");
  const targets = [...compareSelected].filter((c) => c !== from);
  if (!targets.length) return showError("Выберите хотя бы одну валюту для сравнения");

  try {
    const { rates } = await getRates();
    const tbody = $("compare-table").querySelector("tbody");
    tbody.innerHTML = "";
    for (const to of targets) {
      if (!rates[to]) continue;
      const rate = rateBetween(rates, from, to);
      const tr = document.createElement("tr");
      for (const t of [to, (amount * rate).toFixed(2), rate.toFixed(4)]) {
        const td = document.createElement("td");
        td.textContent = t;
        tr.appendChild(td);
      }
      tbody.appendChild(tr);
    }
    $("compare-table").classList.remove("hidden");
  } catch (e) {
    showError("Ошибка при загрузке курса");
    console.error(e);
  }
});

// ---------- 6. График курса за 7 или 30 дней ----------
const histCache = {};
async function dayRates(date) {
  if (histCache[date]) return histCache[date];
  const res = await fetch(HIST_URL(date));
  if (!res.ok) throw new Error("нет данных за " + date);
  const data = await res.json();
  histCache[date] = data.usd;
  return data.usd;
}

function isoDate(daysAgo) {
  const d = new Date(Date.now() - daysAgo * 86400000);
  return d.toISOString().slice(0, 10);
}

document.querySelectorAll(".tab").forEach((btn) =>
  btn.addEventListener("click", () => {
    document.querySelectorAll(".tab").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    chartDays = Number(btn.dataset.days);
    drawChart();
  })
);

let chartToken = 0;
async function drawChart() {
  const from = fromSelect.value, to = toSelect.value;
  const info = $("chart-info");
  if (!from || !to) return;
  if (from === to) { clearCanvas(); info.textContent = "Выберите разные валюты."; return; }

  const token = ++chartToken;   // чтобы старый запрос не перерисовал новый график
  info.textContent = "Загрузка графика...";
  const dates = [];
  for (let i = chartDays; i >= 1; i--) dates.push(isoDate(i));

  const points = (await Promise.all(dates.map(async (date) => {
    try {
      const r = await dayRates(date);
      const a = r[from.toLowerCase()], b = r[to.toLowerCase()];
      if (!a || !b) return null;
      return { date, value: b / a };
    } catch { return null; }
  }))).filter(Boolean);

  if (token !== chartToken) return;
  if (points.length < 2) {
    clearCanvas();
    info.textContent = "Для этой пары нет данных за выбранный период.";
    return;
  }
  renderChart(points);
  const first = points[0].value, last = points[points.length - 1].value;
  const change = ((last - first) / first) * 100;
  info.textContent = `${from} → ${to}: ${first.toFixed(4)} → ${last.toFixed(4)} (${change >= 0 ? "+" : ""}${change.toFixed(2)}% за ${chartDays} дн.)`;
}

function clearCanvas() {
  const c = $("chart");
  c.getContext("2d").clearRect(0, 0, c.width, c.height);
}

function renderChart(points) {
  const c = $("chart"), ctx = c.getContext("2d");
  const W = c.width, H = c.height, padL = 54, padR = 12, padT = 14, padB = 26;
  ctx.clearRect(0, 0, W, H);

  const vals = points.map((p) => p.value);
  let min = Math.min(...vals), max = Math.max(...vals);
  if (min === max) { min *= 0.999; max *= 1.001; }
  const x = (i) => padL + (i * (W - padL - padR)) / (points.length - 1);
  const y = (v) => padT + ((max - v) / (max - min)) * (H - padT - padB);

  ctx.font = "11px system-ui, sans-serif";
  ctx.fillStyle = "#9ca3af";
  ctx.strokeStyle = "#1e293b";
  ctx.lineWidth = 1;
  for (let i = 0; i <= 3; i++) {            // горизонтальные линии и подписи
    const v = min + ((max - min) * i) / 3, yy = y(v);
    ctx.beginPath(); ctx.moveTo(padL, yy); ctx.lineTo(W - padR, yy); ctx.stroke();
    ctx.textAlign = "right";
    ctx.fillText(v.toPrecision(5), padL - 6, yy + 4);
  }
  ctx.textAlign = "center";                 // даты по краям
  ctx.fillText(points[0].date.slice(5), padL, H - 8);
  ctx.fillText(points[points.length - 1].date.slice(5), W - padR - 10, H - 8);

  ctx.strokeStyle = "#38bdf8";
  ctx.lineWidth = 2;
  ctx.beginPath();
  points.forEach((p, i) => (i ? ctx.lineTo(x(i), y(p.value)) : ctx.moveTo(x(i), y(p.value))));
  ctx.stroke();
  ctx.fillStyle = "#22c55e";
  points.forEach((p, i) => { ctx.beginPath(); ctx.arc(x(i), y(p.value), 2.5, 0, Math.PI * 2); ctx.fill(); });
}

// ---------- Ошибки и запуск ----------
function showError(msg) { errorEl.textContent = msg; errorEl.classList.remove("hidden"); }
function clearError() { errorEl.classList.add("hidden"); errorEl.textContent = ""; }

function renderAll() {
  renderFavorites();
  renderCompareChips();
  renderHistory();
  updateStars();
}

renderAll();
loadCurrencies();
