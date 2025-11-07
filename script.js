// Application State
const state = {
    currentUser: null,
    transactions: [],
    users: [],
    editHistory: []
};

// DOM Elements
const loginPage = document.getElementById('loginPage');
const app = document.getElementById('app');
const loginForm = document.getElementById('loginForm');
const registerForm = document.getElementById('registerForm');
const loginTab = document.getElementById('loginTab');
const registerTab = document.getElementById('registerTab');
const switchToRegister = document.getElementById('switchToRegister');
const switchToLogin = document.getElementById('switchToLogin');
const logoutBtn = document.getElementById('logoutBtn');
const navLinks = document.querySelectorAll('.nav-links li');
const tabContents = document.querySelectorAll('.tab-content');
const transactionForm = document.getElementById('transactionForm');
const accountForm = document.getElementById('accountForm');
const generateReportBtn = document.getElementById('generateReport');
const exportPDFBtn = document.getElementById('exportPDF');
const printReportBtn = document.getElementById('printReport');
const addTransactionBtn = document.getElementById('addTransactionBtn');

// Initialize the application
document.addEventListener('DOMContentLoaded', function() {
    initializeApp();
    setupEventListeners();
    loadSampleData();
});

// Initialize the application
function initializeApp() {
    // Load users list
    state.users = JSON.parse(localStorage.getItem('users') || '[]');

    // Check if user is logged in (in a real app, this would check localStorage or a server)
    const savedUser = localStorage.getItem('currentUser');
    if (savedUser) {
        state.currentUser = JSON.parse(savedUser);
        // refresh state.users in case it was updated externally
        state.users = JSON.parse(localStorage.getItem('users') || '[]');
        showApp();
    } else {
        showLogin();
    }
}

// Set up event listeners
function setupEventListeners() {
    // Login/Register tabs
    if (loginTab) loginTab.addEventListener('click', () => switchAuthTab('login'));
    if (registerTab) registerTab.addEventListener('click', () => switchAuthTab('register'));
    if (switchToRegister) switchToRegister.addEventListener('click', (e) => {
        e.preventDefault();
        switchAuthTab('register');
    });
    if (switchToLogin) switchToLogin.addEventListener('click', (e) => {
        e.preventDefault();
        switchAuthTab('login');
    });

    // Forms
    if (loginForm) loginForm.addEventListener('submit', handleLogin);
    if (registerForm) registerForm.addEventListener('submit', handleRegister);
    if (transactionForm) transactionForm.addEventListener('submit', handleAddTransaction);
    if (accountForm) accountForm.addEventListener('submit', handleAccountUpdate);

    // Navigation
    navLinks.forEach(link => {
        link.addEventListener('click', () => switchTab(link.dataset.tab));
    });

    // Buttons
    if (logoutBtn) logoutBtn.addEventListener('click', handleLogout);
    if (generateReportBtn) generateReportBtn.addEventListener('click', generateReport);
    if (exportPDFBtn) exportPDFBtn.addEventListener('click', exportToPDF);
    if (printReportBtn) printReportBtn.addEventListener('click', printReport);
    if (addTransactionBtn) addTransactionBtn.addEventListener('click', () => switchTab('transactions'));

    // Date filters
    const applyFilterBtn = document.getElementById('applyFilter');
    if (applyFilterBtn) applyFilterBtn.addEventListener('click', applyDateFilter);
    const quickDate = document.getElementById('quickDate');
    if (quickDate) quickDate.addEventListener('change', updateQuickStats);
}

// Switch between login and register tabs
function switchAuthTab(tab) {
    if (tab === 'login') {
        loginTab.classList.add('active');
        registerTab.classList.remove('active');
        loginForm.style.display = 'block';
        registerForm.style.display = 'none';
    } else {
        loginTab.classList.remove('active');
        registerTab.classList.add('active');
        loginForm.style.display = 'none';
        registerForm.style.display = 'block';
    }
}

// Handle login
function handleLogin(e) {
    e.preventDefault();
    const email = document.getElementById('loginEmail').value.trim();
    const password = document.getElementById('loginPassword').value;

    // Load users from storage
    state.users = JSON.parse(localStorage.getItem('users') || '[]');
    const user = state.users.find(u => u.email === email);

    if (user && user.password === password) { // client-side plain compare (demo only)
        state.currentUser = user;
        localStorage.setItem('currentUser', JSON.stringify(user));
        showApp();
    } else {
        alert('Invalid email or password. Please try again.');
    }
}

// Handle registration
function handleRegister(e) {
    e.preventDefault();
    const name = document.getElementById('registerName').value.trim();
    const email = document.getElementById('registerEmail').value.trim();
    const password = document.getElementById('registerPassword').value;
    const confirmPassword = document.getElementById('registerConfirmPassword').value;

    if (password !== confirmPassword) {
        alert('Passwords do not match. Please try again.');
        return;
    }

    // Load users
    state.users = JSON.parse(localStorage.getItem('users') || '[]');

    // Check if user already exists
    if (state.users.find(u => u.email === email)) {
        alert('A user with this email already exists.');
        return;
    }

    // Create new user
    const newUser = {
        id: Date.now().toString(),
        name,
        email,
        password // In a real app, this would be hashed
    };

    state.users.push(newUser);
    localStorage.setItem('users', JSON.stringify(state.users));

    state.currentUser = newUser;
    localStorage.setItem('currentUser', JSON.stringify(newUser));

    // Initialize user's data container
    const initialUserData = {
        transactions: [],
        editHistory: []
    };
    localStorage.setItem(`userData_${newUser.id}`, JSON.stringify(initialUserData));

    showApp();
}

// Handle logout
function handleLogout() {
    state.currentUser = null;
    state.transactions = [];
    state.editHistory = [];
    localStorage.removeItem('currentUser');
    showLogin();
}

// Show login page
function showLogin() {
    if (loginPage) loginPage.style.display = 'flex';
    if (app) app.style.display = 'none';
}

// Show main application
function showApp() {
    if (loginPage) loginPage.style.display = 'none';
    if (app) app.style.display = 'block';

    // Update UI with user data
    document.getElementById('userName').textContent = state.currentUser.name;
    document.getElementById('accountName').value = state.currentUser.name;
    document.getElementById('accountEmail').value = state.currentUser.email;

    // Load user data
    loadUserData();
    updateDashboard();
    updateTransactionsTable();
    updateEditHistory();
    // Default to dashboard tab if none active
    switchTab('dashboard');
}

// Switch between tabs
function switchTab(tabName) {
    // Update navigation
    navLinks.forEach(link => {
        if (link.dataset.tab === tabName) {
            link.classList.add('active');
        } else {
            link.classList.remove('active');
        }
    });

    // Show selected tab content
    tabContents.forEach(tab => {
        if (tab.id === tabName) {
            tab.style.display = 'block';
        } else {
            tab.style.display = 'none';
        }
    });
}

// Define separate category sets
const incomeCategories = [
    { value: 'allowance', label: 'Allowance' },
    { value: 'salary', label: 'Salary' },
    { value: 'gift', label: 'Gift' },
    { value: 'other-income', label: 'Other Income' }
];

const expenseCategories = [
    { value: 'food', label: 'Food' },
    { value: 'transportation', label: 'Transportation' },
    { value: 'entertainment', label: 'Entertainment' },
    { value: 'shopping', label: 'Shopping' },
    { value: 'bills', label: 'School Bills' },
    { value: 'other-expense', label: 'Other Expense' }
];

// Update category dropdown based on transaction type
function updateCategoryOptions() {
    const selectedType = document.querySelector('input[name="type"]:checked').value;
    const categorySelect = document.getElementById('category');
    categorySelect.innerHTML = '<option value="">Select a category</option>';

    const categories = selectedType === 'income' ? incomeCategories : expenseCategories;

    categories.forEach(cat => {
        const option = document.createElement('option');
        option.value = cat.value;
        option.textContent = cat.label;
        categorySelect.appendChild(option);
    });
}

// Listen for type changes
document.querySelectorAll('input[name="type"]').forEach(radio => {
    radio.addEventListener('change', updateCategoryOptions);
});

// Initialize default categories on load
document.addEventListener('DOMContentLoaded', updateCategoryOptions);


// Handle adding a new transaction
function handleAddTransaction(e) {
    e.preventDefault();

    if (!state.currentUser) {
        alert('You must be logged in to add a transaction.');
        return;
    }

    const type = document.querySelector('input[name="type"]:checked').value;
    const amount = parseFloat(document.getElementById('amount').value);
    const category = document.getElementById('category').value;
    const description = document.getElementById('description').value.trim();

    if (isNaN(amount) || amount <= 0) {
        alert('Please enter a valid amount.');
        return;
    }

    const now = new Date();
    const transaction = {
        id: Date.now().toString(),
        type,
        amount,
        category,
        description,
        date: now.toLocaleDateString('en-US', { timeZone: 'Asia/Manila' }),
        time: now.toLocaleTimeString('en-US', {
            timeZone: 'Asia/Manila',
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
            hour12: true
        }),
        timestamp: now.toISOString(),
        userId: state.currentUser.id
    };

    // Add to state (per current user)
    state.transactions.push(transaction);

    // Save to localStorage
    saveUserData();

    // Update UI
    updateDashboard();
    updateTransactionsTable();

    // Reset form
    transactionForm.reset();

    // Add to edit history
    addEditHistory(`Added transaction: ${transaction.description || transaction.category} (${formatCurrency(transaction.amount)})`);

    // Show success message
    alert('Transaction added successfully!');
}

// Handle account update
function handleAccountUpdate(e) {
    e.preventDefault();

    const name = document.getElementById('accountName').value.trim();
    const currentPassword = document.getElementById('currentPassword').value;
    const newPassword = document.getElementById('newPassword').value;
    const confirmPassword = document.getElementById('confirmPassword').value;

    // Update name
    if (name !== state.currentUser.name) {
        const oldName = state.currentUser.name;
        state.currentUser.name = name;
        document.getElementById('userName').textContent = name;

        // Add to edit history
        addEditHistory(`Updated profile name: "${oldName}" → "${name}"`);
    }

    // Update password if provided
    if (newPassword) {
        if (newPassword !== confirmPassword) {
            alert('New passwords do not match.');
            return;
        }

        // In a real app, we would verify current password and hash the new one
        // Here we optionally verify the current password for demo integrity
        if (state.currentUser.password && currentPassword !== state.currentUser.password) {
            alert('Current password is incorrect.');
            return;
        }

        state.currentUser.password = newPassword;
        addEditHistory('Changed password');

        // Clear password fields
        document.getElementById('currentPassword').value = '';
        document.getElementById('newPassword').value = '';
        document.getElementById('confirmPassword').value = '';
    }

    // Save changes to currentUser and to users list
    localStorage.setItem('currentUser', JSON.stringify(state.currentUser));
    state.users = JSON.parse(localStorage.getItem('users') || '[]');
    const userIndex = state.users.findIndex(u => u.id === state.currentUser.id);
    if (userIndex !== -1) {
        state.users[userIndex] = state.currentUser;
        localStorage.setItem('users', JSON.stringify(state.users));
    }

    // Update edit history table
    updateEditHistory();

    alert('Account updated successfully!');
}

// Generate report
function generateReport() {
    if (!state.currentUser) {
        alert('Please login to generate reports.');
        return;
    }

    const reportDateVal = document.getElementById('reportDate').value;
    const reportType = document.getElementById('reportType').value;

    if (!reportDateVal) {
        alert('Please select a date for the report.');
        return;
    }

    const date = new Date(reportDateVal);
    const dateString = date.toLocaleDateString('en-US');

    // Filter transactions for the selected date and current user
    const filteredTransactions = state.transactions.filter(t => {
        const transactionDate = new Date(t.timestamp).toDateString();
        return transactionDate === date.toDateString();
    });

    // Generate report based on type
    let reportTitle = '';
    let reportContent = '';

    switch (reportType) {
        case 'daily-inflows':
            reportTitle = `Daily Cash Inflows Report - ${dateString}`;
            reportContent = generateInflowsReport(filteredTransactions);
            break;
        case 'daily-outflows':
            reportTitle = `Daily Cash Outflows Report - ${dateString}`;
            reportContent = generateOutflowsReport(filteredTransactions);
            break;
        case 'daily-savings':
            reportTitle = `Daily Savings Summary - ${dateString}`;
            reportContent = generateSavingsReport(filteredTransactions, dateString);
            break;
        default:
            alert('Unknown report type.');
            return;
    }

    // Display report
    const titleEl = document.getElementById('reportTitle');
    const contentEl = document.getElementById('reportContent');
    const resultEl = document.getElementById('reportResult');

    if (titleEl) titleEl.textContent = reportTitle;
    if (contentEl) contentEl.innerHTML = reportContent;
    if (resultEl) resultEl.style.display = 'block';
}

// Generate inflows report
function generateInflowsReport(transactions) {
    const inflows = transactions.filter(t => t.type === 'income');
    let total = 0;

    let html = `
        <table class="report-table">
            <thead>
                <tr>
                    <th>Time</th>
                    <th>Description</th>
                    <th>Category</th>
                    <th>Amount</th>
                </tr>
            </thead>
            <tbody>
    `;

    if (inflows.length === 0) {
        html += `<tr><td colspan="4">No inflows recorded for this date.</td></tr>`;
    } else {
        inflows.forEach(transaction => {
            total += transaction.amount;
            html += `
                <tr>
                    <td>${transaction.time}</td>
                    <td>${transaction.description || '-'}</td>
                    <td>${formatCategory(transaction.category)}</td>
                    <td>${formatCurrency(transaction.amount)}</td>
                </tr>
            `;
        });
    }

    html += `
            </tbody>
            <tfoot>
                <tr>
                    <td colspan="3" style="text-align: right; font-weight: bold;">Total Inflows:</td>
                    <td style="font-weight: bold;">${formatCurrency(total)}</td>
                </tr>
            </tfoot>
        </table>
    `;

    return html;
}

// Generate outflows report
function generateOutflowsReport(transactions) {
    const outflows = transactions.filter(t => t.type === 'expense');
    let total = 0;

    let html = `
        <table class="report-table">
            <thead>
                <tr>
                    <th>Time</th>
                    <th>Description</th>
                    <th>Category</th>
                    <th>Amount</th>
                </tr>
            </thead>
            <tbody>
    `;

    if (outflows.length === 0) {
        html += `<tr><td colspan="4">No outflows recorded for this date.</td></tr>`;
    } else {
        outflows.forEach(transaction => {
            total += transaction.amount;
            html += `
                <tr>
                    <td>${transaction.time}</td>
                    <td>${transaction.description || '-'}</td>
                    <td>${formatCategory(transaction.category)}</td>
                    <td>${formatCurrency(transaction.amount)}</td>
                </tr>
            `;
        });
    }

    html += `
            </tbody>
            <tfoot>
                <tr>
                    <td colspan="3" style="text-align: right; font-weight: bold;">Total Outflows:</td>
                    <td style="font-weight: bold;">${formatCurrency(total)}</td>
                </tr>
            </tfoot>
        </table>
    `;

    return html;
}

// Generate savings report
function generateSavingsReport(transactions, dateString) {
    const inflows = transactions.filter(t => t.type === 'income');
    const outflows = transactions.filter(t => t.type === 'expense');

    const totalInflows = inflows.reduce((sum, t) => sum + t.amount, 0);
    const totalOutflows = outflows.reduce((sum, t) => sum + t.amount, 0);
    const savings = totalInflows - totalOutflows;

    return `
        <div class="savings-summary">
            <div class="summary-item">
                <span>Total Inflows:</span>
                <span>${formatCurrency(totalInflows)}</span>
            </div>
            <div class="summary-item">
                <span>Total Outflows:</span>
                <span>${formatCurrency(totalOutflows)}</span>
            </div>
            <div class="summary-item" style="font-weight: bold; border-top: 1px solid #ddd; padding-top: 10px;">
                <span>Daily Savings:</span>
                <span style="color: ${savings >= 0 ? 'var(--success)' : 'var(--danger)'}">${formatCurrency(savings)}</span>
            </div>
        </div>
        
        <div style="margin-top: 20px;">
            <h3>Transaction Details</h3>
            <table class="report-table">
                <thead>
                    <tr>
                        <th>Time</th>
                        <th>Description</th>
                        <th>Category</th>
                        <th>Type</th>
                        <th>Amount</th>
                    </tr>
                </thead>
                <tbody>
                    ${transactions.length === 0 ? `<tr><td colspan="5">No transactions for ${dateString}.</td></tr>` : transactions.map(t => `
                        <tr>
                            <td>${t.time}</td>
                            <td>${t.description || '-'}</td>
                            <td>${formatCategory(t.category)}</td>
                            <td><span class="badge ${t.type === 'income' ? 'badge-income' : 'badge-expense'}">${t.type === 'income' ? 'Income' : 'Expense'}</span></td>
                            <td>${formatCurrency(t.amount)}</td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        </div>
    `;
}

// Export to PDF (simple implementation using popup -> print)
function exportToPDF() {
    const reportEl = document.getElementById('reportResult');
    if (!reportEl || reportEl.style.display === 'none') {
        alert('Please generate a report first to export.');
        return;
    }

    // Open a new window and print the report HTML (quick export without jsPDF)
    const printWindow = window.open('', '_blank', 'width=800,height=600');
    if (!printWindow) {
        alert('Unable to open print window. Please check your popup settings.');
        return;
    }

    // Minimal styling for print
    const html = `
        <html>
            <head>
                <title>Exported Report</title>
                <style>
                    body { font-family: Arial, sans-serif; padding: 20px; color: #222; }
                    .report-table { border-collapse: collapse; width: 100%; margin-top: 10px; }
                    .report-table th, .report-table td { border: 1px solid #ddd; padding: 8px; }
                    .report-table th { background: #f4f4f4; text-align: left; }
                    .savings-summary { max-width: 500px; }
                    .summary-item { display:flex; justify-content:space-between; padding:6px 0; }
                </style>
            </head>
            <body>
                ${document.getElementById('reportTitle').outerHTML}
                ${document.getElementById('reportContent').outerHTML}
            </body>
        </html>
    `;

    printWindow.document.open();
    printWindow.document.write(html);
    printWindow.document.close();
    // Give the browser a moment to render
    setTimeout(() => {
        printWindow.focus();
        printWindow.print();
        // Optionally close: printWindow.close();
    }, 500);

    // If you prefer to use jsPDF, include jsPDF in your page and replace this logic
    // with html -> canvas -> pdf or use jsPDF's html() method.
}

// Print report
function printReport() {
    window.print();
}

// Apply date filter
function applyDateFilter() {
    const dateFilter = document.getElementById('dateFilter').value;
    if (!dateFilter) {
        alert('Please select a date to filter.');
        return;
    }

    // Filter transactions for current user and date
    const filtered = state.transactions.filter(t => {
        const transactionDate = new Date(t.timestamp).toISOString().slice(0,10); // yyyy-mm-dd
        return transactionDate === new Date(dateFilter).toISOString().slice(0,10);
    });

    // Show only in transactions table (or replace the table body with filtered)
    const tbody = document.querySelector('#allTransactions tbody');
    if (!tbody) return;
    tbody.innerHTML = '';
    filtered.forEach(transaction => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td class="text-center">${transaction.date}</td>
    <td class="text-center">${transaction.time}</td>
    <td class="text-start">${transaction.description || '-'}</td>
    <td class="text-center">${formatCategory(transaction.category)}</td>
    <td class="text-end fw-bold">${formatCurrency(transaction.amount)}</td>
    <td class="text-center">
        <span class="badge ${transaction.type === 'income' ? 'badge-income' : 'badge-expense'}">
            ${transaction.type === 'income' ? 'Income' : 'Expense'}
        </span>
    </td>
    <td class="text-center actions">
        <button class="btn btn-sm btn-outline-primary me-1" onclick="editTransaction('${transaction.id}')" title="Edit">
            <i class="fas fa-edit"></i>
        </button>
        <button class="btn btn-sm btn-danger" onclick="deleteTransaction('${transaction.id}')" title="Delete">
            <i class="fas fa-trash-alt"></i>
        </button>
    </td>
`;
        tbody.appendChild(row);
    });

    alert(`Filtered transactions for: ${new Date(dateFilter).toLocaleDateString('en-US')}`);
}

// Update quick stats
function updateQuickStats() {
    const quickDateVal = document.getElementById('quickDate').value;
    if (!quickDateVal) {
        document.getElementById('quickIncome').textContent = formatCurrency(0);
        document.getElementById('quickExpense').textContent = formatCurrency(0);
        document.getElementById('quickSavings').textContent = formatCurrency(0);
        return;
    }

    const statsDate = new Date(quickDateVal).toDateString();
    const filtered = state.transactions.filter(t => new Date(t.timestamp).toDateString() === statsDate);

    const income = filtered.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0);
    const expense = filtered.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
    const savings = income - expense;

    document.getElementById('quickIncome').textContent = formatCurrency(income);
    document.getElementById('quickExpense').textContent = formatCurrency(expense);
    document.getElementById('quickSavings').textContent = formatCurrency(savings);
}

// Update dashboard
function updateDashboard() {
    const today = new Date().toDateString();
    const todayTransactions = state.transactions.filter(t => {
        const transactionDate = new Date(t.timestamp).toDateString();
        return transactionDate === today;
    });

    const todayIncome = todayTransactions
        .filter(t => t.type === 'income')
        .reduce((sum, t) => sum + t.amount, 0);

    const todayExpense = todayTransactions
        .filter(t => t.type === 'expense')
        .reduce((sum, t) => sum + t.amount, 0);

    const todaySavings = todayIncome - todayExpense;

    if (document.getElementById('todayIncome')) document.getElementById('todayIncome').textContent = formatCurrency(todayIncome);
    if (document.getElementById('todayExpense')) document.getElementById('todayExpense').textContent = formatCurrency(todayExpense);
    if (document.getElementById('todaySavings')) document.getElementById('todaySavings').textContent = formatCurrency(todaySavings);

    updateSavingsChart();
    updateRecentTransactions(todayTransactions);
}

// Update savings chart
function updateSavingsChart() {
    const ctxEl = document.getElementById('savingsChart');
    if (!ctxEl) return;

    // Calculate daily savings for the last 7 days
    const dailySavings = {};
    for (let i = 6; i >= 0; i--) {
        const date = new Date();
        date.setDate(date.getDate() - i);
        const dateString = date.toDateString();
        dailySavings[dateString] = { income: 0, expense: 0 };
    }

    state.transactions.forEach(transaction => {
        const transactionDate = new Date(transaction.timestamp).toDateString();
        if (dailySavings[transactionDate]) {
            if (transaction.type === 'income') {
                dailySavings[transactionDate].income += transaction.amount;
            } else if (transaction.type === 'expense') {
                dailySavings[transactionDate].expense += transaction.amount;
            }
        }
    });

    const labels = [];
    const dataPoints = [];
    for (let i = 6; i >= 0; i--) {
        const date = new Date();
        date.setDate(date.getDate() - i);
        const dateString = date.toDateString();
        labels.push(date.toLocaleDateString('en-US', { weekday: 'short' }));
        dataPoints.push(dailySavings[dateString].income - dailySavings[dateString].expense);
    }

    const ctx = ctxEl.getContext('2d');

    const data = {
        labels: labels,
        datasets: [{
            label: 'Daily Savings',
            data: dataPoints,
            backgroundColor: 'rgba(67, 97, 238, 0.2)',
            borderColor: 'rgba(67, 97, 238, 1)',
            borderWidth: 2,
            tension: 0.4,
            fill: true
        }]
    };

    const config = {
        type: 'line',
        data: data,
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                y: {
                    beginAtZero: true
                }
            }
        }
    };

    // Destroy existing chart if it exists
    if (window.savingsChartInstance) {
        try { window.savingsChartInstance.destroy(); } catch (err) {}
    }

    // Create new chart
    window.savingsChartInstance = new Chart(ctx, config);
}

// Update transactions table
function updateTransactionsTable() {
    const tbody = document.querySelector('#allTransactions tbody');
    if (!tbody) return;
    tbody.innerHTML = '';

    // Show only current user's transactions (state.transactions is per-user)
    state.transactions.forEach(transaction => {
        const row = document.createElement('tr');
        row.innerHTML = `
    <td>${transaction.date}</td>
    <td>${transaction.time}</td>
    <td>${transaction.description}</td>
    <td>${formatCategory(transaction.category)}</td>
    <td>${formatCurrency(transaction.amount)}</td>
    <td><span class="badge ${transaction.type === 'income' ? 'badge-income' : 'badge-expense'}">${transaction.type === 'income' ? 'Income' : 'Expense'}</span></td>
    <td class="actions text-center">
        <div class="action-buttons">
            <button class="btn btn-outline" onclick="editTransaction('${transaction.id}')">
                <i class="fas fa-edit"></i>
            </button>
            <button class="btn btn-danger" onclick="deleteTransaction('${transaction.id}')">
                <i class="fas fa-trash"></i>
            </button>
        </div>
    </td>
`;
        tbody.appendChild(row);
    });
}

// Update recent transactions and category totals
function updateRecentTransactions(transactions) {
    const tbody = document.querySelector('#recentTransactions tbody');
    if (!tbody) return;
    tbody.innerHTML = '';

    // --- 1️⃣ Define your category totals ---
    const incomeTotals = {
        Allowance: 0,
        Salary: 0,
        Gift: 0,
    };
    incomeTotals['Other Income'] = 0; // Initialize 'Other Income'

    const expenseTotals = {
        Food: 0,
        Transportation: 0,
        Entertainment: 0,
        Shopping: 0,
        Bills: 0
    };
    expenseTotals['Other Expense'] = 0; // Initialize 'Other Expense'

    // --- 2️⃣ Get 5 most recent transactions for display ---
    const recentTransactions = transactions
        .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
        .slice(0, 5);

    recentTransactions.forEach(transaction => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${transaction.date}</td>
            <td>${transaction.description || '-'}</td>
            <td>${formatCategory(transaction.category)}</td>
            <td>${formatCurrency(transaction.amount)}</td>
            <td><span class="badge ${transaction.type === 'income' ? 'badge-income' : 'badge-expense'}">${transaction.type === 'income' ? 'Income' : 'Expense'}</span></td>
        `;
        tbody.appendChild(row);
    });

    // --- 3️⃣ Loop through all transactions to compute totals per category ---
    transactions.forEach(transaction => {
        const category = formatCategory(transaction.category); // Use formatted category
        const amount = parseFloat(transaction.amount) || 0;

        if (transaction.type === 'income') {
            if (incomeTotals.hasOwnProperty(category)) {
                incomeTotals[category] += amount;
            } else {
                incomeTotals['Other Income'] += amount; // Fallback to 'Other Income'
            }
        } else if (transaction.type === 'expense') {
            if (expenseTotals.hasOwnProperty(category)) {
                expenseTotals[category] += amount;
            } else {
                expenseTotals['Other Expense'] += amount; // Fallback to 'Other Expense'
            }
        }
    });

    // --- 4️⃣ Update Category Section in the DOM ---
    updateCategoryList('income-list', incomeTotals);
    updateCategoryList('expense-list', expenseTotals);
}

// Helper: format category
function formatCategory(category) {
    return category ? category.charAt(0).toUpperCase() + category.slice(1) : '-';
}

// Helper: format currency
function formatCurrency(amount) {
    const number = parseFloat(amount) || 0;
    return `₱${number.toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2, currency: 'PHP' })}`;
}

// Helper: update the UL inside your category cards
function updateCategoryList(containerId, data) {
    const container = document.getElementById(containerId);
    if (!container) return;
    container.innerHTML = '';
    for (const [key, value] of Object.entries(data)) {
        const li = document.createElement('li');
        li.innerHTML = `${key} <span>${formatCurrency(value)}</span>`;
        container.appendChild(li);
    }
}


// Update edit history
function updateEditHistory() {
    const tbody = document.querySelector('#editHistory tbody');
    if (!tbody) return;
    tbody.innerHTML = '';

    state.editHistory.forEach(entry => {
        // Check if the entry is older than 1 hour
        const entryTimestamp = new Date(entry.timestamp);
        const oneHourAgo = new Date(Date.now() - 3600 * 1000); // 3600 seconds * 1000 ms/second

        if (entryTimestamp < oneHourAgo) {
            return; // Skip this entry if it's older than 1 hour
        }

        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${entry.date}</td>
            <td>${entry.time}</td>
            <td>${entry.action}</td>
            <td>${entry.editedBy}</td>
        `;
        tbody.appendChild(row);
    });
}

// Add edit history entry
function addEditHistory(action) {
    if (!state.currentUser) return;

    const now = new Date();
    const entry = { 
        date: now.toLocaleDateString('en-US', { timeZone: 'Asia/Manila' }),
        time: now.toLocaleTimeString('en-US', { hour12: true }),
        action, 
        timestamp: now.toISOString(), // Add timestamp for comparison
        editedBy: state.currentUser.email
    };

    state.editHistory.push(entry);
    saveUserData();
    updateEditHistory();
}

// Format category for display
function formatCategory(category) {
    const categoryMap = {
        'allowance': 'Allowance',
        'salary': 'Salary',
        'gift': 'Gift',
        'other-income': 'Other Income',
        'food': 'Food',
        'transportation': 'Transportation',
        'entertainment': 'Entertainment',
        'shopping': 'Shopping',
        'bills': 'Bills',
        'other-expense': 'Other Expense'
    };

    return categoryMap[category] || category || '-';
}

// Load user data from localStorage
function loadUserData() {
    if (!state.currentUser) return;

    const userData = localStorage.getItem(`userData_${state.currentUser.id}`);
    if (userData) {
        const data = JSON.parse(userData);
        state.transactions = data.transactions || [];
        state.editHistory = data.editHistory || [];
    } else {
        state.transactions = [];
        state.editHistory = [];
    }
}

// Save user data to localStorage
function saveUserData() {
    if (!state.currentUser) return;

    const userData = {
        transactions: state.transactions,
        editHistory: state.editHistory
    };

    localStorage.setItem(`userData_${state.currentUser.id}`, JSON.stringify(userData));
}

// Load sample data for demonstration
function loadSampleData() {
    // If users don't exist, create a sample user
    if (!localStorage.getItem('users')) {
        const sampleUsers = [
            {
                id: '1',
                name: 'John Doe',
                email: 'john.doe@example.com',
                password: 'password123'
            }
        ];
        localStorage.setItem('users', JSON.stringify(sampleUsers));
        state.users = sampleUsers;
    } else {
        state.users = JSON.parse(localStorage.getItem('users') || '[]');
    }

    // Create sample transactions for sample user if not present
    if (!localStorage.getItem('userData_1')) {
        const now = new Date();
        const sampleTransactions = [
            {
                id: '1',
                type: 'income',
                amount: 100,
                category: 'allowance',
                description: 'Weekly allowance',
                date: now.toLocaleDateString('en-US', { timeZone: 'Asia/Manila' }),
                time: now.toLocaleTimeString('en-US', { timeZone: 'Asia/Manila', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true }),
                timestamp: now.toISOString(),
                userId: '1'
            },
            {
                id: '2',
                type: 'income',
                amount: 50,
                category: 'gift',
                description: 'Birthday gift',
                date: new Date(now.getTime() + 60000).toLocaleDateString('en-US', { timeZone: 'Asia/Manila' }),
                time: new Date(now.getTime() + 60000).toLocaleTimeString('en-US', { timeZone: 'Asia/Manila', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true }),
                timestamp: new Date(now.getTime() + 60000).toISOString(),
                userId: '1'
            },
            {
                id: '3',
                type: 'expense',
                amount: 25,
                category: 'food',
                description: 'Lunch with friends',
                date: new Date(now.getTime() + 120000).toLocaleDateString('en-US', { timeZone: 'Asia/Manila' }),
                time: new Date(now.getTime() + 120000).toLocaleTimeString('en-US', { timeZone: 'Asia/Manila', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true }),
                timestamp: new Date(now.getTime() + 120000).toISOString(),
                userId: '1'
            },
            {
                id: '4',
                type: 'expense',
                amount: 15,
                category: 'entertainment',
                description: 'Movie ticket',
                date: new Date(now.getTime() + 180000).toLocaleDateString('en-US', { timeZone: 'Asia/Manila' }),
                time: new Date(now.getTime() + 180000).toLocaleTimeString('en-US', { timeZone: 'Asia/Manila', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true }),
                timestamp: new Date(now.getTime() + 180000).toISOString(),
                userId: '1'
            }
        ];

        const sampleEditHistory = [
            {
                date: new Date(now.getTime() - 86400000).toLocaleDateString('en-US', { timeZone: 'Asia/Manila' }),
                time: new Date(now.getTime() - 86400000).toLocaleTimeString('en-US', { timeZone: 'Asia/Manila', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true }),
                action: 'Changed password',
                editedBy: 'john.doe@example.com'
            },
            {
                date: new Date(now.getTime() - 172800000).toLocaleDateString('en-US', { timeZone: 'Asia/Manila' }),
                time: new Date(now.getTime() - 172800000).toLocaleTimeString('en-US', { timeZone: 'Asia/Manila', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true }),
                action: 'Updated profile name',
                editedBy: 'john.doe@example.com'
            }
        ];

        const userData = {
            transactions: sampleTransactions,
            editHistory: sampleEditHistory
        };

        localStorage.setItem('userData_1', JSON.stringify(userData));
    }
}

// Global functions for transaction actions
window.editTransaction = function(id) {
    const transaction = state.transactions.find(t => t.id === id);
    if (transaction) {
        // In a real implementation, this would open an edit modal with form fields prefilled
        const newDescription = prompt('Edit description:', transaction.description || '');
        if (newDescription === null) return; // user cancelled

        const newAmountStr = prompt('Edit amount:', transaction.amount.toString());
        if (newAmountStr === null) return; // user cancelled
        const newAmount = parseFloat(newAmountStr);
        if (isNaN(newAmount) || newAmount <= 0) {
            alert('Invalid amount. Transaction not updated.');
            return;
        }

        transaction.description = newDescription;
        transaction.amount = newAmount;
        transaction.editedAt = new Date().toISOString();

        // Add to edit history
        addEditHistory(`Edited transaction: ${transaction.description || transaction.category} (${formatCurrency(transaction.amount)})`);

        // Save and refresh
        saveUserData();
        updateTransactionsTable();
        updateDashboard();
        alert('Transaction updated.');
    } else {
        alert('Transaction not found.');
    }
};

window.deleteTransaction = function(id) {
    if (!confirm('Are you sure you want to delete this transaction?')) return;

    const transaction = state.transactions.find(t => t.id === id);
    if (!transaction) {
        alert('Transaction not found.');
        return;
    }

    state.transactions = state.transactions.filter(t => t.id !== id);

    // Save to localStorage
    saveUserData();

    // Update UI
    updateDashboard();
    updateTransactionsTable();

    // Add to edit history
    addEditHistory(`Deleted transaction: ${transaction.description || transaction.category}`);

    alert('Transaction deleted successfully!');
};

// Helper: Format currency (you can change symbol to ₱ or other)
function formatCurrency(amount) {
    // Default to USD; replace '$' with '₱' if you want Philippine Peso display
    return `₱${Number(amount || 0).toFixed(2)}`;
}