import { getCloudflareContext } from '@opennextjs/cloudflare';

// ============================================================
// CLOUDFLARE D1 DATABASE INTERFACE & RESOLVER
// Executa 100% nativo no Cloudflare Workers via binding DB
// ============================================================

export interface D1PreparedStatement {
  bind(...values: any[]): D1PreparedStatement;
  all<T = any>(): Promise<{ results: T[]; success: boolean; error?: string }>;
  first<T = any>(colName?: string): Promise<T | null>;
  run(): Promise<{ success: boolean; meta: any; error?: string }>;
}

export interface D1DatabaseInterface {
  prepare(query: string): D1PreparedStatement;
  batch(statements: D1PreparedStatement[]): Promise<any[]>;
  exec(query: string): Promise<any>;
}

let localDbInstance: D1DatabaseInterface | null = null;

function getLocalDatabase(): D1DatabaseInterface {
  if (localDbInstance) {
    return localDbInstance;
  }

  let sqlite: any = null;

  try {
    const getMod = (globalThis as any).process?.getBuiltinModule;
    if (getMod) {
      const sqliteMod = getMod('node:sqlite');
      if (sqliteMod?.DatabaseSync) {
        const fsMod = getMod('node:fs');
        const dbPath = (fsMod?.existsSync?.('data/local.sqlite')) ? 'data/local.sqlite' : '.data/local.db';
        sqlite = new sqliteMod.DatabaseSync(dbPath);
      }
    }
  } catch {}

  if (sqlite) {
    try {
      sqlite.exec(`
        CREATE TABLE IF NOT EXISTS workspaces (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          description TEXT,
          owner_id TEXT,
          invite_code TEXT UNIQUE NOT NULL,
          logo_url TEXT,
          plan_type TEXT DEFAULT 'individual',
          subscription_status TEXT DEFAULT 'trial',
          trial_ends_at TEXT,
          created_at TEXT NOT NULL DEFAULT (datetime('now')),
          updated_at TEXT NOT NULL DEFAULT (datetime('now'))
        );
        INSERT OR IGNORE INTO workspaces (id, name, description, owner_id, invite_code)
        VALUES ('ws_default', 'PixelCraft Studio', 'Agência Audiovisual & Criativa', 'usr_anderson', 'pixelcraft');

        ALTER TABLE workspaces ADD COLUMN plan_type TEXT DEFAULT 'individual';
        ALTER TABLE workspaces ADD COLUMN subscription_status TEXT DEFAULT 'trial';
        ALTER TABLE workspaces ADD COLUMN trial_ends_at TEXT;
        ALTER TABLE workspaces ADD COLUMN mercadopago_payment_id TEXT;
        ALTER TABLE workspaces ADD COLUMN mercadopago_subscription_id TEXT;

        CREATE TABLE IF NOT EXISTS payment_logs (
          id TEXT PRIMARY KEY,
          workspace_id TEXT,
          payment_id TEXT,
          status TEXT,
          plan_type TEXT,
          amount REAL,
          payer_email TEXT,
          raw_payload TEXT,
          created_at TEXT NOT NULL DEFAULT (datetime('now'))
        );
      `);
    } catch {}

    try {
      sqlite.exec(`

        CREATE TABLE IF NOT EXISTS users (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          email TEXT UNIQUE NOT NULL,
          password_hash TEXT,
          phone TEXT,
          role TEXT NOT NULL DEFAULT 'ADMINISTRADOR',
          status TEXT NOT NULL DEFAULT 'ativo',
          avatar_url TEXT,
          position_id TEXT,
          client_id TEXT,
          is_partner INTEGER DEFAULT 1,
          job_title TEXT DEFAULT 'Administrador',
          workspace_id TEXT DEFAULT 'ws_default',
          created_at TEXT NOT NULL DEFAULT (datetime('now')),
          updated_at TEXT NOT NULL DEFAULT (datetime('now'))
        );
        INSERT OR IGNORE INTO users (id, name, email, password_hash, role, status, workspace_id, job_title)
        VALUES ('usr_anderson', 'Anderson Barboza', 'anderson@agencia.com', '$2b$10$TNXA4RoTuecRRLfUst11TO9DmCBfbTQK1Id/dseBjOqGu3jFGfbI6', 'ADMINISTRADOR', 'ativo', 'ws_default', 'Administrador');
        INSERT OR IGNORE INTO users (id, name, email, password_hash, role, status, workspace_id, job_title)
        VALUES ('usr_anderson_master', 'Anderson Barboza', 'anderson.barbozaa@gmail.com', '$2b$10$TNXA4RoTuecRRLfUst11TO9DmCBfbTQK1Id/dseBjOqGu3jFGfbI6', 'ADMINISTRADOR', 'ativo', 'ws_default', 'Titular Master');

        CREATE TABLE IF NOT EXISTS task_time_logs (
          id TEXT PRIMARY KEY,
          task_id TEXT NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
          user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          start_time TEXT NOT NULL,
          end_time TEXT,
          duration_seconds INTEGER,
          note TEXT,
          created_at TEXT NOT NULL DEFAULT (datetime('now'))
        );
        CREATE INDEX IF NOT EXISTS idx_task_time_logs_task_id ON task_time_logs(task_id);
        CREATE INDEX IF NOT EXISTS idx_task_time_logs_user_id ON task_time_logs(user_id);

        CREATE TABLE IF NOT EXISTS custom_calendars (
          id TEXT PRIMARY KEY,
          workspace_id TEXT NOT NULL DEFAULT 'ws_default',
          name TEXT NOT NULL,
          description TEXT,
          color TEXT DEFAULT '#3B82F6',
          visibility TEXT NOT NULL DEFAULT 'group',
          external_platform TEXT DEFAULT 'none',
          external_url TEXT,
          external_account TEXT,
          sync_enabled INTEGER DEFAULT 0,
          created_by TEXT REFERENCES users(id) ON DELETE SET NULL,
          created_at TEXT NOT NULL DEFAULT (datetime('now')),
          updated_at TEXT NOT NULL DEFAULT (datetime('now'))
        );
        CREATE INDEX IF NOT EXISTS idx_custom_calendars_workspace ON custom_calendars(workspace_id);

        ALTER TABLE custom_calendars ADD COLUMN external_platform TEXT DEFAULT 'none';
        ALTER TABLE custom_calendars ADD COLUMN external_url TEXT;
        ALTER TABLE custom_calendars ADD COLUMN external_account TEXT;
        ALTER TABLE custom_calendars ADD COLUMN sync_enabled INTEGER DEFAULT 0;

        ALTER TABLE tasks ADD COLUMN visibility TEXT DEFAULT 'group';
        ALTER TABLE tasks ADD COLUMN calendar_id TEXT;
        ALTER TABLE tasks ADD COLUMN checklist TEXT;
        ALTER TABLE calendar_events ADD COLUMN visibility TEXT DEFAULT 'group';
        ALTER TABLE calendar_events ADD COLUMN calendar_id TEXT;

        CREATE TABLE IF NOT EXISTS crm_interactions (
          id TEXT PRIMARY KEY,
          lead_id TEXT NOT NULL,
          user_id TEXT NOT NULL,
          interaction_date TEXT NOT NULL DEFAULT (datetime('now')),
          platform TEXT DEFAULT 'WhatsApp',
          message TEXT DEFAULT '',
          notes TEXT,
          type TEXT,
          created_at TEXT DEFAULT (datetime('now'))
        );
        ALTER TABLE crm_interactions ADD COLUMN platform TEXT;
        ALTER TABLE crm_interactions ADD COLUMN message TEXT;
        ALTER TABLE crm_interactions ADD COLUMN type TEXT;
        ALTER TABLE crm_interactions ADD COLUMN channel TEXT;
        ALTER TABLE crm_interactions ADD COLUMN notes TEXT;
        ALTER TABLE crm_interactions ADD COLUMN created_at TEXT;

        CREATE TABLE IF NOT EXISTS crm_status_history (
          id TEXT PRIMARY KEY,
          lead_id TEXT NOT NULL,
          previous_status TEXT,
          new_status TEXT NOT NULL,
          moved_at TEXT NOT NULL DEFAULT (datetime('now')),
          user_id TEXT,
          user_name TEXT,
          duration_seconds INTEGER DEFAULT 0,
          notes TEXT,
          workspace_id TEXT DEFAULT 'ws_default',
          created_at TEXT NOT NULL DEFAULT (datetime('now'))
        );
        CREATE INDEX IF NOT EXISTS idx_crm_status_history_lead ON crm_status_history(lead_id);

        ALTER TABLE crm_leads ADD COLUMN city TEXT;
        ALTER TABLE crm_leads ADD COLUMN platform TEXT;
        ALTER TABLE crm_leads ADD COLUMN source TEXT;
        ALTER TABLE crm_leads ADD COLUMN whatsapp TEXT;
        ALTER TABLE crm_leads ADD COLUMN phone2 TEXT;
        ALTER TABLE crm_leads ADD COLUMN primary_channel TEXT DEFAULT 'WhatsApp';
        ALTER TABLE crm_leads ADD COLUMN last_contact_at TEXT;
        ALTER TABLE crm_leads ADD COLUMN last_reply_at TEXT;
        ALTER TABLE crm_leads ADD COLUMN last_interaction_at TEXT;
        ALTER TABLE crm_leads ADD COLUMN status_entered_at TEXT;
        ALTER TABLE crm_leads ADD COLUMN estimated_value REAL DEFAULT 0;
        ALTER TABLE crm_leads ADD COLUMN first_contact_date TEXT;
        ALTER TABLE crm_leads ADD COLUMN website TEXT;
        ALTER TABLE crm_leads ADD COLUMN facebook TEXT;
        ALTER TABLE crm_leads ADD COLUMN linkedin TEXT;
        ALTER TABLE crm_leads ADD COLUMN instagram TEXT;
        ALTER TABLE crm_leads ADD COLUMN segment TEXT;
        ALTER TABLE crm_leads ADD COLUMN description TEXT;
        ALTER TABLE crm_leads ADD COLUMN social_links TEXT;
        ALTER TABLE crm_leads ADD COLUMN address TEXT;
        ALTER TABLE crm_leads ADD COLUMN categories TEXT;

        CREATE TABLE IF NOT EXISTS settings (
          key TEXT PRIMARY KEY,
          value TEXT NOT NULL,
          description TEXT
        );
        INSERT OR IGNORE INTO settings (key, value, description) VALUES
        ('monthly_revenue_goal', '50000', 'Meta mensal de receita da agência'),
        ('default_currency', 'BRL', 'Moeda padrão do sistema (BRL, USD, EUR)'),
        ('exchange_rate_usd', '5.65', 'Taxa de conversão USD para moeda padrão'),
        ('exchange_rate_eur', '6.15', 'Taxa de conversão EUR para moeda padrão'),
        ('ai_assistant_enabled', 'true', 'Ativação do assistente de IA Gemini'),
        ('ai_model', 'gemini-3.5-flash', 'Modelo padrão do Google Gemini');

        CREATE TABLE IF NOT EXISTS user_access_logs (
          id TEXT PRIMARY KEY,
          user_id TEXT NOT NULL,
          workspace_id TEXT,
          event_type TEXT NOT NULL DEFAULT 'access',
          route TEXT,
          ip_address TEXT,
          location TEXT,
          city TEXT,
          region TEXT,
          country TEXT,
          browser TEXT,
          os TEXT,
          device TEXT,
          device_model TEXT,
          user_agent TEXT,
          details TEXT,
          created_at TEXT NOT NULL DEFAULT (datetime('now'))
        );
        CREATE INDEX IF NOT EXISTS idx_user_access_logs_user_id ON user_access_logs(user_id);
        CREATE INDEX IF NOT EXISTS idx_user_access_logs_created_at ON user_access_logs(created_at);

        ALTER TABLE audit_logs ADD COLUMN user_agent TEXT;
        ALTER TABLE audit_logs ADD COLUMN browser TEXT;
        ALTER TABLE audit_logs ADD COLUMN os TEXT;
        ALTER TABLE audit_logs ADD COLUMN device TEXT;
        ALTER TABLE audit_logs ADD COLUMN location TEXT;
        ALTER TABLE audit_logs ADD COLUMN route TEXT;

        ALTER TABLE users ADD COLUMN last_login_at TEXT;
        ALTER TABLE users ADD COLUMN last_ip TEXT;
        ALTER TABLE users ADD COLUMN last_device TEXT;
        ALTER TABLE users ADD COLUMN last_location TEXT;

        CREATE TABLE IF NOT EXISTS debts (
          id TEXT PRIMARY KEY,
          workspace_id TEXT DEFAULT 'ws_default',
          title TEXT NOT NULL,
          total_amount REAL NOT NULL,
          remaining_amount REAL NOT NULL,
          paid_amount REAL NOT NULL DEFAULT 0,
          due_date TEXT,
          company_name TEXT,
          user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
          client_id TEXT REFERENCES clients(id) ON DELETE SET NULL,
          category_id TEXT REFERENCES financial_categories(id) ON DELETE SET NULL,
          status TEXT NOT NULL DEFAULT 'pendente',
          total_installments INTEGER DEFAULT 1,
          paid_installments INTEGER DEFAULT 0,
          notes TEXT,
          created_by TEXT REFERENCES users(id) ON DELETE SET NULL,
          created_at TEXT NOT NULL DEFAULT (datetime('now')),
          updated_at TEXT NOT NULL DEFAULT (datetime('now'))
        );
        CREATE INDEX IF NOT EXISTS idx_debts_workspace_id ON debts(workspace_id);
        CREATE INDEX IF NOT EXISTS idx_debts_user_id ON debts(user_id);
        CREATE INDEX IF NOT EXISTS idx_debts_status ON debts(status);

        CREATE TABLE IF NOT EXISTS debt_payments (
          id TEXT PRIMARY KEY,
          debt_id TEXT NOT NULL REFERENCES debts(id) ON DELETE CASCADE,
          workspace_id TEXT DEFAULT 'ws_default',
          amount REAL NOT NULL,
          payment_date TEXT NOT NULL,
          installment_number INTEGER,
          payment_method TEXT,
          notes TEXT,
          transaction_id TEXT REFERENCES financial_transactions(id) ON DELETE SET NULL,
          created_by TEXT REFERENCES users(id) ON DELETE SET NULL,
          created_at TEXT NOT NULL DEFAULT (datetime('now'))
        );
        CREATE INDEX IF NOT EXISTS idx_debt_payments_debt_id ON debt_payments(debt_id);
        CREATE INDEX IF NOT EXISTS idx_debt_payments_workspace_id ON debt_payments(workspace_id);

        CREATE TABLE IF NOT EXISTS task_media_links (
          id TEXT PRIMARY KEY,
          task_id TEXT NOT NULL,
          title TEXT,
          url TEXT NOT NULL,
          media_type TEXT NOT NULL DEFAULT 'other',
          description TEXT,
          sort_order INTEGER DEFAULT 0,
          created_by TEXT,
          uploaded_by TEXT,
          created_at TEXT NOT NULL DEFAULT (datetime('now'))
        );
        ALTER TABLE task_media_links ADD COLUMN title TEXT;
        ALTER TABLE task_media_links ADD COLUMN created_by TEXT;
        ALTER TABLE task_media_links ADD COLUMN uploaded_by TEXT;
        ALTER TABLE task_media_links ADD COLUMN sort_order INTEGER DEFAULT 0;
      `);
    } catch {}

    try { sqlite.exec('ALTER TABLE clients ADD COLUMN company_name TEXT'); } catch {}
    try { sqlite.exec('ALTER TABLE clients ADD COLUMN avatar_url TEXT'); } catch {}
    try { sqlite.exec('ALTER TABLE clients ADD COLUMN social_links TEXT'); } catch {}
    try { sqlite.exec('ALTER TABLE clients ADD COLUMN contract_duration_value INTEGER'); } catch {}
    try { sqlite.exec('ALTER TABLE clients ADD COLUMN contract_duration_unit TEXT'); } catch {}
    try { sqlite.exec('ALTER TABLE clients ADD COLUMN contract_starts_at TEXT'); } catch {}
    try { sqlite.exec('ALTER TABLE clients ADD COLUMN contract_ends_at TEXT'); } catch {}
    try { sqlite.exec('ALTER TABLE workspaces ADD COLUMN logo_url TEXT'); } catch {}

    localDbInstance = {
      prepare(query: string): D1PreparedStatement {
        let boundParams: any[] = [];
        return {
          bind(...values: any[]) {
            boundParams = values.map((val) => (val === undefined ? null : val));
            return this;
          },
          async all<T = any>() {
            try {
              const stmt = sqlite.prepare(query);
              const rows = stmt.all(...boundParams) as any[];
              const plainRows = rows.map((r) => (r && typeof r === 'object' ? { ...r } : r));
              return { results: plainRows as T[], success: true };
            } catch (err: any) {
              console.error('[D1 Local all]:', query, err?.message);
              return { results: [] as T[], success: false, error: err?.message };
            }
          },
          async first<T = any>(colName?: string) {
            try {
              const stmt = sqlite.prepare(query);
              const row = stmt.get(...boundParams) as any;
              if (!row) return null;
              const plainRow = typeof row === 'object' ? { ...row } : row;
              if (colName) return plainRow[colName] ?? null;
              return plainRow as T;
            } catch (err: any) {
              console.error('[D1 Local first]:', query, err?.message);
              return null;
            }
          },
          async run() {
            try {
              const stmt = sqlite.prepare(query);
              const info = stmt.run(...boundParams);
              return { success: true, meta: info };
            } catch (err: any) {
              console.error('[D1 Local run]:', query, err?.message);
              return { success: false, meta: {}, error: err?.message };
            }
          },
        };
      },
      async batch(statements: D1PreparedStatement[]) {
        const results = [];
        for (const s of statements) results.push(await s.run());
        return results;
      },
      async exec(query: string) {
        return sqlite.exec(query);
      },
    };
    return localDbInstance;
  }

  // Safe dummy fallback if no local sqlite is available
  localDbInstance = {
    prepare(_query: string): D1PreparedStatement {
      return {
        bind(..._values: any[]) {
          return this;
        },
        async all<T = any>() {
          return { results: [] as T[], success: true };
        },
        async first<T = any>() {
          return null;
        },
        async run() {
          return { success: true, meta: { changes: 0 } };
        },
      };
    },
    async batch() {
      return [];
    },
    async exec() {},
  };
  return localDbInstance;
}

export function getDb(): D1DatabaseInterface {
  // 1. Cloudflare Workers context via OpenNext
  try {
    const ctx = getCloudflareContext();
    const cfDb = (ctx?.env as any)?.DB;
    if (cfDb) {
      return cfDb as D1DatabaseInterface;
    }
  } catch {}

  // 2. Global / process bindings (Cloudflare Workers native)
  if (typeof (globalThis as any).DB !== 'undefined') {
    return (globalThis as any).DB as D1DatabaseInterface;
  }
  if (
    typeof (globalThis as any).process?.env?.DB !== 'undefined' &&
    typeof (globalThis as any).process.env.DB?.prepare === 'function'
  ) {
    return (globalThis as any).process.env.DB as D1DatabaseInterface;
  }

  // 3. Fallback para compilação e testes locais
  return getLocalDatabase();
}

const ensuredSchemas = new Map<string, Promise<void>>();

/**
 * Executa declarações idempotentes de migração (ex: ALTER TABLE ADD COLUMN) apenas
 * uma vez por instância de worker/processo, evitando roundtrips repetidos a cada request.
 */
export function ensureSchemaOnce(key: string, db: D1DatabaseInterface, statements: string[]): Promise<void> {
  const existing = ensuredSchemas.get(key);
  if (existing) return existing;

  const task = Promise.allSettled(
    statements.map((sql) => db.prepare(sql).run().catch(() => null))
  ).then(() => undefined);

  ensuredSchemas.set(key, task);
  return task;
}
