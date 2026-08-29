# Shop Ledger

A full-stack sales and expense ledger for small shops, built with React,
Node.js, Express, and MongoDB Atlas.

## Features

- Email/password registration and login
- Passwords protected with bcrypt and JWT sessions
- Separate private ledger data for every shop owner
- Add, edit, delete, search, and filter sales/expenses
- Daily and monthly reports with CSV export
- Product catalog with SKU, buying/selling price, stock value, and low-stock alerts
- Itemised billing with discount, GST/tax, customer details, and printable invoices
- Invoice sales automatically update inventory and the financial ledger
- Invoice cancellation restores stock and removes its linked ledger entry
- Sales targets, profit margin, charts, dark mode, and English/Tamil UI
- Forgot-password email flow
- Responsive landscape and mobile layouts

## Project structure

- `app/` — polished frontend and authentication screens
- `server/` — Express API, MongoDB access, JWT auth, and reset emails
- `server/.env.example` — backend environment-variable template

## Run locally on Windows

### 1. Configure the backend

Copy `server/.env.example` to `server/.env`. Replace `<db_password>` in
`MONGODB_URI` with the MongoDB Atlas database-user password. Keep `.env`
private and never upload it.

Generate a long random value for `JWT_SECRET`. SMTP settings are only required
for real forgot-password emails.

### 2. Start the backend

```powershell
cd server
npm install
npm run dev
```

The API runs at `http://localhost:5000`.

### 3. Start the frontend

Open a second terminal in the project root:

```powershell
npm install
npm run dev:windows
```

Open `http://localhost:5173`.

## API routes

- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/auth/me`
- `POST /api/auth/forgot-password`
- `POST /api/auth/reset-password`
- `GET /api/transactions`
- `POST /api/transactions`
- `PATCH /api/transactions/:id`
- `DELETE /api/transactions/:id`
- `GET /api/products`
- `POST /api/products`
- `PATCH /api/products/:id`
- `DELETE /api/products/:id`
- `GET /api/invoices`
- `POST /api/invoices`
- `DELETE /api/invoices/:id`

## Security

The MongoDB connection string, JWT secret, and SMTP password are server-only
environment variables. Transactions store an authenticated `userId`, and every
read/update/delete query filters by that user ID.
