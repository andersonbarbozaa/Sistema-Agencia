import { NextResponse } from 'next/server';
import { getDb, ensureSchemaOnce } from '@/lib/db';
import { getApiUser } from '@/lib/auth';
import { detectMediaType, extractMediaFileName } from '@/lib/media';
import { generateId } from '@/lib/utils';
import { logAudit } from '@/lib/audit';

type RouteParams = { params: Promise<{ id: string }> };

export async function GET(request: Request, { params }: RouteParams) {
  try {
    const user = await getApiUser(request);
    if (!user) {
      return NextResponse.json({ error: 'Não autenticado' }, { status: 401 });
    }

    const db = getDb();
    await ensureSchemaOnce('task_media_links_v1', db, [
      'ALTER TABLE task_media_links ADD COLUMN title TEXT',
      'ALTER TABLE task_media_links ADD COLUMN created_by TEXT',
      'ALTER TABLE task_media_links ADD COLUMN uploaded_by TEXT',
      'ALTER TABLE task_media_links ADD COLUMN sort_order INTEGER DEFAULT 0',
    ]);
    const { id: taskId } = await params;
    const cleanTaskId = (taskId || '').toString().replace(/^task-/, '');

    const mediaLinks = await db
      .prepare(`
        SELECT ml.*, 
               COALESCE(NULLIF(ml.title, ''), NULLIF(ml.description, ''), 'Mídia da Tarefa') as title,
               COALESCE(ml.created_by, ml.uploaded_by) as created_by,
               u.name as created_by_name
        FROM task_media_links ml
        LEFT JOIN users u ON COALESCE(ml.created_by, ml.uploaded_by) = u.id
        WHERE ml.task_id = ? OR ml.task_id = ? OR ml.task_id = ?
        ORDER BY COALESCE(ml.sort_order, 0) ASC, ml.created_at DESC
      `)
      .bind(cleanTaskId, taskId, `task_${cleanTaskId}`)
      .all();

    return NextResponse.json({
      media: mediaLinks.results || [],
      media_links: mediaLinks.results || [],
    });
  } catch (err: any) {
    console.error('[GET /api/tasks/[id]/media]', err);
    return NextResponse.json({ error: 'Erro ao buscar links de mídia.' }, { status: 500 });
  }
}

export async function POST(request: Request, { params }: RouteParams) {
  try {
    const user = await getApiUser(request);
    if (!user) return NextResponse.json({ error: 'Não autenticado' }, { status: 401 });

    const db = getDb();
    const { id: rawTaskId } = await params;
    const taskId = (rawTaskId || '').toString().replace(/^task-/, '');
    const body = await request.json();
    const { url, media_type, description, title } = body;

    if (!url || typeof url !== 'string' || !url.trim()) {
      return NextResponse.json({ error: 'A URL é obrigatória.' }, { status: 400 });
    }

    const trimmedUrl = url.trim();
    const detectedType = media_type && media_type !== 'other' ? media_type : detectMediaType(trimmedUrl);
    const mediaId = generateId('med');
    const finalTitle = (title && title.trim())
      ? title.trim()
      : (description && description.trim())
        ? description.trim()
        : extractMediaFileName(trimmedUrl, detectedType);

    // Auto-garantir que colunas existam (compatibilidade Cloudflare D1 e SQLite local)
    await ensureSchemaOnce('task_media_links_v1', db, [
      'ALTER TABLE task_media_links ADD COLUMN title TEXT',
      'ALTER TABLE task_media_links ADD COLUMN created_by TEXT',
      'ALTER TABLE task_media_links ADD COLUMN uploaded_by TEXT',
      'ALTER TABLE task_media_links ADD COLUMN sort_order INTEGER DEFAULT 0',
    ]);

    const maxOrderRow = await db
      .prepare('SELECT COALESCE(MAX(sort_order), -1) as max_order FROM task_media_links WHERE task_id = ? OR task_id = ? OR task_id = ?')
      .bind(taskId, rawTaskId, `task_${taskId}`)
      .first<{ max_order: number }>()
      .catch(() => ({ max_order: -1 }));
    const nextSortOrder = (maxOrderRow?.max_order ?? -1) + 1;

    try {
      await db
        .prepare(`
          INSERT INTO task_media_links (id, task_id, title, url, media_type, description, sort_order, created_by, uploaded_by, created_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
        `)
        .bind(mediaId, taskId, finalTitle, trimmedUrl, detectedType, description || null, nextSortOrder, user.id, user.id)
        .run();
    } catch (insertErr: any) {
      console.warn('[POST /api/tasks/[id]/media] First insert attempt failed, trying fallback:', insertErr?.message);
      // Fallback para schema legado com uploaded_by ou created_by separado
      try {
        await db
          .prepare(`
            INSERT INTO task_media_links (id, task_id, url, media_type, description, uploaded_by, created_at)
            VALUES (?, ?, ?, ?, ?, ?, datetime('now'))
          `)
          .bind(mediaId, taskId, trimmedUrl, detectedType, description || null, user.id)
          .run();
      } catch (fallbackErr: any) {
        console.error('[POST /api/tasks/[id]/media] Fallback insert failed:', fallbackErr?.message);
        throw fallbackErr;
      }
    }

    try {
      await logAudit({
        userId: user.id,
        action: 'ADD_MEDIA',
        module: 'TASKS',
        recordId: mediaId,
        afterData: { taskId, url: trimmedUrl, media_type: detectedType, title: finalTitle },
      });
    } catch (auditErr) {
      console.warn('[POST /api/tasks/[id]/media] Audit log ignored:', auditErr);
    }

    const createdMedia = {
      id: mediaId,
      task_id: taskId,
      title: finalTitle,
      url: trimmedUrl,
      media_type: detectedType,
      description: description || null,
      sort_order: nextSortOrder,
      created_by: user.id,
      uploaded_by: user.id,
      created_by_name: user.name,
    };

    return NextResponse.json({
      success: true,
      media: createdMedia,
      media_links: [createdMedia],
    });
  } catch (err: any) {
    console.error('[POST /api/tasks/[id]/media] Error adding media:', err?.message || err);
    return NextResponse.json({ error: 'Erro ao adicionar link.' }, { status: 500 });
  }
}

export async function PATCH(request: Request, { params }: RouteParams) {
  try {
    const user = await getApiUser(request);
    if (!user) {
      return NextResponse.json({ error: 'Não autenticado' }, { status: 401 });
    }
    if (user.role === 'CLIENTE') {
      return NextResponse.json({ error: 'Sem permissão para reordenar mídias.' }, { status: 403 });
    }

    const db = getDb();
    await ensureSchemaOnce('task_media_links_v1', db, [
      'ALTER TABLE task_media_links ADD COLUMN title TEXT',
      'ALTER TABLE task_media_links ADD COLUMN created_by TEXT',
      'ALTER TABLE task_media_links ADD COLUMN uploaded_by TEXT',
      'ALTER TABLE task_media_links ADD COLUMN sort_order INTEGER DEFAULT 0',
    ]);

    const { id: rawTaskId } = await params;
    const cleanTaskId = (rawTaskId || '').toString().replace(/^task-/, '');
    const body = await request.json();
    const orderedIds = Array.isArray(body?.orderedIds)
      ? body.orderedIds.filter((id: unknown): id is string => typeof id === 'string' && id.trim().length > 0)
      : [];

    if (orderedIds.length === 0) {
      return NextResponse.json({ error: 'Lista de IDs inválida.' }, { status: 400 });
    }

    for (let i = 0; i < orderedIds.length; i++) {
      await db
        .prepare(`
          UPDATE task_media_links
          SET sort_order = ?
          WHERE id = ? AND (task_id = ? OR task_id = ? OR task_id = ?)
        `)
        .bind(i, orderedIds[i], cleanTaskId, rawTaskId, `task_${cleanTaskId}`)
        .run();
    }

    try {
      await logAudit({
        userId: user.id,
        action: 'REORDER_MEDIA',
        module: 'TASKS',
        recordId: cleanTaskId,
        afterData: { taskId: cleanTaskId, orderedIds },
      });
    } catch (_) {}

    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error('[PATCH /api/tasks/[id]/media] Error reordering media:', err?.message || err);
    return NextResponse.json({ error: 'Erro ao reordenar mídias.' }, { status: 500 });
  }
}
