<div align="center">

# TeamFlow

**A full-stack team project management app: workspaces, projects, Kanban boards and an activity log, built with Next.js and MongoDB.**

[**Live demo**](https://teamflow-ashy.vercel.app) · [Report a bug](https://github.com/Ayesha-shafi12/teamflow/issues)

![Next.js](https://img.shields.io/badge/Next.js_16-000000?style=flat&logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React-20232A?style=flat&logo=react&logoColor=61DAFB)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-0F172A?style=flat&logo=tailwindcss&logoColor=38BDF8)
![MongoDB](https://img.shields.io/badge/MongoDB-023430?style=flat&logo=mongodb&logoColor=00ED64)
![Vercel](https://img.shields.io/badge/Deployed_on_Vercel-000000?style=flat&logo=vercel&logoColor=white)

</div>

---

## Features

**Authentication**
- Register and log in with email and password
- Passwords hashed with **bcrypt**; sessions use a signed **JWT** stored in an **httpOnly cookie**
- Route protection with a Next.js **proxy** (middleware) plus server-side checks on every page and API

**Workspaces and team members**
- Every user gets a workspace automatically
- The owner can add teammates by email and remove them
- Users can belong to several workspaces and switch between them
- Role-based permissions (owner / member), enforced on the server

**Projects and tasks**
- Create, edit and delete projects (delete also removes the project's tasks)
- Tasks with title, description, priority, status, due date and assignee
- **Drag-and-drop Kanban board** (To Do / In Progress / Done) with optimistic updates
- Progress bar on every project (tasks done ÷ total)

**Overview and search**
- Dashboard with live stats: total projects, total tasks, completed, overdue
- "Upcoming tasks" assigned to you, soonest first
- Tasks page with filters: My Tasks, All, Overdue, Done
- Search across project and task names and descriptions (press `/` to focus)

**Activity log**
- Records who created, moved, updated or deleted what, and when
- Shared by everyone in the workspace

**Settings and UI**
- Change your name and password, rename the workspace (owner only)
- Dark mode, toast notifications, loading skeletons, error and 404 pages
- Responsive layout with a mobile menu

---

## Tech stack

| Area | Technology |
|---|---|
| Framework | Next.js 16 (App Router, Server Components, Route Handlers) |
| Language | JavaScript (ES modules) |
| UI | React, Tailwind CSS v4, shadcn/ui (Radix UI), lucide-react icons |
| Drag and drop | @dnd-kit/core |
| Notifications / theme | sonner, next-themes |
| Database | MongoDB Atlas with Mongoose |
| Auth | jose (JWT), bcryptjs |
| Hosting | Vercel (auto-deploys from GitHub) |

---

## How it works

```
Browser (Client Components: forms, drag and drop, dialogs)
   │  fetch("/api/...")
   ▼
Route Handlers   app/api/**/route.js   → check session, validate input, return JSON
   │
Helpers          lib/                  → auth, current workspace, activity logging
   │
Models           models/               → Mongoose schemas
   │
MongoDB Atlas
```

Server Components (the pages) read from MongoDB directly, without calling the API. API routes are only used for actions the browser performs.

### Data model

```
User ──< Workspace.members (role: owner | member) >── Workspace
Workspace ──< Project ──< Task
Workspace ──< Activity
```

### Security

- Every API route checks the session itself and returns **401** if not logged in
- Every database query is filtered by the current **workspace** (multi-tenancy)
- Owner-only actions return **403** for other members
- IDs from URLs are validated before querying
- Search input is regex-escaped to prevent injection and ReDoS
- Secrets live in environment variables, never in the code

### API endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/auth/register` | Create an account |
| POST | `/api/auth/login` | Log in, set the session cookie |
| POST | `/api/auth/logout` | Log out |
| POST | `/api/projects` | Create a project |
| PATCH / DELETE | `/api/projects/[id]` | Edit / delete a project |
| POST | `/api/projects/[id]/tasks` | Create a task |
| PATCH / DELETE | `/api/tasks/[id]` | Edit, move or delete a task |
| POST / DELETE | `/api/workspace/members` | Add / remove a member (owner only) |
| POST | `/api/workspace/switch` | Change the active workspace |
| PATCH | `/api/workspace` | Rename the workspace (owner only) |
| PATCH | `/api/account/profile` | Change name |
| PATCH | `/api/account/password` | Change password |
| GET | `/api/health` | Check the database connection |

---

## Getting started

### Requirements

- Node.js 20 or newer
- A free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster

### 1. Clone and install

```bash
git clone https://github.com/Ayesha-shafi12/teamflow.git
cd teamflow
npm install
```

### 2. Environment variables

Create a file named `.env.local` in the project root:

```env
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=a_long_random_string
```

Generate a secret with:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

### 3. Run

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000), register an account and create your first project.

---

## Project structure

```
app/
├── (auth)/            login and register pages
├── (dashboard)/       dashboard, projects, tasks, members, activity, settings, search
│   └── projects/[id]/ project page with the Kanban board
└── api/               route handlers (REST API)
components/
├── ui/                shadcn/ui components
├── dashboard/         sidebar, top bar, menus
├── projects/          project cards and dialogs
├── tasks/             Kanban board, task cards and dialogs
└── members/           member management
lib/                   database connection, auth, helpers
models/                Mongoose models
proxy.js               route protection
```

---

## Roadmap

- [ ] Task details with comments
- [ ] Notifications
- [ ] Email invitations for people without an account
- [ ] Automated tests (Vitest, Playwright)
- [ ] TypeScript

---

## Author

**Ayesha Shafi**: [GitHub](https://github.com/Ayesha-shafi12)
