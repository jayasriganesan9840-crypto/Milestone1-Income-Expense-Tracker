
"use strict";

// ==========================================
// 1. DOM ELEMENTS
// ==========================================

const form = document.getElementById("transaction-form");

const description = document.getElementById("description");
const amount = document.getElementById("amount");
const type = document.getElementById("type");
const category = document.getElementById("category");
const date = document.getElementById("date");

const incomeDisplay = document.getElementById("income");
const expenseDisplay = document.getElementById("expense");
const balanceDisplay = document.getElementById("balance");

const transactionList = document.getElementById("transaction-list");

const search = document.getElementById("search");
const filter = document.getElementById("filter");
const dateFilter = document.getElementById("date-filter");

const message = document.getElementById("form-message");

const submitBtn = document.getElementById("submit-btn");
const cancelBtn = document.getElementById("cancel-btn");

const themeBtn = document.getElementById("theme-btn");
const currencySelect = document.getElementById("currency");

const currencyMessage = document.getElementById("currency-message");


// ==========================================
// 2. APPLICATION VARIABLES
// ==========================================

const STORAGE_KEY = "smartFinanceTransactions";

let transactions = [];
let editingId = null;

let selectedCurrency = "INR";
let exchangeRate = 1;

let categoryChart = null;
let overviewChart = null;


// ==========================================
// 3. INITIALIZE APPLICATION
// ==========================================

function initializeApp() {

    loadTransactions();
    loadTheme();

    date.value = getTodayDate();

    updateDashboard();

}

function getTodayDate() {

    const today = new Date();

    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const day = String(today.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;

}


// ==========================================
// 4. LOCAL STORAGE
// ==========================================

function loadTransactions() {

    try {

        const savedData = localStorage.getItem(STORAGE_KEY);

        transactions = savedData
            ? JSON.parse(savedData)
            : [];

        if (!Array.isArray(transactions)) {
            transactions = [];
        }

    } catch (error) {

        console.error("Storage error:", error);

        transactions = [];

        message.textContent =
            "Unable to load saved transactions.";

    }

}

function saveTransactions() {

    try {

        localStorage.setItem(
            STORAGE_KEY,
            JSON.stringify(transactions)
        );

    } catch (error) {

        console.error("Storage error:", error);

        throw new Error(
            "Unable to save data. Browser storage may be full."
        );

    }

}


// ==========================================
// 5. CURRENCY FORMATTER
// ==========================================

function formatCurrency(value) {

    return new Intl.NumberFormat("en-IN", {

        style: "currency",

        currency: selectedCurrency,

        maximumFractionDigits: 2

    }).format(value * exchangeRate);

}


// ==========================================
// 6. FORM VALIDATION
// ==========================================

function validateTransaction(data) {

    if (!data.description) {

        return "Description cannot be empty.";

    }

    if (data.description.length > 100) {

        return "Description must be under 100 characters.";

    }

    if (
        !Number.isFinite(data.amount) ||
        data.amount <= 0 ||
        data.amount > 1000000000
    ) {

        return "Please enter a valid positive amount.";

    }

    if (!["income", "expense"].includes(data.type)) {

        return "Please select a valid transaction type.";

    }

    if (!data.category) {

        return "Please select a category.";

    }

    if (
        !/^\d{4}-\d{2}-\d{2}$/.test(data.date) ||
        new Date(data.date + "T00:00:00").toString() === "Invalid Date"
    ) {

        return "Please select a valid date.";

    }

    return null;

}


// ==========================================
// 7. ADD AND UPDATE TRANSACTIONS
// ==========================================

form.addEventListener("submit", function(event) {

    event.preventDefault();

    const transaction = {

        description: description.value.trim(),

        amount: Number(amount.value),

        type: type.value,

        category: category.value,

        date: date.value

    };

    const validationError = validateTransaction(transaction);

    if (validationError) {

        message.textContent = validationError;

        return;

    }

    const oldTransactions = [...transactions];

    try {

        if (editingId !== null) {

            transactions = transactions.map(item =>

                item.id === editingId

                    ? {
                        ...item,
                        ...transaction,
                        updatedAt: new Date().toISOString()
                    }

                    : item

            );

        } else {

            const newTransaction = {

                id: crypto.randomUUID
                    ? crypto.randomUUID()
                    : String(Date.now()),

                ...transaction,

                createdAt: new Date().toISOString()

            };

            transactions.push(newTransaction);

        }

        saveTransactions();

        resetForm();

        updateDashboard();

    } catch (error) {

        transactions = oldTransactions;

        message.textContent = error.message;

    }

});


// ==========================================
// 8. RESET FORM
// ==========================================

function resetForm() {

    form.reset();

    editingId = null;

    date.value = getTodayDate();

    submitBtn.textContent = "Add Transaction";

    cancelBtn.hidden = true;

    document.getElementById("form-title").textContent =
        "Add Transaction";

    message.textContent = "";

}

cancelBtn.addEventListener("click", resetForm);


// ==========================================
// 9. EDIT TRANSACTION
// ==========================================

function editTransaction(id) {

    const item = transactions.find(
        transaction => transaction.id === id
    );

    if (!item) return;

    description.value = item.description;

    amount.value = item.amount;

    type.value = item.type;

    category.value = item.category;

    date.value = item.date;

    editingId = id;

    submitBtn.textContent = "Update Transaction";

    cancelBtn.hidden = false;

    document.getElementById("form-title").textContent =
        "Edit Transaction";

    message.textContent = "Editing selected transaction.";

    form.scrollIntoView({
        behavior: "smooth",
        block: "start"
    });

}


// ==========================================
// 10. DELETE TRANSACTION
// ==========================================

function deleteTransaction(id) {

    const confirmation = confirm(
        "Are you sure you want to delete this transaction?"
    );

    if (!confirmation) return;

    const oldTransactions = [...transactions];

    try {

        transactions = transactions.filter(
            item => item.id !== id
        );

        saveTransactions();

        if (editingId === id) {
            resetForm();
        }

        updateDashboard();

    } catch (error) {

        transactions = oldTransactions;

        alert(error.message);

    }

}


// ==========================================
// 11. SEARCH AND FILTER
// ==========================================

function getFilteredTransactions() {

    const searchText = search.value.toLowerCase().trim();

    const selectedType = filter.value;

    const selectedDate = dateFilter.value;

    return transactions.filter(item => {

        const matchesSearch =

            item.description.toLowerCase().includes(searchText) ||

            item.category.toLowerCase().includes(searchText);

        const matchesType =

            selectedType === "all" ||

            item.type === selectedType;

        const matchesDate =

            !selectedDate ||

            item.date === selectedDate;

        return matchesSearch && matchesType && matchesDate;

    }).sort((a, b) => {

        return b.date.localeCompare(a.date);

    });

}

search.addEventListener("input", displayTransactions);

filter.addEventListener("change", displayTransactions);

dateFilter.addEventListener("change", displayTransactions);


// ==========================================
// 12. DISPLAY TRANSACTIONS
// ==========================================

function displayTransactions() {

    const filteredTransactions = getFilteredTransactions();

    transactionList.innerHTML = "";

    if (filteredTransactions.length === 0) {

        const empty = document.createElement("p");

        empty.className = "empty-state";

        empty.textContent = transactions.length === 0

            ? "No transactions yet. Add your first transaction!"

            : "No matching transactions found.";

        transactionList.appendChild(empty);

        return;

    }

    filteredTransactions.forEach(item => {

        const container = document.createElement("div");

        container.className = `transaction ${item.type}`;

        const info = document.createElement("div");

        info.className = "transaction-info";

        const heading = document.createElement("h4");

        heading.textContent = item.description;

        const details = document.createElement("p");

        details.textContent =
            `${item.category} | ${item.date}`;

        info.append(heading, details);

        const right = document.createElement("div");

        right.className = "transaction-right";

        const price = document.createElement("p");

        price.className = item.type === "income"

            ? "transaction-amount positive"

            : "transaction-amount negative";

        price.textContent =
            `${item.type === "income" ? "+" : "-"}${formatCurrency(item.amount)}`;

        const actions = document.createElement("div");

        actions.className = "transaction-actions";

        const editBtn = document.createElement("button");

        editBtn.className = "edit-btn";

        editBtn.textContent = "Edit";

        editBtn.addEventListener("click", () => {

            editTransaction(item.id);

        });

        const deleteBtn = document.createElement("button");

        deleteBtn.className = "delete-btn";

        deleteBtn.textContent = "Delete";

        deleteBtn.addEventListener("click", () => {

            deleteTransaction(item.id);

        });

        actions.append(editBtn, deleteBtn);

        right.append(price, actions);

        container.append(info, right);

        transactionList.appendChild(container);

    });

}


// ==========================================
// 13. DASHBOARD CALCULATIONS
// ==========================================

function updateDashboard() {

    const totalIncome = transactions

        .filter(item => item.type === "income")

        .reduce((sum, item) => sum + item.amount, 0);

    const totalExpense = transactions

        .filter(item => item.type === "expense")

        .reduce((sum, item) => sum + item.amount, 0);

    const balance = totalIncome - totalExpense;

    incomeDisplay.textContent = formatCurrency(totalIncome);

    expenseDisplay.textContent = formatCurrency(totalExpense);

    balanceDisplay.textContent = formatCurrency(balance);

    document.getElementById("transaction-count").textContent =
        transactions.length;

    document.getElementById("quick-count").textContent =
        transactions.length;

    const expenses = transactions.filter(
        item => item.type === "expense"
    );

    const incomes = transactions.filter(
        item => item.type === "income"
    );

    const largestExpense = expenses.length

        ? Math.max(...expenses.map(item => item.amount))

        : 0;

    const largestIncome = incomes.length

        ? Math.max(...incomes.map(item => item.amount))

        : 0;

    document.getElementById("largest-expense").textContent =
        formatCurrency(largestExpense);

    document.getElementById("largest-income").textContent =
        formatCurrency(largestIncome);

    displayTransactions();

    drawCharts();

}


// ==========================================
// 14. CATEGORY-WISE EXPENSE CHART
// ==========================================

function drawCharts() {

    if (typeof Chart === "undefined") {

        console.error("Chart.js is not loaded.");

        return;

    }

    const categoryTotals = {};

    transactions

        .filter(item => item.type === "expense")

        .forEach(item => {

            categoryTotals[item.category] =

                (categoryTotals[item.category] || 0) + item.amount;

        });

    const labels = Object.keys(categoryTotals);

    const values = Object.values(categoryTotals);

    const textColor = getComputedStyle(document.body)
        .getPropertyValue("--text").trim();

    const categoryCtx = document
        .getElementById("category-chart")
        .getContext("2d");

    if (categoryChart) {

        categoryChart.destroy();

    }

    categoryChart = new Chart(categoryCtx, {

        type: "doughnut",

        data: {

            labels: labels,

            datasets: [{

                data: values,

                backgroundColor: [

                    "#7057d9",

                    "#159b69",

                    "#df5265",

                    "#e5a13c",

                    "#3285b8",

                    "#a65bc7",

                    "#47a8a0",

                    "#8c8c9d"

                ],

                borderWidth: 2

            }]

        },

        options: {

            responsive: true,

            maintainAspectRatio: false,

            plugins: {

                legend: {

                    position: "bottom",

                    labels: {

                        color: textColor

                    }

                }

            }

        }

    });


    // ======================================
    // 15. FINANCIAL OVERVIEW CHART
    // ======================================

    const totalIncome = transactions

        .filter(item => item.type === "income")

        .reduce((sum, item) => sum + item.amount, 0);

    const totalExpense = transactions

        .filter(item => item.type === "expense")

        .reduce((sum, item) => sum + item.amount, 0);

    const overviewCtx = document

        .getElementById("overview-chart")

        .getContext("2d");

    if (overviewChart) {

        overviewChart.destroy();

    }

    overviewChart = new Chart(overviewCtx, {

        type: "bar",

        data: {

            labels: ["Income", "Expenses", "Balance"],

            datasets: [{

                label: "Amount",

                data: [
                    totalIncome,
                    totalExpense,
                    totalIncome - totalExpense
                ],

                backgroundColor: [

                    "#159b69",

                    "#df5265",

                    "#7057d9"

                ],

                borderRadius: 8

            }]

        },

        options: {

            responsive: true,

            maintainAspectRatio: false,

            plugins: {

                legend: {

                    display: false

                }

            },

            scales: {

                x: {

                    ticks: {

                        color: textColor

                    },

                    grid: {

                        display: false

                    }

                },

                y: {

                    beginAtZero: true,

                    ticks: {

                        color: textColor

                    },

                    grid: {

                        color: textColor + "20"

                    }

                }

            }

        }

    });

}


// ==========================================
// 16. DARK AND LIGHT MODE
// ==========================================

function loadTheme() {

    const savedTheme = localStorage.getItem("smartFinanceTheme");

    if (savedTheme === "dark") {

        document.body.classList.add("dark");

        themeBtn.textContent = "☀️ Light Mode";

    }

}

themeBtn.addEventListener("click", function() {

    document.body.classList.toggle("dark");

    const isDark = document.body.classList.contains("dark");

    localStorage.setItem(
        "smartFinanceTheme",
        isDark ? "dark" : "light"
    );

    themeBtn.textContent = isDark

        ? "☀️ Light Mode"

        : "🌙 Dark Mode";

    drawCharts();

});


// ==========================================
// 17. EXPORT TRANSACTIONS TO CSV
// ==========================================

document.getElementById("export-btn")
    .addEventListener("click", function() {

        if (transactions.length === 0) {

            alert("No transactions available to export.");

            return;

        }

        const headers = [

            "Description",

            "Amount (INR)",

            "Type",

            "Category",

            "Date"

        ];

        const rows = transactions.map(item => [

            item.description,

            item.amount,

            item.type,

            item.category,

            item.date

        ]);

        function escapeCSV(value) {

            return `"${String(value).replace(/"/g, '""')}"`;

        }

        const csv = [

            headers,

            ...rows

        ].map(row =>

            row.map(escapeCSV).join(",")

        ).join("\r\n");

        const blob = new Blob(

            ["\uFEFF" + csv],

            { type: "text/csv;charset=utf-8;" }

        );

        const url = URL.createObjectURL(blob);

        const link = document.createElement("a");

        link.href = url;

        link.download = "income-expense-report.csv";

        document.body.appendChild(link);

        link.click();

        link.remove();

        URL.revokeObjectURL(url);

    });


// ==========================================
// 18. CURRENCY CONVERSION API
// ==========================================

currencySelect.addEventListener("change", async function() {

    const currency = currencySelect.value;

    if (currency === "INR") {

        selectedCurrency = "INR";

        exchangeRate = 1;

        currencyMessage.textContent = "";

        updateDashboard();

        return;

    }

    currencyMessage.textContent =
        "Fetching latest exchange rate...";

    try {

        const response = await fetch(

            `https://api.frankfurter.dev/v1/latest?base=INR&symbols=${currency}`

        );

        if (!response.ok) {

            throw new Error("Exchange rate unavailable.");

        }

        const data = await response.json();

        const rate = data.rates[currency];

        if (!Number.isFinite(rate)) {

            throw new Error("Invalid exchange rate.");

        }

        selectedCurrency = currency;

        exchangeRate = rate;

        currencyMessage.textContent =
            `Currency updated to ${currency}. Rates are indicative.`;

        updateDashboard();

    } catch (error) {

        selectedCurrency = "INR";

        exchangeRate = 1;

        currencySelect.value = "INR";

        currencyMessage.textContent =
            "Currency conversion unavailable. Showing INR.";

        updateDashboard();

    }

});


// ==========================================
// 19. START APPLICATION
// ==========================================

initializeApp();
