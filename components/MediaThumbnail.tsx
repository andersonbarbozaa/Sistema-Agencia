'use client';

import { useEffect, useMemo, useState } from 'react';
import { FileText, Film, Image as ImageIcon } from 'lucide-react';
import { detectMediaType, getDropboxDirectUrl, getEmbedInfo, getGoogleDriveFileId, withMediaCacheBust } from '@/lib/media';
import { cn } from '@/lib/utils';

interface MediaThumbnailProps {
  url?: string | null;
  mediaType?: string | null;
  title?: string;
  variant?: 'card' | 'compact';
  className?: string;
  cacheKey?: string | number | null;
}

export default function MediaThumbnail({
  url,
  mediaType,
  title = 'Mídia da Tarefa',
  variant = 'card',
  className,
  cacheKey,
}: MediaThumbnailProps) {
  const [imgAttempt, setImgAttempt] = useState(0);
  const [failed, setFailed] = useState(false);
  const [videoFailed, setVideoFailed] = useState(false);
  const mountVersion = useMemo(() => Date.now(), []);
  const effectiveCacheKey = cacheKey || mountVersion;

  useEffect(() => {
    setImgAttempt(0);
    setFailed(false);
    setVideoFailed(false);
  }, [url, mediaType, cacheKey]);

  const isCompact = variant === 'compact';

  if (!url) {
    return (
      <div
        className={cn(
          'rounded-lg bg-gray-100 dark:bg-gray-700/60 border border-dashed border-gray-200 dark:border-gray-600 flex items-center justify-center gap-1.5 text-gray-400 dark:text-gray-500',
          isCompact ? 'w-11 h-11 shrink-0' : 'w-full h-14 sm:h-16',
          className
        )}
      >
        <ImageIcon size={isCompact ? 16 : 13} />
        {!isCompact && <span className="text-[9px] sm:text-[10px] font-medium">Sem mídia</span>}
      </div>
    );
  }

  const detected = mediaType && mediaType !== 'other' ? mediaType : detectMediaType(url);
  const gDriveId = getGoogleDriveFileId(url);
  const dropboxDirectUrl = getDropboxDirectUrl(url);
  const embedInfo = getEmbedInfo(url, detected as any);

  if (detected === 'document') {
    return (
      <div
        className={cn(
          'rounded-lg bg-slate-100 dark:bg-slate-700/70 border border-slate-200 dark:border-slate-600 flex items-center justify-center gap-1.5 text-amber-600 dark:text-amber-400',
          isCompact ? 'w-11 h-11 shrink-0' : 'w-full h-14 sm:h-16 text-slate-600 dark:text-slate-300',
          className
        )}
      >
        <FileText size={isCompact ? 18 : 14} />
        {!isCompact && <span className="text-[9px] sm:text-[10px] font-semibold">Documento</span>}
      </div>
    );
  }

  const candidateUrls: string[] = [];
  if (detected === 'image') {
    if (gDriveId) {
      candidateUrls.push(
        `https://lh3.googleusercontent.com/d/${gDriveId}`,
        `https://drive.google.com/thumbnail?id=${gDriveId}&sz=w600`,
        `https://drive.google.com/uc?export=view&id=${gDriveId}`
      );
    } else if (dropboxDirectUrl) {
      candidateUrls.push(dropboxDirectUrl);
    } else {
      candidateUrls.push(url);
    }
  } else if (detected === 'video') {
    if (embedInfo?.embedUrl?.includes('youtube.com/embed/')) {
      const ytId = embedInfo.embedUrl.split('/embed/')[1]?.split('?')[0];
      if (ytId) {
        candidateUrls.push(
          `https://img.youtube.com/vi/${ytId}/mqdefault.jpg`,
          `https://img.youtube.com/vi/${ytId}/hqdefault.jpg`
        );
      }
    } else if (gDriveId) {
      candidateUrls.push(
        `https://drive.google.com/thumbnail?id=${gDriveId}&sz=w600`,
        `https://lh3.googleusercontent.com/d/${gDriveId}`
      );
    }
  }

  const currentSrc = candidateUrls[imgAttempt];

  if (!currentSrc || failed) {
    if (detected === 'video' && embedInfo?.canEmbed && !embedInfo.isIframe && embedInfo.embedUrl && !videoFailed) {
      const videoSrc = embedInfo.embedUrl.includes('#') ? embedInfo.embedUrl : `${embedInfo.embedUrl}#t=0.1`;
      return (
        <div
          className={cn(
            'relative rounded-lg overflow-hidden bg-gray-900 border border-gray-200/80 dark:border-gray-700',
            isCompact ? 'w-11 h-11 shrink-0' : 'w-full h-20 sm:h-24',
            className
          )}
        >
          <video
            src={videoSrc}
            muted
            playsInline
            preload="metadata"
            onError={() => setVideoFailed(true)}
            className="w-full h-full object-cover select-none"
          />
          {!isCompact && (
            <span className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded bg-black/70 text-white text-[8px] font-bold flex items-center gap-0.5 pointer-events-none">
              <Film size={9} /> Vídeo
            </span>
          )}
        </div>
      );
    }

    if (!isCompact && embedInfo?.canEmbed && embedInfo.isIframe && embedInfo.embedUrl) {
      return (
        <div
          className={cn(
            'relative rounded-lg overflow-hidden bg-black border border-gray-200/80 dark:border-gray-700',
            'w-full h-20 sm:h-24',
            className
          )}
        >
          <iframe
            src={embedInfo.embedUrl}
            title={title}
            className="w-full h-full border-0 pointer-events-none bg-black"
            allow="autoplay; encrypted-media"
            loading="lazy"
          />
          {detected === 'video' && (
            <span className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded bg-black/70 text-white text-[8px] font-bold flex items-center gap-0.5 pointer-events-none">
              <Film size={9} /> Vídeo
            </span>
          )}
        </div>
      );
    }

    return (
      <div
        className={cn(
          'rounded-lg flex items-center justify-center gap-1.5',
          isCompact
            ? 'w-11 h-11 shrink-0 bg-gray-100 dark:bg-gray-800 border border-gray-200 dark:border-gray-700'
            : 'w-full h-16 sm:h-20 bg-gray-900/90 text-white/80',
          className
        )}
      >
        {detected === 'video' ? (
          <Film size={isCompact ? 18 : 15} className={isCompact ? 'text-blue-500' : undefined} />
        ) : (
          <ImageIcon size={isCompact ? 18 : 15} className={isCompact ? 'text-emerald-500' : undefined} />
        )}
        {!isCompact && (
          <span className="text-[9px] sm:text-[10px] font-semibold">
            {detected === 'video' ? 'Vídeo' : 'Mídia'}
          </span>
        )}
      </div>
    );
  }

  return (
    <div
      className={cn(
        'relative rounded-lg overflow-hidden bg-gray-100 dark:bg-gray-900 border border-gray-200/80 dark:border-gray-700',
        isCompact ? 'w-11 h-11 shrink-0' : 'w-full h-20 sm:h-24',
        className
      )}
    >
      <img
        src={withMediaCacheBust(currentSrc, effectiveCacheKey)}
        alt={title}
        referrerPolicy="no-referrer"
        draggable={false}
        loading="lazy"
        onError={() => {
          if (imgAttempt < candidateUrls.length - 1) {
            setImgAttempt((prev) => prev + 1);
          } else {
            setFailed(true);
          }
        }}
        className="w-full h-full object-cover select-none"
      />
      {detected === 'video' && !isCompact && (
        <span className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded bg-black/70 text-white text-[8px] font-bold flex items-center gap-0.5">
          <Film size={9} /> Vídeo
        </span>
      )}
    </div>
  );
}
