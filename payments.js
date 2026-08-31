const express = require('express');
const crypto = require('crypto');
const axios = require('axios');
const pool = require('../db/pool');
const { notifyAdmin } = require('../jobs/notify');

const router = express.Router();

// 1. Parent app calls this to start a payment.
// Generating the reference server-side prevents tampering from the browser.
router.post('/initialize', async (req, res) => {
  const { fee_id, email } = req.body;
  if (!fee_id || !email) {
    return res.status(400).json({ error: 'fee_id and email are required' });
  }

  try {
    const feeResult = await pool.query('SELECT * FROM fees WHERE id = $1', [fee_id]);
    const fee = feeResult.rows[0];
    if (!fee) return res.status(404).json({ error: 'Fee record not found' });

    const balance = Number(fee.amount_due) - Number(fee.amount_paid);
    if (balance <= 0) return res.status(400).json({ error: 'Fee already paid in full' });

    const reference = `FEE-${fee_id}-${Date.now()}`;

    // Record a pending payment row before redirecting to Paystack
    await pool.query(
      `INSERT INTO payments (fee_id, reference, amount, status) VALUES ($1, $2, $3, 'pending')`,
      [fee_id, reference, balance]
    );

    // Ask Paystack to initialize the transaction
    const paystackRes = await axios.post(
      'https://api.paystack.co/transaction/initialize',
      {
        email,
        amount: Math.round(balance * 100), // kobo
        reference,
        callback_url: req.body.callback_url, // where Paystack redirects after payment
      },
      {
        headers: { Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}` },
      }
    );

    res.json({
      authorization_url: paystackRes.data.data.authorization_url,
      reference,
    });
  } catch (err) {
    console.error(err.response?.data || err.message);
    res.status(500).json({ error: 'Failed to initialize payment' });
  }
});

// 2. Frontend polls this after redirect/popup to check if the webhook has landed yet.
router.get('/status/:reference', async (req, res) => {
  try {
    const result = await pool.query('SELECT status FROM payments WHERE reference = $1', [
      req.params.reference,
    ]);
    if (!result.rows[0]) return res.status(404).json({ error: 'Payment not found' });
    res.json({ status: result.rows[0].status });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to check status' });
  }
});

// 3. Paystack calls this automatically the instant a payment succeeds.
// IMPORTANT: this route needs the raw request body for signature verification,
// so it's mounted with express.raw() in server.js — NOT express.json().
router.post('/webhook/paystack', async (req, res) => {
  const hash = crypto
    .createHmac('sha512', process.env.PAYSTACK_SECRET_KEY)
    .update(req.body) // raw buffer
    .digest('hex');

  if (hash !== req.headers['x-paystack-signature']) {
    return res.status(401).send('Invalid signature');
  }

  const event = JSON.parse(req.body.toString());

  if (event.event === 'charge.success') {
    const { reference, amount, customer } = event.data;

    try {
      await pool.query(
        `UPDATE payments SET status = 'success', paid_at = NOW() WHERE reference = $1`,
        [reference]
      );

      await pool.query(
        `
        UPDATE fees SET
          amount_paid = amount_paid + $1,
          status = CASE WHEN amount_paid + $1 >= amount_due THEN 'paid' ELSE 'partial' END
        WHERE id = (SELECT fee_id FROM payments WHERE reference = $2)
        `,
        [amount / 100, reference]
      );

      await notifyAdmin(`Payment received: ₦${amount / 100} from ${customer.email} (ref: ${reference})`);
    } catch (err) {
      console.error('Webhook processing failed:', err.message);
      // Still return 200 so Paystack doesn't endlessly retry a broken payload;
      // log this for manual reconciliation instead.
    }
  }

  res.sendStatus(200); // Paystack expects a fast 200
});

module.exports = router;
