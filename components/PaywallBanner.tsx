'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { AlertTriangle, CreditCard, ArrowRight, Lock, LogOut } from 'lucide-react';

interface PaywallBannerProps {
  trialEndsAt?: string | null;
}

export default function PaywallBanner({ trialEndsAt }: PaywallBannerProps) {
  const pathname = usePathname();

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } catch {}
    window.location.href = '/login';
  };

  // Se estiver na tela de planos/configurações, exibe apenas um aviso discreto para permitir a regularização
  if (pathname.includes('/settings')) {
    return (
      <div className="bg-gradient-to-r from-rose-600 via-rose-700 to-amber-600 text-white px-4 py-2.5 shadow-md sticky top-0 z-40 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2.5">
          <div className="w-6 h-6 rounded-lg bg-white/20 flex items-center justify-center shrink-0">
            <AlertTriangle size={14} className="text-white" />
          </div>
          <p className="font-semibold leading-tight">
            <strong>Tempo de contrato / acesso expirado:</strong> Regularize sua assinatura ou entre em contato com o administrador do sistema para desbloquear todas as funcionalidades.
          </p>
        </div>
      </div>
    );
  }

  // Bloqueia o acesso às demais telas do sistema quando o tempo expira
  const formattedDate = trialEndsAt
    ? new Date(trialEndsAt).toLocaleDateString('pt-BR')
    : null;

  return (
    <div className="fixed inset-0 z-50 bg-gray-900/75 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200">
      <div className="bg-white rounded-3xl max-w-md w-full p-7 border border-gray-200 shadow-2xl text-center space-y-5">
        <div className="w-16 h-16 rounded-2xl bg-rose-50 border border-rose-100 text-rose-600 flex items-center justify-center mx-auto shadow-inner">
          <Lock size={30} />
        </div>

        <div className="space-y-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-50 text-rose-700 border border-rose-200 text-xs font-bold">
            <AlertTriangle size={13} />
            Acesso Bloqueado • Tempo Expirado
          </span>

          <h2 className="text-xl font-extrabold text-gray-900 tracking-tight pt-1">
            O período do seu acesso encerrou
          </h2>

          <p className="text-xs text-gray-600 leading-relaxed">
            Seu tempo de contrato ou período ativo expirou
            {formattedDate ? ` em ${formattedDate}` : ''}. Para continuar utilizando o sistema sem interrupções, regularize sua assinatura ou solicite a renovação do tempo de contrato ao administrador.
          </p>
        </div>

        <div className="space-y-2.5 pt-2">
          <Link
            href="/settings?tab=plans"
            className="w-full py-3 px-4 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs transition-all shadow-md flex items-center justify-center gap-2 active:scale-95"
          >
            <CreditCard size={15} />
            <span>Regularizar Assinatura</span>
            <ArrowRight size={14} />
          </Link>

          <button
            type="button"
            onClick={handleLogout}
            className="w-full py-2.5 px-4 bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold rounded-xl text-xs transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            <LogOut size={14} />
            <span>Sair da Conta</span>
          </button>
        </div>
      </div>
    </div>
  );
}
