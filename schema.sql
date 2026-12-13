CREATE TABLE IF NOT EXISTS bottles (
    id TEXT PRIMARY KEY,
    author TEXT,
    body TEXT,
    holder TEXT,
    until INTEGER,
    reply TEXT,
    country TEXT,
    reply_country TEXT
);

CREATE TABLE IF NOT EXISTS skips (
    id TEXT,
    person TEXT,
    PRIMARY KEY (id, person)
);
CREATE INDEX IF NOT EXISTS bottles_open_id ON bottles(id) WHERE reply IS NULL;
CREATE INDEX IF NOT EXISTS bottles_held ON bottles(holder, until) WHERE holder IS NOT NULL AND reply IS NULL;

CREATE TABLE IF NOT EXISTS bottle_expiry (
    id TEXT PRIMARY KEY,
    expires_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS expiry_deadline ON bottle_expiry(expires_at);
CREATE TRIGGER IF NOT EXISTS bottle_created AFTER INSERT ON bottles BEGIN
    INSERT INTO bottle_expiry VALUES (NEW.id, (unixepoch() + 172800) * 1000);
END;
CREATE TRIGGER IF NOT EXISTS bottle_answered AFTER UPDATE OF reply ON bottles
WHEN OLD.reply IS NULL AND NEW.reply IS NOT NULL BEGIN
    UPDATE bottle_expiry SET expires_at = (unixepoch() + 172800) * 1000 WHERE id = NEW.id;
END;
CREATE TRIGGER IF NOT EXISTS bottle_removed AFTER DELETE ON bottles BEGIN
    DELETE FROM skips WHERE id = OLD.id;
    DELETE FROM bottle_expiry WHERE id = OLD.id;
END;
INSERT INTO bottle_expiry
SELECT id, (unixepoch() + 172800) * 1000 FROM bottles
WHERE NOT EXISTS (SELECT 1 FROM bottle_expiry e WHERE e.id = bottles.id);

CREATE TABLE IF NOT EXISTS responses (
    id TEXT, person TEXT, body TEXT NOT NULL, country TEXT,
    expires_at INTEGER NOT NULL, PRIMARY KEY(id, person)
);
CREATE INDEX IF NOT EXISTS response_deadline ON responses(expires_at);
CREATE INDEX IF NOT EXISTS bottles_author ON bottles(author);
