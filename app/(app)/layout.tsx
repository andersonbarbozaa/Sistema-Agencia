import { redirect } from 'next/navigation';
import { getSessionUser, isMasterAdmin } from '@/lib/auth';
import { getDb } from '@/lib/db';
import Sidebar from '@/components/layout/Sidebar';
import Header from '@/components/layout/Header';
import MobileBottomNav from '@/components/layout/MobileBottomNav';
import FloatingAIAssistant from '@/components/FloatingAIAssistant';
import PaywallBanner from '@/components/PaywallBanner';
import SessionRouteGuard from '@/components/SessionRouteGuard';
import ClientContractBlockedScreen from '@/components/ClientContractBlockedScreen';

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getSessionUser();
  if (!user) {
    redirect('/login');
  }

  const plainUser = JSON.parse(JSON.stringify(user));
  const isMaster = isMasterAdmin(user);

  // Verificação de acesso para Clientes cadastrados (Portal do Cliente):
  // Clientes cadastrados NÃO veem banner de "Período de teste expirado".
  // Se o tempo de contrato configurado pelo administrador expirar ou o status estiver bloqueado/inativo, o acesso fica bloqueado.
  if (user.role === 'CLIENTE') {
    let clientBlocked = false;
    let clientContractExpired = false;
    let contractEndsAt: string | null = null;
    let clientDisplayName: string | null = user.client_name || user.name;

    try {
      const db = getDb();
      try { await db.prepare('ALTER TABLE clients ADD COLUMN contract_duration_value INTEGER').run(); } catch {}
      try { await db.prepare('ALTER TABLE clients ADD COLUMN contract_duration_unit TEXT').run(); } catch {}
      try { await db.prepare('ALTER TABLE clients ADD COLUMN contract_starts_at TEXT').run(); } catch {}
      try { await db.prepare('ALTER TABLE clients ADD COLUMN contract_ends_at TEXT').run(); } catch {}

      let clientRecord: any = null;
      if (user.client_id) {
        clientRecord = await db
          .prepare('SELECT id, name, company_name, trade_name, status, contract_ends_at FROM clients WHERE id = ?')
          .bind(user.client_id)
          .first<any>();
      }
      if (!clientRecord && user.email) {
        clientRecord = await db
          .prepare('SELECT id, name, company_name, trade_name, status, contract_ends_at FROM clients WHERE lower(email) = lower(?) LIMIT 1')
          .bind(user.email)
          .first<any>();
      }

      if (clientRecord) {
        clientDisplayName = clientRecord.company_name || clientRecord.trade_name || clientRecord.name || clientDisplayName;
        contractEndsAt = clientRecord.contract_ends_at || null;
        const st = String(clientRecord.status || 'ativo').toLowerCase();
        if (st === 'inativo' || st === 'bloqueado') {
          clientBlocked = true;
        } else if (contractEndsAt) {
          const endMs = new Date(contractEndsAt).getTime();
          if (!isNaN(endMs) && endMs < Date.now()) {
            clientContractExpired = true;
          }
        }
      }
    } catch {}

    if (clientBlocked || clientContractExpired) {
      return (
        <ClientContractBlockedScreen
          clientName={clientDisplayName}
          contractEndsAt={contractEndsAt}
          isBlockedStatus={clientBlocked}
        />
      );
    }
  }

  // Verificação de Trial / Paywall do Mercado Pago:
  // Titular Master tem BYPASS VITALÍCIO 100% liberado para sempre.
  // Clientes cadastrados (role === 'CLIENTE') são regidos pelo seu tempo de contrato e NUNCA exibem aviso de período de teste expirado.
  let isExpired = false;
  let trialEndsAt: string | null = null;

  if (!isMaster && user.role !== 'CLIENTE') {
    try {
      const db = getDb();
      const ws = await db
        .prepare('SELECT subscription_status, trial_ends_at, owner_id FROM workspaces WHERE id = ?')
        .bind(user.workspace_id || 'ws_default')
        .first<any>();

      // Se o workspace pertencer ao titular master (ex: ws_default ou criado pelo master), membros convidados para esse workspace também não veem período de teste expirado
      let isMasterOwnedWorkspace = (user.workspace_id || 'ws_default') === 'ws_default';
      if (ws?.owner_id && !isMasterOwnedWorkspace) {
        const ownerUser = await db
          .prepare('SELECT email FROM users WHERE id = ?')
          .bind(ws.owner_id)
          .first<{ email: string }>();
        if (ownerUser && isMasterAdmin({ email: ownerUser.email })) {
          isMasterOwnedWorkspace = true;
        }
      }

      if (ws && !isMasterOwnedWorkspace && ws.subscription_status !== 'active') {
        trialEndsAt = ws.trial_ends_at || null;
        if (ws.trial_ends_at && new Date(ws.trial_ends_at).getTime() < Date.now()) {
          isExpired = true;
        }
        if (ws.subscription_status === 'cancelled') {
          isExpired = true;
        }
      }
    } catch {}
  }

  if (isExpired && user.role !== 'CLIENTE') {
    // Quando o tempo de contrato/assinatura do workspace expira, bloqueia o acesso caso não esteja regularizando
  }

  return (
    <div className="flex h-[100dvh] overflow-hidden bg-gray-50">
      <SessionRouteGuard />
      <Sidebar user={plainUser} />
      <div className="flex flex-col flex-1 min-w-0 overflow-hidden">
        {isExpired && <PaywallBanner trialEndsAt={trialEndsAt} />}
        <Header user={plainUser} />
        <main className="flex-1 overflow-y-auto">
          <div className="p-3.5 sm:p-6 pb-24 md:pb-6">
            {children}
          </div>
        </main>
      </div>
      <MobileBottomNav user={plainUser} />
      <FloatingAIAssistant user={plainUser} />
    </div>
  );
}
