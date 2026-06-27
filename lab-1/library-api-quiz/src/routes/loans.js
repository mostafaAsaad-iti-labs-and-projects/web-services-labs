const express = require('express');
const db = require('../../db/database');
const paginate = require('./_paginate');

const router = express.Router();

// GET /loans  optional ?returned=true|false  (?cursor=&limit=)
router.get('/', (req, res) => {
  const { returned } = req.query;

  if (returned === 'true') {
    return res.json(paginate(req, 'loans', 'WHERE returned_at IS NOT NULL'));
  }

  if (returned === 'false') {
    return res.json(paginate(req, 'loans', 'WHERE returned_at IS NULL'));
  }

  res.json(paginate(req, 'loans'));
});

// GET /loans/:id  (includes book info)
router.get('/:id', (req, res) => {
  const loan = db
    .prepare('SELECT * FROM loans WHERE id = ?')
    .get(req.params.id);

  if (!loan) return res.status(404).json({ error: 'Loan not found' });

  loan.book = db.prepare('SELECT * FROM books WHERE id = ?').get(loan.book_id);

  res.json(loan);
});

// POST /loans  body: { book_id, borrower_name }
router.post('/', (req, res) => {
  const { book_id, borrower_name } = req.body;
  if (book_id === undefined || !borrower_name) {
    return res
      .status(400)
      .json({ error: 'book_id and borrower_name are required' });
  }

  const book = db.prepare('SELECT id FROM books WHERE id = ?').get(book_id);
  if (!book) return res.status(404).json({ error: 'Book not found' });

  const active = db
    .prepare('SELECT id FROM loans WHERE book_id = ? AND returned_at IS NULL')
    .get(book_id);
  if (active) {
    return res.status(409).json({ error: 'Book is already on active loan' });
  }

  const info = db
    .prepare('INSERT INTO loans (book_id, borrower_name) VALUES (?, ?)')
    .run(book_id, borrower_name);

  res
    .status(201)
    .json(
      db.prepare('SELECT * FROM loans WHERE id = ?').get(info.lastInsertRowid)
    );
});

// PATCH /loans/:id/return
router.patch('/:id/return', (req, res) => {
  const loan = db
    .prepare('SELECT * FROM loans WHERE id = ?')
    .get(req.params.id);
  if (!loan) {
    return res.status(404).json({ error: 'Loan not found' });
  }

  if (loan.returned_at) {
    return res.status(409).json({ error: 'Loan already returned' });
  }

  db.prepare("UPDATE loans SET returned_at = date('now') WHERE id = ?").run(
    req.params.id
  );

  res.json(db.prepare('SELECT * FROM loans WHERE id = ?').get(req.params.id));
});

module.exports = router;
