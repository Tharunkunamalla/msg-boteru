const eligible = `
  reply IS NULL AND author <> ?1 AND (holder IS NULL OR until <= ?2)
  AND NOT EXISTS (SELECT 1 FROM skips WHERE skips.id = bottles.id AND skips.person = ?1)`;

export const claimBottle = `
  UPDATE bottles SET holder = ?1, until = ?4
  WHERE id = COALESCE(
    (SELECT id FROM bottles WHERE holder = ?1 AND until > ?2 AND reply IS NULL LIMIT 1),
    (SELECT id FROM bottles WHERE id >= ?3 AND ${eligible} ORDER BY id LIMIT 1),
    (SELECT id FROM bottles WHERE id < ?3 AND ${eligible} ORDER BY id LIMIT 1)
  ) RETURNING id, body`;

export const countAdrift = `
  SELECT COUNT(*) AS count FROM bottles
  WHERE reply IS NULL AND (holder IS NULL OR until <= ?)`;
