
import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { getApiUser } from '@/lib/auth';
import { createNotification, notifyAdmins } from '@/lib/notifications';
import { generateId } from '@/lib/utils';
import { logAudit } from '@/lib/audit';

type RouteParams = { params: Promise<{ id: string }> };

async function insertTaskComment(
  db: ReturnType<typeof getDb>,
  params: { id: string; taskId: string; userId: string; text: string; type: string }
) {
  try {
    await db
      .prepare(`
        INSERT INTO task_comments (id, task_id, user_id, content, type, created_at)
        VALUES (?, ?, ?, ?, ?, datetime('now'))
      `)
      .bind(params.id, params.taskId, params.userId, params.text, params.type)
      .run();
  } catch (err: any) {
    // Fallback para bancos criados com a coluna 'comment' em vez de 'content'
    try {
      await db
        .prepare(`
          INSERT INTO task_comments (id, task_id, user_id, comment, type, created_at)
          VALUES (?, ?, ?, ?, ?, datetime('now'))
        `)
        .bind(params.id, params.taskId, params.userId, params.text, params.type)
        .run();
    } catch (fallbackErr) {
      console.error('[Task Approve] Erro ao salvar comentário:', err, fallbackErr);
    }
  }
}

async function insertTaskStatusHistory(
  db: ReturnType<typeof getDb>,
  params: {
    id: string;
    taskId: string;
    userId: string;
    previousStatus: string | null;
    newStatus: string;
    comment: string;
  }
) {
  try {
    await db
      .prepare(`
        INSERT INTO task_status_history (id, task_id, user_id, previous_status, new_status, comment, created_at)
        VALUES (?, ?, ?, ?, ?, ?, datetime('now'))
      `)
      .bind(params.id, params.taskId, params.userId, params.previousStatus, params.newStatus, params.comment)
      .run();
  } catch (err) {
    console.error('[Task Approve] Erro ao salvar histórico de status:', err);
  }
}

export async function POST(request: Request, { params }: RouteParams) {
  try {
    const user = await getApiUser(request);
    if (!user) {
      return NextResponse.json({ error: 'Não autenticado' }, { status: 401 });
    }

    const db = getDb();
    const { id: rawTaskId } = await params;
    const cleanId = rawTaskId.toString().replace(/^task-/, '');
    const body = await request.json().catch(() => ({}));
    const { action, description } = body; // action: 'approve' | 'approve_pre_production' | 'request_change' | 'reject'

    const task = await db
      .prepare(`
        SELECT t.*, p.client_id as project_client_id
        FROM tasks t
        LEFT JOIN projects p ON t.project_id = p.id
        WHERE t.id = ? OR t.id = ? OR t.id = ?
      `)
      .bind(cleanId, rawTaskId, `task_${cleanId}`)
      .first<any>();

    if (!task) {
      return NextResponse.json({ error: 'Tarefa não encontrada.' }, { status: 404 });
    }

    const taskId = task.id;

    // Client verification: clients can only approve/request changes for their own tasks (direct or via project)
    if (user.role === 'CLIENTE') {
      const isOwner = user.client_id
        ? task.client_id === user.client_id || task.project_client_id === user.client_id
        : false;
      if (!isOwner) {
        const clientMatch = await db
          .prepare('SELECT id FROM clients WHERE lower(email) = lower(?)')
          .bind(user.email)
          .first<{ id: string }>();
        if (!clientMatch || (task.client_id !== clientMatch.id && task.project_client_id !== clientMatch.id)) {
          return NextResponse.json({ error: 'Sem permissão.' }, { status: 403 });
        }
      }
    }

    const prevStatus = task.status;
    const prevLower = String(prevStatus || '').toLowerCase();
    const isPreProduction = prevLower.includes('pré-produ') || prevLower.includes('pre-produ') || prevLower.includes('pré produ') || prevLower.includes('pre produ');

    // Coleta todos os responsáveis pela tarefa + quem criou a tarefa
    const recipientIds = new Set<string>();
    try {
      const assignees = await db
        .prepare('SELECT user_id FROM task_assignees WHERE task_id = ?')
        .bind(taskId)
        .all<any>();

      for (const a of assignees.results || []) {
        if (a.user_id && a.user_id !== user.id) {
          recipientIds.add(a.user_id);
        }
      }
    } catch (err) {
      console.error('[Task Approve] Erro ao buscar responsáveis:', err);
    }
    if (task.created_by && task.created_by !== user.id) {
      recipientIds.add(task.created_by);
    }

    if (action === 'request_change') {
      if (!description || !description.trim()) {
        return NextResponse.json(
          { error: 'É obrigatório descrever o que precisa ser alterado.' },
          { status: 400 }
        );
      }

      const newStatus = 'Em alteração';

      // Update task status
      await db
        .prepare(`UPDATE tasks SET status = ?, updated_at = datetime('now') WHERE id = ?`)
        .bind(newStatus, taskId)
        .run();

      // Add comment with change request
      const commentContent = isPreProduction
        ? `[Alteração na Pré-produção] ${description.trim()}`
        : description.trim();
      await insertTaskComment(db, {
        id: generateId('com'),
        taskId,
        userId: user.id,
        text: commentContent,
        type: 'change_request',
      });

      // Status history
      await insertTaskStatusHistory(db, {
        id: generateId('thist'),
        taskId,
        userId: user.id,
        previousStatus: prevStatus,
        newStatus,
        comment: commentContent,
      });

      // Audit
      await logAudit({
        userId: user.id,
        action: 'CHANGE_REQUEST',
        module: 'TASKS',
        recordId: taskId,
        beforeData: { status: prevStatus },
        afterData: { status: newStatus, description: description.trim() },
      });

      const notifTitle = isPreProduction
        ? 'Solicitação de Alteração na Pré-produção'
        : 'Solicitação de Alteração de Conteúdo';
      const notifMsg = `${user.name} solicitou alterações na ${isPreProduction ? 'pré-produção da ' : ''}tarefa "${task.name}": "${description.trim().substring(0, 120)}"`;

      for (const targetUid of recipientIds) {
        await createNotification({
          userId: targetUid,
          title: notifTitle,
          message: notifMsg,
          type: 'change_request',
          referenceModule: 'tasks',
          referenceId: taskId,
        });
      }

      await notifyAdmins({
        title: notifTitle,
        message: notifMsg,
        type: 'change_request',
        referenceModule: 'tasks',
        referenceId: taskId,
      });

      return NextResponse.json({ success: true, status: newStatus });
    } else if (action === 'reject') {
      const newStatus = 'Em alteração';

      await db
        .prepare(`UPDATE tasks SET status = ?, updated_at = datetime('now') WHERE id = ?`)
        .bind(newStatus, taskId)
        .run();

      const reason = (description && description.trim()) ? description.trim() : 'Tarefa reprovada pelo cliente.';

      // Add comment
      await insertTaskComment(db, {
        id: generateId('com'),
        taskId,
        userId: user.id,
        text: `[REPROVADA] ${reason}`,
        type: 'rejection',
      });

      // Status history
      await insertTaskStatusHistory(db, {
        id: generateId('thist'),
        taskId,
        userId: user.id,
        previousStatus: prevStatus,
        newStatus,
        comment: `Reprovada pelo cliente: ${reason}`,
      });

      // Audit
      await logAudit({
        userId: user.id,
        action: 'REJECTION',
        module: 'TASKS',
        recordId: taskId,
        beforeData: { status: prevStatus },
        afterData: { status: newStatus, reason },
      });

      for (const targetUid of recipientIds) {
        await createNotification({
          userId: targetUid,
          title: 'Tarefa Reprovada pelo Cliente',
          message: `${user.name} reprovou a tarefa "${task.name}": "${reason.substring(0, 100)}"`,
          type: 'client_rejection',
          referenceModule: 'tasks',
          referenceId: taskId,
        });
      }

      return NextResponse.json({ success: true, status: newStatus });
    } else if (action === 'approve' || action === 'approve_pre_production') {
      // Se estava em Pré-produção, ao aprovar o cliente libera para "Em produção" e segue o fluxo normal
      const newStatus = (isPreProduction || action === 'approve_pre_production') ? 'Em produção' : 'Aprovada';

      await db
        .prepare(`UPDATE tasks SET status = ?, updated_at = datetime('now') WHERE id = ?`)
        .bind(newStatus, taskId)
        .run();

      const commentMsg = (isPreProduction || action === 'approve_pre_production')
        ? 'Pré-produção aprovada pelo cliente! Liberada para produção.'
        : 'Tarefa aprovada com sucesso.';

      // Add comment
      await insertTaskComment(db, {
        id: generateId('com'),
        taskId,
        userId: user.id,
        text: commentMsg,
        type: 'approval',
      });

      // Status history
      await insertTaskStatusHistory(db, {
        id: generateId('thist'),
        taskId,
        userId: user.id,
        previousStatus: prevStatus,
        newStatus,
        comment: commentMsg,
      });

      // Audit
      await logAudit({
        userId: user.id,
        action: (isPreProduction || action === 'approve_pre_production') ? 'APPROVE_PRE_PRODUCTION' : 'APPROVAL',
        module: 'TASKS',
        recordId: taskId,
        beforeData: { status: prevStatus },
        afterData: { status: newStatus },
      });

      const notifTitle = (isPreProduction || action === 'approve_pre_production')
        ? 'Pré-produção Aprovada para Produção!'
        : 'Tarefa Aprovada pelo Cliente!';
      const notifMsg = (isPreProduction || action === 'approve_pre_production')
        ? `${user.name} aprovou a pré-produção da tarefa "${task.name}". A tarefa entrou Em produção!`
        : `${user.name} aprovou a tarefa "${task.name}".`;

      for (const targetUid of recipientIds) {
        await createNotification({
          userId: targetUid,
          title: notifTitle,
          message: notifMsg,
          type: 'client_approval',
          referenceModule: 'tasks',
          referenceId: taskId,
        });
      }

      await notifyAdmins({
        title: notifTitle,
        message: notifMsg,
        type: 'client_approval',
        referenceModule: 'tasks',
        referenceId: taskId,
      });

      return NextResponse.json({ success: true, status: newStatus });
    }

    return NextResponse.json({ error: 'Ação inválida.' }, { status: 400 });
  } catch (err: any) {
    console.error('[Task Approve Error]:', err);
    return NextResponse.json({ error: 'Erro ao processar aprovação.' }, { status: 500 });
  }
}
