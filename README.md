# TaskFlow — Project Management OS

A Swiss-style, high-contrast project management web app — think a focused, opinionated take on Trello / Asana.

Built with **React 19 + Vite + Tailwind v4 + shadcn/ui** on the frontend and **FastAPI + MongoDB** on the backend.

---

## Features

- **JWT-based authentication** (Sign up · Sign in · Sign out) with `httpOnly` cookies **and** `Authorization: Bearer` token fallback.
- **Projects** — create projects (creator becomes Admin), invite teammates by email, assign roles (`admin` / `member`), remove members.
- **Tasks** — title, description, due date, priority (low / medium / high), assignee, status (`todo` / `in_progress` / `done`).
- **Kanban board** with native HTML5 drag-and-drop **+** dense list view.
- **Filters & search** — by status, priority, assignee, free-text on title/description.
- **Dashboard** — total projects, total tasks, by status, per user, overdue.
- **Role-based access** — Admins manage everything; Members can only update status on tasks assigned to them.
- **Swiss / high-contrast design system** — rounded-none, IBM Plex Sans + Cabinet Grotesk, International Klein Blue (`#002FA7`).

---

## Tech Stack

| Layer | Tech |
| --- | --- |
| Frontend | React 19, Vite 8, Tailwind CSS v4, shadcn/ui, lucide-react, sonner, axios, react-router 7 |
| Backend | FastAPI, Motor (async MongoDB), PyJWT, bcrypt, Pydantic v2 |
| Database | MongoDB |

---

## Project Structure

```
app/
├── backend/
│   ├── server.py          # FastAPI app — all auth, projects, tasks, dashboard endpoints
│   ├── requirements.txt
│   └── .env               # MONGO_URL, DB_NAME, JWT_SECRET, ADMIN_EMAIL, ADMIN_PASSWORD
├── frontend/
│   ├── index.html
│   ├── vite.config.js
│   ├── package.json
│   ├── .env               # REACT_APP_BACKEND_URL
│   └── src/
│       ├── main.jsx
│       ├── App.jsx
│       ├── index.css      # Tailwind v4 + theme tokens
│       ├── lib/api.js
│       ├── context/AuthContext.jsx
│       ├── components/
│       │   ├── ui/        # shadcn/ui primitives
│       │   └── app/       # Layout, ProtectedRoute, UI helpers
│       └── pages/         # Login, Signup, Dashboard, Projects, ProjectDetail
└── README.md
```

---

## Prerequisites

You'll need the following installed locally:

- **Node.js** ≥ 18.18 (recommend 20+)
- **Yarn** classic (`npm install -g yarn`) — do **not** use npm here
- **Python** ≥ 3.10
- **MongoDB** ≥ 6.0 running locally (default port `27017`), or a connection string to a hosted instance

> macOS quick install:
> ```bash
> brew install node yarn python@3.11 mongodb-community
> brew services start mongodb-community
> ```

> Ubuntu / Debian:
> ```bash
> sudo apt install -y nodejs python3 python3-venv mongodb
> sudo npm install -g yarn
> sudo systemctl start mongodb
> ```

---

## 1. Clone & Open

```bash
git clone <your-repo-url> taskflow
cd taskflow
```

---

## 2. Backend Setup

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate          # Windows: .venv\Scripts\activate
pip install -r requirements.txt
```

### Configure `backend/.env`

The repo ships with sensible defaults — adjust if needed:

```env
MONGO_URL="mongodb://localhost:27017"
DB_NAME="taskflow_db"
CORS_ORIGINS="http://localhost:3000"
JWT_SECRET="change-me-to-a-long-random-hex-string"
ADMIN_EMAIL="admin@taskflow.com"
ADMIN_PASSWORD="admin123"
```

> Generate a strong secret:
> ```bash
> python3 -c "import secrets; print(secrets.token_hex(32))"
> ```

### Run the backend

```bash
uvicorn server:app --reload --host 0.0.0.0 --port 8001
```

The API is now live at **http://localhost:8001** with all routes under `/api/*`.

On first boot the server seeds an admin account (`admin@taskflow.com` / `admin123` by default — change in `.env`).

Health check:
```bash
curl http://localhost:8001/api/auth/me   # → 401 (expected; you aren't logged in)
```

---

## 3. Frontend Setup

In a **new terminal**:

```bash
cd frontend
yarn install
```

### Configure `frontend/.env`

```env
REACT_APP_BACKEND_URL=http://localhost:8001
```

> The Vite config exposes any `REACT_APP_*` env var to the client, so this name is preserved for compatibility.

### Run the frontend

```bash
yarn start
```

This boots **Vite** at **http://localhost:3000** with hot-reload.

Open your browser → log in with the seeded admin, or click "Create one" to sign up a fresh account.

---

## 4. Production Build

```bash
cd frontend
yarn build           # outputs static files to frontend/build
yarn preview         # serves the built bundle on :3000 to verify
```

Serve `frontend/build` behind any static host (Nginx, Cloudflare Pages, Vercel, S3+CloudFront…) and run `uvicorn` (or gunicorn + uvicorn workers) behind a reverse proxy for the backend.

Make sure the production frontend's `REACT_APP_BACKEND_URL` points at your deployed API origin.

---

## API Reference (quick)

All endpoints are JSON and prefixed with `/api`.

### Auth
| Method | Path | Body | Notes |
| --- | --- | --- | --- |
| POST | `/api/auth/register` | `{ name, email, password }` | sets `access_token` cookie, returns `{ user, token }` |
| POST | `/api/auth/login` | `{ email, password }` | sets cookie, returns `{ user, token }` |
| POST | `/api/auth/logout` | — | clears cookie |
| GET  | `/api/auth/me` | — | requires auth |

### Users
| Method | Path | Notes |
| --- | --- | --- |
| GET | `/api/users` | list of users for assignment dropdowns |

### Projects
| Method | Path | Notes |
| --- | --- | --- |
| GET    | `/api/projects` | list projects the current user belongs to |
| POST   | `/api/projects` | `{ name, description }` |
| GET    | `/api/projects/{id}` | requires admin or member |
| DELETE | `/api/projects/{id}` | admin only |
| POST   | `/api/projects/{id}/members` | `{ email, role }` admin only |
| DELETE | `/api/projects/{id}/members/{member_id}` | admin only |

### Tasks
| Method | Path | Notes |
| --- | --- | --- |
| GET    | `/api/projects/{id}/tasks?status&priority&assignee_id&search` | filtered task list |
| POST   | `/api/projects/{id}/tasks` | admin only |
| PATCH  | `/api/tasks/{id}` | admin → all fields; assignee → status only |
| DELETE | `/api/tasks/{id}` | admin only |

### Dashboard
| Method | Path | Returns |
| --- | --- | --- |
| GET | `/api/dashboard` | `{ total_tasks, by_status, per_user, overdue, total_projects, my_tasks }` |

Authenticate via either the `access_token` cookie (set automatically by login/register) **or** an `Authorization: Bearer <token>` header.

---

## Troubleshooting

- **`ECONNREFUSED` from frontend** → backend isn't running, or `REACT_APP_BACKEND_URL` is wrong.
- **`401 Not authenticated`** → expected on `/api/auth/me` before login. After login, ensure cookies are being sent (axios `withCredentials: true` is already set).
- **CORS errors** → add your frontend origin to `CORS_ORIGINS` in `backend/.env`, comma-separated.
- **MongoDB connection error** → verify `mongod` is running on `:27017`, or update `MONGO_URL`.
- **Port 3000 already in use** → free the port or change Vite's `port` in `frontend/vite.config.js`.

---

## License

MIT — do whatever, just don't sue us.
