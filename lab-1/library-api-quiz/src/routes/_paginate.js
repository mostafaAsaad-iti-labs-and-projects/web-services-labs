const db = require('../../db/database');

function paginate(req, table, where = '', params = []) {
  const limit = Math.min(parseInt(req.query.limit, 10) || 20, 100);
  const cursor = parseInt(req.query.cursor, 10) || 0;
  const clause = where ? `${where} AND id > ?` : 'WHERE id > ?';

  const rows = db
    .prepare(`SELECT * FROM ${table} ${clause} ORDER BY id LIMIT ?`)
    .all(...params, cursor, limit + 1);
  const has_more = rows.length > limit;
  if (has_more) rows.pop();

  return {
    data: rows,
    next_cursor: has_more ? rows[rows.length - 1].id : null,
  };
}

module.exports = paginate;
