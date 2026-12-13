'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { PlayCircle } from 'lucide-react';
import { getDropboxDirectUrl, getEmbedInfo, getGoogleDriveFileId, withMediaCacheBust } from '@/lib/media';

export interface TaskMediaPreviewInfo {
  imageCandidates: string[];
  directVideoUrl: string | null;
  embedVideoUrl: string | null;
  driveFallbackId: string | null;
  isVideo: boolean;
  hasAnyMedia: boolean;
}

export function resolveTaskMediaPreviewInfo(task: any): TaskMediaPreviewInfo {
  const rawList: Array<{ url: string; media_type?: string }> = [];
  const mediaArr = Array.isArray(task?.media)
    ? task.media
    : Array.isArray(task?.media_links)
    ? task.media_links
    : [];

  if (task?.cover_image_url && typeof task.cover_image_url === 'string' && task.cover_image_url.trim()) {
    rawList.push({ url: task.cover_image_url.trim(), media_type: task.cover_media_type });
  }

  for (const m of mediaArr) {
    if (m && typeof m.url === 'string' && m.url.trim()) {
      const u = m.url.trim();
      if (!rawList.some((r) => r.url === u)) {
        rawList.push({ url: u, media_type: m.media_type });
      }
    }
  }

  if (rawList.length === 0) {
    return { imageCandidates: [], directVideoUrl: null, embedVideoUrl: null, driveFallbackId: null, isVideo: false, hasAnyMedia: false };
  }

  const imageCandidates: string[] = [];
  let directVideoUrl: string | null = null;
  let embedVideoUrl: string | null = null;
  let driveFallbackId: string | null = null;
  let primaryIsVideo = false;

  const pushUnique = (u: string) => {
    if (u && !imageCandidates.includes(u)) imageCandidates.push(u);
  };

  rawList.forEach((item, idx) => {
    const url = item.url;
    const clean = url.toLowerCase();

    // 1. Google Drive (suporta imagem, vídeo e documento com thumbnail do Drive)
    const gDriveId = getGoogleDriveFileId(url);
    if (gDriveId) {
      if (idx === 0 && (item.media_type === 'video' || clean.includes('video') || /\.(mp4|webm|mov|m4v)/i.test(clean))) {
        primaryIsVideo = true;
      }
      if (!driveFallbackId) driveFallbackId = gDriveId;
      pushUnique(`https://lh3.googleusercontent.com/d/${gDriveId}`);
      pushUnique(`https://drive.google.com/thumbnail?id=${gDriveId}&sz=w1600`);
      pushUnique(`https://drive.google.com/uc?export=view&id=${gDriveId}`);
      return;
    }

    // 2. YouTube (watch, youtu.be, shorts, embed, live)
    const ytMatch = url.match(/(?:youtu\.be\/|(?:[a-zA-Z0-9-]+\.)?youtube(?:-nocookie)?\.com\/(?:embed\/|v\/|shorts\/|live\/|(?:.*[?&]v=)))([\w-]{11})/i);
    if (ytMatch && ytMatch[1]) {
      if (idx === 0) primaryIsVideo = true;
      pushUnique(`https://img.youtube.com/vi/${ytMatch[1]}/maxresdefault.jpg`);
      pushUnique(`https://img.youtube.com/vi/${ytMatch[1]}/hqdefault.jpg`);
      if (!embedVideoUrl) {
        embedVideoUrl = `https://www.youtube.com/embed/${ytMatch[1]}?autoplay=0&rel=0`;
      }
      return;
    }

    // 3. Dropbox
    const directDrop = getDropboxDirectUrl(url);
    if (directDrop) {
      if (item.media_type === 'video' || /\.(mp4|webm|mov|m4v)(\?.*|#.*)?$/i.test(clean)) {
        if (idx === 0) primaryIsVideo = true;
        if (!directVideoUrl) directVideoUrl = directDrop;
      } else {
        pushUnique(directDrop);
      }
      return;
    }

    // 4. Plataformas de vídeo/embed (Vimeo, TikTok, Loom, Instagram)
    if (
      clean.includes('vimeo.com/') ||
      clean.includes('loom.com/') ||
      clean.includes('tiktok.com/') ||
      clean.includes('instagram.com/')
    ) {
      if (idx === 0) primaryIsVideo = true;
      if (!embedVideoUrl) {
        const emb = getEmbedInfo(url, 'video');
        if (emb.canEmbed && emb.isIframe && emb.embedUrl) {
          embedVideoUrl = emb.embedUrl;
        }
      }
      return;
    }

    // 5. Vídeo direto (.mp4, .webm, .mov, .m4v ou media_type === 'video' sem extensão)
    if (item.media_type === 'video' || /\.(mp4|webm|mov|m4v)(\?.*|#.*)?$/i.test(clean)) {
      if (idx === 0) primaryIsVideo = true;
      if (!directVideoUrl) directVideoUrl = url;
      return;
    }

    // 6. Ignorar documentos puros sem imagem (PDF, Google Docs, Notion)
    const isNonImagePage =
      item.media_type === 'document' ||
      /\.(pdf|doc|docx|xls|xlsx|ppt|pptx|txt|csv)(\?.*|#.*)?$/i.test(clean) ||
      clean.includes('docs.google.com/') ||
      clean.includes('notion.so');

    if (isNonImagePage) {
      return;
    }

    // 7. Qualquer imagem (com ou sem extensão/query string, Unsplash, Imgur, CDN, R2, S3, data:image, etc.)
    pushUnique(url);
  });

  return {
    imageCandidates,
    directVideoUrl,
    embedVideoUrl,
    driveFallbackId,
    isVideo: primaryIsVideo,
    hasAnyMedia: true,
  };
}

export default function TaskCoverMedia({
  task,
  imgClassName = 'w-full h-full object-cover',
  fallback,
  allowIframeDriveFallback = false,
  showVideoIndicator = false,
}: {
  task: any;
  imgClassName?: string;
  fallback: React.ReactNode;
  allowIframeDriveFallback?: boolean;
  showVideoIndicator?: boolean;
}) {
  const { imageCandidates, directVideoUrl, embedVideoUrl, driveFallbackId, isVideo } = useMemo(
    () => resolveTaskMediaPreviewInfo(task),
    [task?.id, task?.cover_image_url, task?.cover_media_type, task?.media, task?.media_links]
  );

  const mountVersion = useMemo(() => Date.now(), []);
  const cacheKey = task?.cover_cache_key || task?.updated_at || mountVersion;
  const candidateKey = imageCandidates.join('|') + '|' + (directVideoUrl || '') + '|' + (embedVideoUrl || '') + '|' + String(cacheKey);
  const [attempt, setAttempt] = useState(0);
  const [videoFailed, setVideoFailed] = useState(false);

  useEffect(() => {
    setAttempt(0);
    setVideoFailed(false);
  }, [candidateKey]);

  if (attempt < imageCandidates.length) {
    return (
      <>
        <img
          src={withMediaCacheBust(imageCandidates[attempt], cacheKey)}
          alt={task?.name || 'Mídia da tarefa'}
          referrerPolicy="no-referrer"
          onError={() => setAttempt((prev) => prev + 1)}
          className={imgClassName}
          loading="lazy"
          draggable={false}
        />
        {showVideoIndicator && isVideo && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-[5]">
            <span className="w-8 h-8 sm:w-11 sm:h-11 rounded-full bg-black/55 backdrop-blur-xs border border-white/30 flex items-center justify-center text-white shadow-lg">
              <PlayCircle size={20} className="sm:w-6 sm:h-6" />
            </span>
          </div>
        )}
      </>
    );
  }

  if (directVideoUrl && !videoFailed) {
    const videoSrc = directVideoUrl.includes('#') ? directVideoUrl : `${directVideoUrl}#t=0.1`;
    return (
      <>
        <video
          src={videoSrc}
          autoPlay
          loop
          muted
          playsInline
          preload="auto"
          onError={() => setVideoFailed(true)}
          className={imgClassName}
        />
        {showVideoIndicator && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-[5]">
            <span className="w-8 h-8 sm:w-11 sm:h-11 rounded-full bg-black/55 backdrop-blur-xs border border-white/30 flex items-center justify-center text-white shadow-lg">
              <PlayCircle size={20} className="sm:w-6 sm:h-6" />
            </span>
          </div>
        )}
      </>
    );
  }

  if (allowIframeDriveFallback && embedVideoUrl) {
    return (
      <iframe
        src={embedVideoUrl}
        title={task?.name || 'Prévia de Vídeo'}
        className="absolute inset-0 w-full h-full border-0 pointer-events-none bg-black"
        allow="autoplay; encrypted-media"
      />
    );
  }

  if (allowIframeDriveFallback && driveFallbackId) {
    return (
      <iframe
        src={`https://drive.google.com/file/d/${driveFallbackId}/preview`}
        title={task?.name || 'Prévia Google Drive'}
        className="absolute inset-0 w-full h-full border-0 pointer-events-none bg-black"
      />
    );
  }

  return <>{fallback}</>;
}
