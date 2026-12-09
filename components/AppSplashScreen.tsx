'use client';

import { useEffect, useState } from 'react';

interface AppSplashScreenProps {
  companyName: string;
  iconUrl: string;
}

export default function AppSplashScreen({ companyName, iconUrl }: AppSplashScreenProps) {
  const [fading, setFading] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    try {
      const alreadyShown = sessionStorage.getItem('agencia_splash_shown') === '1';
      if (alreadyShown || document.documentElement.classList.contains('agencia-splash-done')) {
        setDismissed(true);
        return;
      }
      sessionStorage.setItem('agencia_splash_shown', '1');
    } catch {}

    const fadeTimer = setTimeout(() => {
      setFading(true);
    }, 1050);

    const removeTimer = setTimeout(() => {
      document.documentElement.classList.add('agencia-splash-done');
      setDismissed(true);
    }, 1550);

    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(removeTimer);
    };
  }, []);

  if (dismissed) return null;

  return (
    <div
      id="app-splash-screen"
      aria-hidden="true"
      className={`fixed inset-0 z-[9999] flex flex-col items-center justify-center overflow-hidden bg-[#0f172a] bg-gradient-to-b from-[#0b1530] via-[#0f172a] to-[#081024] transition-opacity duration-500 ${
        fading ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {/* Logo pequena ao centro + nome da empresa abaixo */}
      <div className="relative z-10 flex flex-col items-center -translate-y-4 px-6">
        <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl overflow-hidden shadow-xl ring-1 ring-white/15 bg-slate-900/80 flex items-center justify-center">
          <img
            src={iconUrl}
            alt={companyName}
            className="w-full h-full object-cover select-none"
          />
        </div>
        <h1 className="mt-3.5 text-base sm:text-lg font-semibold text-white tracking-tight text-center drop-shadow-[0_2px_8px_rgba(0,0,0,0.5)] max-w-[260px] leading-snug">
          {companyName}
        </h1>
      </div>
    </div>
  );
}
