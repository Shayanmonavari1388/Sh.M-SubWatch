CREATE TABLE IF NOT EXISTS account_profiles (user_id TEXT PRIMARY KEY,email TEXT NOT NULL,name TEXT,role TEXT NOT NULL DEFAULT 'user',created_at TEXT NOT NULL,updated_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS subscriptions (id TEXT PRIMARY KEY,user_id TEXT NOT NULL,name TEXT NOT NULL,amount REAL NOT NULL,currency TEXT NOT NULL,period TEXT NOT NULL,next_renewal TEXT,category TEXT NOT NULL DEFAULT 'other',note TEXT,active INTEGER NOT NULL DEFAULT 1,created_at TEXT NOT NULL,updated_at TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS idx_subs_user ON subscriptions(user_id,next_renewal);
CREATE TABLE IF NOT EXISTS rate_limits (key TEXT NOT NULL,window_start INTEGER NOT NULL,count INTEGER NOT NULL DEFAULT 0,PRIMARY KEY(key,window_start));
