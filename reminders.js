const cron = require('node-cron');
const pool = require('../db/pool');
const { sendReminder } = require('./notify');

// Runs every day at 8am server time. Adjust the schedule as needed.
function startReminderJob() {
  cron.schedule('0 8 * * *', async () => {
    console.log('Running daily fee reminder job...');
    try {
      const result = await pool.query(`
        SELECT s.name AS student_name, p.email,
               f.amount_due, f.amount_paid, f.due_date
        FROM fees f
        JOIN students s ON f.student_id = s.id
        JOIN parents p ON s.parent_id = p.id
        WHERE f.status IN ('unpaid', 'partial')
          AND f.due_date <= CURRENT_DATE + INTERVAL '7 days'
      `);

      for (const row of result.rows) {
        const balance = Number(row.amount_due) - Number(row.amount_paid);
        await sendReminder(row.email, {
          studentName: row.student_name,
          balance,
          dueDate: row.due_date,
        });
      }
      console.log(`Reminder job complete. ${result.rows.length} reminder(s) sent.`);
    } catch (err) {
      console.error('Reminder job failed:', err.message);
    }
  });
}

module.exports = startReminderJob;
