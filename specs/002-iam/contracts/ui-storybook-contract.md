# Contract: UI Storybook Components — IAM

## Purpose

Define the Storybook-documented UI component contracts for all IAM-related components in `packages/ui`. All components are built **Storybook-first**: stories are reviewed and approved before integration into `apps/web`. Extends the base UI contract from `specs/001-init-architecture-spec/contracts/ui-storybook-contract.md`.

## Conventions

- **Pattern**: Meta + StoryObj with `autodocs` tag (matching existing Button component pattern)
- **Design Tokens**: All components use shared design tokens from Tailwind config. Hardcoded ad-hoc color/spacing values are forbidden (FR-014, FR-024).
- **Accessibility**: WCAG 2.1 AA contrast. Full keyboard navigation. Visible focus states. Semantic HTML first, ARIA only when native semantics are insufficient (FR-015, FR-016, FR-025).
- **Reduced Motion**: All animations MUST respect `prefers-reduced-motion` (NFR-007, NFR-008).

---

## Component: LoginForm

**Package**: `packages/ui/src/components/LoginForm.tsx`
**Stories**: `packages/ui/src/components/LoginForm.stories.tsx`

### Props

```typescript
interface LoginFormProps {
  onSubmit: (data: { email: string; password: string }) => void | Promise<void>;
  isLoading?: boolean;
  error?: string | null;
  isPendingApproval?: boolean;
}
```

### Required Storybook States

| State           | Description                                               | Props                              |
| --------------- | --------------------------------------------------------- | ---------------------------------- |
| Default         | Empty form with email + password fields and submit button | `{}`                               |
| Hover           | Interactive hover state on inputs and button              | Interaction story                  |
| FocusVisible    | Visible focus ring on all interactive controls            | Interaction story                  |
| Disabled        | Submit button disabled (e.g., empty fields)               | Internal logic                     |
| Loading         | Submit button shows spinner, inputs disabled              | `{ isLoading: true }`              |
| Error           | Error message displayed below form                        | `{ error: "Invalid credentials" }` |
| PendingApproval | Specific message for accounts awaiting approval           | `{ isPendingApproval: true }`      |

### Keyboard Navigation

- Tab order: email → password → submit button
- Enter key submits the form when focused on any field
- Error messages are announced to screen readers via `role="alert"`

---

## Component: RegisterForm

**Package**: `packages/ui/src/components/RegisterForm.tsx`
**Stories**: `packages/ui/src/components/RegisterForm.stories.tsx`

### Props

```typescript
interface RegisterFormProps {
  onSubmit: (data: {
    username: string;
    email: string;
    password: string;
    firstName: string;
    lastName: string;
  }) => void | Promise<void>;
  isLoading?: boolean;
  error?: string | null;
  isSuccess?: boolean;
  requiresApproval?: boolean;
}
```

### Required Storybook States

| State                       | Description                                                      | Props                                          |
| --------------------------- | ---------------------------------------------------------------- | ---------------------------------------------- |
| Default                     | Empty registration form with all fields                          | `{}`                                           |
| Hover                       | Interactive hover state on inputs and button                     | Interaction story                              |
| FocusVisible                | Visible focus ring on all interactive controls                   | Interaction story                              |
| Disabled                    | Submit button disabled (e.g., incomplete fields)                 | Internal logic                                 |
| Loading                     | Submit button shows spinner, inputs disabled                     | `{ isLoading: true }`                          |
| Error                       | Error message displayed below form                               | `{ error: "Email already exists" }`            |
| Success (Awaiting Approval) | Confirmation screen: "Registration submitted, awaiting approval" | `{ isSuccess: true, requiresApproval: true }`  |
| Success (Immediate)         | Confirmation screen: "Registration successful"                   | `{ isSuccess: true, requiresApproval: false }` |

### Keyboard Navigation

- Tab order: username → email → password → firstName → lastName → submit button
- Enter key submits the form when focused on any field
- Error messages announced via `role="alert"`

---

## Component: TopBar

**Package**: `packages/ui/src/components/TopBar.tsx`
**Stories**: `packages/ui/src/components/TopBar.stories.tsx`

### Props

```typescript
interface TopBarProps {
  user: {
    firstName?: string;
    username: string;
  };
  onLogout: () => void;
  onToggleSidebar?: () => void;
  isLoading?: boolean;
}
```

### Required Storybook States

| State              | Description                                                        | Props                                                               |
| ------------------ | ------------------------------------------------------------------ | ------------------------------------------------------------------- |
| Default            | Displays user's firstName (or username fallback) and logout button | `{ user: { firstName: "John", username: "john" }, onLogout: fn() }` |
| Loading            | Skeleton placeholder for user name                                 | `{ isLoading: true, user: { username: "" }, onLogout: fn() }`       |
| Collapsed (Mobile) | Responsive layout with hamburger menu toggle                       | Viewport resize in story                                            |
| Username Fallback  | Shows username when firstName is absent                            | `{ user: { username: "johndoe" }, onLogout: fn() }`                 |

### Keyboard Navigation

- Logout button is focusable and activatable via Enter/Space
- Sidebar toggle (if present) is focusable
- All interactive elements have visible focus states

---

## Component: Sidebar

**Package**: `packages/ui/src/components/Sidebar.tsx`
**Stories**: `packages/ui/src/components/Sidebar.stories.tsx`

### Props

```typescript
interface NavItem {
  label: string;
  icon: string;
  href: string;
  active?: boolean;
}

interface SidebarProps {
  navItems: NavItem[];
  isCollapsed?: boolean;
  onToggleCollapse?: () => void;
}
```

### Required Storybook States

| State       | Description                               | Props                                        |
| ----------- | ----------------------------------------- | -------------------------------------------- |
| Expanded    | Full labels + icons + toggle control      | `{ navItems: [...], isCollapsed: false }`    |
| Collapsed   | Icons only + toggle control               | `{ navItems: [...], isCollapsed: true }`     |
| Active-Link | One nav item highlighted as current route | `{ navItems: [{ ..., active: true }, ...] }` |
| Empty       | No navigation items (edge case)           | `{ navItems: [] }`                           |

### Keyboard Navigation

- All nav links are focusable and follow natural tab order
- Toggle collapse is a button, activatable via Enter/Space
- Active link state is visually distinct (not just color — also underline/bold/border)
- Collapsed/expanded state persists across page navigations (session storage)

---

## Component: DashboardLayout

**Package**: `packages/ui/src/components/DashboardLayout.tsx`
**Stories**: `packages/ui/src/components/DashboardLayout.stories.tsx`

### Props

```typescript
interface DashboardLayoutProps {
  user: TopBarProps['user'];
  navItems: NavItem[];
  onLogout: () => void;
  children: React.ReactNode;
  isSidebarCollapsed?: boolean;
  onToggleSidebar?: () => void;
}
```

### Required Storybook States

| State             | Description                                        | Props                               |
| ----------------- | -------------------------------------------------- | ----------------------------------- |
| Default           | TopBar + expanded Sidebar + content slot           | Full props with children content    |
| Sidebar-Collapsed | TopBar + collapsed Sidebar + expanded content area | `{ isSidebarCollapsed: true, ... }` |

### Composition

- `DashboardLayout` composes `TopBar` and `Sidebar` internally
- Content is rendered via `children` prop (slot pattern)
- Layout uses CSS Grid / Flexbox with design tokens for spacing
- Responsive: Sidebar collapses to overlay on mobile viewports

---

## Integration Pages in `apps/web`

> These are NOT Storybook components. They consume the UI components above.

| Page            | Route              | Auth                                    | Components Used                                |
| --------------- | ------------------ | --------------------------------------- | ---------------------------------------------- |
| Login           | `/login`           | Public (redirect if authed)             | `LoginForm`                                    |
| Register        | `/register`        | Public (redirect if authed)             | `RegisterForm`                                 |
| Dashboard       | `/dashboard`       | Protected (redirect if not authed)      | `DashboardLayout` → `TopBar` + `Sidebar`       |
| Change Password | `/change-password` | Protected (forced if `passwordExpired`) | Inline form (or dedicated component in future) |

---

## Shared Types (packages/types)

```typescript
// packages/types/src/auth.ts
export interface LoginInput {
  email: string;
  password: string;
}
export interface RegisterInput {
  username: string;
  email: string;
  password: string;
  firstName: string;
  lastName: string;
}
export interface LoginResponse {
  accessToken: string;
  refreshToken: string;
  passwordExpired: boolean;
}
export interface RegisterResponse {
  success: boolean;
  message: string;
  requiresApproval: boolean;
}

// packages/types/src/iam.ts
export interface UserDto {
  id: string;
  username: string;
  email: string;
  firstName: string;
  lastName: string;
  status: string;
  roleId: string;
  createdAt: string;
}
export interface RoleDto {
  id: string;
  name: string;
  description: string | null;
  isSystem: boolean;
}
export interface SystemConfigDto {
  id: string;
  key: string;
  value: string;
  updatedAt: string;
}
export interface NavItem {
  label: string;
  icon: string;
  href: string;
  active?: boolean;
}
```
