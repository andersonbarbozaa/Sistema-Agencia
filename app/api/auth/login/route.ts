import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { verifyPassword, createSessionToken, TOKEN_COOKIE_NAME } from '@/lib/auth';
import { logAudit, logUserAccess } from '@/lib/audit';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { email, password } = body;

    if (!email || !password) {
      return NextResponse.json({ error: 'E-mail e senha são obrigatórios.' }, { status: 400 });
    }

    const db = getDb();
    try { await db.prepare('ALTER TABLE clients ADD COLUMN contract_duration_value INTEGER').run(); } catch {}
    try { await db.prepare('ALTER TABLE clients ADD COLUMN contract_duration_unit TEXT').run(); } catch {}
    try { await db.prepare('ALTER TABLE clients ADD COLUMN contract_starts_at TEXT').run(); } catch {}
    try { await db.prepare('ALTER TABLE clients ADD COLUMN contract_ends_at TEXT').run(); } catch {}

    const user = await db
      .prepare(`
        SELECT u.*, p.name as position_name, c.name as client_name,
               c.status as client_status, c.contract_ends_at as client_contract_ends_at,
               w.name as workspace_name, w.description as workspace_description, w.invite_code as workspace_invite_code
        FROM users u
        LEFT JOIN workspaces w ON u.workspace_id = w.id
        LEFT JOIN positions p ON u.position_id = p.id
        LEFT JOIN clients c ON u.client_id = c.id
        WHERE lower(u.email) = lower(?) AND u.status = 'ativo'
      `)
      .bind(email.trim())
      .first<any>();

    if (!user) {
      return NextResponse.json({ error: 'Credenciais inválidas ou usuário inativo.' }, { status: 401 });
    }

    const isValid = await verifyPassword(password, user.password_hash);
    if (!isValid) {
      return NextResponse.json({ error: 'Credenciais inválidas.' }, { status: 401 });
    }

    // Check if client contract is expired or blocked
    if (user.role === 'CLIENTE') {
      const matchedClients = await db
        .prepare(`
          SELECT id, name, corporate_name, trade_name, avatar_url, email, status, contract_ends_at
          FROM clients
          WHERE (lower(email) = lower(?) OR id = ?) AND status != 'arquivado'
          ORDER BY name ASC
        `)
        .bind(user.email, user.client_id || '')
        .all<any>();

      const clientList = matchedClients.results || [];
      const nowMs = Date.now();

      if (clientList.length > 0) {
        const activeValidClients = clientList.filter((c) => {
          const st = (c.status || 'ativo').toLowerCase();
          if (st === 'inativo' || st === 'bloqueado') return false;
          if (c.contract_ends_at) {
            const endMs = new Date(c.contract_ends_at).getTime();
            if (!isNaN(endMs) && endMs < nowMs) return false;
          }
          return true;
        });

        if (activeValidClients.length === 0) {
          return NextResponse.json(
            { error: 'O período do seu contrato expirou ou o acesso está bloqueado. Entre em contato com a agência para renovar seu contrato.' },
            { status: 403 }
          );
        }

        // If current user.client_id is expired/blocked, switch to the first active valid client
        const currentIsActive = activeValidClients.some((c) => c.id === user.client_id);
        if (!currentIsActive) {
          user.client_id = activeValidClients[0].id;
          user.client_name = activeValidClients[0].name;
        }
      } else if (user.client_contract_ends_at) {
        const endMs = new Date(user.client_contract_ends_at).getTime();
        if (!isNaN(endMs) && endMs < nowMs) {
          return NextResponse.json(
            { error: 'O período do seu contrato expirou ou o acesso está bloqueado. Entre em contato com a agência para renovar seu contrato.' },
            { status: 403 }
          );
        }
      }
    }

    const token = await createSessionToken({
      id: user.id,
      email: user.email,
      role: user.role,
      client_id: user.client_id,
      workspace_id: user.workspace_id,
    });

    // Registra o acesso detalhado do usuário (IP, Navegador, Dispositivo, OS, Localização)
    await logUserAccess(user.id, request, 'login', {
      email: user.email,
      role: user.role,
      method: 'senha',
    }, user.workspace_id);

    // Registra na auditoria geral
    await logAudit({
      userId: user.id,
      action: 'LOGIN',
      module: 'AUTH',
      recordId: user.id,
      afterData: { email: user.email, role: user.role, method: 'senha' },
      request,
    });

    // Remove sensitive password hash
    const { password_hash, ...safeUser } = user;

    // Check if multiple clients share this email (Multi-client profile switcher)
    let multipleClients: any[] = [];
    if (user.role === 'CLIENTE' || user.client_id) {
      const matched = await db
        .prepare(`
          SELECT id, name, corporate_name, trade_name, avatar_url, email, status, contract_ends_at
          FROM clients
          WHERE (lower(email) = lower(?) OR id = ?) AND status != 'arquivado'
          ORDER BY name ASC
        `)
        .bind(user.email, user.client_id || '')
        .all<any>();
      if (matched.results && matched.results.length > 0) {
        const nowMs = Date.now();
        const validMatched = matched.results.filter((c: any) => {
          const st = (c.status || 'ativo').toLowerCase();
          if (st === 'inativo' || st === 'bloqueado') return false;
          if (c.contract_ends_at) {
            const endMs = new Date(c.contract_ends_at).getTime();
            if (!isNaN(endMs) && endMs < nowMs) return false;
          }
          return true;
        });
        if (validMatched.length > 1) {
          multipleClients = validMatched;
        }
      }
    }

    const response = NextResponse.json({
      success: true,
      user: safeUser,
      token,
      multipleClients: multipleClients.length > 1 ? multipleClients : undefined,
    });

    // Set secure HTTP-only cookie
    response.cookies.set({
      name: TOKEN_COOKIE_NAME,
      value: token,
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 7, // 7 days
    });

    return response;
  } catch (err: any) {
    console.error('[Login API Error]:', err);
    const errorMessage = err?.message || (typeof err === 'string' ? err : 'Erro interno ao realizar login.');
    return NextResponse.json({ error: errorMessage }, { status: 500 });
  }
}
