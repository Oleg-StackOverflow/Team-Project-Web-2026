// ===== Отримуємо елементи зі сторінки =====
const form = document.getElementById("form");
const titleInput = document.getElementById("title");
const amountInput = document.getElementById("amount");
const typeSelect = document.getElementById("type");
const categorySelect = document.getElementById("category");
const dateInput = document.getElementById("date");

const balanceEl = document.getElementById("balance");
const incomeEl = document.getElementById("total-income");
const expenseEl = document.getElementById("total-expense");

const list = document.getElementById("list");
const listEmpty = document.getElementById("list-empty");

const filterType = document.getElementById("filter-type");
const filterMonth = document.getElementById("filter-month");
const resetBtn = document.getElementById("reset-filters");

const chart = document.getElementById("chart");
const legend = document.getElementById("legend");
const chartEmpty = document.getElementById("chart-empty");

// кольори для категорій на діаграмі
const colors = {
    "Їжа": "#f39c12",
    "Транспорт": "#3498db",
    "Навчання": "#9b59b6",
    "Розваги": "#e74c3c",
    "Інше": "#95a5a6"
};

// ===== Дані =====
// беремо збережені записи з localStorage (або порожній масив)
let transactions = JSON.parse(localStorage.getItem("transactions")) || [];

function saveData() {
    localStorage.setItem("transactions", JSON.stringify(transactions));
}

// за замовчуванням ставимо сьогоднішню дату
dateInput.value = new Date().toISOString().slice(0, 10);

// ===== Додавання запису =====
form.addEventListener("submit", function (e) {
    e.preventDefault();

    const amount = parseFloat(amountInput.value);
    if (!titleInput.value.trim() || isNaN(amount) || amount <= 0) {
        alert("Заповніть усі поля правильно");
        return;
    }

    const newItem = {
        id: Date.now(),
        title: titleInput.value.trim(),
        amount: amount,
        type: typeSelect.value,
        category: categorySelect.value,
        date: dateInput.value
    };

    transactions.push(newItem);
    saveData();
    updateAll();

    // очищаємо форму, але дату залишаємо
    titleInput.value = "";
    amountInput.value = "";
});

// ===== Видалення запису =====
function deleteItem(id) {
    if (!confirm("Видалити цей запис?")) return;

    transactions = transactions.filter(function (t) {
        return t.id !== id;
    });
    saveData();
    updateAll();
}

// ===== Форматування =====
function formatMoney(num) {
    return num.toLocaleString("uk-UA", { maximumFractionDigits: 2 }) + " ₴";
}

function formatDate(dateStr) {
    const parts = dateStr.split("-");
    return parts[2] + "." + parts[1] + "." + parts[0];
}

// ===== Підрахунок балансу =====
function updateSummary() {
    let income = 0;
    let expense = 0;

    transactions.forEach(function (t) {
        if (t.type === "income") {
            income += t.amount;
        } else {
            expense += t.amount;
        }
    });

    incomeEl.textContent = formatMoney(income);
    expenseEl.textContent = formatMoney(expense);
    balanceEl.textContent = formatMoney(income - expense);
}

// ===== Вивід списку з урахуванням фільтрів =====
function renderList() {
    let filtered = transactions.filter(function (t) {
        const typeOk = filterType.value === "all" || t.type === filterType.value;
        const monthOk = !filterMonth.value || t.date.startsWith(filterMonth.value);
        return typeOk && monthOk;
    });

    // нові записи зверху
    filtered.sort(function (a, b) {
        return b.date.localeCompare(a.date);
    });

    list.innerHTML = "";

    filtered.forEach(function (t) {
        const li = document.createElement("li");
        li.classList.add(t.type);

        const sign = t.type === "income" ? "+" : "−";
        const categoryText = t.type === "income" ? "Дохід" : t.category;

        li.innerHTML = `
            <div class="item-info">
                <strong></strong><br>
                <small>${categoryText} · ${formatDate(t.date)}</small>
            </div>
            <div class="item-right">
                <span class="item-amount">${sign}${formatMoney(t.amount)}</span>
                <button class="delete-btn" title="Видалити">✕</button>
            </div>
        `;
        // назву вставляємо через textContent, щоб не можна було вставити HTML
        li.querySelector("strong").textContent = t.title;
        li.querySelector(".delete-btn").addEventListener("click", function () {
            deleteItem(t.id);
        });

        list.appendChild(li);
    });

    listEmpty.style.display = filtered.length === 0 ? "block" : "none";
}

// ===== Кругова діаграма через conic-gradient =====
function renderChart() {
    // рахуємо суму витрат по кожній категорії
    const sums = {};
    let total = 0;

    transactions.forEach(function (t) {
        if (t.type === "expense") {
            sums[t.category] = (sums[t.category] || 0) + t.amount;
            total += t.amount;
        }
    });

    legend.innerHTML = "";

    if (total === 0) {
        chart.style.display = "none";
        chartEmpty.style.display = "block";
        return;
    }

    chart.style.display = "block";
    chartEmpty.style.display = "none";

    // будуємо рядок для conic-gradient
    let gradientParts = [];
    let start = 0;

    for (let category in sums) {
        const percent = (sums[category] / total) * 100;
        const end = start + percent;
        gradientParts.push(`${colors[category]} ${start}% ${end}%`);
        start = end;

        // легенда
        const li = document.createElement("li");
        li.innerHTML = `<span class="dot" style="background:${colors[category]}"></span>
                        ${category} — ${Math.round(percent)}% (${formatMoney(sums[category])})`;
        legend.appendChild(li);
    }

    chart.style.background = `conic-gradient(${gradientParts.join(", ")})`;
}

// ===== Категорія потрібна лише для витрат =====
typeSelect.addEventListener("change", function () {
    categorySelect.disabled = typeSelect.value === "income";
});

// ===== Фільтри =====
filterType.addEventListener("change", renderList);
filterMonth.addEventListener("change", renderList);

resetBtn.addEventListener("click", function () {
    filterType.value = "all";
    filterMonth.value = "";
    renderList();
});

// ===== Оновлення всього =====
function updateAll() {
    updateSummary();
    renderList();
    renderChart();
}

updateAll();
