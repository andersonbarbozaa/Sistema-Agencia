import { getDb } from '@/lib/db';
import { getSessionUser } from '@/lib/auth';

export interface WorkspaceBrand {
  name: string;
  description: string;
  logo_url: string | null;
  iconVersion: string;
  mimeType: string;
}

const DEFAULT_NAME = 'Sistema de Gestão';
const DEFAULT_DESC = 'Sistema de gerenciamento para agência audiovisual e criativa';

export function getLogoMimeType(logoUrl: string | null): string {
  if (!logoUrl) return 'image/svg+xml';
  const trimmed = logoUrl.trim();
  const dataMatch = trimmed.match(/^data:(image\/[a-zA-Z0-9.+-]+)(?:;|,)/i);
  if (dataMatch && dataMatch[1]) {
    return dataMatch[1].toLowerCase();
  }
  const lower = trimmed.toLowerCase().split('?')[0];
  if (lower.endsWith('.png')) return 'image/png';
  if (lower.endsWith('.jpg') || lower.endsWith('.jpeg')) return 'image/jpeg';
  if (lower.endsWith('.webp')) return 'image/webp';
  if (lower.endsWith('.svg')) return 'image/svg+xml';
  if (lower.endsWith('.ico')) return 'image/x-icon';
  return 'image/png';
}

function buildVersionTag(updatedAt?: string | null, logoUrl?: string | null): string {
  if (!logoUrl) return 'default';
  const ts = updatedAt ? updatedAt.replace(/[^a-zA-Z0-9]/g, '') : '';
  const tail = logoUrl.slice(-12).replace(/[^a-zA-Z0-9]/g, '');
  return `${ts}_${logoUrl.length}_${tail}` || 'custom';
}

export async function getWorkspaceBrand(): Promise<WorkspaceBrand> {
  let name = DEFAULT_NAME;
  let description = DEFAULT_DESC;
  let logoUrl: string | null = null;
  let updatedAt: string | null = null;

  try {
    const db = getDb();
    try {
      await db.prepare('ALTER TABLE workspaces ADD COLUMN logo_url TEXT').run();
    } catch {}

    const user = await getSessionUser().catch(() => null);
    let ws: { name?: string | null; description?: string | null; logo_url?: string | null; updated_at?: string | null } | null = null;

    if (user?.workspace_id) {
      ws = await db
        .prepare('SELECT name, description, logo_url, updated_at FROM workspaces WHERE id = ? LIMIT 1')
        .bind(user.workspace_id)
        .first()
        .catch(() => null);
    }

    if (!ws) {
      ws = await db
        .prepare("SELECT name, description, logo_url, updated_at FROM workspaces WHERE id = 'ws_default' LIMIT 1")
        .first()
        .catch(() => null);
    }

    if (!ws || !ws.logo_url) {
      const wsWithLogo = await db
        .prepare("SELECT name, description, logo_url, updated_at FROM workspaces WHERE logo_url IS NOT NULL AND logo_url != '' ORDER BY updated_at DESC, created_at ASC LIMIT 1")
        .first<{ name?: string | null; description?: string | null; logo_url?: string | null; updated_at?: string | null }>()
        .catch(() => null);

      if (wsWithLogo) {
        if (!ws) {
          ws = wsWithLogo;
        } else if (!ws.logo_url) {
          ws = { ...ws, logo_url: wsWithLogo.logo_url, updated_at: wsWithLogo.updated_at || ws.updated_at };
        }
      }
    }

    if (!ws) {
      ws = await db
        .prepare('SELECT name, description, logo_url, updated_at FROM workspaces ORDER BY updated_at DESC, created_at ASC LIMIT 1')
        .first()
        .catch(() => null);
    }

    if (ws?.name?.trim()) name = ws.name.trim();
    else if (user?.workspace_name?.trim()) name = user.workspace_name.trim();

    if (ws?.description?.trim()) description = ws.description.trim();
    else if (user?.workspace_description?.trim()) description = user.workspace_description.trim();

    if (ws?.logo_url?.trim()) logoUrl = ws.logo_url.trim();
    else if (user?.workspace_logo?.trim()) logoUrl = user.workspace_logo.trim();

    updatedAt = ws?.updated_at || null;
  } catch {}

  return {
    name,
    description,
    logo_url: logoUrl,
    iconVersion: buildVersionTag(updatedAt, logoUrl),
    mimeType: getLogoMimeType(logoUrl),
  };
}
