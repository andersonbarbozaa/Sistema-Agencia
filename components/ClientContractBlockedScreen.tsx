'use client';

import { Lock, LogOut, CalendarX, ShieldAlert } from 'lucide-react';

interface ClientContractBlockedScreenProps {
  clientName?: string | null;
  contractEndsAt?: string | null;
  isBlockedStatus?: boolean;
}

export default function ClientContractBlockedScreen({
  clientName,
  contractEndsAt,
  isBlockedStatus,
}: ClientContractBlockedScreenProps) {
  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } catch {}
    window.location.href = '/login?portal=cliente';
  };

  const formattedDate = contractEndsAt
    ? new Date(contractEndsAt).toLocaleDateString('pt-BR', {
        day: '2-digit',
        month: 'long',
        year: 'numeric',
      })
    : null;

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-3xl border border-gray-200 shadow-xl p-7 text-center space-y-5">
        <div className="w-16 h-16 rounded-2xl bg-red-50 border border-red-100 text-red-600 flex items-center justify-center mx-auto shadow-inner">
          {isBlockedStatus ? <Lock size={30} /> : <CalendarX size={30} />}
        </div>

        <div className="space-y-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-50 text-red-700 border border-red-200 text-xs font-bold">
            <ShieldAlert size={13} />
            {isBlockedStatus ? 'Acesso Bloqueado' : 'Tempo de Contrato Expirado'}
          </span>

          <h1 className="text-xl font-extrabold text-gray-900 tracking-tight pt-1">
            {isBlockedStatus
              ? 'Seu acesso ao portal está temporariamente suspenso'
              : 'O período do seu contrato encerrou'}
          </h1>

          <p className="text-xs text-gray-600 leading-relaxed">
            {clientName ? (
              <>
                O acesso de <strong>{clientName}</strong> ao Portal do Cliente encontra-se bloqueado
                {formattedDate ? ` desde ${formattedDate}` : ''}.
              </>
            ) : (
              <>
                O tempo de vigência configurado para o seu contrato expirou
                {formattedDate ? ` em ${formattedDate}` : ''}.
              </>
            )}{' '}
            Para renovar seu contrato e reativar seu acesso imediatamente, entre em contato com o administrador da agência.
          </p>
        </div>

        <div className="pt-2 border-t border-gray-100">
          <button
            type="button"
            onClick={handleLogout}
            className="w-full py-2.5 px-4 bg-gray-900 hover:bg-black text-white rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 shadow-sm cursor-pointer"
          >
            <LogOut size={15} />
            <span>Sair e voltar para o Login</span>
          </button>
        </div>
      </div>
    </div>
  );
}
