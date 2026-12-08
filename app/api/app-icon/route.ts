import { NextResponse } from 'next/server';
import { getWorkspaceBrand } from '@/lib/workspace-brand';

export const dynamic = 'force-dynamic';

function buildFallbackSvg(name: string): string {
  const initial = (name || 'A').trim().charAt(0).toUpperCase() || 'A';
  const safeInitial = initial.replace(/[<>&"']/g, 'A');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#2563eb"/>
      <stop offset="100%" stop-color="#1d4ed8"/>
    </linearGradient>
  </defs>
  <rect width="512" height="512" rx="112" fill="url(#bg)"/>
  <text x="50%" y="53%" dominant-baseline="middle" text-anchor="middle" fill="#ffffff" font-family="system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="256" font-weight="700">${safeInitial}</text>
</svg>`;
}

function decodeBase64ToBytes(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export async function GET() {
  try {
    const brand = await getWorkspaceBrand();
    const logoUrl = brand.logo_url;

    if (logoUrl) {
      // 1. Base64 data URL (e.g., data:image/jpeg;base64,... or data:image/png;base64,...)
      const base64Match = logoUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/i);
      if (base64Match) {
        const mimeType = base64Match[1].toLowerCase();
        const bytes = decodeBase64ToBytes(base64Match[2]);
        return new NextResponse(Buffer.from(bytes), {
          headers: {
            'Content-Type': mimeType,
            'Cache-Control': 'public, max-age=300, stale-while-revalidate=600',
          },
        });
      }

      // 2. Non-base64 SVG data URL
      const svgMatch = logoUrl.match(/^data:(image\/svg\+xml)(?:;charset=[^,]+)?,(.+)$/i);
      if (svgMatch) {
        const svgText = decodeURIComponent(svgMatch[2]);
        return new NextResponse(svgText, {
          headers: {
            'Content-Type': 'image/svg+xml; charset=utf-8',
            'Cache-Control': 'public, max-age=300, stale-while-revalidate=600',
          },
        });
      }

      // 3. External HTTP(S) URL
      if (/^https?:\/\//i.test(logoUrl)) {
        try {
          const upstream = await fetch(logoUrl);
          if (upstream.ok) {
            const contentType = upstream.headers.get('content-type') || brand.mimeType || 'image/png';
            const arrayBuffer = await upstream.arrayBuffer();
            return new NextResponse(arrayBuffer, {
              headers: {
                'Content-Type': contentType,
                'Cache-Control': 'public, max-age=300, stale-while-revalidate=600',
              },
            });
          }
        } catch {}
      }
    }

    const fallbackSvg = buildFallbackSvg(brand.name);
    return new NextResponse(fallbackSvg, {
      headers: {
        'Content-Type': 'image/svg+xml; charset=utf-8',
        'Cache-Control': 'public, max-age=300, stale-while-revalidate=600',
      },
    });
  } catch {
    const fallbackSvg = buildFallbackSvg('A');
    return new NextResponse(fallbackSvg, {
      headers: {
        'Content-Type': 'image/svg+xml; charset=utf-8',
        'Cache-Control': 'no-cache',
      },
    });
  }
}
