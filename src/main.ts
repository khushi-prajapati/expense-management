import './style.css';
import { expenseStore } from './expenseStore';
import { authStore } from './authStore';
import type { ExpenseCategory, ExpenseFormData } from './types';
import { ExpenseCategories } from './types';
import { renderAuthUI } from './authUI';
import { renderAdminPanel } from './adminPanel';
import { renderApprovalQueue } from './approvalQueue';
import { getCurrencySymbol, countries } from './countries';

let editingExpenseId: string | null = null;
let currentFilter: ExpenseCategory | undefined = undefined;
let searchTerm = '';
let activeTab: 'expenses' | 'approvals' | 'users' = 'expenses';

// Initialize app based on auth state
function initApp() {
  authStore.subscribe((authState) => {
    const app = document.querySelector<HTMLDivElement>('#app')!;
    
    if (authState.isAuthenticated && authState.user && authState.company) {
      // Set current user in expense store
      expenseStore.setCurrentUser(authState.user.id);
      // Render expense manager
      renderExpenseManager(app, authState.user.name, authState.user.role, authState.company.currency);
    } else {
      // Clear user from expense store
      expenseStore.clearUser();
      // Render auth UI
      renderAuthUI(app, () => {
        // This callback is called on successful auth
        initApp();
      });
    }
  });
}

// Render the expense manager
function renderExpenseManager(app: HTMLDivElement, userName: string, userRole: string, currency: string) {
  const currencySymbol = getCurrencySymbol(currency);
  const isAdmin = authStore.isAdmin();
  const isManager = authStore.isManager();
  const user = authStore.getCurrentUser();
  const showApprovals = user?.isApprover || isAdmin || isManager;
  
  app.innerHTML = `
    <div class="container">
      <header>
        <div class="header-content">
          <div>
            <h1>💰 Expense Manager</h1>
            <p class="subtitle">Track your expenses with ease</p>
          </div>
          <div class="user-menu">
            <span class="user-name">👤 ${escapeHtml(userName)} <span class="user-role role-${userRole.toLowerCase()}">${userRole}</span></span>
            <button id="logout-btn" class="btn btn-secondary btn-sm">Logout</button>
          </div>
        </div>
      </header>

      ${isAdmin || showApprovals ? `
        <div class="tabs">
          <button class="tab-btn ${activeTab === 'expenses' ? 'active' : ''}" data-tab="expenses">
            💸 My Expenses
          </button>
          ${showApprovals ? `
            <button class="tab-btn ${activeTab === 'approvals' ? 'active' : ''}" data-tab="approvals">
              📋 Approvals
            </button>
          ` : ''}
          ${isAdmin ? `
            <button class="tab-btn ${activeTab === 'users' ? 'active' : ''}" data-tab="users">
              👥 Users
            </button>
          ` : ''}
        </div>
      ` : ''}

      <div id="tab-content">
        ${activeTab === 'expenses' ? `
          <div class="stats-grid">
            <div class="stat-card total">
              <div class="stat-label">Total Approved Expenses</div>
              <div class="stat-value" id="total-amount">${currencySymbol}0.00</div>
            </div>
            <div class="stat-card">
              <div class="stat-label">Total Count</div>
              <div class="stat-value" id="expense-count">0</div>
            </div>
          </div>

          <div class="main-content">
            <div class="form-section">
              <h2 id="form-title">Submit Expense Claim</h2>
              <form id="expense-form">
                <div class="form-group">
                  <label for="description">Description</label>
                  <input 
                    type="text" 
                    id="description" 
                    placeholder="e.g., Groceries" 
                    required
                    autocomplete="off"
                  />
                </div>

                <div class="form-row">
                  <div class="form-group">
                    <label for="amount">Amount</label>
                    <input 
                      type="number" 
                      id="amount" 
                      placeholder="0.00" 
                      step="0.01" 
                      min="0"
                      required
                    />
                  </div>

                  <div class="form-group">
                    <label for="currency">Currency</label>
                    <select id="currency" required>
                      ${countries.map(c => 
                        `<option value="${c.currency}" ${c.currency === currency ? 'selected' : ''}>
                          ${c.currency} (${c.symbol})
                        </option>`
                      ).join('')}
                    </select>
                  </div>
                </div>

                <div class="form-row">
                  <div class="form-group">
                    <label for="date">Date</label>
                    <input type="date" id="date" required />
                  </div>

                  <div class="form-group">
                    <label for="category">Category</label>
                    <select id="category" required>
                      ${Object.values(ExpenseCategories).map(cat => 
                        `<option value="${cat}">${cat}</option>`
                      ).join('')}
                    </select>
                  </div>
                </div>

                <div class="form-actions">
                  <button type="submit" class="btn btn-primary" id="submit-btn">
                    Submit Claim
                  </button>
                  <button type="button" class="btn btn-secondary" id="cancel-btn" style="display: none;">
                    Cancel
                  </button>
                </div>
              </form>
            </div>

            <div class="list-section">
              <div class="list-header">
                <h2>Expense Claims</h2>
                <div class="filters">
                  <input 
                    type="text" 
                    id="search" 
                    placeholder="Search claims..." 
                    class="search-input"
                  />
                  <select id="filter-category" class="filter-select">
                    <option value="">All Categories</option>
                    ${Object.values(ExpenseCategories).map(cat => 
                      `<option value="${cat}">${cat}</option>`
                    ).join('')}
                  </select>
                  <select id="filter-status" class="filter-select">
                    <option value="">All Status</option>
                    <option value="Submitted">Submitted</option>
                    <option value="Pending Approval">Pending Approval</option>
                    <option value="Approved">Approved</option>
                    <option value="Rejected">Rejected</option>
                  </select>
                </div>
              </div>
              <div id="expense-list" class="expense-list"></div>
            </div>
          </div>
        ` : ''}
        
        ${activeTab === 'approvals' ? '<div id="approval-queue-container"></div>' : ''}
        
        ${activeTab === 'users' ? '<div id="admin-panel-container"></div>' : ''}
      </div>
    </div>
  `;

  if (activeTab === 'approvals' && showApprovals) {
    const approvalContainer = app.querySelector('#approval-queue-container') as HTMLElement;
    if (approvalContainer) {
      renderApprovalQueue(approvalContainer);
    }
  }

  if (activeTab === 'users' && isAdmin) {
    const adminContainer = app.querySelector('#admin-panel-container') as HTMLElement;
    if (adminContainer) {
      renderAdminPanel(adminContainer);
    }
  }

  setupEventListeners(currencySymbol, currency);
  if (activeTab === 'expenses') {
    updateUI(currencySymbol);
  }

  // Subscribe to store changes
  expenseStore.subscribe(() => {
    if (activeTab === 'expenses') {
      updateUI(currencySymbol);
    }
  });
}

function setupEventListeners(currencySymbol: string, companyCurrency: string) {
  // Tab switching
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const tab = (e.currentTarget as HTMLElement).dataset.tab as 'expenses' | 'approvals' | 'users';
      if (tab) {
        activeTab = tab;
        const authState = authStore.getCurrentUser();
        const company = authStore.getCurrentCompany();
        if (authState && company) {
          renderExpenseManager(
            document.querySelector<HTMLDivElement>('#app')!,
            authState.name,
            authState.role,
            company.currency
          );
        }
      }
    });
  });

  const form = document.getElementById('expense-form') as HTMLFormElement | null;
  const cancelBtn = document.getElementById('cancel-btn') as HTMLButtonElement | null;
  const searchInput = document.getElementById('search') as HTMLInputElement | null;
  const filterSelect = document.getElementById('filter-category') as HTMLSelectElement | null;
  const logoutBtn = document.getElementById('logout-btn') as HTMLButtonElement;

  if (form) {
    form.addEventListener('submit', (e) => handleFormSubmit(e, companyCurrency));
    // Set default date to today
    const dateInput = document.getElementById('date') as HTMLInputElement;
    if (dateInput) {
      dateInput.value = new Date().toISOString().split('T')[0];
    }
  }

  if (cancelBtn) {
    cancelBtn.addEventListener('click', cancelEdit);
  }

  logoutBtn.addEventListener('click', () => {
    if (confirm('Are you sure you want to logout?')) {
      authStore.logout();
    }
  });
  
  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      searchTerm = (e.target as HTMLInputElement).value;
      renderExpenseList(currencySymbol);
    });
  }

  if (filterSelect) {
    filterSelect.addEventListener('change', (e) => {
      const value = (e.target as HTMLSelectElement).value;
      currentFilter = value ? value as ExpenseCategory : undefined;
      renderExpenseList(currencySymbol);
    });
  }
}

function handleFormSubmit(e: Event, companyCurrency: string) {
  e.preventDefault();
  
  const form = e.target as HTMLFormElement;
  const formData: ExpenseFormData = {
    description: (form.elements.namedItem('description') as HTMLInputElement).value,
    amount: (form.elements.namedItem('amount') as HTMLInputElement).value,
    currency: (form.elements.namedItem('currency') as HTMLSelectElement).value,
    category: (form.elements.namedItem('category') as HTMLSelectElement).value as ExpenseCategory,
    date: (form.elements.namedItem('date') as HTMLInputElement).value
  };

  if (editingExpenseId) {
    expenseStore.update(editingExpenseId, formData);
    editingExpenseId = null;
  } else {
    expenseStore.add(formData, companyCurrency);
  }

  form.reset();
  const dateInput = document.getElementById('date') as HTMLInputElement;
  dateInput.value = new Date().toISOString().split('T')[0];
  
  updateFormUI(false);
}

function updateUI(currencySymbol: string) {
  updateStats(currencySymbol);
  renderExpenseList(currencySymbol);
}

function updateStats(currencySymbol: string) {
  const stats = expenseStore.getStats();
  
  const totalEl = document.getElementById('total-amount');
  const countEl = document.getElementById('expense-count');
  
  if (totalEl) {
    totalEl.textContent = `${currencySymbol}${stats.total.toFixed(2)}`;
  }
  if (countEl) {
    countEl.textContent = stats.count.toString();
  }
}

function renderExpenseList(currencySymbol: string) {
  const listEl = document.getElementById('expense-list');
  if (!listEl) return;
  
  const expenses = expenseStore.filter(currentFilter, searchTerm);

  if (expenses.length === 0) {
    listEl.innerHTML = `
      <div class="empty-state">
        <p>No expense claims found</p>
        <small>Submit your first expense claim to get started</small>
      </div>
    `;
    return;
  }

  listEl.innerHTML = expenses.map(expense => `
    <div class="expense-item" data-id="${expense.id}">
      <div class="expense-main">
        <div class="expense-info">
          <div class="expense-description">${escapeHtml(expense.description)}</div>
          <div class="expense-meta">
            <span class="expense-category ${expense.category.toLowerCase()}">${expense.category}</span>
            <span class="expense-date">${formatDate(expense.date)}</span>
            <span class="expense-status status-${expense.status.toLowerCase()}">${expense.status}</span>
            ${expense.originalCurrency !== authStore.getCurrentCompany()?.currency ? 
              `<span class="expense-currency">${getCurrencySymbol(expense.originalCurrency)}${expense.originalAmount.toFixed(2)}</span>` 
              : ''}
          </div>
        </div>
        <div class="expense-amount">${currencySymbol}${expense.amount.toFixed(2)}</div>
      </div>
      <div class="expense-actions">
        ${expense.status === 'Submitted' || expense.status === 'Pending Approval' ? `
          <button class="btn-icon edit-btn" data-id="${expense.id}" title="Edit">
            ✏️
          </button>
          <button class="btn-icon delete-btn" data-id="${expense.id}" title="Delete">
            🗑️
          </button>
        ` : ''}
        ${expense.status === 'Rejected' && expense.rejectionReason ? `
          <button class="btn-icon info-btn" data-id="${expense.id}" title="View Reason">
            ℹ️
          </button>
        ` : ''}
        ${expense.status === 'Pending Approval' && expense.approvalWorkflow ? `
          <button class="btn-icon workflow-btn" data-id="${expense.id}" title="View Workflow">
            🔄
          </button>
        ` : ''}
      </div>
    </div>
  `).join('');

  // Attach event listeners
  listEl.querySelectorAll('.edit-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const id = (e.currentTarget as HTMLElement).dataset.id!;
      startEdit(id);
    });
  });

  listEl.querySelectorAll('.delete-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const id = (e.currentTarget as HTMLElement).dataset.id!;
      deleteExpense(id);
    });
  });

  listEl.querySelectorAll('.info-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const id = (e.currentTarget as HTMLElement).dataset.id!;
      const expense = expenseStore.getById(id);
      if (expense && expense.rejectionReason) {
        alert(`Rejection Reason:\n${expense.rejectionReason}`);
      }
    });
  });

  listEl.querySelectorAll('.workflow-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const id = (e.currentTarget as HTMLElement).dataset.id!;
      const expense = expenseStore.getById(id);
      if (expense && expense.approvalWorkflow) {
        const workflow = expense.approvalWorkflow;
        let message = `Approval Workflow:\n\n`;
        workflow.steps.forEach((step, idx) => {
          message += `Step ${step.stepNumber}: ${step.approverName} (${step.approverRole})\n`;
          message += `Status: ${step.status}`;
          if (idx === workflow.currentStep) message += ` ← Current`;
          message += `\n`;
          if (step.comments) message += `Comments: ${step.comments}\n`;
          message += `\n`;
        });
        alert(message);
      }
    });
  });
}

function startEdit(id: string) {
  const expense = expenseStore.getById(id);
  if (!expense) return;

  editingExpenseId = id;

  const form = document.getElementById('expense-form') as HTMLFormElement;
  (form.elements.namedItem('description') as HTMLInputElement).value = expense.description;
  (form.elements.namedItem('amount') as HTMLInputElement).value = expense.originalAmount.toString();
  (form.elements.namedItem('currency') as HTMLSelectElement).value = expense.originalCurrency;
  (form.elements.namedItem('category') as HTMLSelectElement).value = expense.category;
  (form.elements.namedItem('date') as HTMLInputElement).value = expense.date;

  updateFormUI(true);
  form.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function cancelEdit() {
  editingExpenseId = null;
  const form = document.getElementById('expense-form') as HTMLFormElement;
  form.reset();
  const dateInput = document.getElementById('date') as HTMLInputElement;
  dateInput.value = new Date().toISOString().split('T')[0];
  updateFormUI(false);
}

function updateFormUI(isEditing: boolean) {
  const formTitle = document.getElementById('form-title')!;
  const submitBtn = document.getElementById('submit-btn')!;
  const cancelBtn = document.getElementById('cancel-btn')!;

  if (isEditing) {
    formTitle.textContent = 'Edit Expense Claim';
    submitBtn.textContent = 'Update Claim';
    cancelBtn.style.display = 'block';
  } else {
    formTitle.textContent = 'Submit Expense Claim';
    submitBtn.textContent = 'Submit Claim';
    cancelBtn.style.display = 'none';
  }
}

function deleteExpense(id: string) {
  if (confirm('Are you sure you want to delete this expense claim?')) {
    expenseStore.delete(id);
  }
}

function formatDate(dateStr: string): string {
  const date = new Date(dateStr + 'T00:00:00');
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);

  const dateOnly = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const todayOnly = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const yesterdayOnly = new Date(yesterday.getFullYear(), yesterday.getMonth(), yesterday.getDate());

  if (dateOnly.getTime() === todayOnly.getTime()) return 'Today';
  if (dateOnly.getTime() === yesterdayOnly.getTime()) return 'Yesterday';

  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

function escapeHtml(text: string): string {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

// Start the app
initApp();
