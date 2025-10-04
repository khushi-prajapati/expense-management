export const UserRoles = {
  Admin: 'Admin',
  Manager: 'Manager',
  Employee: 'Employee'
} as const;

export type UserRole = typeof UserRoles[keyof typeof UserRoles];

export interface Company {
  id: string;
  name: string;
  country: string;
  currency: string;
  createdAt: number;
  adminId: string;
}

export interface User {
  id: string;
  companyId: string;
  email: string;
  name: string;
  role: UserRole;
  managerId?: string; // For employees, ID of their manager
  isApprover?: boolean; // Can approve expenses
  createdAt: number;
}

export interface UserCredentials {
  email: string;
  password: string;
}

export interface SignupData extends UserCredentials {
  name: string;
  companyName: string;
  country: string;
  confirmPassword: string;
}

export interface CreateUserData {
  name: string;
  email: string;
  password: string;
  role: UserRole;
  managerId?: string;
  isApprover?: boolean;
}

export interface StoredUser extends User {
  passwordHash: string;
}

export interface AuthState {
  user: User | null;
  company: Company | null;
  isAuthenticated: boolean;
}

export interface CountryData {
  code: string;
  name: string;
  currency: string;
  symbol: string;
}
