import type { Expense, ExpenseCategory, ExpenseFormData, ExpenseStats, ApprovalStep, ApprovalWorkflow } from './types';
import { ExpenseCategories, ExpenseStatus } from './types';
import { authStore } from './authStore';

const STORAGE_KEY = 'expense-mgmt-data';

class ExpenseStore {
  private expenses: Expense[] = [];
  private currentUserId: string | null = null;
  private currentUserName: string | null = null;
  private listeners: Array<() => void> = [];

  constructor() {
    this.loadFromStorage();
  }

  // Subscribe to changes
  subscribe(listener: () => void): () => void {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter(l => l !== listener);
    };
  }

  private notify() {
    this.listeners.forEach(listener => listener());
  }

  private loadFromStorage() {
    try {
      const data = localStorage.getItem(STORAGE_KEY);
      if (data) {
        this.expenses = JSON.parse(data);
      }
    } catch (error) {
      console.error('Failed to load expenses from storage:', error);
    }
  }

  private saveToStorage() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.expenses));
    } catch (error) {
      console.error('Failed to save expenses to storage:', error);
    }
  }

  // Set current user and filter expenses
  setCurrentUser(userId: string | null) {
    this.currentUserId = userId;
    if (userId) {
      const user = authStore.getCurrentUser();
      this.currentUserName = user?.name || null;
    } else {
      this.currentUserName = null;
    }
    this.notify();
  }

  // Get expenses for current user
  private getUserExpenses(): Expense[] {
    if (!this.currentUserId) return [];
    return this.expenses.filter(e => e.userId === this.currentUserId);
  }

  // Get all expenses (for current user)
  getAll(): Expense[] {
    return [...this.getUserExpenses()].sort((a, b) => 
      new Date(b.date).getTime() - new Date(a.date).getTime()
    );
  }

  // Get expense by ID (only if belongs to current user)
  getById(id: string): Expense | undefined {
    return this.getUserExpenses().find(e => e.id === id);
  }

  // Build approval workflow for user
  private buildApprovalWorkflow(): ApprovalWorkflow | undefined {
    const user = authStore.getCurrentUser();
    if (!user) return undefined;

    const steps: ApprovalStep[] = [];
    const companyUsers = authStore.getCompanyUsers();
    
    // Step 1: Manager (if user has a manager who is an approver)
    if (user.managerId) {
      const manager = companyUsers.find(u => u.id === user.managerId);
      if (manager && manager.isApprover) {
        steps.push({
          stepNumber: steps.length + 1,
          approverId: manager.id,
          approverName: manager.name,
          approverRole: manager.role,
          status: 'Pending'
        });
      }
    }

    // Step 2 & 3: Add additional approvers (Finance, Director, etc.)
    // For now, if user role is Employee and has manager, that's the workflow
    // Admins can configure more steps later
    
    if (steps.length === 0) {
      // No approval workflow, goes straight to admin for review
      const admin = companyUsers.find(u => u.role === 'Admin');
      if (admin) {
        steps.push({
          stepNumber: 1,
          approverId: admin.id,
          approverName: admin.name,
          approverRole: admin.role,
          status: 'Pending'
        });
      }
    }

    return steps.length > 0 ? {
      steps,
      currentStep: 0,
      isCompleted: false,
      finalStatus: 'Pending'
    } : undefined;
  }

  // Submit expense claim (employees submit, awaiting approval)
  add(formData: ExpenseFormData, _companyCurrency: string): Expense | null {
    if (!this.currentUserId || !this.currentUserName) return null;

    const originalAmount = parseFloat(formData.amount);
    const now = Date.now();
    const approvalWorkflow = this.buildApprovalWorkflow();

    const expense: Expense = {
      id: crypto.randomUUID(),
      userId: this.currentUserId,
      userName: this.currentUserName,
      description: formData.description.trim(),
      amount: originalAmount, // Will be converted to company currency on approval
      originalAmount: originalAmount,
      originalCurrency: formData.currency,
      category: formData.category,
      date: formData.date,
      status: approvalWorkflow ? ExpenseStatus.PendingApproval : ExpenseStatus.Submitted,
      submittedAt: now,
      approvalWorkflow,
      createdAt: now
    };

    this.expenses.push(expense);
    this.saveToStorage();
    this.notify();
    return expense;
  }

  // Approve expense at current step (Sequential approval)
  approveExpenseStep(expenseId: string, approverId: string, comments?: string): { success: boolean; error?: string } {
    const expenseIndex = this.expenses.findIndex(e => e.id === expenseId);
    
    if (expenseIndex === -1) {
      return { success: false, error: 'Expense not found' };
    }

    const expense = this.expenses[expenseIndex];

    if (expense.status !== ExpenseStatus.PendingApproval) {
      return { success: false, error: 'Expense is not pending approval' };
    }

    if (!expense.approvalWorkflow) {
      return { success: false, error: 'No approval workflow found' };
    }

    const currentStep = expense.approvalWorkflow.steps[expense.approvalWorkflow.currentStep];
    
    if (currentStep.approverId !== approverId) {
      return { success: false, error: 'You are not the current approver for this expense' };
    }

    // Approve current step
    currentStep.status = 'Approved';
    currentStep.comments = comments;
    currentStep.reviewedAt = Date.now();

    // Move to next step or complete workflow
    if (expense.approvalWorkflow.currentStep < expense.approvalWorkflow.steps.length - 1) {
      // Move to next approval step
      expense.approvalWorkflow.currentStep++;
    } else {
      // All steps approved - mark as fully approved
      expense.approvalWorkflow.isCompleted = true;
      expense.approvalWorkflow.finalStatus = 'Approved';
      expense.status = ExpenseStatus.Approved;
      expense.reviewedAt = Date.now();
    }

    this.saveToStorage();
    this.notify();
    return { success: true };
  }

  // Reject expense at current step (Stops workflow)
  rejectExpenseStep(expenseId: string, approverId: string, comments: string): { success: boolean; error?: string } {
    const expenseIndex = this.expenses.findIndex(e => e.id === expenseId);
    
    if (expenseIndex === -1) {
      return { success: false, error: 'Expense not found' };
    }

    const expense = this.expenses[expenseIndex];

    if (expense.status !== ExpenseStatus.PendingApproval) {
      return { success: false, error: 'Expense is not pending approval' };
    }

    if (!expense.approvalWorkflow) {
      return { success: false, error: 'No approval workflow found' };
    }

    const currentStep = expense.approvalWorkflow.steps[expense.approvalWorkflow.currentStep];
    
    if (currentStep.approverId !== approverId) {
      return { success: false, error: 'You are not the current approver for this expense' };
    }

    // Reject current step (stops entire workflow)
    currentStep.status = 'Rejected';
    currentStep.comments = comments;
    currentStep.reviewedAt = Date.now();

    expense.approvalWorkflow.isCompleted = true;
    expense.approvalWorkflow.finalStatus = 'Rejected';
    expense.status = ExpenseStatus.Rejected;
    expense.reviewedAt = Date.now();
    expense.rejectionReason = comments;

    this.saveToStorage();
    this.notify();
    return { success: true };
  }

  // Get pending expenses for current user (approver view)
  getPendingExpensesForApprover(): Expense[] {
    if (!this.currentUserId) return [];
    
    return this.expenses
      .filter(e => {
        if (e.status !== ExpenseStatus.PendingApproval) return false;
        if (!e.approvalWorkflow) return false;
        
        const currentStep = e.approvalWorkflow.steps[e.approvalWorkflow.currentStep];
        return currentStep.approverId === this.currentUserId && currentStep.status === 'Pending';
      })
      .sort((a, b) => b.submittedAt - a.submittedAt);
  }

  // Get all expenses pending approval (admin view)
  getAllPendingExpenses(): Expense[] {
    return this.expenses
      .filter(e => e.status === ExpenseStatus.PendingApproval)
      .sort((a, b) => b.submittedAt - a.submittedAt);
  }

  // Update existing expense (only if not approved/rejected)
  update(id: string, formData: ExpenseFormData): boolean {
    const index = this.expenses.findIndex(e => e.id === id);
    if (index === -1) return false;

    const expense = this.expenses[index];
    
    // Can only update submitted or pending approval expenses
    if (expense.status !== ExpenseStatus.Submitted && 
        expense.status !== ExpenseStatus.PendingApproval) {
      return false;
    }

    this.expenses[index] = {
      ...this.expenses[index],
      description: formData.description.trim(),
      amount: parseFloat(formData.amount),
      originalAmount: parseFloat(formData.amount),
      originalCurrency: formData.currency,
      category: formData.category,
      date: formData.date
    };

    this.saveToStorage();
    this.notify();
    return true;
  }

  // Delete expense (only if belongs to current user)
  delete(id: string): boolean {
    if (!this.currentUserId) return false;
    
    const initialLength = this.expenses.length;
    this.expenses = this.expenses.filter(e => 
      !(e.id === id && e.userId === this.currentUserId)
    );
    
    if (this.expenses.length < initialLength) {
      this.saveToStorage();
      this.notify();
      return true;
    }
    return false;
  }

  // Get statistics
  getStats(filterCategory?: ExpenseCategory): ExpenseStats {
    const userExpenses = this.getUserExpenses();
    const filtered = filterCategory 
      ? userExpenses.filter(e => e.category === filterCategory)
      : userExpenses;

    const total = filtered.reduce((sum, e) => sum + e.amount, 0);
    
    const byCategory = (Object.values(ExpenseCategories) as ExpenseCategory[]).reduce((acc, cat) => {
      acc[cat] = filtered
        .filter(e => e.category === cat)
        .reduce((sum, e) => sum + e.amount, 0);
      return acc;
    }, {} as Record<ExpenseCategory, number>);

    return {
      total,
      byCategory,
      count: filtered.length
    };
  }

  // Filter expenses
  filter(filterCategory?: ExpenseCategory, searchTerm?: string): Expense[] {
    let result = this.getAll();

    if (filterCategory) {
      result = result.filter(e => e.category === filterCategory);
    }

    if (searchTerm && searchTerm.trim()) {
      const term = searchTerm.toLowerCase().trim();
      result = result.filter(e => 
        e.description.toLowerCase().includes(term)
      );
    }

    return result;
  }

  // Clear user context on logout
  clearUser() {
    this.currentUserId = null;
    this.notify();
  }
}

export const expenseStore = new ExpenseStore();
