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
      className={`fixed inset-0 z-[9999] flex flex-col items-center justify-center overflow-hidden bg-slate-950 transition-opacity duration-500 ${
        fading ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {/* Fundo com a própria logo desfocada e levemente mais escura */}
      <img
        src={iconUrl}
        alt=""
        className="absolute inset-0 w-full h-full object-cover scale-125 blur-3xl brightness-[0.45] saturate-150 select-none pointer-events-none"
      />
      <div className="absolute inset-0 bg-gradient-to-b from-black/30 via-black/25 to-black/50 pointer-events-none" />

      {/* Logo ao centro um pouco para cima + nome da empresa abaixo */}
      <div className="relative z-10 flex flex-col items-center -translate-y-6 px-6">
        <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-3xl overflow-hidden shadow-2xl ring-1 ring-white/25 bg-slate-900/60 backdrop-blur-md flex items-center justify-center">
          <img
            src={iconUrl}
            alt={companyName}
            className="w-full h-full object-cover select-none"
          />
        </div>
        <h1 className="mt-5 text-lg sm:text-xl font-bold text-white tracking-tight text-center drop-shadow-[0_2px_10px_rgba(0,0,0,0.65)] max-w-[280px] leading-snug">
          {companyName}
        </h1>
      </div>
    </div>
  );
}
