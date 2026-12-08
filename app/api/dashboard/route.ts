
import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { getApiUser, isClient, isAdmin } from '@/lib/auth';

export async function GET(request: Request) {
  try {
    const user = await getApiUser(request);
    if (!user) {
      return NextResponse.json({ error: 'NÃ£o autenticado.' }, { status: 401 });
    }

    const db = getDb();
    try {
      await db.prepare('ALTER TABLE clients ADD COLUMN company_name TEXT').run();
    } catch {}
    try {
      await db.prepare('ALTER TABLE task_media_links ADD COLUMN sort_order INTEGER DEFAULT 0').run();
    } catch {}
    const today = new Date().toISOString().split('T')[0];

        // IF CLIENT: Restricted dashboard data only
    if (isClient(user)) {
      const clientId = user.client_id || '';
      const clientWhereTasks = clientId
        ? 't.client_id = ?'
        : 't.client_id IN (SELECT id FROM clients WHERE lower(email) = lower(?))';
      const clientParamTasks = clientId ? clientId : user.email;

      const clientWhereEvents = clientId
        ? 'e.client_id = ?'
        : 'e.client_id IN (SELECT id FROM clients WHERE lower(email) = lower(?))';
      const clientParamEvents = clientId ? clientId : user.email;

      // Client's tasks with cover media and counts
      const tasksRes = await db
        .prepare(`
          SELECT t.*, tc.name as category_name, tc.color as category_color, p.name as project_name,
                 COALESCE(NULLIF(c.company_name, ''), NULLIF(c.trade_name, ''), NULLIF(c.corporate_name, ''), c.name) as client_name,
                 (SELECT COUNT(*) FROM task_media_links WHERE task_id = t.id) as media_links_count,
                 (SELECT COUNT(*) FROM task_comments WHERE task_id = t.id) as comments_count,
                 (SELECT url FROM task_media_links WHERE task_id = t.id ORDER BY COALESCE(sort_order, 0) ASC, CASE WHEN media_type = 'image' THEN 1 WHEN media_type = 'video' THEN 2 ELSE 3 END, created_at DESC LIMIT 1) as cover_image_url,
                 (SELECT media_type FROM task_media_links WHERE task_id = t.id ORDER BY COALESCE(sort_order, 0) ASC, CASE WHEN media_type = 'image' THEN 1 WHEN media_type = 'video' THEN 2 ELSE 3 END, created_at DESC LIMIT 1) as cover_media_type
          FROM tasks t
          LEFT JOIN task_categories tc ON t.category_id = tc.id
          LEFT JOIN projects p ON t.project_id = p.id
          LEFT JOIN clients c ON t.client_id = c.id
          WHERE ${clientWhereTasks}
          ORDER BY 
            CASE 
              WHEN (LOWER(t.status) LIKE '%aprova%' AND LOWER(t.status) NOT LIKE '%aprovad%' AND LOWER(t.status) NOT LIKE '%conclu%' AND LOWER(t.status) NOT LIKE '%altera%') OR LOWER(t.status) LIKE '%pré-produ%' OR LOWER(t.status) LIKE '%pre-produ%' THEN 1
              WHEN LOWER(t.status) LIKE '%produ%' THEN 2
              WHEN LOWER(t.status) LIKE '%altera%' THEN 3
              WHEN LOWER(t.status) LIKE '%iniciada%' OR LOWER(t.status) LIKE '%pendente%' THEN 4
              ELSE 5
            END,
            t.delivery_date ASC
        `)
        .bind(clientParamTasks)
        .all();

      // Counts: Abertas, Em aprovação (inclui Pré-produção aguardando aprovação do cliente), Atrasadas
      const counts = await db
        .prepare(`
          SELECT 
            COUNT(CASE WHEN LOWER(t.status) NOT LIKE '%conclu%' AND LOWER(t.status) NOT LIKE '%aprovad%' THEN 1 END) as open_tasks,
            COUNT(CASE WHEN (LOWER(t.status) LIKE '%aprova%' AND LOWER(t.status) NOT LIKE '%aprovad%' AND LOWER(t.status) NOT LIKE '%conclu%' AND LOWER(t.status) NOT LIKE '%altera%') OR LOWER(t.status) LIKE '%pré-produ%' OR LOWER(t.status) LIKE '%pre-produ%' THEN 1 END) as awaiting_approval,
            COUNT(CASE WHEN LOWER(t.status) NOT LIKE '%conclu%' AND LOWER(t.status) NOT LIKE '%aprovad%' AND t.delivery_date IS NOT NULL AND date(t.delivery_date) < date('now') THEN 1 END) as overdue_tasks,
            COUNT(CASE WHEN LOWER(t.status) LIKE '%conclu%' OR LOWER(t.status) LIKE '%aprovad%' THEN 1 END) as completed_tasks
          FROM tasks t
          LEFT JOIN clients c ON t.client_id = c.id
          WHERE ${clientWhereTasks}
        `)
        .bind(clientParamTasks)
        .first<any>();

      // Client's calendar events
      const eventsRes = await db
        .prepare(`
          SELECT e.id, e.title, e.description, e.event_date, e.start_time, e.end_time, e.location
          FROM calendar_events e
          LEFT JOIN clients c ON e.client_id = c.id
          WHERE ${clientWhereEvents}
          ORDER BY e.event_date ASC, e.start_time ASC
        `)
        .bind(clientParamEvents)
        .all();

      return NextResponse.json({
        role: 'CLIENTE',
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          client_id: user.client_id,
          client_name: user.client_name,
        },
        counts: {
          open_tasks: counts?.open_tasks || 0,
          pending_tasks: counts?.open_tasks || 0,
          awaiting_approval: counts?.awaiting_approval || 0,
          overdue_tasks: counts?.overdue_tasks || 0,
          completed_tasks: counts?.completed_tasks || 0,
        },
        tasks: tasksRes.results || [],
        events: eventsRes.results || [],
      });
    }

    // ADMINISTRATOR / COLLABORATOR DASHBOARD
    const wsId = user.workspace_id || 'ws_default';

    // 1. Task counts and lists (limit 5 for Cloudflare efficiency)
    const taskStats = await db
      .prepare(`
        SELECT 
          COUNT(CASE WHEN LOWER(t.status) NOT LIKE '%conclu%' AND LOWER(t.status) NOT LIKE '%aprovad%' THEN 1 END) as pending_tasks,
          COUNT(CASE WHEN LOWER(t.status) LIKE '%produ%' THEN 1 END) as in_production_tasks,
          COUNT(CASE WHEN LOWER(t.status) LIKE '%aprova%' AND LOWER(t.status) NOT LIKE '%aprovad%' AND LOWER(t.status) NOT LIKE '%conclu%' AND LOWER(t.status) NOT LIKE '%altera%' THEN 1 END) as in_approval_tasks,
          COUNT(CASE WHEN LOWER(t.status) NOT LIKE '%conclu%' AND LOWER(t.status) NOT LIKE '%aprovad%' AND t.delivery_date IS NOT NULL AND date(t.delivery_date) <= date('now', '+3 days') AND date(t.delivery_date) >= date('now') THEN 1 END) as due_soon_tasks,
          COUNT(CASE WHEN 
            (LOWER(t.status) NOT LIKE '%conclu%' AND LOWER(t.status) NOT LIKE '%aprovad%' AND t.delivery_date IS NOT NULL AND date(t.delivery_date) < date('now', '-1 day'))
            OR
            ((LOWER(t.status) LIKE '%conclu%' OR LOWER(t.status) LIKE '%aprovad%') AND (t.value > 0 OR ft.id IS NOT NULL) AND (ft.status IS NULL OR LOWER(ft.status) != 'pago'))
          THEN 1 END) as overdue_tasks
        FROM tasks t
        LEFT JOIN financial_transactions ft ON ft.task_id = t.id AND ft.type = 'Entrada'
        WHERE (t.workspace_id = ? OR (t.workspace_id IS NULL AND ? = 'ws_default'))
      `)
      .bind(wsId, wsId)
      .first<any>();

    // Initial 5 urgent tasks
    const urgentTasks = await db
      .prepare(`
        SELECT t.id, t.name, t.delivery_date, t.status, t.value,
               c.name as client_name, p.name as project_name, tc.name as category_name, tc.color as category_color,
               (SELECT COUNT(*) FROM task_media_links WHERE task_id = t.id) as media_count,
               (SELECT status FROM financial_transactions WHERE task_id = t.id AND type = 'Entrada' LIMIT 1) as financial_status
        FROM tasks t
        LEFT JOIN clients c ON t.client_id = c.id
        LEFT JOIN projects p ON t.project_id = p.id
        LEFT JOIN task_categories tc ON t.category_id = tc.id
        WHERE LOWER(t.status) NOT LIKE '%conclu%' AND LOWER(t.status) NOT LIKE '%aprovad%'
          AND (t.workspace_id = ? OR (t.workspace_id IS NULL AND ? = 'ws_default'))
        ORDER BY t.delivery_date ASC
        LIMIT 5
      `)
      .bind(wsId, wsId)
      .all();

    // 2. Active Projects (limit 5)
    const activeProjects = await db
      .prepare(`
        SELECT p.*, c.name as client_name,
               (SELECT COUNT(*) FROM tasks WHERE project_id = p.id) as total_tasks,
               (SELECT COUNT(*) FROM tasks WHERE project_id = p.id AND status = 'Concluída') as completed_tasks
        FROM projects p
        LEFT JOIN clients c ON p.client_id = c.id
        WHERE p.status NOT IN ('Concluído', 'Cancelado')
          AND (p.workspace_id = ? OR (p.workspace_id IS NULL AND ? = 'ws_default'))
        ORDER BY p.deadline ASC
        LIMIT 5
      `)
      .bind(wsId, wsId)
      .all();

    // 3. Upcoming Calendar Events (limit 5)
    const upcomingEvents = await db
      .prepare(`
        SELECT e.*, c.name as client_name
        FROM calendar_events e
        LEFT JOIN clients c ON e.client_id = c.id
        WHERE e.event_date >= date('now')
          AND (e.workspace_id = ? OR (e.workspace_id IS NULL AND ? = 'ws_default'))
        ORDER BY e.event_date ASC, e.start_time ASC
        LIMIT 5
      `)
      .bind(wsId, wsId)
      .all();

    // 4. CRM Leads (limit 5 with dynamic 7-day inactive flag)
    const leadsRes = await db
      .prepare(`
        SELECT l.*, u.name as assignee_name,
               CASE WHEN CAST((julianday('now') - julianday(l.last_activity_at)) AS INTEGER) > 7 THEN 1 ELSE 0 END as is_inactive
        FROM crm_leads l
        LEFT JOIN users u ON l.assignee_id = u.id
        WHERE l.status NOT IN ('Fechado — ganho', 'Perdido', 'Finalizado positivo', 'Finalizado negativo')
          AND (l.workspace_id = ? OR (l.workspace_id IS NULL AND ? = 'ws_default'))
        ORDER BY l.last_activity_at DESC
        LIMIT 5
      `)
      .bind(wsId, wsId)
      .all();

    // 5. Financial Summary (Admin only, or restricted view)
    let financialSummary = null;
    let partnerExpenses = null;
    let overdueBills = null;

    if (isAdmin(user) || user.is_partner === 1) {
      // Month totals (current month)
      const currentMonth = today.substring(0, 7); // YYYY-MM
      const prevDate = new Date();
      prevDate.setMonth(prevDate.getMonth() - 1);
      const prevMonth = prevDate.toISOString().substring(0, 7);

      const finMonth = await db
        .prepare(`
          SELECT 
            COALESCE(SUM(CASE WHEN type = 'Entrada' AND status = 'Pago' AND strftime('%Y-%m', COALESCE(paid_at, due_date, created_at)) = ? THEN amount ELSE 0 END), 0) as current_entries,
            COALESCE(SUM(CASE WHEN type = 'Saída' AND status = 'Pago' AND strftime('%Y-%m', COALESCE(paid_at, due_date, created_at)) = ? THEN amount ELSE 0 END), 0) as current_exits,
            COALESCE(SUM(CASE WHEN type = 'Entrada' AND status = 'Pago' AND strftime('%Y-%m', COALESCE(paid_at, due_date, created_at)) = ? THEN amount ELSE 0 END), 0) as prev_entries,
            COALESCE(SUM(CASE WHEN type = 'Saída' AND status = 'Pago' AND strftime('%Y-%m', COALESCE(paid_at, due_date, created_at)) = ? THEN amount ELSE 0 END), 0) as prev_exits,
            COALESCE(SUM(CASE WHEN type = 'Entrada' AND status = 'Pendente' THEN amount ELSE 0 END), 0) as to_receive,
            COALESCE(SUM(CASE WHEN type = 'Saída' AND status = 'Pendente' THEN amount ELSE 0 END), 0) as to_pay
          FROM financial_transactions
          WHERE (workspace_id = ? OR (workspace_id IS NULL AND ? = 'ws_default'))
        `)
        .bind(currentMonth, currentMonth, prevMonth, prevMonth, wsId, wsId)
        .first<any>();

      // Total balance in bank accounts
      const bankAccounts = await db
        .prepare(`
          SELECT ba.id, ba.name, ba.bank, ba.initial_balance,
            COALESCE((SELECT SUM(amount) FROM financial_transactions WHERE bank_account_id = ba.id AND type = 'Entrada' AND status = 'Pago' AND (workspace_id = ? OR (workspace_id IS NULL AND ? = 'ws_default'))), 0) as total_entries,
            COALESCE((SELECT SUM(amount) FROM financial_transactions WHERE bank_account_id = ba.id AND type = 'Saída' AND status = 'Pago' AND (workspace_id = ? OR (workspace_id IS NULL AND ? = 'ws_default'))), 0) as total_exits
          FROM bank_accounts ba
          WHERE ba.status = 'ativo' AND (ba.workspace_id = ? OR (ba.workspace_id IS NULL AND ? = 'ws_default'))
        `)
        .bind(wsId, wsId, wsId, wsId, wsId, wsId)
        .all<any>();

      let totalBalance = 0;
      const computedAccounts = (bankAccounts.results || []).map(acc => {
        const bal = (acc.initial_balance || 0) + (acc.total_entries || 0) - (acc.total_exits || 0);
        totalBalance += bal;
        return {
          id: acc.id,
          name: acc.name,
          bank: acc.bank,
          balance: bal,
        };
      });

      // Bills due soon & Overdue bills (limit 5)
      overdueBills = await db
        .prepare(`
          SELECT ft.*, fc.name as category_name, c.name as client_name
          FROM financial_transactions ft
          LEFT JOIN financial_categories fc ON ft.category_id = fc.id
          LEFT JOIN clients c ON ft.client_id = c.id
          WHERE ft.status = 'Pendente' AND (ft.workspace_id = ? OR (ft.workspace_id IS NULL AND ? = 'ws_default'))
          ORDER BY ft.due_date ASC
          LIMIT 5
        `)
        .bind(wsId, wsId)
        .all();

      // Partner expenses comparison (Requisito 14 & 28: sem ranking, apenas dados analíticos)
      const partnersData = await db
        .prepare(`
          SELECT u.id, u.name,
            COALESCE((SELECT SUM(amount) FROM financial_transactions WHERE partner_id = u.id AND type = 'Saída' AND status = 'Pago' AND strftime('%Y-%m', COALESCE(paid_at, due_date, created_at)) = ? AND (workspace_id = ? OR (workspace_id IS NULL AND ? = 'ws_default'))), 0) as month_expenses,
            COALESCE((SELECT SUM(amount) FROM financial_transactions WHERE partner_id = u.id AND type = 'Entrada' AND status = 'Pago' AND strftime('%Y-%m', COALESCE(paid_at, due_date, created_at)) = ? AND (workspace_id = ? OR (workspace_id IS NULL AND ? = 'ws_default'))), 0) as month_entries
          FROM users u
          WHERE u.is_partner = 1 AND u.status = 'ativo' AND (u.workspace_id = ? OR (u.workspace_id IS NULL AND ? = 'ws_default'))
        `)
        .bind(currentMonth, wsId, wsId, currentMonth, wsId, wsId, wsId, wsId)
        .all();

      // Monthly revenue goal
      const goalRow = await db.prepare("SELECT value FROM settings WHERE key = 'monthly_revenue_goal'").first<{ value: string }>();
      const monthlyRevenueGoal = parseFloat(goalRow?.value || '50000') || 50000;

      financialSummary = {
        total_balance: totalBalance,
        accounts: computedAccounts,
        monthly_revenue_goal: monthlyRevenueGoal,
        current_month: {
          entries: finMonth?.current_entries || 0,
          exits: finMonth?.current_exits || 0,
          result: (finMonth?.current_entries || 0) - (finMonth?.current_exits || 0),
        },
        previous_month: {
          entries: finMonth?.prev_entries || 0,
          exits: finMonth?.prev_exits || 0,
          result: (finMonth?.prev_entries || 0) - (finMonth?.prev_exits || 0),
        },
        to_receive: finMonth?.to_receive || 0,
        to_pay: finMonth?.to_pay || 0,
        overdue_bills: overdueBills.results || [],
      };

      partnerExpenses = partnersData.results || [];
    }

    return NextResponse.json({
      role: user.role,
      task_stats: taskStats || { pending_tasks: 0, in_production_tasks: 0, in_approval_tasks: 0, due_soon_tasks: 0, overdue_tasks: 0 },
      urgent_tasks: urgentTasks.results || [],
      upcoming_events: upcomingEvents.results || [],
      recent_leads: leadsRes.results || [],
      financial: financialSummary,
      partner_expenses: partnerExpenses,
    });
  } catch (err: any) {
    console.error('[Dashboard API Error]:', err);
    return NextResponse.json({ error: String(err) + String(err?.stack) }, { status: 500 });
  }
}

