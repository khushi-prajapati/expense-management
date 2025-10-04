import type { SignupData, UserCredentials } from './authTypes';
import { authStore } from './authStore';
import { countries } from './countries';

type AuthView = 'login' | 'signup';

let currentView: AuthView = 'login';
let onAuthSuccess: (() => void) | null = null;

export function renderAuthUI(container: HTMLElement, onSuccess: () => void) {
  onAuthSuccess = onSuccess;
  renderView(container);
}

function renderView(container: HTMLElement) {
  if (currentView === 'login') {
    renderLogin(container);
  } else {
    renderSignup(container);
  }
}

function renderLogin(container: HTMLElement) {
  container.innerHTML = `
    <div class="auth-container">
      <div class="auth-card">
        <div class="auth-header">
          <h1>💰 Expense Manager</h1>
          <p>Welcome back! Sign in to continue</p>
        </div>

        <form id="login-form" class="auth-form">
          <div class="form-group">
            <label for="login-email">Email</label>
            <input
              type="email"
              id="login-email"
              placeholder="your@email.com"
              required
              autocomplete="email"
            />
          </div>

          <div class="form-group">
            <label for="login-password">Password</label>
            <input
              type="password"
              id="login-password"
              placeholder="Enter your password"
              required
              autocomplete="current-password"
            />
          </div>

          <div id="login-error" class="error-message"></div>

          <button type="submit" class="btn btn-primary btn-block">
            Sign In
          </button>
        </form>

        <div class="auth-footer">
          <p>Don't have an account? <a href="#" id="switch-to-signup">Sign up</a></p>
        </div>
      </div>
    </div>
  `;

  const form = container.querySelector('#login-form') as HTMLFormElement;
  const errorDiv = container.querySelector('#login-error') as HTMLDivElement;
  const switchLink = container.querySelector('#switch-to-signup') as HTMLAnchorElement;

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    errorDiv.textContent = '';

    const credentials: UserCredentials = {
      email: (form.elements.namedItem('login-email') as HTMLInputElement).value,
      password: (form.elements.namedItem('login-password') as HTMLInputElement).value
    };

    const result = authStore.login(credentials);

    if (result.success) {
      onAuthSuccess?.();
    } else {
      errorDiv.textContent = result.error || 'Login failed';
    }
  });

  switchLink.addEventListener('click', (e) => {
    e.preventDefault();
    currentView = 'signup';
    renderView(container);
  });
}

function renderSignup(container: HTMLElement) {
  container.innerHTML = `
    <div class="auth-container">
      <div class="auth-card auth-card-large">
        <div class="auth-header">
          <h1>💰 Expense Manager</h1>
          <p>Create your company account</p>
        </div>

        <form id="signup-form" class="auth-form">
          <div class="form-group">
            <label for="signup-company">Company Name</label>
            <input
              type="text"
              id="signup-company"
              placeholder="Acme Corp"
              required
              autocomplete="organization"
            />
          </div>

          <div class="form-group">
            <label for="signup-country">Country</label>
            <select id="signup-country" required>
              <option value="">Select your country</option>
              ${countries.map(c => 
                `<option value="${c.code}">${c.name} (${c.symbol})</option>`
              ).join('')}
            </select>
          </div>

          <div class="form-group">
            <label for="signup-name">Admin Full Name</label>
            <input
              type="text"
              id="signup-name"
              placeholder="John Doe"
              required
              autocomplete="name"
            />
          </div>

          <div class="form-group">
            <label for="signup-email">Admin Email</label>
            <input
              type="email"
              id="signup-email"
              placeholder="admin@company.com"
              required
              autocomplete="email"
            />
          </div>

          <div class="form-group">
            <label for="signup-password">Password</label>
            <input
              type="password"
              id="signup-password"
              placeholder="At least 6 characters"
              required
              autocomplete="new-password"
            />
          </div>

          <div class="form-group">
            <label for="signup-confirm-password">Confirm Password</label>
            <input
              type="password"
              id="signup-confirm-password"
              placeholder="Re-enter your password"
              required
              autocomplete="new-password"
            />
          </div>

          <div id="signup-error" class="error-message"></div>

          <button type="submit" class="btn btn-primary btn-block">
            Create Company & Admin Account
          </button>
        </form>

        <div class="auth-footer">
          <p>Already have an account? <a href="#" id="switch-to-login">Sign in</a></p>
        </div>
      </div>
    </div>
  `;

  const form = container.querySelector('#signup-form') as HTMLFormElement;
  const errorDiv = container.querySelector('#signup-error') as HTMLDivElement;
  const switchLink = container.querySelector('#switch-to-login') as HTMLAnchorElement;

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    errorDiv.textContent = '';

    const signupData: SignupData = {
      companyName: (form.elements.namedItem('signup-company') as HTMLInputElement).value,
      country: (form.elements.namedItem('signup-country') as HTMLSelectElement).value,
      name: (form.elements.namedItem('signup-name') as HTMLInputElement).value,
      email: (form.elements.namedItem('signup-email') as HTMLInputElement).value,
      password: (form.elements.namedItem('signup-password') as HTMLInputElement).value,
      confirmPassword: (form.elements.namedItem('signup-confirm-password') as HTMLInputElement).value
    };

    const result = authStore.signup(signupData);

    if (result.success) {
      onAuthSuccess?.();
    } else {
      errorDiv.textContent = result.error || 'Signup failed';
    }
  });

  switchLink.addEventListener('click', (e) => {
    e.preventDefault();
    currentView = 'login';
    renderView(container);
  });
}
