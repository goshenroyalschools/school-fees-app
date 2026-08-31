[08:23, 31/08/2026] Temitope Olusanya: require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');

const paymentsRoutes = require('./payments');
const dashboardRoutes = require('./dashboard');
const adminAuthRoutes = require('./adminAuth');
const startReminderJob = require('./reminders');

const app = express();

app.use(cors());

// The Paystack webhook route needs the RAW request body to verify the
// signature, so it must be mounted BEFORE express.json() and given raw().
app.use('/api/payments/webhook/paystack', express.raw({ type: 'application/json' }));

// Everything else can use normal JSON parsing.
app.use(express.json());

app.use('/api/payments', paymentsRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/admin', adminAuthRoutes);

// Serve the parent and admin pages (now at the repo root)
app.get('/', (req, res) => res.sendFile(path.join(__dirname, 'index.html')));
app.get('/admin.html', (req, res) => res.sendFile(path.join(__dirname, 'admin.html')));

app.get('/health', (req, res) => res.json({ status: 'ok' }));

// Start the daily reminder cron job
startReminderJob();

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(School fee app running on http://localhost:${PORT});
});
[08:36, 31/08/2026] Temitope Olusanya: require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');

const paymentsRoutes = require('./payments');
const dashboardRoutes = require('./dashboard');
const adminAuthRoutes = require('./adminAuth');
const startReminderJob = require('./reminders');

const app = express();

app.use(cors());

// The Paystack webhook route needs the RAW request body to verify the
// signature, so it must be mounted BEFORE express.json() and given raw().
app.use('/api/payments/webhook/paystack', express.raw({ type: 'application/json' }));

// Everything else can use normal JSON parsing.
app.use(express.json());

app.use('/api/payments', paymentsRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/admin', adminAuthRoutes);

// Serve the parent and admin pages (now at the repo root)
app.get('/', (req, res) => res.sendFile(path.join(__dirname, 'index.html')));
app.get('/admin.html', (req, res) => res.sendFile(path.join(__dirname, 'admin.html')));

app.get('/health', (req, res) => res.json({ status: 'ok' }));

// Start the daily reminder cron job
startReminderJob();

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(School fee app running on http://localhost:${PORT});
});
