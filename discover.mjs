const open = `reply IS NULL AND EXISTS (
  SELECT 1 FROM bottle_expiry e WHERE e.id = bottles.id AND e.expires_at > unixepoch() * 1000
)`;
const eligible = `${open} AND author <> ?1
  AND NOT EXISTS (SELECT 1 FROM skips WHERE skips.id = bottles.id AND person = ?1)
  AND NOT EXISTS (SELECT 1 FROM responses WHERE responses.id = bottles.id AND person = ?1)`;

export const findBottle = `
  SELECT id, body, country FROM bottles WHERE id = COALESCE(
    (SELECT id FROM bottles WHERE id >= ?2 AND ${eligible} ORDER BY id LIMIT 1),
    (SELECT id FROM bottles WHERE id < ?2 AND ${eligible} ORDER BY id LIMIT 1)
  )`;

export const countAdrift = `SELECT COUNT(*) AS count FROM bottles WHERE ${open}`;
export const skipBottle = `INSERT OR IGNORE INTO skips(id, person)
  SELECT id, ?1 FROM bottles WHERE id = ?2 AND ${eligible}`;
export const replyToBottle = `INSERT OR IGNORE INTO responses(id, person, body, country, expires_at)
  SELECT id, ?1, ?3, ?4, (unixepoch() + 172800) * 1000 FROM bottles WHERE id = ?2 AND ${eligible}`;

// Keep the original letter for its sender while any private reply is still readable.
export const myBottles = `
  SELECT b.id, b.body, b.reply, b.reply_country, e.expires_at,
         r.rowid AS response_id, r.body AS response, r.country, r.expires_at AS response_expiry
  FROM bottles b JOIN bottle_expiry e ON b.id = e.id
  LEFT JOIN responses r ON r.id = b.id AND r.expires_at > unixepoch() * 1000
  WHERE b.author = ? AND (e.expires_at > unixepoch() * 1000 OR r.id IS NOT NULL)
  ORDER BY b.rowid DESC, r.rowid DESC`;

export function collectReplies(rows) {
  const letters = new Map();
  for (const row of rows) {
    if (!letters.has(row.id)) {
      const replies = row.reply ? [{ key: row.id, body: row.reply, country: row.reply_country }] : [];
      letters.set(row.id, { body: row.body, expires_at: row.expires_at, replies });
    }
    if (row.response) {
      const letter = letters.get(row.id);
      letter.replies.push({ key: [row.id, row.response_id, row.response_expiry].join('.'), body: row.response, country: row.country, expires_at: row.response_expiry });
      letter.expires_at = Math.max(letter.expires_at, row.response_expiry);
    }
  }
  return [...letters.values()];
}

export const purgeResponses = `DELETE FROM responses WHERE rowid IN (
  SELECT rowid FROM responses WHERE expires_at <= unixepoch() * 1000 ORDER BY expires_at LIMIT 500
)`;
export const purgeExpired = `DELETE FROM bottles WHERE id IN (
  SELECT e.id FROM bottle_expiry e WHERE e.expires_at <= unixepoch() * 1000
  AND NOT EXISTS (SELECT 1 FROM responses r WHERE r.id = e.id)
  ORDER BY e.expires_at LIMIT 500
)`;
