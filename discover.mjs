export const unexpired = "EXISTS (SELECT 1 FROM bottle_expiry e WHERE e.id = bottles.id AND e.expires_at > unixepoch() * 1000)";
export const myBottles = "SELECT body, reply, reply_country, expires_at FROM bottles JOIN bottle_expiry USING(id) WHERE author=? AND expires_at > unixepoch() * 1000 ORDER BY bottles.rowid DESC";
export const purgeExpired = "DELETE FROM bottles WHERE id IN (SELECT id FROM bottle_expiry WHERE expires_at <= unixepoch() * 1000 ORDER BY expires_at LIMIT 500)";

const eligible = `
  ${unexpired} AND reply IS NULL AND author <> ?1 AND (holder IS NULL OR until <= ?2)
  AND NOT EXISTS (SELECT 1 FROM skips WHERE skips.id = bottles.id AND skips.person = ?1)`;

export const claimBottle = `
  UPDATE bottles SET holder = ?1, until = ?4
  WHERE id = COALESCE(
    (SELECT id FROM bottles WHERE holder = ?1 AND until > ?2 AND ${unexpired} AND reply IS NULL LIMIT 1),
    (SELECT id FROM bottles WHERE id >= ?3 AND ${eligible} ORDER BY id LIMIT 1),
    (SELECT id FROM bottles WHERE id < ?3 AND ${eligible} ORDER BY id LIMIT 1)
  ) RETURNING id, body, country`;

export const countAdrift = `
  SELECT COUNT(*) AS count FROM bottles
  WHERE ${unexpired} AND reply IS NULL AND (holder IS NULL OR until <= ?)`;
