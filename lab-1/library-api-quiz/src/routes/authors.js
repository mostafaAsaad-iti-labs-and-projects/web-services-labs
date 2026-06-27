const express = require('express');
const db = require('../../db/database');
const paginate = require('./_paginate');

const router = express.Router();

// GET /authors  (?cursor=&limit=)
router.get('/', (req, res) => {
  res.json(paginate(req, 'authors'));
});

// GET /authors/:id
router.get('/:id', (req, res) => {
  const author = db
    .prepare('SELECT * FROM authors WHERE id = ?')
    .get(req.params.id);
  if (!author) return res.status(404).json({ error: 'Author not found' });
  res.json(author);
});

// POST /authors  body: { name, bio? }
router.post('/', (req, res) => {
  const { name, bio } = req.body;
  if (!name) return res.status(400).json({ error: 'name is required' });
  const info = db
    .prepare('INSERT INTO authors (name, bio) VALUES (?, ?)')
    .run(name, bio ?? null);
  res
    .status(201)
    .json(
      db.prepare('SELECT * FROM authors WHERE id = ?').get(info.lastInsertRowid)
    );
});

// PATCH /authors/:id  body: { name?, bio? }
router.patch('/:id', (req, res) => {
  const author = db
    .prepare('SELECT * FROM authors WHERE id = ?')
    .get(req.params.id);
  if (!author) return res.status(404).json({ error: 'Author not found' });
  const { name = author.name, bio = author.bio } = req.body;
  db.prepare('UPDATE authors SET name = ?, bio = ? WHERE id = ?').run(
    name,
    bio,
    req.params.id
  );
  res.json(db.prepare('SELECT * FROM authors WHERE id = ?').get(req.params.id));
});

// DELETE /authors/:id  (books cascade)
router.delete('/:id', (req, res) => {
  const info = db
    .prepare('DELETE FROM authors WHERE id = ?')
    .run(req.params.id);
  if (info.changes === 0)
    return res.status(404).json({ error: 'Author not found' });
  res.status(204).end();
});

// GET /authors/:id/books
router.get('/:id/books', (req, res) => {
  const author = db
    .prepare('SELECT * FROM authors WHERE id = ?')
    .get(req.params.id);
  if (!author) return res.status(404).json({ error: 'Author not found' });
  res.json(
    db.prepare('SELECT * FROM books WHERE author_id = ?').all(req.params.id)
  );
});

module.exports = router;
