import type { CreateUserData, UserRole } from './authTypes';
import { UserRoles } from './authTypes';
import { authStore } from './authStore';

export function renderAdminPanel(container: HTMLElement) {
  const users = authStore.getCompanyUsers();
  const currentUser = authStore.getCurrentUser();
  const company = authStore.getCurrentCompany();

  if (!currentUser || !company) return;

  const managers = users.filter(u => u.role === UserRoles.Manager || u.role === UserRoles.Admin);

  container.innerHTML = `
    <div class="admin-panel">
      <div class="admin-header">
        <h2>🔐 User Management</h2>
        <button id="add-user-btn" class="btn btn-primary">+ Add User</button>
      </div>

      <div class="users-list">
        ${users.map(user => `
          <div class="user-card ${user.id === currentUser.id ? 'current-user' : ''}">
            <div class="user-info">
              <div class="user-name">${escapeHtml(user.name)}</div>
              <div class="user-email">${escapeHtml(user.email)}</div>
              <div class="user-meta">
                <span class="user-role role-${user.role.toLowerCase()}">${user.role}</span>
                ${user.managerId ? `
                  <span class="user-manager">
                    👤 Manager: ${escapeHtml(users.find(u => u.id === user.managerId)?.name || 'Unknown')}
                  </span>
                ` : ''}
              </div>
            </div>
            ${user.id !== currentUser.id ? `
              <div class="user-actions">
                <button class="btn-icon edit-user-btn" data-id="${user.id}" title="Edit Role">
                  ⚙️
                </button>
              </div>
            ` : '<div class="current-badge">You</div>'}
          </div>
        `).join('')}
      </div>
    </div>

    <!-- Add User Modal -->
    <div id="add-user-modal" class="modal" style="display: none;">
      <div class="modal-content">
        <div class="modal-header">
          <h3>Add New User</h3>
          <button class="modal-close" id="close-add-modal">×</button>
        </div>
        <form id="add-user-form">
          <div class="form-group">
            <label for="new-user-name">Full Name</label>
            <input type="text" id="new-user-name" required />
          </div>

          <div class="form-group">
            <label for="new-user-email">Email</label>
            <input type="email" id="new-user-email" required />
          </div>

            <label for="new-user-password">Password</label>
            <input type="password" id="new-user-password" required minlength="6" />
          </div>

          <div class="form-group">
            <label for="new-user-role">Role</label>
            <select id="new-user-role" required>
              <option value="${UserRoles.Employee}">Employee</option>
              <option value="${UserRoles.Manager}">Manager</option>
            </select>
          </div>

          <div class="form-group">
            <label for="new-user-manager">Manager (Optional)</label>
            <select id="new-user-manager">
              <option value="">No Manager</option>
              ${managers.map(m => `
                <option value="${m.id}">${escapeHtml(m.name)} (${m.role})</option>
              `).join('')}
            </select>
          </div>

          <div class="form-group">
            <label class="checkbox-label">
              <input type="checkbox" id="new-user-approver" />
              <span>Can approve expenses</span>
            </label>
          </div>

          <div id="add-user-error" class="error-message"></div>

          <div class="modal-actions">
            <button type="button" class="btn btn-secondary" id="cancel-add-user">Cancel</button>
          </div>
        </form>
      </div>
    </div>

    <!-- Edit User Modal -->
    <div id="edit-user-modal" class="modal" style="display: none;">
      <div class="modal-content">
        <div class="modal-header">
          <h3>Edit User Role</h3>
          <button class="modal-close" id="close-edit-modal">×</button>
        </div>
        <form id="edit-user-form">
          <input type="hidden" id="edit-user-id" />
          
          <div class="form-group">
            <label>User</label>
            <div id="edit-user-info" class="readonly-info"></div>
          </div>

          <div class="form-group">
            <label for="edit-user-role">Role</label>
            <select id="edit-user-role" required>
              <option value="${UserRoles.Employee}">Employee</option>
              <option value="${UserRoles.Manager}">Manager</option>
              <option value="${UserRoles.Admin}">Admin</option>
            </select>
          </div>

          <div class="form-group">
            <label for="edit-user-manager">Manager (Optional)</label>
            <select id="edit-user-manager">
              <option value="">No Manager</option>
              ${managers.map(m => `
                <option value="${m.id}">${escapeHtml(m.name)} (${m.role})</option>
              `).join('')}
            </select>
          </div>

          <div id="edit-user-error" class="error-message"></div>

          <div class="modal-actions">
            <button type="button" class="btn btn-secondary" id="cancel-edit-user">Cancel</button>
            <button type="submit" class="btn btn-primary">Update Role</button>
          </div>
        </form>
      </div>
    </div>
  `;

  setupAdminPanelListeners();
}

function setupAdminPanelListeners() {
  const addUserBtn = document.getElementById('add-user-btn');
  const addUserModal = document.getElementById('add-user-modal');
  const editUserModal = document.getElementById('edit-user-modal');
  const addUserForm = document.getElementById('add-user-form') as HTMLFormElement;
  const editUserForm = document.getElementById('edit-user-form') as HTMLFormElement;

  // Show add user modal
  addUserBtn?.addEventListener('click', () => {
    addUserModal!.style.display = 'flex';
  });

  // Close modals
  document.getElementById('close-add-modal')?.addEventListener('click', () => {
    addUserModal!.style.display = 'none';
  });
  document.getElementById('cancel-add-user')?.addEventListener('click', () => {
    addUserModal!.style.display = 'none';
  });
  document.getElementById('close-edit-modal')?.addEventListener('click', () => {
    editUserModal!.style.display = 'none';
  });
  document.getElementById('cancel-edit-user')?.addEventListener('click', () => {
    editUserModal!.style.display = 'none';
  });

  // Add user form
  addUserForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const errorDiv = document.getElementById('add-user-error')!;
    errorDiv.textContent = '';

    const data: CreateUserData = {
      name: (addUserForm.elements.namedItem('new-user-name') as HTMLInputElement).value,
      email: (addUserForm.elements.namedItem('new-user-email') as HTMLInputElement).value,
      password: (addUserForm.elements.namedItem('new-user-password') as HTMLInputElement).value,
      role: (addUserForm.elements.namedItem('new-user-role') as HTMLSelectElement).value as UserRole,
      managerId: (addUserForm.elements.namedItem('new-user-manager') as HTMLSelectElement).value || undefined,
      isApprover: (addUserForm.elements.namedItem('new-user-approver') as HTMLInputElement).checked
    };

    const result = authStore.createUser(data);

    if (result.success) {
      addUserModal!.style.display = 'none';
      addUserForm.reset();
      // Re-render admin panel
      const container = document.querySelector('.admin-panel')?.parentElement;
      if (container) renderAdminPanel(container);
    } else {
      errorDiv.textContent = result.error || 'Failed to create user';
    }
  });

  // Edit user buttons
  document.querySelectorAll('.edit-user-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const userId = (e.currentTarget as HTMLElement).dataset.id!;
      const users = authStore.getCompanyUsers();
      const user = users.find(u => u.id === userId);
      
      if (user) {
        (document.getElementById('edit-user-id') as HTMLInputElement).value = user.id;
        document.getElementById('edit-user-info')!.textContent = `${user.name} (${user.email})`;
        (document.getElementById('edit-user-role') as HTMLSelectElement).value = user.role;
        (document.getElementById('edit-user-manager') as HTMLSelectElement).value = user.managerId || '';
        editUserModal!.style.display = 'flex';
      }
    });
  });

  // Edit user form
  editUserForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const errorDiv = document.getElementById('edit-user-error')!;
    errorDiv.textContent = '';

    const userId = (editUserForm.elements.namedItem('edit-user-id') as HTMLInputElement).value;
    const role = (editUserForm.elements.namedItem('edit-user-role') as HTMLSelectElement).value as UserRole;
    const managerId = (editUserForm.elements.namedItem('edit-user-manager') as HTMLSelectElement).value || undefined;

    const result = authStore.updateUserRole(userId, role, managerId);

    if (result.success) {
      editUserModal!.style.display = 'none';
      // Re-render admin panel
      const container = document.querySelector('.admin-panel')?.parentElement;
      if (container) renderAdminPanel(container);
    } else {
      errorDiv.textContent = result.error || 'Failed to update user';
    }
  });

  // Close modals on background click
  addUserModal?.addEventListener('click', (e) => {
    if (e.target === addUserModal) {
      addUserModal.style.display = 'none';
    }
  });
  editUserModal?.addEventListener('click', (e) => {
    if (e.target === editUserModal) {
      editUserModal.style.display = 'none';
    }
  });
}

function escapeHtml(text: string): string {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}
