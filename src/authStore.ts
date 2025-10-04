import type { User, UserCredentials, SignupData, StoredUser, AuthState, Company, CreateUserData, UserRole } from './authTypes';
import { UserRoles } from './authTypes';
import { getCountryByCode } from './countries';

const USERS_STORAGE_KEY = 'expense-mgmt-users';
const COMPANIES_STORAGE_KEY = 'expense-mgmt-companies';
const SESSION_STORAGE_KEY = 'expense-mgmt-session';

class AuthStore {
  private currentUser: User | null = null;
  private currentCompany: Company | null = null;
  private listeners: Array<(state: AuthState) => void> = [];

  constructor() {
    this.loadSession();
  }

  // Subscribe to auth state changes
  subscribe(listener: (state: AuthState) => void): () => void {
    this.listeners.push(listener);
    // Immediately call with current state
    listener(this.getState());
    return () => {
      this.listeners = this.listeners.filter(l => l !== listener);
    };
  }

  private notify() {
    const state = this.getState();
    this.listeners.forEach(listener => listener(state));
  }

  private getState(): AuthState {
    return {
      user: this.currentUser,
      company: this.currentCompany,
      isAuthenticated: this.currentUser !== null
    };
  }

  // Simple hash function (in production, use bcrypt or similar on backend)
  private hashPassword(password: string): string {
    // This is NOT secure - just for demo purposes
    // In production, hash passwords on the backend
    let hash = 0;
    for (let i = 0; i < password.length; i++) {
      const char = password.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash;
    }
    return hash.toString(36);
  }

  private getAllUsers(): StoredUser[] {
    try {
      const data = localStorage.getItem(USERS_STORAGE_KEY);
      return data ? JSON.parse(data) : [];
    } catch (error) {
      console.error('Failed to load users:', error);
      return [];
    }
  }

  private saveUsers(users: StoredUser[]) {
    try {
      localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(users));
    } catch (error) {
      console.error('Failed to save users:', error);
    }
  }

  private getAllCompanies(): Company[] {
    try {
      const data = localStorage.getItem(COMPANIES_STORAGE_KEY);
      return data ? JSON.parse(data) : [];
    } catch (error) {
      console.error('Failed to load companies:', error);
      return [];
    }
  }

  private saveCompanies(companies: Company[]) {
    try {
      localStorage.setItem(COMPANIES_STORAGE_KEY, JSON.stringify(companies));
    } catch (error) {
      console.error('Failed to save companies:', error);
    }
  }

  private getCompanyById(companyId: string): Company | null {
    const companies = this.getAllCompanies();
    return companies.find(c => c.id === companyId) || null;
  }

  private loadSession() {
    try {
      const sessionData = sessionStorage.getItem(SESSION_STORAGE_KEY);
      if (sessionData) {
        const parsed = JSON.parse(sessionData);
        this.currentUser = parsed.user;
        this.currentCompany = parsed.company;
      }
    } catch (error) {
      console.error('Failed to load session:', error);
    }
  }

  private saveSession(user: User, company: Company) {
    try {
      sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify({ user, company }));
      this.currentUser = user;
      this.currentCompany = company;
    } catch (error) {
      console.error('Failed to save session:', error);
    }
  }

  private clearSession() {
    try {
      sessionStorage.removeItem(SESSION_STORAGE_KEY);
      this.currentUser = null;
      this.currentCompany = null;
    } catch (error) {
      console.error('Failed to clear session:', error);
    }
  }

  // Validate email format
  private isValidEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }

  // Sign up new user (creates company and admin user)
  signup(data: SignupData): { success: boolean; error?: string } {
    const { email, password, confirmPassword, name, companyName, country } = data;

    // Validation
    if (!name.trim()) {
      return { success: false, error: 'Name is required' };
    }

    if (!companyName.trim()) {
      return { success: false, error: 'Company name is required' };
    }

    if (!country) {
      return { success: false, error: 'Please select a country' };
    }

    if (!this.isValidEmail(email)) {
      return { success: false, error: 'Invalid email address' };
    }

    if (password.length < 6) {
      return { success: false, error: 'Password must be at least 6 characters' };
    }

    if (password !== confirmPassword) {
      return { success: false, error: 'Passwords do not match' };
    }

    // Check if user already exists
    const users = this.getAllUsers();
    const existingUser = users.find(u => u.email.toLowerCase() === email.toLowerCase());
    
    if (existingUser) {
      return { success: false, error: 'Email already registered' };
    }

    // Get country data for currency
    const countryData = getCountryByCode(country);
    if (!countryData) {
      return { success: false, error: 'Invalid country selected' };
    }

    // Create company
    const companyId = crypto.randomUUID();
    const userId = crypto.randomUUID();
    
    const company: Company = {
      id: companyId,
      name: companyName.trim(),
      country: countryData.code,
      currency: countryData.currency,
      createdAt: Date.now(),
      adminId: userId
    };

    const companies = this.getAllCompanies();
    companies.push(company);
    this.saveCompanies(companies);

    // Create admin user
    const newUser: StoredUser = {
      id: userId,
      companyId: companyId,
      email: email.toLowerCase(),
      name: name.trim(),
      role: UserRoles.Admin,
      createdAt: Date.now(),
      passwordHash: this.hashPassword(password)
    };

    users.push(newUser);
    this.saveUsers(users);

    // Auto login after signup
    const user: User = {
      id: newUser.id,
      companyId: newUser.companyId,
      email: newUser.email,
      name: newUser.name,
      role: newUser.role,
      createdAt: newUser.createdAt
    };

    this.saveSession(user, company);
    this.notify();

    return { success: true };
  }

  // Login user
  login(credentials: UserCredentials): { success: boolean; error?: string } {
    const { email, password } = credentials;

    if (!email || !password) {
      return { success: false, error: 'Email and password are required' };
    }

    const users = this.getAllUsers();
    const user = users.find(u => u.email.toLowerCase() === email.toLowerCase());

    if (!user) {
      return { success: false, error: 'Invalid email or password' };
    }

    const passwordHash = this.hashPassword(password);
    if (passwordHash !== user.passwordHash) {
      return { success: false, error: 'Invalid email or password' };
    }

    // Load company
    const company = this.getCompanyById(user.companyId);
    if (!company) {
      return { success: false, error: 'Company not found' };
    }

    // Login successful
    const loggedInUser: User = {
      id: user.id,
      companyId: user.companyId,
      email: user.email,
      name: user.name,
      role: user.role,
      managerId: user.managerId,
      createdAt: user.createdAt
    };

    this.saveSession(loggedInUser, company);
    this.notify();

    return { success: true };
  }

  // Create employee or manager (Admin only)
  createUser(data: CreateUserData): { success: boolean; error?: string; userId?: string } {
    if (!this.currentUser || this.currentUser.role !== UserRoles.Admin) {
      return { success: false, error: 'Only admins can create users' };
    }

    const { name, email, password, role, managerId, isApprover } = data;

    // Validation
    if (!name.trim()) {
      return { success: false, error: 'Name is required' };
    }

    if (!this.isValidEmail(email)) {
      return { success: false, error: 'Invalid email address' };
    }

    if (password.length < 6) {
      return { success: false, error: 'Password must be at least 6 characters' };
    }

    // Check if email already exists
    const users = this.getAllUsers();
    const existingUser = users.find(u => u.email.toLowerCase() === email.toLowerCase());
    
    if (existingUser) {
      return { success: false, error: 'Email already registered' };
    }

    // Validate manager if provided
    if (managerId) {
      const manager = users.find(u => u.id === managerId && u.companyId === this.currentUser!.companyId);
      if (!manager) {
        return { success: false, error: 'Invalid manager selected' };
      }
      if (manager.role !== UserRoles.Manager && manager.role !== UserRoles.Admin) {
        return { success: false, error: 'Selected user is not a manager' };
      }
    }

    // Create new user
    const userId = crypto.randomUUID();
    const newUser: StoredUser = {
      id: userId,
      companyId: this.currentUser.companyId,
      email: email.toLowerCase(),
      name: name.trim(),
      role: role,
      managerId: managerId,
      isApprover: isApprover,
      createdAt: Date.now(),
      passwordHash: this.hashPassword(password)
    };

    users.push(newUser);
    this.saveUsers(users);

    return { success: true, userId };
  }

  // Update user role or manager (Admin only)
  updateUserRole(userId: string, role: UserRole, managerId?: string): { success: boolean; error?: string } {
    if (!this.currentUser || this.currentUser.role !== UserRoles.Admin) {
      return { success: false, error: 'Only admins can update user roles' };
    }

    const users = this.getAllUsers();
    const userIndex = users.findIndex(u => u.id === userId && u.companyId === this.currentUser!.companyId);

    if (userIndex === -1) {
      return { success: false, error: 'User not found' };
    }

    // Prevent changing own role
    if (userId === this.currentUser.id) {
      return { success: false, error: 'Cannot change your own role' };
    }

    // Validate manager if provided
    if (managerId) {
      const manager = users.find(u => u.id === managerId && u.companyId === this.currentUser!.companyId);
      if (!manager) {
        return { success: false, error: 'Invalid manager selected' };
      }
      if (manager.role !== UserRoles.Manager && manager.role !== UserRoles.Admin) {
        return { success: false, error: 'Selected user is not a manager' };
      }
    }

    users[userIndex].role = role;
    users[userIndex].managerId = managerId;
    this.saveUsers(users);

    return { success: true };
  }

  // Get all users in current company (Admin and Manager)
  getCompanyUsers(): User[] {
    if (!this.currentUser) return [];

    const users = this.getAllUsers();
    return users
      .filter(u => u.companyId === this.currentUser!.companyId)
      .map(u => ({
        id: u.id,
        companyId: u.companyId,
        email: u.email,
        name: u.name,
        role: u.role,
        managerId: u.managerId,
        createdAt: u.createdAt
      }));
  }

  // Get current company
  getCurrentCompany(): Company | null {
    return this.currentCompany;
  }

  // Logout user
  logout() {
    this.clearSession();
    this.notify();
  }

  // Get current user
  getCurrentUser(): User | null {
    return this.currentUser;
  }

  // Check if authenticated
  isAuthenticated(): boolean {
    return this.currentUser !== null;
  }

  // Check if current user is admin
  isAdmin(): boolean {
    return this.currentUser?.role === UserRoles.Admin;
  }

  // Check if current user is manager
  isManager(): boolean {
    return this.currentUser?.role === UserRoles.Manager;
  }
}

export const authStore = new AuthStore();
