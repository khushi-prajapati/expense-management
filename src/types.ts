export const ExpenseStatus = {
  Submitted: 'Submitted',
  PendingApproval: 'Pending Approval',
  Approved: 'Approved',
  Rejected: 'Rejected'
} as const;

export type ExpenseStatusType = typeof ExpenseStatus[keyof typeof ExpenseStatus];

export interface ApprovalStep {
  stepNumber: number;
  approverId: string;
  approverName: string;
  approverRole: string;
  status: 'Pending' | 'Approved' | 'Rejected';
  comments?: string;
  reviewedAt?: number;
}

export interface ApprovalWorkflow {
  steps: ApprovalStep[];
  currentStep: number; // 0-based index
  isCompleted: boolean;
  finalStatus: 'Approved' | 'Rejected' | 'Pending';
}

export interface Expense {
  id: string;
  userId: string;
  userName: string;
  description: string;
  amount: number;
  originalCurrency: string; // Currency the expense was submitted in
  originalAmount: number; // Original amount in submitted currency
  category: ExpenseCategory;
  date: string; // ISO date string
  status: ExpenseStatusType;
  submittedAt: number; // timestamp
  approvalWorkflow?: ApprovalWorkflow; // Multi-step approval tracking
  reviewedAt?: number; // timestamp when fully approved/rejected
  rejectionReason?: string;
  createdAt: number; // timestamp
}

export const ExpenseCategories = {
  Food: 'Food',
  Transport: 'Transport',
  Shopping: 'Shopping',
  Entertainment: 'Entertainment',
  Bills: 'Bills',
  Health: 'Health',
  Other: 'Other'
} as const;

export type ExpenseCategory = typeof ExpenseCategories[keyof typeof ExpenseCategories];

export interface ExpenseFormData {
  description: string;
  amount: string;
  currency: string;
  category: ExpenseCategory;
  date: string;
}

export interface ExpenseStats {
  total: number;
  byCategory: Record<ExpenseCategory, number>;
  count: number;
}
