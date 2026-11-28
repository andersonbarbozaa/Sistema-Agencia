import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const code = searchParams.get('code') || searchParams.get('invite') || searchParams.get('workspace');

    const db = getDb();
    try {
      await db.prepare('ALTER TABLE workspaces ADD COLUMN logo_url TEXT').run();
    } catch {}
    try {
      await db.prepare('ALTER TABLE workspaces ADD COLUMN description TEXT').run();
    } catch {}

    let workspace = null;

    if (code && code.trim()) {
      workspace = await db
        .prepare(
          `SELECT id, name, description, logo_url, invite_code, created_at
           FROM workspaces
           WHERE invite_code = ? OR id = ?
           LIMIT 1`
        )
        .bind(code.trim(), code.trim())
        .first<{ id: string; name: string; description: string | null; logo_url: string | null; invite_code: string; created_at: string }>();
    }

    // Se nenhum código foi informado (ou como fallback público na tela de login), retorna o workspace principal/ativo da agência
    if (!workspace && !code) {
      workspace = await db
        .prepare(
          `SELECT id, name, description, logo_url, invite_code, created_at
           FROM workspaces
           WHERE id = 'ws_default'
           LIMIT 1`
        )
        .first<any>();

      if (!workspace) {
        workspace = await db
          .prepare(
            `SELECT id, name, description, logo_url, invite_code, created_at
             FROM workspaces
             ORDER BY updated_at DESC, created_at ASC
             LIMIT 1`
          )
          .first<any>();
      }
    }

    if (!workspace) {
      return NextResponse.json({ error: 'Área de Trabalho não encontrada ou link de convite expirado.' }, { status: 404 });
    }

    return NextResponse.json({ workspace });
  } catch (error) {
    console.error('[GET /api/workspaces/invite-info]', error);
    return NextResponse.json({ error: 'Erro ao validar link de convite' }, { status: 500 });
  }
}
