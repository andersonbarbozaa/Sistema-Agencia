import { NextRequest, NextResponse } from 'next/server';
import { getApiUser } from '@/lib/auth';
import { isMasterAdmin } from '@/lib/auth-constants';
import { getDb } from '@/lib/db';
import { logAudit } from '@/lib/audit';
import { calculateContractEndDate } from '@/lib/utils';

export async function POST(request: NextRequest) {
  try {
    const user = await getApiUser(request);

    // Validação estrita: apenas o titular master pode executar ações de concessão de acesso
    if (!user || !isMasterAdmin(user)) {
      return NextResponse.json(
        { error: 'Acesso restrito exclusivamente ao titular master.', code: 'FORBIDDEN_MASTER_ONLY' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { action, userId, workspaceId, days = 30, durationValue, durationUnit } = body;

    if (!action || (!userId && !workspaceId)) {
      return NextResponse.json(
        { error: 'Ação, usuário ou workspace não informados.' },
        { status: 400 }
      );
    }

    const db = getDb();

    // Determina o workspace alvo
    let targetWorkspaceId = workspaceId;
    if (!targetWorkspaceId && userId) {
      const u = await db.prepare('SELECT workspace_id FROM users WHERE id = ?').bind(userId).first<any>();
      targetWorkspaceId = u?.workspace_id || 'ws_default';
    }

    const ws = await db
      .prepare('SELECT * FROM workspaces WHERE id = ?')
      .bind(targetWorkspaceId)
      .first<any>();

    if (!ws) {
      return NextResponse.json({ error: 'Workspace não encontrado.' }, { status: 404 });
    }

    let successMessage = '';
    let updatedStatus = ws.subscription_status;
    let updatedTrialEnds = ws.trial_ends_at;

    // Identifica se o usuário alvo é um CLIENTE de agência
    let targetUserRecord: any = null;
    if (userId) {
      targetUserRecord = await db.prepare('SELECT id, role, client_id, email FROM users WHERE id = ?').bind(userId).first<any>();
    }

    try { await db.prepare('ALTER TABLE clients ADD COLUMN contract_duration_value INTEGER').run(); } catch {}
    try { await db.prepare('ALTER TABLE clients ADD COLUMN contract_duration_unit TEXT').run(); } catch {}
    try { await db.prepare('ALTER TABLE clients ADD COLUMN contract_starts_at TEXT').run(); } catch {}
    try { await db.prepare('ALTER TABLE clients ADD COLUMN contract_ends_at TEXT').run(); } catch {}

    if (action === 'set_contract_duration') {
      const numVal = Number(durationValue);
      const unitStr = String(durationUnit || 'mes');
      if (!numVal || numVal <= 0) {
        return NextResponse.json({ error: 'Informe um valor de tempo de contrato válido.' }, { status: 400 });
      }
      const nowIso = new Date().toISOString();
      const endDateIso = calculateContractEndDate(numVal, unitStr, nowIso);
      if (!endDateIso) {
        return NextResponse.json({ error: 'Não foi possível calcular a data final do contrato.' }, { status: 400 });
      }

      const unitLabel =
        unitStr === 'dia'
          ? (numVal === 1 ? 'dia' : 'dias')
          : unitStr === 'semana'
          ? (numVal === 1 ? 'semana' : 'semanas')
          : unitStr === 'ano'
          ? (numVal === 1 ? 'ano' : 'anos')
          : (numVal === 1 ? 'mês' : 'meses');

      if (targetUserRecord && targetUserRecord.role === 'CLIENTE') {
        const clientId = targetUserRecord.client_id;
        if (clientId) {
          await db
            .prepare(`
              UPDATE clients
              SET contract_duration_value = ?,
                  contract_duration_unit = ?,
                  contract_starts_at = ?,
                  contract_ends_at = ?,
                  status = 'ativo',
                  updated_at = ?
              WHERE id = ?
            `)
            .bind(numVal, unitStr, nowIso, endDateIso, nowIso, clientId)
            .run();
        } else if (targetUserRecord.email) {
          await db
            .prepare(`
              UPDATE clients
              SET contract_duration_value = ?,
                  contract_duration_unit = ?,
                  contract_starts_at = ?,
                  contract_ends_at = ?,
                  status = 'ativo',
                  updated_at = ?
              WHERE lower(email) = lower(?)
            `)
            .bind(numVal, unitStr, nowIso, endDateIso, nowIso, targetUserRecord.email)
            .run();
        }
        await db
          .prepare("UPDATE users SET status = 'ativo', updated_at = datetime('now') WHERE id = ?")
          .bind(userId)
          .run();

        successMessage = `Tempo de contrato do cliente configurado para ${numVal} ${unitLabel}! Acesso ativo até ${new Date(endDateIso).toLocaleDateString('pt-BR')}.`;
      } else {
        updatedTrialEnds = endDateIso;
        updatedStatus = 'trial';
        await db
          .prepare(`
            UPDATE workspaces
            SET subscription_status = 'trial',
                trial_ends_at = ?,
                updated_at = datetime('now')
            WHERE id = ?
          `)
          .bind(updatedTrialEnds, targetWorkspaceId)
          .run();

        if (userId) {
          await db
            .prepare("UPDATE users SET status = 'ativo', updated_at = datetime('now') WHERE id = ?")
            .bind(userId)
            .run();
        }
        successMessage = `Tempo de contrato definido para ${numVal} ${unitLabel}! Acesso ativo até ${new Date(endDateIso).toLocaleDateString('pt-BR')}.`;
      }
    } else if (action === 'grant_access') {
      // Libera acesso 100% ativo (Assinatura Ativada pelo Master)
      if (targetUserRecord && targetUserRecord.role === 'CLIENTE') {
        const nowIso = new Date().toISOString();
        if (targetUserRecord.client_id) {
          await db
            .prepare(`
              UPDATE clients
              SET contract_duration_value = NULL,
                  contract_duration_unit = NULL,
                  contract_ends_at = NULL,
                  status = 'ativo',
                  updated_at = ?
              WHERE id = ?
            `)
            .bind(nowIso, targetUserRecord.client_id)
            .run();
        }
        await db
          .prepare("UPDATE users SET status = 'ativo', updated_at = datetime('now') WHERE id = ?")
          .bind(userId)
          .run();
        successMessage = 'Acesso do cliente liberado por tempo indeterminado!';
      } else {
        updatedStatus = 'active';
        await db
          .prepare(
            `UPDATE workspaces 
             SET subscription_status = 'active', 
                 updated_at = datetime('now') 
             WHERE id = ?`
          )
          .bind(targetWorkspaceId)
          .run();

        if (userId) {
          await db
            .prepare("UPDATE users SET status = 'ativo', updated_at = datetime('now') WHERE id = ?")
            .bind(userId)
            .run();
        }

        successMessage = 'Acesso liberado com sucesso! O workspace agora possui status Ativo.';
      }
    } else if (action === 'extend_trial') {
      // Adiciona dias ao período de teste grátis
      const numDays = Math.max(1, parseInt(String(days), 10) || 30);
      const now = Date.now();

      // Se o trial atual ainda não venceu, soma a partir dele; caso contrário, soma a partir de hoje
      let baseTime = now;
      if (ws.trial_ends_at) {
        const currentEnd = new Date(ws.trial_ends_at).getTime();
        if (currentEnd > now) {
          baseTime = currentEnd;
        }
      }

      const newDate = new Date(baseTime + numDays * 24 * 60 * 60 * 1000);
      updatedTrialEnds = newDate.toISOString();
      updatedStatus = 'trial';

      await db
        .prepare(
          `UPDATE workspaces 
           SET subscription_status = 'trial', 
               trial_ends_at = ?, 
               updated_at = datetime('now') 
           WHERE id = ?`
        )
        .bind(updatedTrialEnds, targetWorkspaceId)
        .run();

      if (userId) {
        await db
          .prepare("UPDATE users SET status = 'ativo', updated_at = datetime('now') WHERE id = ?")
          .bind(userId)
          .run();
      }

      successMessage = `Período de teste estendido em +${numDays} dias! Válido até ${newDate.toLocaleDateString('pt-BR')}.`;
    } else if (action === 'suspend_access') {
      // Suspende / bloqueia acesso
      if (targetUserRecord && targetUserRecord.role === 'CLIENTE') {
        const pastIso = new Date(Date.now() - 1000).toISOString();
        if (targetUserRecord.client_id) {
          await db
            .prepare("UPDATE clients SET status = 'inativo', contract_ends_at = ?, updated_at = datetime('now') WHERE id = ?")
            .bind(pastIso, targetUserRecord.client_id)
            .run();
        }
        await db
          .prepare("UPDATE users SET status = 'inativo', updated_at = datetime('now') WHERE id = ?")
          .bind(userId)
          .run();
        successMessage = 'Acesso do cliente bloqueado com sucesso.';
      } else {
        updatedStatus = 'cancelled';
        await db
          .prepare(
            `UPDATE workspaces 
             SET subscription_status = 'cancelled', 
                 updated_at = datetime('now') 
             WHERE id = ?`
          )
          .bind(targetWorkspaceId)
          .run();

        successMessage = 'Acesso do workspace suspenso com sucesso.';
      }
    } else {
      return NextResponse.json({ error: 'Ação inválida.' }, { status: 400 });
    }

    // Registra log de auditoria
    await logAudit({
      userId: user.id,
      action: `MASTER_ADMIN_${action.toUpperCase()}`,
      module: 'BILLING',
      recordId: targetWorkspaceId,
      beforeData: ws,
      afterData: {
        subscription_status: updatedStatus,
        trial_ends_at: updatedTrialEnds,
        action,
        granted_by: user.email,
      },
    });

    return NextResponse.json({
      success: true,
      message: successMessage,
      workspace: {
        id: targetWorkspaceId,
        subscription_status: updatedStatus,
        trial_ends_at: updatedTrialEnds,
      },
    });
  } catch (error: any) {
    console.error('[POST /api/admin-master/actions error]:', error);
    return NextResponse.json(
      { error: error?.message || 'Erro ao processar ação administrativa' },
      { status: 500 }
    );
  }
}
