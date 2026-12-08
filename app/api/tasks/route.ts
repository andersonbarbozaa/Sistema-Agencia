import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { getApiUser, isAdmin } from '@/lib/auth';
import { logAudit } from '@/lib/audit';
import { createNotification, notifyAdmins } from '@/lib/notifications';
import { detectMediaType } from '@/lib/media';
import { generateId } from '@/lib/utils';
import { TaskChecklistItem } from '@/types';

function parseTaskChecklist(raw: any): TaskChecklistItem[] {
  if (!raw) return [];
  let arr = raw;
  if (typeof raw === 'string') {
    try {
      arr = JSON.parse(raw);
    } catch {
      return [];
    }
  }
  if (!Array.isArray(arr)) return [];
  return arr
    .filter((item) => item && typeof item.text === 'string' && item.text.trim().length > 0)
    .map((item, idx) => ({
      id: item.id || `chk_${idx}_${Date.now()}`,
      text: item.text.trim(),
      completed: Boolean(item.completed),
    }));
}

// ---------------------------------------------------------------------------
// GET /api/tasks
// List tasks with cursor-based pagination (20 per page) and optional filters.
// ---------------------------------------------------------------------------
export async function GET(request: Request) {
  try {
    const user = await getApiUser(request);
    if (!user) {
      return NextResponse.json({ error: 'Não autenticado' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status');
    const client_id = searchParams.get('client_id');
    const assignee_id = searchParams.get('assignee_id');
    const category_id = searchParams.get('category_id');
    const calendar_id = searchParams.get('calendar_id');
    const cursor = searchParams.get('cursor');
    const limitParam = Number(searchParams.get('limit'));
    const limit = limitParam > 0 ? limitParam : 1000;

    const db = getDb();
    try { await db.prepare('ALTER TABLE clients ADD COLUMN company_name TEXT').run(); } catch {}
    try { await db.prepare('ALTER TABLE clients ADD COLUMN trade_name TEXT').run(); } catch {}
    try { await db.prepare('ALTER TABLE clients ADD COLUMN corporate_name TEXT').run(); } catch {}
    try { await db.prepare('ALTER TABLE tasks ADD COLUMN start_date TEXT').run(); } catch {}
    try { await db.prepare('ALTER TABLE tasks ADD COLUMN visibility TEXT DEFAULT "group"').run(); } catch {}
    try { await db.prepare('ALTER TABLE tasks ADD COLUMN calendar_id TEXT').run(); } catch {}
    try { await db.prepare('ALTER TABLE tasks ADD COLUMN checklist TEXT').run(); } catch {}
    try { await db.prepare('ALTER TABLE task_media_links ADD COLUMN sort_order INTEGER DEFAULT 0').run(); } catch {}

    const baseSelect = `
      SELECT t.*, COALESCE(NULLIF(c.company_name, ''), NULLIF(c.trade_name, ''), NULLIF(c.corporate_name, ''), c.name) as client_name,
      c.name as client_person_name,
      COALESCE(NULLIF(c.company_name, ''), NULLIF(c.trade_name, ''), NULLIF(c.corporate_name, ''), c.name) as client_company_name,
      COALESCE(
        tc.name,
        (SELECT tc2.name FROM task_categories tc2 WHERE lower(tc2.name) = lower(t.category_id) LIMIT 1),
        t.category_id
      ) as category_name,
      COALESCE(
        tc.color,
        (SELECT tc2.color FROM task_categories tc2 WHERE lower(tc2.name) = lower(t.category_id) LIMIT 1)
      ) as category_color,
             u.name as created_by_name,
             (SELECT COUNT(*) FROM task_media_links WHERE task_id = t.id) as media_links_count,
             (SELECT url FROM task_media_links WHERE task_id = t.id ORDER BY COALESCE(sort_order, 0) ASC, CASE WHEN media_type = 'image' THEN 1 WHEN media_type = 'video' THEN 2 ELSE 3 END, created_at DESC LIMIT 1) as cover_image_url,
             (SELECT media_type FROM task_media_links WHERE task_id = t.id ORDER BY COALESCE(sort_order, 0) ASC, CASE WHEN media_type = 'image' THEN 1 WHEN media_type = 'video' THEN 2 ELSE 3 END, created_at DESC LIMIT 1) as cover_media_type,
             (SELECT COUNT(*) FROM task_comments WHERE task_id = t.id) as comments_count,
             (SELECT status FROM task_deletion_requests WHERE task_id = t.id AND status = 'pending' LIMIT 1) as deletion_request_status,
             (SELECT status FROM financial_transactions WHERE task_id = t.id AND type = 'Entrada' LIMIT 1) as financial_status,
             (SELECT id FROM financial_transactions WHERE task_id = t.id AND type = 'Entrada' LIMIT 1) as financial_id
      FROM tasks t
      LEFT JOIN clients c ON t.client_id = c.id
      LEFT JOIN projects p ON t.project_id = p.id
      LEFT JOIN task_categories tc ON t.category_id = tc.id
      LEFT JOIN users u ON t.created_by = u.id
    `;

    const conditions: string[] = [];
    const params: any[] = [];

    const wsId = user.workspace_id || 'ws_default';

    // Role-based visibility
    if (user.role === 'CLIENTE') {
      if (user.client_id) {
        conditions.push('(t.client_id = ? OR p.client_id = ?)');
        params.push(user.client_id, user.client_id);
      } else {
        conditions.push('(t.client_id IN (SELECT id FROM clients WHERE lower(email) = lower(?)) OR p.client_id IN (SELECT id FROM clients WHERE lower(email) = lower(?)))');
        params.push(user.email, user.email);
      }
    } else {
      conditions.push("(t.workspace_id = ? OR (t.workspace_id IS NULL AND ? = 'ws_default') OR c.workspace_id = ?)");
      params.push(wsId, wsId, wsId);

      // Private tasks visibility (Plano Equipe Pro)
      if (user.role === 'COLABORADOR') {
        conditions.push("(t.visibility IS NULL OR (t.visibility != 'private' AND t.visibility != 'privado') OR t.created_by = ? OR EXISTS (SELECT 1 FROM task_assignees ta WHERE ta.task_id = t.id AND ta.user_id = ?))");
        params.push(user.id, user.id);
      }
    }

    if (status) {
      conditions.push('t.status = ?');
      params.push(status);
    }
    if (client_id && user.role !== 'CLIENTE') {
      conditions.push('t.client_id = ?');
      params.push(client_id);
    }
    if (category_id) {
      conditions.push('t.category_id = ?');
      params.push(category_id);
    }
    if (calendar_id && calendar_id !== 'all') {
      conditions.push('t.calendar_id = ?');
      params.push(calendar_id);
    }

    if (assignee_id) {
      conditions.push('EXISTS (SELECT 1 FROM task_assignees ta WHERE ta.task_id = t.id AND ta.user_id = ?)');
      params.push(assignee_id);
    }

    if (cursor) {
      const cursorDecoded = Buffer.from(cursor, 'base64').toString('utf8');
      conditions.push("(t.created_at < ? OR (t.created_at = ? AND t.id < ?))");
      params.push(cursorDecoded, cursorDecoded, cursor);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const query = `
      ${baseSelect}
      ${whereClause}
      ORDER BY t.created_at DESC, t.id DESC
      LIMIT ?
    `;
    params.push(limit + 1);

    const { results } = await db.prepare(query).bind(...params).all<any>();

    const hasMore = results.length > limit;
    const rawTasks = hasMore ? results.slice(0, limit) : results;

    // Normalizing task fields for both name/title and delivery_date/due_date
    const tasks = rawTasks.map((t: any) => {
      const checklist = parseTaskChecklist(t.checklist);
      return {
        ...t,
        title: t.name,
        due_date: t.delivery_date,
        checklist,
        checklist_total: checklist.length,
        checklist_completed: checklist.filter((i) => i.completed).length,
      };
    });

    if (tasks.length > 0) {
      const ids = tasks.map((t: any) => `'${t.id}'`).join(',');
      const [assigneeRes, mediaRes] = await Promise.all([
        db
          .prepare(`
            SELECT ta.task_id, u.id, u.name, u.avatar_url, u.role
            FROM task_assignees ta
            JOIN users u ON ta.user_id = u.id
            WHERE ta.task_id IN (${ids})
          `)
          .all<any>(),
        db
          .prepare(`
            SELECT tml.*
            FROM task_media_links tml
            WHERE tml.task_id IN (${ids})
            ORDER BY COALESCE(tml.sort_order, 0) ASC, tml.created_at DESC
          `)
          .all<any>()
          .catch(() => ({ results: [] as any[] })),
      ]);

      const assigneeRows = assigneeRes.results || [];
      const assigneeMap: Record<string, any[]> = {};
      for (const row of assigneeRows) {
        if (!assigneeMap[row.task_id]) assigneeMap[row.task_id] = [];
        assigneeMap[row.task_id].push({ id: row.id, name: row.name, avatar_url: row.avatar_url, role: row.role });
      }

      const mediaRows = mediaRes.results || [];
      const mediaMap: Record<string, any[]> = {};
      for (const row of mediaRows) {
        if (!mediaMap[row.task_id]) mediaMap[row.task_id] = [];
        mediaMap[row.task_id].push({
          ...row,
          title: row.title || row.description || 'Mídia da Tarefa',
        });
      }

      for (const task of tasks) {
        task.assignees = assigneeMap[task.id] || [];
        const taskMedia = mediaMap[task.id] || [];
        task.media = taskMedia;
        task.media_links = taskMedia;
      }
    }

    let nextCursor: string | null = null;
    if (hasMore && tasks.length > 0) {
      const last = tasks[tasks.length - 1];
      nextCursor = Buffer.from(last.created_at).toString('base64');
    }

    return NextResponse.json({
      tasks,
      pagination: {
        hasMore,
        nextCursor,
        count: tasks.length,
      },
    });
  } catch (error) {
    console.error('[GET /api/tasks]', error);
    return NextResponse.json({ error: 'Erro interno do servidor' }, { status: 500 });
  }
}

// ---------------------------------------------------------------------------
// POST /api/tasks
// ---------------------------------------------------------------------------
export async function POST(request: Request) {
  try {
    const user = await getApiUser(request);
    if (!user) {
      return NextResponse.json({ error: 'Não autenticado' }, { status: 401 });
    }
    if (user.role === 'CLIENTE') {
      return NextResponse.json({ error: 'Sem permissão para criar tarefas' }, { status: 403 });
    }

    const body = await request.json();
    const taskName = (body.name || body.title || '').trim();
    const description = body.description || null;
    const status = body.status || 'Não iniciada';
    const client_id = body.client_id;
    const category_id = body.category_id || null;
    const start_date = body.start_date || null;
    const delivery_date = body.delivery_date || body.due_date || null;
    const value = body.value ? Number(body.value) : 0;
    const notes = body.notes || null;
    const assignees = body.assignees || body.assignee_ids || [];
    const visibility = body.visibility === 'private' ? 'private' : 'group';
    const calendar_id = body.calendar_id || null;
    const checklist = parseTaskChecklist(body.checklist);
    const checklistJson = checklist.length > 0 ? JSON.stringify(checklist) : null;

    if (!taskName) {
      return NextResponse.json({ error: 'Nome da tarefa é obrigatório' }, { status: 400 });
    }

    if (!client_id) {
      return NextResponse.json({ error: 'Cliente é obrigatório' }, { status: 400 });
    }

    const db = getDb();
    try {
      await db.prepare('ALTER TABLE clients ADD COLUMN company_name TEXT').run();
    } catch {}
    const id = 'task_' + Math.random().toString(36).substring(2, 9) + Date.now().toString(36);
    const now = new Date().toISOString();

    const wsId = user.workspace_id || 'ws_default';

    try {
      await db
        .prepare(`
          INSERT INTO tasks (id, name, description, status, client_id,
                             category_id, start_date, delivery_date, value, notes, created_by, workspace_id, visibility, calendar_id, checklist, created_at, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `)
        .bind(
          id,
          taskName,
          description,
          status,
          client_id,
          category_id,
          start_date,
          delivery_date,
          value,
          notes,
          user.id,
          wsId,
          visibility,
          calendar_id,
          checklistJson,
          now,
          now
        )
        .run();
    } catch (insertError: any) {
      const errMsg = (insertError?.message || '').toLowerCase();
      if (
        errMsg.includes('no such column') ||
        errMsg.includes('has no column') ||
        errMsg.includes('sqlite_error')
      ) {
        try { await db.prepare('ALTER TABLE tasks ADD COLUMN start_date TEXT').run(); } catch(e){}
        try { await db.prepare('ALTER TABLE tasks ADD COLUMN visibility TEXT DEFAULT "group"').run(); } catch(e){}
        try { await db.prepare('ALTER TABLE tasks ADD COLUMN calendar_id TEXT').run(); } catch(e){}
        try { await db.prepare('ALTER TABLE tasks ADD COLUMN address TEXT').run(); } catch(e){}
        try { await db.prepare('ALTER TABLE tasks ADD COLUMN value REAL DEFAULT 0').run(); } catch(e){}
        try { await db.prepare('ALTER TABLE tasks ADD COLUMN notes TEXT').run(); } catch(e){}
        try { await db.prepare('ALTER TABLE tasks ADD COLUMN delivery_date TEXT').run(); } catch(e){}
        try { await db.prepare('ALTER TABLE tasks ADD COLUMN checklist TEXT').run(); } catch(e){}
        await db
          .prepare(`
            INSERT INTO tasks (id, name, description, status, client_id,
                               category_id, start_date, delivery_date, value, notes, created_by, workspace_id, visibility, calendar_id, checklist, created_at, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          `)
          .bind(
            id,
            taskName,
            description,
            status,
            client_id,
            category_id,
            start_date,
            delivery_date,
            value,
            notes,
            user.id,
            wsId,
            visibility,
            calendar_id,
            checklistJson,
            now,
            now
          )
          .run();
      } else {
        throw insertError;
      }
    }

    if (Array.isArray(assignees) && assignees.length > 0) {
      for (const userId of assignees) {
        const assigneeId = 'ta_' + Math.random().toString(36).substring(2, 9) + Date.now().toString(36);
        await db
          .prepare(`INSERT INTO task_assignees (id, task_id, user_id, assigned_at) VALUES (?, ?, ?, ?)`)
          .bind(assigneeId, id, userId, now)
          .run();
      }
    }

    const histId = 'tsh_' + Math.random().toString(36).substring(2, 9) + Date.now().toString(36);
    await db
      .prepare(`
        INSERT INTO task_status_history (id, task_id, user_id, previous_status, new_status, comment, created_at)
        VALUES (?, ?, ?, NULL, ?, ?, ?)
      `)
      .bind(histId, id, user.id, status, 'Tarefa criada', now)
      .run();

    if (value > 0) {
      const txId = 'fin_' + Math.random().toString(36).substring(2, 9) + Date.now().toString(36);
      const dueDate = delivery_date || now.split('T')[0];

      // Fetch client name to format description: "<Cliente> - <Nome da Tarefa>"
      const clientRow = client_id
        ? await db.prepare("SELECT COALESCE(NULLIF(company_name, ''), NULLIF(trade_name, ''), NULLIF(corporate_name, ''), name) as name FROM clients WHERE id = ?").bind(client_id).first<{ name: string }>()
        : null;
      const clientPrefix = clientRow?.name ? `${clientRow.name} - ` : '';
      const txDesc = `${clientPrefix}${taskName}`;

      await db
        .prepare(`
          INSERT INTO financial_transactions (id, type, description, amount, status, due_date,
                                              client_id, task_id, workspace_id,
                                              created_by, created_at, updated_at)
          VALUES (?, 'Entrada', ?, ?, 'Pendente', ?, ?, ?, ?, ?, ?, ?)
        `)
        .bind(txId, txDesc, value, dueDate, client_id, id, wsId, user.id, now, now)
        .run();
    }

    if (Array.isArray(assignees) && assignees.length > 0) {
      for (const userId of assignees) {
        if (userId !== user.id) {
          await createNotification({
            userId,
            title: 'Nova tarefa atribuída',
            message: `Você foi atribuído à tarefa "${taskName}"`,
            type: 'task',
            referenceModule: 'tasks',
            referenceId: id,
          });
        }
      }
    }

    // Inserção de links de mídia/vídeo/imagem criados junto à tarefa
    const mediaToInsert: Array<{ url: string; title?: string; media_type?: string; description?: string }> = [];
    if (body.media_url && typeof body.media_url === 'string' && body.media_url.trim()) {
      mediaToInsert.push({
        url: body.media_url.trim(),
        title: body.media_title?.trim() || '',
        media_type: body.media_type,
        description: body.media_description || null,
      });
    }
    if (Array.isArray(body.media_links)) {
      for (const m of body.media_links) {
        if (m && m.url && typeof m.url === 'string' && m.url.trim()) {
          mediaToInsert.push({
            url: m.url.trim(),
            title: m.title?.trim() || '',
            media_type: m.media_type,
            description: m.description || null,
          });
        }
      }
    }

    if (mediaToInsert.length > 0) {
      // Auto-garantir que colunas existam (compatibilidade Cloudflare D1 e SQLite local)
      try { await db.prepare('ALTER TABLE task_media_links ADD COLUMN title TEXT').run(); } catch (_) {}
      try { await db.prepare('ALTER TABLE task_media_links ADD COLUMN created_by TEXT').run(); } catch (_) {}
      try { await db.prepare('ALTER TABLE task_media_links ADD COLUMN uploaded_by TEXT').run(); } catch (_) {}
      try { await db.prepare('ALTER TABLE task_media_links ADD COLUMN sort_order INTEGER DEFAULT 0').run(); } catch (_) {}

      for (let i = 0; i < mediaToInsert.length; i++) {
        const m = mediaToInsert[i];
        const medId = generateId('med');
        const detectedType = m.media_type && m.media_type !== 'other' ? m.media_type : detectMediaType(m.url);
        const finalTitle = m.title || (detectedType === 'video' ? 'Vídeo da Tarefa' : detectedType === 'image' ? 'Imagem da Tarefa' : 'Arquivo da Tarefa');
        try {
          await db
            .prepare(`
              INSERT INTO task_media_links (id, task_id, title, url, media_type, description, sort_order, created_by, uploaded_by, created_at)
              VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            `)
            .bind(medId, id, finalTitle, m.url, detectedType, m.description || null, i, user.id, user.id, now)
            .run();
        } catch (mErr: any) {
          console.warn('[POST /api/tasks] Primary media insert failed, attempting fallback:', mErr?.message);
          try {
            await db
              .prepare(`
                INSERT INTO task_media_links (id, task_id, url, media_type, description, uploaded_by, created_at)
                VALUES (?, ?, ?, ?, ?, ?, ?)
              `)
              .bind(medId, id, m.url, detectedType, m.description || null, user.id, now)
              .run();
          } catch (retryErr: any) {
            console.error('[POST /api/tasks] Fallback media insert also failed:', retryErr?.message);
          }
        }
      }
    }

    await logAudit({
      userId: user.id,
      action: 'CREATE',
      module: 'tasks',
      recordId: id,
      afterData: { name: taskName, client_id, delivery_date, value },
      ipAddress: request.headers.get('x-forwarded-for'),
    });

    return NextResponse.json(
      {
        task: {
          id,
          name: taskName,
          title: taskName,
          description,
          status,
          client_id,
          category_id,
          delivery_date,
          due_date: delivery_date,
          value,
          notes,
          visibility,
          calendar_id,
          checklist,
          checklist_total: checklist.length,
          checklist_completed: checklist.filter((i) => i.completed).length,
          created_by: user.id,
          created_at: now,
          updated_at: now,
        },
      },
      { status: 201 }
    );
  } catch (error: any) {
    console.error('[POST /api/tasks]', error);
    return NextResponse.json({ error: error?.message || 'Erro interno do servidor' }, { status: 500 });
  }
}
