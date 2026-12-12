CREATE TABLE IF NOT EXISTS bottles (
    id TEXT PRIMARY KEY,
    author TEXT,
    body TEXT,
    holder TEXT,
    until INTEGER,
    reply TEXT
);

CREATE TABLE IF NOT EXISTS skips (
    id TEXT,
    person TEXT,
    PRIMARY KEY (id, person)
);
CREATE INDEX IF NOT EXISTS bottles_open_id ON bottles(id) WHERE reply IS NULL;
CREATE INDEX IF NOT EXISTS bottles_held ON bottles(holder, until) WHERE holder IS NOT NULL AND reply IS NULL;
