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
