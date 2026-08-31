require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');

const paymentsRoutes = require('./routes/payments');
const dashboardRoutes = require('./routes/dashboard');
const adminAuthRoutes = require('./routes/adminAuth');
const startReminderJob = require('./jobs/reminders');

const app = express();

app.use(cors());
app.use(express.static(path.join(__dirname, 'public')));

// The Paystack webhook route needs the RAW request body to verify the
// signature, so it must be mounted BEFORE express.json() and given raw().
app.use('/api/payments/webhook/paystack', express.raw({ type: 'application/json' }));

// Everything else can use normal JSON parsing.
app.use(express.json());

app.use('/api/payments', paymentsRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/admin', adminAuthRoutes);

app.get('/health', (req, res) => res.json({ status: 'ok' }));

// Start the daily reminder cron job
startReminderJob();

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`School fee app running on http://localhost:${PORT}`);
});
