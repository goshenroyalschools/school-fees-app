# School Fee Management App

A simple app where parents pay school fees via Paystack, payments are confirmed
instantly through a webhook, and the school gets an alert + live dashboard.

## How it works

1. Parent opens `/index.html`, taps **Pay Now**
2. Backend creates a pending payment record and redirects to Paystack checkout
3. Parent pays on Paystack's secure page
4. Paystack calls your `/api/payments/webhook/paystack` endpoint the instant it succeeds
5. Backend verifies the signature, marks the payment `success`, updates the fee balance, and emails you an alert
6. Admin dashboard (`/admin.html`) shows live payment status

## Setup

### 1. Install dependencies
```bash
npm install
```

### 2. Configure environment
```bash
cp .env.example .env
```
Fill in:
- `DATABASE_URL` — your Postgres connection string
- `PAYSTACK_SECRET_KEY` / `PAYSTACK_PUBLIC_KEY` — from your Paystack dashboard (Settings → API Keys)
- `JWT_SECRET` — any long random string
- `SMTP_*` — for admin/parent email alerts (optional in dev; logs to console if left blank)

Also put your Paystack **public** key into `public/index.html`... actually it's read from
the backend response, so no frontend edit needed for the demo, but for production wire
`PAYSTACK_PUBLIC_KEY` into the inline JS setup if you switch to the inline popup instead
of hosted checkout.

### 3. Create the database
```bash
createdb school_fees        # or create it however you normally manage Postgres
npm run init-db             # creates all tables from db/schema.sql
```

### 4. Create your admin login
```bash
npm run create-admin
```
Follow the prompts. This is intentionally a CLI script, not a public signup route.

### 5. Add test data
Insert a parent, student, and fee row so there's something to pay:
```sql
INSERT INTO parents (name, email, phone, password_hash) VALUES ('Jane Doe', 'parent@example.com', '08000000000', 'x');
INSERT INTO students (name, class, parent_id) VALUES ('John Doe', 'JSS1', 1);
INSERT INTO fees (student_id, term, amount_due, due_date) VALUES (1, '2026 Term 1', 50000, '2026-09-30');
```

### 6. Run the server
```bash
npm start
```
Visit `http://localhost:3000` (parent payment page) and `http://localhost:3000/admin.html` (dashboard).

## Connecting Paystack's webhook

Paystack needs to reach your webhook URL over the public internet, so localhost won't
work directly. For local testing, use a tunnel:
```bash
npx localtunnel --port 3000
# or: ngrok http 3000
```
Then in the Paystack dashboard → Settings → API Keys & Webhooks, set the webhook URL to:
```
https://your-tunnel-url.com/api/payments/webhook/paystack
```
Once deployed to a real server, use your production domain instead.

## Project structure
```
school-fee-app/
├── server.js              # app entry point
├── db/
│   ├── schema.sql          # table definitions
│   ├── pool.js             # Postgres connection
│   ├── init.js             # run schema.sql
│   └── create-admin.js     # CLI to create admin login
├── routes/
│   ├── payments.js         # initialize payment, check status, webhook
│   ├── dashboard.js        # admin fee/payment overview
│   └── adminAuth.js        # admin login
├── middleware/
│   └── requireAuth.js      # JWT auth guard
├── jobs/
│   ├── notify.js           # email alerts
│   └── reminders.js        # daily unpaid-fee reminder cron job
└── public/
    ├── index.html           # parent payment page
    └── admin.html            # admin dashboard
```

## Notes / next steps
- This uses Paystack's **hosted checkout** (redirect flow) rather than the inline popup,
  since it's simpler to secure — the reference is generated server-side either way.
- Parent login/registration isn't built yet — `index.html` currently hardcodes a demo
  parent email and fee ID. You'll want a parents login flow before going live.
- Consider adding SMS alerts (Termii/Twilio) alongside email for faster admin notifications.
- Always test with Paystack's **test mode** keys before switching to live keys.
