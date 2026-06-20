# Pointage API — Backend

Express + MongoDB REST API for the pointage app.

## Prerequisites

- **Node.js** ≥ 18
- **MongoDB** running locally on port 27017 (or set `MONGO_URI` to a remote/Atlas instance)

### Install MongoDB on macOS

```bash
brew tap mongodb/brew
brew install mongodb-community
brew services start mongodb-community
```

Or use [MongoDB Atlas](https://www.mongodb.com/atlas) (free tier) and set `MONGO_URI` in `.env` to your connection string.

## Setup

```bash
cd backend
npm install
cp .env.example .env   # then edit values
npm run seed           # loads 5 users + 30 days of pointages
npm run dev            # starts the API on port 5000
```

## Demo accounts (after seeding)

| Role     | Email                | Password   |
|----------|----------------------|------------|
| Admin    | `admin@pointage.ma`  | `admin123` |
| Employé  | `ali@pointage.ma`    | `emp123`   |
| Employé  | `sara@pointage.ma`   | `emp123`   |
| Employé  | `karim@pointage.ma`  | `emp123`   |
| Employé  | `fatima@pointage.ma` | `emp123`   |

## Endpoints

All routes are prefixed with `/api`.

### Auth
- `POST /auth/login` — `{ email, password }` → `{ user, token }`
- `POST /auth/register` — same body, creates a user
- `GET  /auth/me` — current user (requires Bearer token)

### Users (admin only)
- `GET    /users` — list employees
- `POST   /users` — create employee
- `DELETE /users/:id` — delete employee

### Pointages
- `GET  /pointages?date=YYYY-MM-DD&user_id=...&month=YYYY-MM`
- `GET  /pointages/today` — today's pointages for current user
- `POST /pointages` — `{ date, heure, type, latitude, longitude }`

### Congés
- `GET    /conges?user_id=...&statut=...`
- `POST   /conges` — `{ date_debut, date_fin, type, motif }`
- `PUT    /conges/:id` — `{ statut }` (admin only)
- `DELETE /conges/:id` — own request, or admin

### Stats
- `GET /stats`    — dashboard stats (admin only)
- `GET /stats/me` — personal stats (current user)

## Auth header format

```
Authorization: Bearer <jwt_token>
```

The token is returned by `POST /auth/login` and expires in 7 days (configurable via `JWT_EXPIRE`).
