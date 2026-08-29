# Shop Ledger

A full-stack sales and expense ledger for small shops, built with React,
Node.js, Express, and MongoDB Atlas.

- **Live deployment:** https://shop-ledger-aashika-preview.steady-maple-2885.chatgpt.site
- **Backend API:** https://shop-ledger-4e08.onrender.com
- **GitHub repository:** https://github.com/aashikaanbu-hue/shop-ledger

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
- Customer directory with purchase totals, credit balances, and payment collection
- Supplier directory with GST/contact details, balances, and payment tracking
- Supplier purchase entry with automatic stock inward and cost-price updates
- Paid, part-paid, and pending purchase status with linked ledger expenses
- Advanced business dashboard with gross/net profit, receivables, payables, and inventory valuation
- Best-selling products, top customers, category sales, low-stock watchlist, and date-range trends
- Analytics CSV export and printable PDF business report
- Sales targets, profit margin, charts, dark mode, and English/Tamil UI
- Forgot-password email flow
- Account-wise shop profile with logo, address, contact, GSTIN, and invoice defaults
- Custom invoice prefix, default tax, and branded printable/PDF invoices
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

Generate a long random value for `JWT_SECRET`. For real forgot-password emails,
create a verified Brevo sender and configure `BREVO_API_KEY`, `EMAIL_FROM`, and
`EMAIL_FROM_NAME`. The older SMTP variables remain available as a fallback.

### Production forgot-password email

Add these server-only variables to the Render web service. Never commit the API
key to GitHub or paste it into frontend code.

```text
BREVO_API_KEY=<your Brevo API key>
EMAIL_FROM=<your verified Brevo sender email>
EMAIL_FROM_NAME=Shop Ledger
PUBLIC_APP_URL=https://shop-ledger-aashika-preview.steady-maple-2885.chatgpt.site
```

The API stores only a SHA-256 hash of each one-time reset token. Reset links
expire after 30 minutes and are removed after a successful password change.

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

## Deploy the frontend on Render

Create a **Static Site** from this repository and use:

```text
Build Command: npm install && npm run build:render
Publish Directory: render-dist
```

After Render creates the frontend URL, add that exact origin to the backend
service's comma-separated `CLIENT_URLS` value and use it as `PUBLIC_APP_URL`.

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
- `GET /api/customers`
- `POST /api/customers`
- `PATCH /api/customers/:id`
- `POST /api/customers/:id/payment`
- `DELETE /api/customers/:id`
- `GET /api/suppliers`
- `POST /api/suppliers`
- `PATCH /api/suppliers/:id`
- `POST /api/suppliers/:id/payment`
- `DELETE /api/suppliers/:id`
- `GET /api/purchases`
- `POST /api/purchases`
- `DELETE /api/purchases/:id`
- `GET /api/analytics?from=YYYY-MM-DD&to=YYYY-MM-DD`
- `GET /api/profile`
- `PUT /api/profile`

## Security

The MongoDB connection string, JWT secret, Brevo API key, and SMTP password are
server-only environment variables. Transactions store an authenticated `userId`, and every
read/update/delete query filters by that user ID.
