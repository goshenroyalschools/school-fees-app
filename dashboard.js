const express = require('express');
const pool = require('../db/pool');
const requireAuth = require('../middleware/requireAuth');

const router = express.Router();

// Protected: only logged-in admins can view this
router.get('/', requireAuth, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT s.name AS student, s.class, f.term, f.amount_due,
             f.amount_paid, f.status, f.due_date,
             p.paid_at
      FROM fees f
      JOIN students s ON f.student_id = s.id
      LEFT JOIN payments p ON p.fee_id = f.id AND p.status = 'success'
      ORDER BY f.status, s.name
    `);
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to load dashboard' });
  }
});

module.exports = router;
