import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import ThemeSynchronizer from '@/components/ThemeSynchronizer';
import { getDb } from '@/lib/db';
import { getSessionUser } from '@/lib/auth';

const inter = Inter({ subsets: ['latin'] });

export async function generateMetadata(): Promise<Metadata> {
  let companyName = 'Sistema de Gestão';
  let companyDesc = 'Sistema de gerenciamento para agência audiovisual e criativa';
  try {
    const user = await getSessionUser();
    if (user?.workspace_name) {
      companyName = user.workspace_name;
      if (user.workspace_description) companyDesc = user.workspace_description;
    } else {
      const db = getDb();
      const ws = await db
        .prepare("SELECT name, description FROM workspaces WHERE id = 'ws_default' LIMIT 1")
        .first<{ name: string; description?: string | null }>()
        .catch(() => null);
      if (ws?.name) {
        companyName = ws.name;
        if (ws.description) companyDesc = ws.description;
      } else {
        const anyWs = await db
          .prepare('SELECT name, description FROM workspaces ORDER BY updated_at DESC, created_at ASC LIMIT 1')
          .first<{ name: string; description?: string | null }>()
          .catch(() => null);
        if (anyWs?.name) {
          companyName = anyWs.name;
          if (anyWs.description) companyDesc = anyWs.description;
        }
      }
    }
  } catch {}

  return {
    title: companyName,
    description: companyDesc,
  };
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="pt-BR" suppressHydrationWarning>
      <head>
        <link rel="manifest" href="/manifest.json" />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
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
                  }
                } catch(e) {}
              })();
            `,
          }}
        />
      </head>
      <body className={inter.className}>
        <ThemeSynchronizer />
        {children}
      </body>
    </html>
  );
}
