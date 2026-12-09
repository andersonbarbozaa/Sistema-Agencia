import type { Metadata, Viewport } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import ThemeSynchronizer from '@/components/ThemeSynchronizer';
import AppSplashScreen from '@/components/AppSplashScreen';
import { getWorkspaceBrand } from '@/lib/workspace-brand';

const inter = Inter({ subsets: ['latin'] });

export const viewport: Viewport = {
  themeColor: '#0f172a',
};

export async function generateMetadata(): Promise<Metadata> {
  const brand = await getWorkspaceBrand();
  const versionParam = encodeURIComponent(brand.iconVersion);
  const iconUrl = `/api/app-icon?v=${versionParam}`;

  return {
    title: brand.name,
    description: brand.description,
    manifest: `/api/manifest?v=${versionParam}`,
    icons: {
      icon: [{ url: iconUrl }],
      shortcut: [{ url: iconUrl }],
      apple: [{ url: `/api/app-icon?size=180&v=${versionParam}`, sizes: '180x180' }],
    },
    appleWebApp: {
      capable: true,
      statusBarStyle: 'black-translucent',
      title: brand.name,
    },
  };
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const brand = await getWorkspaceBrand();
  const iconUrl = `/api/app-icon?v=${encodeURIComponent(brand.iconVersion)}`;

  return (
    <html lang="pt-BR" suppressHydrationWarning>
      <head>
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
        <style>{'#app-splash-screen { background-color: #0f172a; } .agencia-splash-done #app-splash-screen { display: none !important; }'}</style>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                try {
                  var root = document.documentElement;

                  // 1. Theme sync
                  var theme = localStorage.getItem('agency_app_theme') || 'system';
                  var isDark = theme === 'dark' || (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
                  if (isDark) {
                    root.classList.add('dark');
                    root.classList.remove('light');
                    root.style.colorScheme = 'dark';
                  } else {
                    root.classList.remove('dark');
                    root.classList.add('light');
                    root.style.colorScheme = 'light';
                  }

                  // 2. Font Size sync
                  var fontSize = localStorage.getItem('agency_app_font_size') || 'medium';
                  root.setAttribute('data-font-size', fontSize);
                  if (fontSize === 'small') {
                    root.style.fontSize = '14px';
                  } else if (fontSize === 'large') {
                    root.style.fontSize = '18px';
                  } else {
                    root.style.fontSize = '16px';
                  }

                  // 3. Session & Refresh detection (F5 keeps current screen/view/filters; closing and reopening starts on /dashboard)
                  var isActive = sessionStorage.getItem('agencia_session_active') === '1';
                  var navEntries = window.performance && window.performance.getEntriesByType ? window.performance.getEntriesByType('navigation') : [];
                  var isReload = (navEntries[0] && navEntries[0].type === 'reload') || (window.performance && window.performance.navigation && window.performance.navigation.type === 1);
                  if (!isActive && !isReload) {
                    sessionStorage.clear();
                    sessionStorage.setItem('agencia_session_active', '1');
                    sessionStorage.setItem('agencia_fresh_boot', '1');
                  } else {
                    sessionStorage.setItem('agencia_session_active', '1');
                    if (isReload || sessionStorage.getItem('agencia_splash_shown') === '1') {
                      root.classList.add('agencia-splash-done');
                    }
                  }
                } catch(e) {}
              })();
            `,
          }}
        />
      </head>
      <body className={inter.className}>
        <AppSplashScreen companyName={brand.name} iconUrl={iconUrl} />
        <ThemeSynchronizer />
        {children}
      </body>
    </html>
  );
}
