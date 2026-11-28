-- Migration 0014: Add contract duration and expiration tracking to clients
ALTER TABLE clients ADD COLUMN contract_duration_value INTEGER;
ALTER TABLE clients ADD COLUMN contract_duration_unit TEXT;
ALTER TABLE clients ADD COLUMN contract_starts_at TEXT;
ALTER TABLE clients ADD COLUMN contract_ends_at TEXT;
