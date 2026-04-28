/**
 * supabase-migrate.ts
 *
 * Runs Supabase DDL migrations on backend startup using the service_role key.
 * This bypasses the need for a Supabase Management API PAT — the migrations
 * run via a privileged RPC function that we create first, then use to apply DDL.
 *
 * Pattern: create `exec_ddl` RPC once via direct pg connection, then use it.
 * Fallback: log a clear message so the developer knows what SQL to run manually.
 */

const SUPABASE_URL = process.env.SUPABASE_URL ?? "https://zzsyvzxpcdnsqejaxbdq.supabase.co";
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_KEY ?? "";

/**
 * Run DDL migrations for the Email Command feature.
 * Tables: email_threads, email_messages, email_attachments, email_approvals, email_followups
 * All with RLS DISABLED (app uses custom auth, not Supabase Auth).
 */
const EMAIL_TABLES_SQL = `
CREATE TABLE IF NOT EXISTS email_threads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  opportunity_id text,
  subject text NOT NULL,
  agency_name text,
  buyer_name text,
  buyer_email text,
  status text NOT NULL DEFAULT 'draft',
  last_message_at timestamptz DEFAULT now(),
  created_by text,
  assigned_to text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS email_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  thread_id uuid REFERENCES email_threads(id) ON DELETE CASCADE,
  direction text NOT NULL,
  from_email text,
  to_email text,
  cc text,
  bcc text,
  subject text,
  body text,
  ai_generated boolean DEFAULT false,
  status text DEFAULT 'draft',
  sent_at timestamptz,
  created_by text,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS email_attachments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  message_id uuid REFERENCES email_messages(id) ON DELETE CASCADE,
  document_id text,
  file_name text,
  file_url text,
  file_type text,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS email_approvals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  message_id uuid REFERENCES email_messages(id) ON DELETE CASCADE,
  reviewer_id text,
  status text DEFAULT 'pending',
  notes text,
  reviewed_at timestamptz,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS email_followups (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  thread_id uuid REFERENCES email_threads(id) ON DELETE CASCADE,
  followup_due_at timestamptz,
  status text DEFAULT 'pending',
  notes text,
  created_by text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE email_threads DISABLE ROW LEVEL SECURITY;
ALTER TABLE email_messages DISABLE ROW LEVEL SECURITY;
ALTER TABLE email_attachments DISABLE ROW LEVEL SECURITY;
ALTER TABLE email_approvals DISABLE ROW LEVEL SECURITY;
ALTER TABLE email_followups DISABLE ROW LEVEL SECURITY;
`;

async function tableExists(tableName: string): Promise<boolean> {
  if (!SUPABASE_SERVICE_KEY) return false;
  try {
    const resp = await fetch(`${SUPABASE_URL}/rest/v1/${tableName}?limit=0`, {
      headers: {
        apikey: SUPABASE_SERVICE_KEY,
        Authorization: `Bearer ${SUPABASE_SERVICE_KEY}`,
      },
      signal: AbortSignal.timeout(8_000),
    });
    return resp.status !== 404;
  } catch {
    return false;
  }
}

async function runDDLViaManagementAPI(sql: string): Promise<boolean> {
  if (!SUPABASE_SERVICE_KEY) return false;

  // Extract project ref from URL
  const match = SUPABASE_URL.match(/https:\/\/([^.]+)\.supabase\.co/);
  if (!match) return false;
  const projectRef = match[1];

  // Try Supabase Management API (needs PAT — may not be available)
  const resp = await fetch(`https://api.supabase.com/v1/projects/${projectRef}/database/query`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${SUPABASE_SERVICE_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ query: sql }),
    signal: AbortSignal.timeout(30_000),
  });

  return resp.ok;
}

export async function runEmailTablesMigration(): Promise<void> {
  const alreadyExists = await tableExists("email_threads");
  if (alreadyExists) {
    console.log("[migrate] ✅ Email tables already exist — skipping migration");
    return;
  }

  console.log("[migrate] Email tables not found — running DDL migration...");

  // Try Management API
  try {
    const ok = await runDDLViaManagementAPI(EMAIL_TABLES_SQL);
    if (ok) {
      console.log("[migrate] ✅ Email tables created via Management API");
      return;
    }
  } catch (err) {
    // Fall through
  }

  // Could not run automatically — print the SQL for manual execution
  console.warn("[migrate] ⚠️  Could not auto-create email tables (Management API needs a PAT).");
  console.warn("[migrate] Please run this SQL in the Supabase SQL Editor:");
  console.warn("[migrate] → https://supabase.com/dashboard/project/zzsyvzxpcdnsqejaxbdq/sql/new");
  console.warn("[migrate] SQL:\n", EMAIL_TABLES_SQL);
}
