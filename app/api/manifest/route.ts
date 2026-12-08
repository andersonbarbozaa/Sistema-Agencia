import { NextResponse } from 'next/server';
import { getWorkspaceBrand } from '@/lib/workspace-brand';

export const dynamic = 'force-dynamic';

export async function GET() {
  const brand = await getWorkspaceBrand();
  const versionParam = encodeURIComponent(brand.iconVersion);

  const icons = brand.logo_url
    ? [
        {
          src: `/api/app-icon?size=192&v=${versionParam}`,
          sizes: '192x192',
          type: brand.mimeType,
          purpose: 'any',
        },
        {
          src: `/api/app-icon?size=512&v=${versionParam}`,
          sizes: '512x512',
          type: brand.mimeType,
          purpose: 'any maskable',
        },
      ]
    : [
        {
          src: `/api/app-icon?v=${versionParam}`,
          sizes: 'any',
          type: 'image/svg+xml',
          purpose: 'any',
        },
      ];

  const manifest = {
    name: brand.name,
    short_name: brand.name.length > 20 ? brand.name.slice(0, 20).trim() : brand.name,
    description: brand.description,
    start_url: '/',
    scope: '/',
    display: 'standalone',
    background_color: '#0f172a',
    theme_color: '#0f172a',
    orientation: 'portrait',
    icons,
  };

  return NextResponse.json(manifest, {
    headers: {
      'Content-Type': 'application/manifest+json; charset=utf-8',
      'Cache-Control': 'no-cache, no-store, must-revalidate',
    },
  });
}
