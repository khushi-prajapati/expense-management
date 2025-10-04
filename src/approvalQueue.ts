import type { Expense } from './types';
import { expenseStore } from './expenseStore';
import { authStore } from './authStore';
import { getCurrencySymbol } from './countries';

export function renderApprovalQueue(container: HTMLElement) {
  const user = authStore.getCurrentUser();
  const company = authStore.getCurrentCompany();
  
  if (!user || !company) return;

  const pendingExpenses = expenseStore.getPendingExpensesForApprover();
  const allPending = authStore.isAdmin() ? expenseStore.getAllPendingExpenses() : [];
  const currencySymbol = getCurrencySymbol(company.currency);

  container.innerHTML = `
    <div class="approval-queue">
      <div class="approval-header">
        <h2>📋 Approval Queue</h2>
        <p class="subtitle">Review and approve expense claims</p>
      </div>

      ${pendingExpenses.length === 0 ? `
        <div class="empty-state">
          <p>No expenses awaiting your approval</p>
          <small>Expenses requiring your approval will appear here</small>
        </div>
      ` : `
        <div class="pending-expenses-list">
          ${pendingExpenses.map(expense => renderExpenseCard(expense, currencySymbol, user.id)).join('')}
        </div>
      `}

      ${authStore.isAdmin() && allPending.length > 0 ? `
        <div class="all-pending-section">
          <h3>All Pending Approvals (Admin View)</h3>
          <div class="pending-expenses-list">
            ${allPending.map(expense => renderExpenseCard(expense, currencySymbol, user.id, true)).join('')}
          </div>
        </div>
      ` : ''}
    </div>
  `;

  setupApprovalListeners();
}

function renderExpenseCard(expense: Expense, currencySymbol: string, currentUserId: string, isAdminView = false): string {
  const workflow = expense.approvalWorkflow;
  if (!workflow) return '';

  const currentStep = workflow.steps[workflow.currentStep];
  const isCurrentApprover = currentStep.approverId === currentUserId;
  const canApprove = isCurrentApprover && !isAdminView;

  return `
    <div class="expense-approval-card" data-id="${expense.id}">
      <div class="expense-card-header">
        <div>
          <h4 class="expense-title">${escapeHtml(expense.description)}</h4>
          <p class="expense-submitter">Submitted by: ${escapeHtml(expense.userName)}</p>
        </div>
        <div class="expense-card-amount">
          <span class="amount-label">Amount</span>
          <span class="amount-value">${currencySymbol}${expense.amount.toFixed(2)}</span>
          ${expense.originalCurrency !== currentUserId ? 
            `<small class="original-currency">${getCurrencySymbol(expense.originalCurrency)}${expense.originalAmount.toFixed(2)}</small>` 
            : ''}
        </div>
      </div>

      <div class="expense-card-details">
        <div class="detail-item">
          <span class="detail-label">Category:</span>
          <span class="expense-category ${expense.category.toLowerCase()}">${expense.category}</span>
        </div>
        <div class="detail-item">
          <span class="detail-label">Date:</span>
          <span>${formatDate(expense.date)}</span>
        </div>
        <div class="detail-item">
          <span class="detail-label">Submitted:</span>
          <span>${formatTimestamp(expense.submittedAt)}</span>
        </div>
      </div>

      <div class="approval-workflow-display">
        <h5>Approval Workflow</h5>
        <div class="workflow-steps">
          ${workflow.steps.map((step, index) => `
            <div class="workflow-step ${index === workflow.currentStep ? 'current' : ''} ${step.status.toLowerCase()}">
              <div class="step-number">${step.stepNumber}</div>
              <div class="step-info">
                <div class="step-approver">
                  ${step.approverName} (${step.approverRole})
                  ${step.approverId === currentUserId ? '<span class="badge-you">You</span>' : ''}
                </div>
                <div class="step-status status-${step.status.toLowerCase()}">${step.status}</div>
                ${step.comments ? `<div class="step-comments">${escapeHtml(step.comments)}</div>` : ''}
                ${step.reviewedAt ? `<div class="step-time">${formatTimestamp(step.reviewedAt)}</div>` : ''}
              </div>
            </div>
          `).join('')}
        </div>
      </div>

      ${canApprove ? `
        <div class="approval-actions">
          <div class="comments-section">
            <label for="comments-${expense.id}">Comments (optional):</label>
            <textarea 
              id="comments-${expense.id}" 
              class="approval-comments"
              placeholder="Add comments about this approval..."
              rows="2"
            ></textarea>
          </div>
          <div class="action-buttons">
            <button class="btn btn-success approve-btn" data-id="${expense.id}">
              ✓ Approve
            </button>
            <button class="btn btn-danger reject-btn" data-id="${expense.id}">
              ✗ Reject
            </button>
          </div>
        </div>
      ` : `
        <div class="approval-status-info">
          ${isCurrentApprover ? 
            '<p class="info-message">⏳ Awaiting your approval</p>' : 
            `<p class="info-message">⏳ Awaiting approval from ${currentStep.approverName}</p>`
          }
        </div>
      `}
    </div>
  `;
}

function setupApprovalListeners() {
  document.querySelectorAll('.approve-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const id = (e.currentTarget as HTMLElement).dataset.id!;
      const commentsEl = document.getElementById(`comments-${id}`) as HTMLTextAreaElement;
      const comments = commentsEl?.value.trim();
      
      if (confirm('Are you sure you want to approve this expense?')) {
        handleApproval(id, comments);
      }
    });
  });

  document.querySelectorAll('.reject-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const id = (e.currentTarget as HTMLElement).dataset.id!;
      const commentsEl = document.getElementById(`comments-${id}`) as HTMLTextAreaElement;
      const comments = commentsEl?.value.trim();
      
      if (!comments) {
        alert('Please provide a reason for rejection in the comments field.');
        commentsEl?.focus();
        return;
      }
      
      if (confirm('Are you sure you want to reject this expense?')) {
        handleRejection(id, comments);
      }
    });
  });
}

function handleApproval(expenseId: string, comments?: string) {
  const user = authStore.getCurrentUser();
  if (!user) return;

  const result = expenseStore.approveExpenseStep(expenseId, user.id, comments);
  
  if (result.success) {
    alert('Expense approved successfully!');
    // Refresh the approval queue
    const container = document.querySelector('.approval-queue')?.parentElement;
    if (container) {
      renderApprovalQueue(container);
    }
  } else {
    alert(`Error: ${result.error}`);
  }
}

function handleRejection(expenseId: string, comments: string) {
  const user = authStore.getCurrentUser();
  if (!user) return;

  const result = expenseStore.rejectExpenseStep(expenseId, user.id, comments);
  
  if (result.success) {
    alert('Expense rejected.');
    // Refresh the approval queue
    const container = document.querySelector('.approval-queue')?.parentElement;
    if (container) {
      renderApprovalQueue(container);
    }
  } else {
    alert(`Error: ${result.error}`);
  }
}

function formatDate(dateStr: string): string {
  const date = new Date(dateStr + 'T00:00:00');
  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

function formatTimestamp(timestamp: number): string {
  const date = new Date(timestamp);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;
  
  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

function escapeHtml(text: string): string {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}
