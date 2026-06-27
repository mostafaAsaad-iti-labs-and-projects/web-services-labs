const express = require('express');
const db = require('../../db/database');
const paginate = require('./_paginate');

const router = express.Router();

// GET /books  optional ?author_id=<id>  (?cursor=&limit=)
router.get('/', (req, res) => {
  const { author_id } = req.query;

  const result =
    author_id !== undefined
      ? paginate(req, 'books', 'WHERE author_id = ?', [author_id])
      : paginate(req, 'books');

  const getAuthor = db.prepare('SELECT * FROM authors WHERE id = ?');

  result.data.forEach((b) => (b.author = getAuthor.get(b.author_id)));
  res.json(result);
});

// GET /books/:id  (includes author info)
router.get('/:id', (req, res) => {
  const book = db
    .prepare('SELECT * FROM books WHERE id = ?')
    .get(req.params.id);

  if (!book) return res.status(404).json({ error: 'Book not found' });

  book.author = db
    .prepare('SELECT * FROM authors WHERE id = ?')
    .get(book.author_id);
  res.json(book);
});

// POST /books  body: { title, year?, author_id }
router.post('/', (req, res) => {
  const { title, year, author_id } = req.body;
  if (!title || author_id === undefined) {
    return res.status(400).json({ error: 'title and author_id are required' });
  }

  const author = db
    .prepare('SELECT id FROM authors WHERE id = ?')
    .get(author_id);

  if (!author) return res.status(404).json({ error: 'Author not found' });

  const info = db
    .prepare('INSERT INTO books (title, year, author_id) VALUES (?, ?, ?)')
    .run(title, year ?? null, author_id);

  res
    .status(201)
    .json(
      db.prepare('SELECT * FROM books WHERE id = ?').get(info.lastInsertRowid)
    );
});

// PATCH /books/:id  body: { title?, year?, author_id? }
router.patch('/:id', (req, res) => {
  const book = db
    .prepare('SELECT * FROM books WHERE id = ?')
    .get(req.params.id);

  if (!book) return res.status(404).json({ error: 'Book not found' });

  const {
    title = book.title,
    year = book.year,
    author_id = book.author_id,
  } = req.body;

  if (author_id !== book.author_id) {
    const author = db
      .prepare('SELECT id FROM authors WHERE id = ?')
      .get(author_id);
    if (!author) return res.status(404).json({ error: 'Author not found' });
  }

  db.prepare(
    'UPDATE books SET title = ?, year = ?, author_id = ? WHERE id = ?'
  ).run(title, year, author_id, req.params.id);

  res.json(db.prepare('SELECT * FROM books WHERE id = ?').get(req.params.id));
});

// DELETE /books/:id
router.delete('/:id', (req, res) => {
  const info = db.prepare('DELETE FROM books WHERE id = ?').run(req.params.id);
  if (info.changes === 0) {
    return res.status(404).json({ error: 'Book not found' });
  }

  res.status(204).end();
});

module.exports = router;
