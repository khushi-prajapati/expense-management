# 💰 Expense Manager

A modern multi-user expense tracking application with company management, role-based access control, and multi-currency support, built with TypeScript and Vite.

## Features

### 🏢 Company Management
- **Company Creation** - Automatically created during signup with country and currency selection
- **Multi-Currency Support** - 10+ currencies (INR, USD, GBP, EUR, JPY, AUD, CAD, SGD, AED, CNY)
- **Country-Based Setup** - Currency automatically set based on selected country
- **Company Isolation** - Each company's data is completely separate

### 🔐 Authentication & Role-Based Access
- **Admin Role** - Full access to create users, assign roles, and manage team
- **Manager Role** - Can be assigned to oversee employees
- **Employee Role** - Standard user with expense tracking capabilities
- **Company Signup** - Creates company and admin user in one step
- **User Login** - Secure login with email and password validation
- **Session Management** - Stays logged in during browser session
- **User Isolation** - Each user sees only their own expenses within their company

### 👥 User Management (Admin Only)
- **Create Employees** - Add new employees to the company
- **Create Managers** - Add managers who can oversee employees
- **Assign Roles** - Change user roles between Admin, Manager, and Employee
- **Manager Relationships** - Assign managers to employees for organizational hierarchy
- **User Overview** - View all company users with their roles and managers
- **Email Validation** - Prevent duplicate emails across the company

### 💸 Expense Management
- **Add Expenses** - Track expenses with description, amount, category, and date
- **Edit Expenses** - Update existing expense details
- **Delete Expenses** - Remove expenses with confirmation
- **Search & Filter** - Find expenses by description or category
- **Category Tags** - 7 categories (Food, Transport, Shopping, Entertainment, Bills, Health, Other)
- **Real-time Stats** - See total expenses and count in selected currency
- **Currency Display** - All amounts shown in company's currency

### 🎨 User Interface
- **Tab Navigation** - Admins can switch between Expenses and User Management
- **Modern Design** - Clean, professional UI with smooth animations
- **Dark Mode** - Automatic dark mode based on system preference
- **Responsive** - Works on desktop, tablet, and mobile
- **Role Badges** - Visual indicators for user roles (Admin, Manager, Employee)
- **Color-coded Categories** - Visual badges for quick category identification
- **Smart Date Display** - Shows "Today", "Yesterday", or formatted dates

## Tech Stack

- **TypeScript** - Type-safe development
- **Vite** - Fast build tool and dev server
- **Vanilla JS** - No framework dependencies
- **CSS3** - Modern styling with CSS variables
- **LocalStorage** - Client-side data persistence
- **SessionStorage** - Session management

## Getting Started

### Prerequisites
- Node.js (v16 or higher)
- npm or pnpm

### Installation

1. Clone the repository or navigate to the project directory

2. Install dependencies:
```bash
npm install
```

3. Start the development server:
```bash
npm run dev
```

4. Open your browser to the URL shown (usually `http://localhost:5173`)

### Build for Production

```bash
npm run build
```

The built files will be in the `dist` directory.

## Project Structure

```
src/
├── authTypes.ts       # Auth types (User, Company, Roles)
├── authStore.ts       # Authentication & user management logic
├── authUI.ts          # Login and signup UI components
├── adminPanel.ts      # Admin user management UI
├── countries.ts       # Country and currency data
├── types.ts           # Expense type definitions
├── expenseStore.ts    # Expense management logic
├── main.ts            # Main app logic, routing & tabs
├── style.css          # All styles (auth, admin, expenses)
└── vite-env.d.ts      # Vite type definitions
```

## How It Works

### Authentication Flow

1. **First Visit**: User sees login page
2. **Company Signup**: 
   - Enter company name and select country (sets currency)
   - Create admin user account
   - Company and admin auto-created
   - Auto-login as admin
3. **Login**: User enters credentials → Validated → Redirected based on role
4. **Session**: Uses sessionStorage to maintain login state and company context
5. **Logout**: Clears session and returns to login page

### Role-Based Workflow

#### Admin Users
- Access to both **Expenses** and **User Management** tabs
- Can create employees and managers
- Can assign and change user roles
- Can define manager-employee relationships
- Full company oversight

#### Manager Users
- Access to **Expenses** tab
- Can track their own expenses
- Visible in manager assignment dropdown for employees

#### Employee Users
- Access to **Expenses** tab only
- Can track their own expenses
- Can be assigned to a manager

### Data Storage

- **Companies**: Stored in `localStorage` with country and currency
- **Users**: Stored in `localStorage` with hashed passwords, roles, and company association
- **Expenses**: Stored in `localStorage` with `userId` and `companyId` for isolation
- **Session**: Current user and company stored in `sessionStorage`

### Security Notes

⚠️ **Important**: This is a client-side demo application. The password hashing is basic and NOT suitable for production. For production apps:
- Use a backend server
- Implement proper authentication (OAuth, JWT)
- Hash passwords with bcrypt or similar on the server
- Use HTTPS
- Never store sensitive data in localStorage

## Usage Guide

### Creating a Company Account (First User)

1. Click "Sign up" on the login page
2. Enter your **Company Name** (e.g., "Acme Corp")
3. Select your **Country** (this sets the currency automatically)
4. Enter your **Admin Full Name**
5. Enter your **Admin Email** and **Password** (min 6 characters)
6. Confirm your password
7. Click "Create Company & Admin Account"
8. You'll be automatically logged in as the company admin

### Admin: Managing Users

1. Click the **"👥 User Management"** tab
2. Click **"+ Add User"**
3. Fill in the user details:
   - Full Name
   - Email (must be unique)
   - Password
   - Role (Employee or Manager)
   - Manager (optional - assign a manager)
4. Click **"Create User"**

### Admin: Changing User Roles

1. Go to the **User Management** tab
2. Click the **⚙️** icon on any user card
3. Select the new role (Admin, Manager, or Employee)
4. Optionally assign or change their manager
5. Click **"Update Role"**

### Adding an Expense

1. Go to the **💸 Expenses** tab
2. Fill in the description (e.g., "Groceries")
3. Enter the amount (in your company's currency)
4. Select a category
5. Choose the date
6. Click **"Add Expense"**

### Editing an Expense

1. Click the ✏️ edit icon on any expense
2. The form will populate with the expense data
3. Make your changes
4. Click **"Update Expense"**

### Searching & Filtering

- Use the search box to find expenses by description
- Use the category dropdown to filter by category
- Both filters work together

### Logging Out

1. Click the **"Logout"** button in the top right
2. Confirm the logout
3. You'll be redirected to the login page

## Browser Compatibility

- Chrome/Edge (latest)
- Firefox (latest)
- Safari (latest)
- Opera (latest)

## Development

### Type Checking

```bash
npx tsc --noEmit
```

### Preview Production Build

```bash
npm run preview
```

## Future Enhancements

Potential features to add:
- **Export expenses** as CSV/JSON
- **Monthly/weekly expense reports** with filtering
- **Budget tracking** and alerts per category or overall
- **Receipt image uploads** for expense documentation
- **Charts and visualizations** (pie charts for categories, line charts for trends)
- **Recurring expenses** (monthly subscriptions, etc.)
- **Tags/custom categories** beyond the default 7
- **Data backup and restore** functionality
- **Manager dashboard** to view team expenses
- **Approval workflows** for expense approval by managers
- **Expense limits** per user or category
- **Multi-company support** for accounting firms
- **API integration** with accounting software
- **Email notifications** for user creation, approvals, etc.

## License

This is a demo project for educational purposes.

## Author

Built with TypeScript + Vite
