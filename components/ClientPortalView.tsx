'use client';

import Link from 'next/link';
import { useState, useMemo, useEffect, useRef } from 'react';
import {
  FileCheck2,
  Clock,
  CheckSquare,
  AlertTriangle,
  Search,
  Filter,
  LayoutList,
  LayoutGrid,
  Kanban,
  Calendar,
  MessageSquare,
  Send,
  X,
  CheckCircle2,
  XCircle,
  ExternalLink,
  Image as ImageIcon,
  PlayCircle,
  Paperclip,
  Film,
  FileText,
  Sparkles,
  ChevronLeft,
  ChevronRight,
  ArrowRight,
  Loader2,
  Building,
  ArrowLeftRight,
  User as UserIcon,
  Maximize2,
  Check,
  ArrowUp,
  ArrowDown,
} from 'lucide-react';
import { formatDate, cn, stripHtmlTags } from '@/lib/utils';
import { useSessionState } from '@/lib/useSessionState';
import { detectMediaType, getGoogleDriveFileId, getDropboxDirectUrl, getEmbedInfo } from '@/lib/media';
import { TaskMediaLink } from '@/types';
import ModalPortal from '@/components/ModalPortal';
import MediaViewer from '@/components/MediaViewer';
import MediaThumbnail from '@/components/MediaThumbnail';

interface ClientPortalViewProps {
  initialTasks?: any[];
  user: any;
  counts?: {
    pending_tasks: number;
    awaiting_approval: number;
    completed_tasks: number;
  };
  onRefresh?: () => void;
  mode?: 'dashboard' | 'tasks';
}

function InstagramIcon({ size = 15, className = '' }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
    </svg>
  );
}

function ClientTaskImagePreviewCard({
  media,
  onExpand,
}: {
  media: TaskMediaLink;
  onExpand: () => void;
}) {
  const gDriveId = getGoogleDriveFileId(media.url);
  const dropboxDirectUrl = getDropboxDirectUrl(media.url);
  const [imgAttempt, setImgAttempt] = useState(0);

  useEffect(() => {
    setImgAttempt(0);
  }, [media.url]);

  const candidateUrls = gDriveId
    ? [
        `https://lh3.googleusercontent.com/d/${gDriveId}`,
        `https://drive.google.com/thumbnail?id=${gDriveId}&sz=w2500`,
        `https://drive.google.com/uc?export=view&id=${gDriveId}`,
      ]
    : dropboxDirectUrl
      ? [dropboxDirectUrl]
      : [media.url];

  const currentImgUrl = candidateUrls[imgAttempt];
  const useIframeFallback = gDriveId && imgAttempt >= candidateUrls.length;

  return (
    <div className="bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-xl overflow-hidden flex flex-col transition-all">
      <div className="px-4 py-3 bg-gray-50/90 dark:bg-gray-800/90 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <span className="p-1.5 bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 rounded-lg shrink-0">
            <ImageIcon size={15} />
          </span>
          <span className="text-xs font-bold text-gray-800 dark:text-gray-200 truncate">
            {media.title || media.description || 'Imagem da Tarefa'}
          </span>
          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/60 shrink-0">
            Imagem
          </span>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <a
            href={media.url}
            target="_blank"
            rel="noopener noreferrer"
            className="p-1.5 text-gray-500 hover:text-blue-600 dark:text-gray-400 dark:hover:text-blue-400 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
            title="Abrir link original (nova aba)"
          >
            <ExternalLink size={14} />
          </a>
          <button
            type="button"
            onClick={onExpand}
            className="p-1.5 text-gray-500 hover:text-blue-600 dark:text-gray-400 dark:hover:text-blue-400 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
            title="Expandir em tela cheia"
          >
            <Maximize2 size={14} />
          </button>
        </div>
      </div>

      <div
        className="relative w-full aspect-[4/5] min-h-[420px] sm:min-h-[500px] lg:min-h-[580px] bg-gray-950 overflow-hidden group flex items-center justify-center cursor-pointer"
        style={{ aspectRatio: '4/5' }}
        onClick={onExpand}
      >
        {useIframeFallback ? (
          <div className="w-full h-full relative" onClick={(e) => e.stopPropagation()}>
            <iframe
              src={`https://drive.google.com/file/d/${gDriveId}/preview`}
              className="w-full h-full min-h-[420px] sm:min-h-[500px] lg:min-h-[580px] border-0 bg-black"
              title={media.title || 'Imagem Google Drive'}
              allow="autoplay; encrypted-media; fullscreen"
              allowFullScreen
            />
          </div>
        ) : (
          <>
            <img
              src={currentImgUrl}
              alt={media.title || 'Imagem da Tarefa'}
              referrerPolicy="no-referrer"
              onError={() => {
                if (imgAttempt < candidateUrls.length - 1) {
                  setImgAttempt((prev) => prev + 1);
                } else {
                  setImgAttempt(candidateUrls.length);
                }
              }}
              className="w-full h-full object-contain select-none"
              loading="eager"
              decoding="sync"
              draggable={false}
            />
            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center pointer-events-none">
              <span className="px-4 py-2 bg-black/85 backdrop-blur-md text-white text-xs font-semibold rounded-xl flex items-center gap-2 shadow-2xl border border-white/15">
                <Maximize2 size={15} /> Clique para ampliar
              </span>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function ClientTaskVideoPreviewCard({
  media,
  onExpand,
  taskName,
}: {
  media: TaskMediaLink;
  onExpand: (isVert: boolean) => void;
  taskName?: string;
}) {
  const { embedUrl, isIframe, canEmbed } = getEmbedInfo(media.url, 'video');
  const cleanUrl = (media.url || '').toLowerCase();
  const titleClean = (media.title || '').toLowerCase();
  const descClean = (media.description || '').toLowerCase();
  const taskNameClean = (taskName || '').toLowerCase();

  const isInitiallyVertical =
    cleanUrl.includes('tiktok.com') ||
    cleanUrl.includes('/shorts/') ||
    cleanUrl.includes('/reel/') ||
    cleanUrl.includes('reels') ||
    cleanUrl.includes('story') ||
    cleanUrl.includes('stories') ||
    cleanUrl.includes('9x16') ||
    cleanUrl.includes('9:16') ||
    cleanUrl.includes('vertical') ||
    cleanUrl.includes('portrait') ||
    titleClean.includes('vertical') ||
    titleClean.includes('reels') ||
    titleClean.includes('shorts') ||
    titleClean.includes('tiktok') ||
    titleClean.includes('story') ||
    descClean.includes('vertical') ||
    descClean.includes('reels') ||
    taskNameClean.includes('vertical') ||
    taskNameClean.includes('reels') ||
    taskNameClean.includes('shorts') ||
    taskNameClean.includes('tiktok');

  const [isVertical, setIsVertical] = useState(isInitiallyVertical);
  const [naturalAspect, setNaturalAspect] = useState<string | null>(null);

  useEffect(() => {
    setIsVertical(isInitiallyVertical);
  }, [media.url, media.title, isInitiallyVertical]);

  const handleVideoLoadedMetadata = (e: React.SyntheticEvent<HTMLVideoElement>) => {
    const video = e.currentTarget;
    if (video.videoWidth && video.videoHeight) {
      const isVert = video.videoHeight > video.videoWidth;
      setIsVertical(isVert);
      setNaturalAspect(`${video.videoWidth} / ${video.videoHeight}`);
    }
  };

  return (
    <div className="bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-xl overflow-hidden flex flex-col transition-all">
      <div className="px-4 py-3 bg-gray-50/90 dark:bg-gray-800/90 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <span className="p-1.5 bg-blue-100 dark:bg-blue-950/60 text-blue-700 dark:text-blue-400 rounded-lg shrink-0">
            <Film size={15} />
          </span>
          <span className="text-xs font-bold text-gray-800 dark:text-gray-200 truncate">
            {media.title || media.description || 'Vídeo da Tarefa'}
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <a
            href={media.url}
            target="_blank"
            rel="noopener noreferrer"
            className="p-1.5 text-gray-500 hover:text-blue-600 dark:text-gray-400 dark:hover:text-blue-400 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
            title="Abrir link original"
          >
            <ExternalLink size={14} />
          </a>
          <button
            type="button"
            onClick={() => onExpand(isVertical)}
            className="p-1.5 text-gray-500 hover:text-blue-600 dark:text-gray-400 dark:hover:text-blue-400 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
            title="Expandir em tela cheia"
          >
            <Maximize2 size={14} />
          </button>
        </div>
      </div>

      <div className="p-2 sm:p-4 bg-gray-950 flex items-center justify-center">
        <div
          className={cn(
            'relative rounded-xl overflow-hidden bg-black flex items-center justify-center shadow-2xl transition-all mx-auto',
            isVertical
              ? 'w-full max-w-[280px] sm:max-w-[340px] aspect-[9/16] max-h-[68vh]'
              : 'w-full max-w-full aspect-video max-h-[68vh]'
          )}
          style={naturalAspect ? { aspectRatio: naturalAspect } : { aspectRatio: isVertical ? '9/16' : '16/9' }}
        >
          {canEmbed && embedUrl ? (
            isIframe ? (
              <iframe
                key={embedUrl}
                src={embedUrl}
                title={media.title || 'Vídeo da Tarefa'}
                className="w-full h-full border-0 bg-black"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen"
                allowFullScreen
              />
            ) : (
              <video
                key={embedUrl}
                controls
                playsInline
                preload="auto"
                onLoadedMetadata={handleVideoLoadedMetadata}
                onLoadedData={handleVideoLoadedMetadata}
                onCanPlay={handleVideoLoadedMetadata}
                className="w-full h-full object-contain bg-black cursor-pointer"
              >
                <source src={embedUrl} type="video/mp4" />
                <source src={embedUrl} type="video/webm" />
                <source src={embedUrl} type="video/quicktime" />
                <source src={embedUrl} />
                Seu navegador não suporta este vídeo.
              </video>
            )
          ) : (
            <div className="p-8 text-center text-xs text-gray-400">
              <p className="mb-3 text-sm">Player incorporado não disponível.</p>
              <a
                href={media.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-xl font-semibold hover:bg-blue-500 transition-colors shadow-md"
              >
                <ExternalLink size={14} /> Abrir vídeo no navegador
              </a>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function ClientTaskDocumentPreviewCard({ media }: { media: TaskMediaLink }) {
  const gDriveId = getGoogleDriveFileId(media.url);
  const cleanUrl = (media.url || '').toLowerCase();
  const isGoogleDoc = cleanUrl.includes('docs.google.com/');
  const isPdf = /\.pdf(\?.*)?$/i.test(cleanUrl);
  const iframeSrc = gDriveId
    ? `https://drive.google.com/file/d/${gDriveId}/preview`
    : isGoogleDoc || isPdf
    ? media.url
    : null;

  return (
    <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-xl overflow-hidden flex flex-col transition-all">
      <div className="px-4 py-3 bg-gray-50/90 dark:bg-gray-800/90 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <span className="p-1.5 bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400 rounded-lg shrink-0">
            <FileText size={15} />
          </span>
          <span className="text-xs font-bold text-gray-800 dark:text-gray-200 truncate">
            {media.title || media.description || 'Documento / Link da Tarefa'}
          </span>
        </div>
        <a
          href={media.url}
          target="_blank"
          rel="noopener noreferrer"
          className="px-2.5 py-1 text-[11px] font-bold bg-blue-600 hover:bg-blue-500 text-white rounded-lg flex items-center gap-1 transition-colors shrink-0"
        >
          <span>Abrir</span>
          <ExternalLink size={12} />
        </a>
      </div>

      {iframeSrc ? (
        <iframe
          src={iframeSrc}
          title={media.title || 'Documento da Tarefa'}
          className="w-full min-h-[480px] lg:min-h-[580px] border-0 bg-gray-50 dark:bg-gray-950"
          allowFullScreen
        />
      ) : (
        <div className="p-10 text-center flex flex-col items-center justify-center min-h-[300px] gap-3 bg-gray-50 dark:bg-gray-900">
          <div className="w-14 h-14 rounded-2xl bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 flex items-center justify-center">
            <FileText size={28} />
          </div>
          <p className="text-sm font-bold text-gray-900 dark:text-gray-100">
            {media.title || media.description || 'Material Anexado'}
          </p>
          <p className="text-xs text-gray-500 dark:text-gray-400 max-w-xs break-all">
            {media.url}
          </p>
          <a
            href={media.url}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-2 inline-flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold shadow-sm transition-all"
          >
            <ExternalLink size={14} />
            <span>Abrir Material em Nova Aba</span>
          </a>
        </div>
      )}
    </div>
  );
}

function resolveTaskMediaPreviewInfo(task: any): {
  imageCandidates: string[];
  directVideoUrl: string | null;
  embedVideoUrl: string | null;
  driveFallbackId: string | null;
  isVideo: boolean;
  hasAnyMedia: boolean;
} {
  const rawList: Array<{ url: string; media_type?: string }> = [];
  const mediaArr = Array.isArray(task?.media)
    ? task.media
    : Array.isArray(task?.media_links)
    ? task.media_links
    : [];

  for (const m of mediaArr) {
    if (m && typeof m.url === 'string' && m.url.trim()) {
      rawList.push({ url: m.url.trim(), media_type: m.media_type });
    }
  }

  if (task?.cover_image_url && typeof task.cover_image_url === 'string' && task.cover_image_url.trim()) {
    const cov = task.cover_image_url.trim();
    if (!rawList.some((r) => r.url === cov)) {
      rawList.push({ url: cov, media_type: task.cover_media_type });
    }
  }

  if (rawList.length === 0) {
    return { imageCandidates: [], directVideoUrl: null, embedVideoUrl: null, driveFallbackId: null, isVideo: false, hasAnyMedia: false };
  }

  // Ordenar priorizando imagens, depois vídeos, depois outros
  const getPriority = (item: { url: string; media_type?: string }) => {
    const u = item.url.toLowerCase();
    if (item.media_type === 'image') return 1;
    if (/\.(jpg|jpeg|png|webp|gif|svg|avif|bmp)(\?.*|#.*)?$/i.test(u) || u.startsWith('data:image') || u.includes('unsplash.com') || u.includes('imgur.com')) return 1;
    if (item.media_type === 'video') return 2;
    if (u.includes('youtube.com') || u.includes('youtu.be') || u.includes('vimeo.com') || u.includes('tiktok.com') || u.includes('instagram.com') || u.includes('loom.com') || /\.(mp4|webm|mov|m4v)(\?.*|#.*)?$/i.test(u)) return 2;
    if (u.includes('drive.google.com') || u.includes('/file/d/')) return item.media_type === 'document' ? 3 : 1;
    if (item.media_type === 'document' || /\.(pdf|doc|docx|xls|xlsx|ppt|pptx|txt|csv)(\?.*|#.*)?$/i.test(u) || u.includes('docs.google.com') || u.includes('notion.so')) return 4;
    return 2;
  };

  const sorted = [...rawList].sort((a, b) => getPriority(a) - getPriority(b));
  const imageCandidates: string[] = [];
  let directVideoUrl: string | null = null;
  let embedVideoUrl: string | null = null;
  let driveFallbackId: string | null = null;
  let primaryIsVideo = false;

  const pushUnique = (u: string) => {
    if (u && !imageCandidates.includes(u)) imageCandidates.push(u);
  };

  sorted.forEach((item, idx) => {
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

function ClientTaskCoverMedia({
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

  const candidateKey = imageCandidates.join('|') + '|' + (directVideoUrl || '') + '|' + (embedVideoUrl || '');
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
          src={imageCandidates[attempt]}
          alt={task?.name || 'Mídia da tarefa'}
          referrerPolicy="no-referrer"
          onError={() => setAttempt((prev) => prev + 1)}
          className={imgClassName}
          loading="lazy"
          draggable={false}
        />
        {showVideoIndicator && isVideo && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-[5]">
            <span className="w-11 h-11 rounded-full bg-black/55 backdrop-blur-xs border border-white/30 flex items-center justify-center text-white shadow-lg">
              <PlayCircle size={24} />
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
            <span className="w-11 h-11 rounded-full bg-black/55 backdrop-blur-xs border border-white/30 flex items-center justify-center text-white shadow-lg">
              <PlayCircle size={24} />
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

export default function ClientPortalView({ initialTasks = [], user, counts, mode = 'tasks' }: ClientPortalViewProps) {
  const getTodayLocalISO = () => {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  };

  const [tasks, setTasks] = useState<any[]>(initialTasks);
  const [viewMode, setViewMode] = useSessionState<'list' | 'kanban' | 'grid' | 'feed'>('agencia_client_view_mode', 'list');
  const [statusFilter, setStatusFilter] = useState<string>('todos');
  const [periodFilter, setPeriodFilter] = useState<'todos' | 'semana' | 'mes'>('todos');
  const [selectedWeekAnchor, setSelectedWeekAnchor] = useState<string>(getTodayLocalISO);
  const [monthFilter, setMonthFilter] = useState<string>('todos');
  const [yearFilter, setYearFilter] = useState<string>('todos');
  const [sortOrder, setSortOrder] = useSessionState<'newest' | 'oldest'>('agencia_client_sort_order', 'newest');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [calendarDateISO, setCalendarDateISO] = useSessionState<string>('agencia_client_calendar_month', new Date().toISOString());
  const calendarDate = new Date(calendarDateISO);
  const setCalendarDate = (d: Date) => setCalendarDateISO(d.toISOString());
  const [selectedCalendarDay, setSelectedCalendarDay] = useSessionState<string | null>('agencia_client_calendar_day', null);

  useEffect(() => {
    if (initialTasks && initialTasks.length > 0 && tasks.length === 0) {
      setTasks(initialTasks);
    }
  }, [initialTasks]);

  // Read initial filter from URL params (e.g. /tasks?status=para_aprovacao or ?id=xxx)
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const sp = new URLSearchParams(window.location.search);
      const st = sp.get('status') || sp.get('filter');
      if (st) {
        if (st === 'aprovacao' || st === 'para_aprovacao') setStatusFilter('para_aprovacao');
        else if (st === 'pre_producao' || st === 'pré-produção') setStatusFilter('pre_producao');
        else if (st === 'abertas' || st === 'pendentes') setStatusFilter('abertas');
        else if (st === 'em_producao') setStatusFilter('em_producao');
        else if (st === 'concluidas' || st === 'aprovadas') setStatusFilter('concluidas');
      } else {
        setStatusFilter('todos');
      }
      const tid = sp.get('id') || (typeof sessionStorage !== 'undefined' ? sessionStorage.getItem('agencia_client_open_task_id') : null);
      if (tid) {
        openTask(tid);
      }
    }
  }, []);

  // Selected task detail modal & Lateral Media Preview state
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const selectedTaskIdRef = useRef<string | null>(null);
  const [taskDetail, setTaskDetail] = useState<any | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [selectedMediaId, setSelectedMediaId] = useState<string | null>(null);
  const [mediaViewerState, setMediaViewerState] = useState<{ list: TaskMediaLink[]; index: number; isVertical?: boolean } | null>(null);
  const previewSectionRef = useRef<HTMLDivElement>(null);

  const closeTask = () => {
    selectedTaskIdRef.current = null;
    setSelectedTaskId(null);
    setLoadingDetail(false);
    if (typeof window !== 'undefined') {
      try {
        sessionStorage.removeItem('agencia_client_open_task_id');
      } catch {}
      if (window.location.search.includes('id=')) {
        const url = new URL(window.location.href);
        url.searchParams.delete('id');
        window.history.replaceState({}, '', url.pathname + url.search);
      }
    }
  };

  // Comments
  const [commentText, setCommentText] = useState('');
  const [submittingComment, setSubmittingComment] = useState(false);
  const [linkedClients, setLinkedClients] = useState<any[]>([]);
  const [showSwitchModal, setShowSwitchModal] = useState(false);
  const [switchingClient, setSwitchingClient] = useState(false);

  // Approval / Rejection / Change prompt
  const [actionModal, setActionModal] = useState<{
    isOpen: boolean;
    type: 'approve' | 'reject' | 'request_change';
    reason: string;
    submitting: boolean;
  }>({
    isOpen: false,
    type: 'approve',
    reason: '',
    submitting: false,
  });

  // Toast
  const [toast, setToast] = useState<{ show: boolean; message: string; type: 'success' | 'error' } | null>(null);

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ show: true, message, type });
    setTimeout(() => setToast(null), 4000);
  };

  // Fetch / refresh all client tasks
  const refreshTasks = async () => {
    try {
      const res = await fetch('/api/tasks?limit=1000', { cache: 'no-store' });
      if (res.ok) {
        const d = await res.json();
        setTasks(d.tasks || d.data || []);
      }
    } catch (err) {
      console.error('Erro ao atualizar tarefas:', err);
    }
  };

  useEffect(() => {
    refreshTasks();
  }, []);

  // Load linked clients sharing the user's email
  useEffect(() => {
    async function loadLinkedClients() {
      try {
        const res = await fetch('/api/auth/switch-client');
        if (res.ok) {
          const json = await res.json();
          if (json.clients && json.clients.length > 1) {
            setLinkedClients(json.clients);
          }
        }
      } catch (err) {
        console.error('Error loading linked clients:', err);
      }
    }
    loadLinkedClients();
  }, []);

  const handleSwitchClient = async (clientId: string) => {
    try {
      setSwitchingClient(true);
      const res = await fetch('/api/auth/switch-client', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ client_id: clientId }),
      });
      if (res.ok) {
        window.location.reload();
      } else {
        const json = await res.json();
        showToast(json.error || 'Erro ao trocar de empresa.', 'error');
      }
    } catch (err) {
      console.error(err);
      showToast('Erro ao comunicar com o servidor.', 'error');
    } finally {
      setSwitchingClient(false);
    }
  };

  // Fetch full task details when selected
  const openTask = async (id: string) => {
    if (!id) return;
    const cleanId = id.toString().replace(/^task-/, '');
    selectedTaskIdRef.current = cleanId;
    setSelectedTaskId(cleanId);
    if (typeof window !== 'undefined') {
      try {
        sessionStorage.setItem('agencia_client_open_task_id', cleanId);
      } catch {}
    }
    
    // Otimização: se já existe nas tarefas locais, preenche imediatamente para abertura instantânea
    const cached = tasks.find(t => t.id === cleanId || t.id === id);
    if (cached) {
      let cachedMedia = cached.media_links || cached.media || [];
      if (cachedMedia.length === 0 && cached.cover_image_url) {
        cachedMedia = [
          {
            id: `cover_${cleanId}`,
            task_id: cleanId,
            url: cached.cover_image_url,
            media_type: cached.cover_media_type || detectMediaType(cached.cover_image_url),
            title: 'Mídia da Tarefa',
          },
        ];
      }
      setSelectedMediaId(cachedMedia[0]?.id || null);
      setTaskDetail({
        ...cached,
        media: cachedMedia,
        media_links: cachedMedia,
        comments: cached.comments || [],
      });
    } else {
      setSelectedMediaId(null);
    }

    setLoadingDetail(true);
    setCommentText('');
    try {
      const res = await fetch(`/api/tasks/${cleanId}`);
      if (selectedTaskIdRef.current !== cleanId) return;
      if (res.ok) {
        const data = await res.json();
        if (selectedTaskIdRef.current !== cleanId) return;
        const detailObj = data.task || data.data;
        const normalizedMedia = detailObj?.media || detailObj?.media_links || [];
        setSelectedMediaId((prevId) => {
          if (prevId && normalizedMedia.some((m: any) => m.id === prevId)) return prevId;
          return normalizedMedia[0]?.id || null;
        });
        setTaskDetail({
          ...detailObj,
          media: normalizedMedia,
          media_links: normalizedMedia,
        });
      } else {
        if (!cached) {
          showToast('Não foi possível carregar os detalhes da tarefa.', 'error');
          closeTask();
        }
      }
    } catch (err) {
      console.error(err);
      if (!cached && selectedTaskIdRef.current === cleanId) {
        showToast('Erro de conexão ao carregar tarefa.', 'error');
        closeTask();
      }
    } finally {
      if (selectedTaskIdRef.current === cleanId) {
        setLoadingDetail(false);
      }
    }
  };

  // Submit comment
  const handleSendComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTaskId || !commentText.trim()) return;

    try {
      setSubmittingComment(true);
      const res = await fetch(`/api/tasks/${selectedTaskId}/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: commentText.trim() }),
      });

      if (res.ok) {
        const commentData = await res.json();
        const createdComment = commentData.comment || commentData.data || {
          id: 'c_' + Date.now(),
          user_name: user?.name || 'Você',
          content: commentText.trim(),
          type: 'general',
          created_at: new Date().toISOString(),
        };

        setTaskDetail((prev: any) =>
          prev
            ? {
                ...prev,
                comments: [...(prev.comments || []), createdComment],
              }
            : null
        );
        setCommentText('');
        showToast('Comentário enviado com sucesso!');
        refreshTasks();
      } else {
        const err = await res.json();
        showToast(err.error || 'Erro ao enviar comentário.', 'error');
      }
    } catch (err) {
      console.error(err);
      showToast('Erro de conexão ao enviar comentário.', 'error');
    } finally {
      setSubmittingComment(false);
    }
  };

  // Handle workflow action (Approve / Reject / Request Change)
  const handleExecuteAction = async () => {
    if (!selectedTaskId) return;

    if (actionModal.type === 'request_change' && !actionModal.reason.trim()) {
      showToast('Por favor, descreva detalhadamente as alterações necessárias.', 'error');
      return;
    }

    try {
      setActionModal((prev) => ({ ...prev, submitting: true }));

      const sCurrent = (taskDetail?.status || '').toLowerCase();
      const isCurrentPreProd = sCurrent.includes('pré-produ') || sCurrent.includes('pre-produ') || sCurrent.includes('pré produ') || sCurrent.includes('pre produ');

      const res = await fetch(`/api/tasks/${selectedTaskId}/approve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: actionModal.type === 'approve' && isCurrentPreProd ? 'approve_pre_production' : actionModal.type,
          description: actionModal.reason.trim(),
        }),
      });

      const data = await res.json();

      if (res.ok) {
        const updatedStatus =
          data.status ||
          (actionModal.type === 'approve'
            ? (isCurrentPreProd ? 'Em produção' : 'Aprovada')
            : 'Em alteração');

        // Update local task detail
        setTaskDetail((prev: any) =>
          prev ? { ...prev, status: updatedStatus } : null
        );

        // Update tasks list
        setTasks((prev) =>
          prev.map((t) => (t.id === selectedTaskId ? { ...t, status: updatedStatus } : t))
        );

        setActionModal({ isOpen: false, type: 'approve', reason: '', submitting: false });

        if (actionModal.type === 'approve') {
          if (isCurrentPreProd) {
            showToast('🎉 Pré-produção aprovada! A tarefa entrou em Produção.');
          } else {
            showToast('🎉 Tarefa aprovada com sucesso!');
          }
        } else if (actionModal.type === 'reject') {
          showToast('Tarefa reprovada e devolvida para a agência.');
        } else {
          showToast('Solicitação de alteração enviada para o responsável da tarefa!');
        }

        // Reload full details to bring updated timeline and comments only if still open
        if (selectedTaskIdRef.current === selectedTaskId) {
          openTask(selectedTaskId);
        }
      } else {
        showToast(data.error || 'Erro ao processar ação na tarefa.', 'error');
        setActionModal((prev) => ({ ...prev, submitting: false }));
      }
    } catch (err) {
      console.error(err);
      showToast('Erro de comunicação com o servidor.', 'error');
      setActionModal((prev) => ({ ...prev, submitting: false }));
    }
  };

  const parseLocalTaskDate = (dateStr?: string | null): Date | null => {
    if (!dateStr) return null;
    const clean = String(dateStr).trim().split('T')[0].split(' ')[0];
    const match = clean.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (match) {
      return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
    }
    const parsed = new Date(dateStr);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  };

  const getWeekRange = (anchorISO: string) => {
    const base = parseLocalTaskDate(anchorISO) || new Date();
    const start = new Date(base.getFullYear(), base.getMonth(), base.getDate() - base.getDay(), 0, 0, 0, 0);
    const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 6, 23, 59, 59, 999);
    const fmt = (d: Date) => `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`;
    return { start, end, label: `${fmt(start)} - ${fmt(end)}` };
  };

  const shiftWeekAnchor = (anchorISO: string, deltaWeeks: number): string => {
    const base = parseLocalTaskDate(anchorISO) || new Date();
    const shifted = new Date(base.getFullYear(), base.getMonth(), base.getDate() + deltaWeeks * 7);
    return `${shifted.getFullYear()}-${String(shifted.getMonth() + 1).padStart(2, '0')}-${String(shifted.getDate()).padStart(2, '0')}`;
  };

  const availableYears = useMemo(() => {
    const years = new Set<string>(['2024', '2025', '2026', '2027', String(new Date().getFullYear())]);
    for (const t of tasks) {
      const d = parseLocalTaskDate(t.delivery_date || t.created_at);
      if (d) years.add(String(d.getFullYear()));
    }
    return Array.from(years).sort((a, b) => Number(b) - Number(a));
  }, [tasks]);

  // Derived filtered tasks (ordenado do mais novo para o mais antigo)
  const filteredTasks = useMemo(() => {
    const weekRange = periodFilter === 'semana' ? getWeekRange(selectedWeekAnchor) : null;

    const filtered = tasks.filter((task) => {
      // Period Filter (Semana escolhida ou Mês escolhido)
      if (periodFilter === 'semana' && weekRange) {
        const d = parseLocalTaskDate(task.delivery_date || task.created_at);
        if (!d || d < weekRange.start || d > weekRange.end) return false;
      } else if (periodFilter === 'mes') {
        const d = parseLocalTaskDate(task.delivery_date || task.created_at);
        if (!d) return false;
        const targetMonth = monthFilter !== 'todos' ? Number(monthFilter) - 1 : new Date().getMonth();
        const targetYear = yearFilter !== 'todos' ? Number(yearFilter) : new Date().getFullYear();
        if (d.getMonth() !== targetMonth || d.getFullYear() !== targetYear) {
          return false;
        }
      }

      // 1. Search Query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesName = (task.name || '').toLowerCase().includes(q);
        const matchesDesc = (task.description || '').toLowerCase().includes(q);
        const matchesCat = (task.category_name || '').toLowerCase().includes(q);
        if (!matchesName && !matchesDesc && !matchesCat) return false;
      }

      // 2. Status Filter
      if (statusFilter !== 'todos') {
        const s = (task.status || '').toLowerCase();
        const isPreProd = s.includes('pré-produ') || s.includes('pre-produ') || s.includes('pré produ') || s.includes('pre produ');
        if (statusFilter === 'abertas' && (s.includes('conclu') || s.includes('finaliz') || s.includes('aprovad'))) return false;
        if (statusFilter === 'pendentes' && !s.includes('não') && !s.includes('nao') && !s.includes('pendente')) return false;
        if (statusFilter === 'pre_producao' && !isPreProd) return false;
        if (statusFilter === 'em_producao' && (!s.includes('produ') || isPreProd)) return false;
        if (statusFilter === 'para_aprovacao' && !isPreProd && (!s.includes('aprova') || s.includes('aprovad') || s.includes('conclu') || s.includes('altera'))) return false;
        if (statusFilter === 'em_alteracao' && !s.includes('altera') && !s.includes('revis')) return false;
        if (statusFilter === 'concluidas' && !s.includes('conclu') && !s.includes('finaliz') && !s.includes('aprovad')) return false;
      }

      // 3. Month & Year Filter (quando periodFilter === 'todos')
      if (periodFilter === 'todos' && (monthFilter !== 'todos' || yearFilter !== 'todos')) {
        const d = parseLocalTaskDate(task.delivery_date || task.created_at);
        if (!d) return false;
        if (monthFilter !== 'todos') {
          const taskMonth = String(d.getMonth() + 1).padStart(2, '0');
          if (taskMonth !== monthFilter) return false;
        }
        if (yearFilter !== 'todos') {
          const taskYear = String(d.getFullYear());
          if (taskYear !== yearFilter) return false;
        }
      }

      return true;
    });

    // Sequência de exibição: do mais novo para o mais antigo ou inverso
    return filtered.sort((a, b) => {
      const dateA = parseLocalTaskDate(a.delivery_date || a.created_at);
      const dateB = parseLocalTaskDate(b.delivery_date || b.created_at);
      if (!dateA && !dateB) return (a.name || '').localeCompare(b.name || '', 'pt-BR');
      if (!dateA) return 1;
      if (!dateB) return -1;
      const diff = sortOrder === 'newest' ? dateB.getTime() - dateA.getTime() : dateA.getTime() - dateB.getTime();
      if (diff !== 0) return diff;
      const createdA = a.created_at ? new Date(a.created_at).getTime() : 0;
      const createdB = b.created_at ? new Date(b.created_at).getTime() : 0;
      if (createdA !== createdB) {
        return sortOrder === 'newest' ? createdB - createdA : createdA - createdB;
      }
      return (a.name || '').localeCompare(b.name || '', 'pt-BR');
    });
  }, [tasks, searchQuery, statusFilter, periodFilter, selectedWeekAnchor, monthFilter, yearFilter, sortOrder]);

  const getCategoryTextColor = (hexColor?: string) => {
    if (!hexColor || !hexColor.startsWith('#')) return '#ffffff';
    try {
      let hex = hexColor.replace('#', '');
      if (hex.length === 3) hex = hex.split('').map((c) => c + c).join('');
      const r = parseInt(hex.substring(0, 2), 16) || 0;
      const g = parseInt(hex.substring(2, 4), 16) || 0;
      const b = parseInt(hex.substring(4, 6), 16) || 0;
      const yiq = (r * 299 + g * 587 + b * 114) / 1000;
      return yiq >= 165 ? '#1e293b' : '#ffffff';
    } catch {
      return '#ffffff';
    }
  };

  const getAdminStyleStatusBadge = (status?: string) => {
    const s = (status || '').toLowerCase();
    if (s.includes('conclu') || s.includes('finaliz')) {
      return 'bg-emerald-100 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800 font-semibold';
    }
    if (s.includes('aprovad')) {
      return 'bg-blue-100 dark:bg-blue-950/40 text-blue-800 dark:text-blue-300 border border-blue-300 dark:border-blue-800 font-semibold';
    }
    if (s.includes('pré-produ') || s.includes('pre-produ') || s.includes('pré produ') || s.includes('pre produ')) {
      return 'bg-indigo-100 dark:bg-indigo-950/40 text-indigo-800 dark:text-indigo-300 border border-indigo-300 dark:border-indigo-800 font-semibold';
    }
    if (s.includes('aprova')) {
      return 'bg-purple-100 dark:bg-purple-950/40 text-purple-800 dark:text-purple-300 border border-purple-300 dark:border-purple-800 font-semibold';
    }
    if (s.includes('altera') || s.includes('revis')) {
      return 'bg-amber-100 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-800 font-semibold';
    }
    if (s.includes('produ') || s.includes('andamento')) {
      return 'bg-yellow-100 dark:bg-yellow-950/40 text-yellow-800 dark:text-yellow-300 border border-yellow-300 dark:border-yellow-800 font-semibold';
    }
    return 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 font-semibold';
  };

  const getAdminStyleStatusDot = (status?: string) => {
    const s = (status || '').toLowerCase();
    if (s.includes('conclu') || s.includes('finaliz')) return 'bg-emerald-500 text-white';
    if (s.includes('aprovad')) return 'bg-blue-500 text-white';
    if (s.includes('pré-produ') || s.includes('pre-produ') || s.includes('pré produ') || s.includes('pre produ')) return 'bg-indigo-500 text-white';
    if (s.includes('aprova')) return 'bg-purple-500 text-white';
    if (s.includes('altera') || s.includes('revis')) return 'bg-amber-500 text-white';
    if (s.includes('produ') || s.includes('andamento')) return 'bg-yellow-500 text-white';
    return 'bg-slate-400 text-white';
  };

  const getClientKanbanColumnId = (status?: string) => {
    const s = (status || '').trim().toLowerCase();
    if (s.includes('pré-produ') || s.includes('pre-produ') || s.includes('pré produ') || s.includes('pre produ')) return 'pre_producao';
    if (s.includes('conclu') || s.includes('finaliz')) return 'concluida';
    if (s === 'aprovada' || s === 'aprovado' || s.includes('aprovad')) return 'aprovada';
    if (s.includes('aprova')) return 'em_aprovacao';
    if (s.includes('altera') || s.includes('revis')) return 'em_alteracao';
    if (s.includes('produ') || s.includes('andamento')) return 'em_producao';
    return 'nao_iniciada';
  };

  // Dynamic status badges
  const getStatusBadge = (status: string) => {
    const s = (status || '').toLowerCase();
    if (s.includes('pré-produ') || s.includes('pre-produ') || s.includes('pré produ') || s.includes('pre produ')) {
      return { label: 'Pré-produção (Aprovar)', bg: 'bg-indigo-50 text-indigo-700 border-indigo-200 font-bold', dot: 'bg-indigo-500' };
    }
    if (s.includes('aprovad') || s === 'aprovada') {
      return { label: 'Aprovada', bg: 'bg-teal-50 text-teal-700 border-teal-200', dot: 'bg-teal-500' };
    }
    if (s.includes('conclu') || s === 'concluída') {
      return { label: 'Concluída', bg: 'bg-emerald-50 text-emerald-700 border-emerald-200 font-bold', dot: 'bg-emerald-500' };
    }
    if (s.includes('altera')) {
      return { label: 'Em alteração', bg: 'bg-orange-50 text-orange-700 border-orange-200', dot: 'bg-orange-500' };
    }
    if (s.includes('aprova')) {
      return { label: 'Para aprovação', bg: 'bg-amber-50 text-amber-700 border-amber-200 font-bold', dot: 'bg-amber-500' };
    }
    if (s.includes('produ')) {
      return { label: 'Em produção', bg: 'bg-blue-50 text-blue-700 border-blue-200', dot: 'bg-blue-500' };
    }
    return { label: status || 'Pendente', bg: 'bg-gray-50 text-gray-700 border-gray-200', dot: 'bg-gray-400' };
  };


  // Dynamic counts for client dashboard
  const openTasksCount = useMemo(() => {
    return tasks.filter((t) => {
      const s = (t.status || '').toLowerCase();
      return !s.includes('conclu') && !s.includes('aprovad');
    }).length;
  }, [tasks]);

  const awaitingApprovalCount = useMemo(() => {
    return tasks.filter((t) => {
      const s = (t.status || '').toLowerCase();
      const isPreProd = s.includes('pré-produ') || s.includes('pre-produ') || s.includes('pré produ') || s.includes('pre produ');
      return isPreProd || (s.includes('aprova') && !s.includes('aprovad') && !s.includes('conclu') && !s.includes('altera'));
    }).length;
  }, [tasks]);

  const overdueTasksCount = useMemo(() => {
    const today = new Date().toISOString().split('T')[0];
    return tasks.filter((t) => {
      const s = (t.status || '').toLowerCase();
      const notDone = !s.includes('conclu') && !s.includes('aprovad');
      return notDone && t.delivery_date && t.delivery_date < today;
    }).length;
  }, [tasks]);

  // Próximas Entregas (Demandas abertas com entrega mais próxima)
  const upcomingDeliveries = useMemo(() => {
    return tasks
      .filter((t) => {
        const s = (t.status || '').toLowerCase();
        return !s.includes('conclu') && !s.includes('aprovad');
      })
      .sort((a, b) => {
        if (!a.delivery_date) return 1;
        if (!b.delivery_date) return -1;
        return a.delivery_date.localeCompare(b.delivery_date);
      })
      .slice(0, 6);
  }, [tasks]);

  // Map of tasks by date for calendar dots
  const tasksByDate = useMemo(() => {
    const map: Record<string, any[]> = {};
    for (const t of tasks) {
      if (t.delivery_date) {
        const dateKey = t.delivery_date.split('T')[0];
        if (!map[dateKey]) map[dateKey] = [];
        map[dateKey].push(t);
      }
    }
    return map;
  }, [tasks]);

  // Calendar days grid
  const calendarYear = calendarDate.getFullYear();
  const calendarMonth = calendarDate.getMonth();
  const firstDayOfWeek = new Date(calendarYear, calendarMonth, 1).getDay();
  const daysInMonth = new Date(calendarYear, calendarMonth + 1, 0).getDate();
  const daysInPrevMonth = new Date(calendarYear, calendarMonth, 0).getDate();

  const calendarDaysList: Array<{ day: number; dateStr: string; isCurrentMonth: boolean }> = [];

  for (let i = firstDayOfWeek - 1; i >= 0; i--) {
    const d = daysInPrevMonth - i;
    const prevMonthIdx = calendarMonth === 0 ? 11 : calendarMonth - 1;
    const prevYear = calendarMonth === 0 ? calendarYear - 1 : calendarYear;
    const dateStr = `${prevYear}-${String(prevMonthIdx + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    calendarDaysList.push({ day: d, dateStr, isCurrentMonth: false });
  }

  for (let i = 1; i <= daysInMonth; i++) {
    const dateStr = `${calendarYear}-${String(calendarMonth + 1).padStart(2, '0')}-${String(i).padStart(2, '0')}`;
    calendarDaysList.push({ day: i, dateStr, isCurrentMonth: true });
  }

  const remainingCalendarDays = 35 - calendarDaysList.length > 0 ? 35 - calendarDaysList.length : 42 - calendarDaysList.length;
  for (let i = 1; i <= remainingCalendarDays; i++) {
    const nextMonthIdx = calendarMonth === 11 ? 0 : calendarMonth + 1;
    const nextYear = calendarMonth === 11 ? calendarYear + 1 : calendarYear;
    const dateStr = `${nextYear}-${String(nextMonthIdx + 1).padStart(2, '0')}-${String(i).padStart(2, '0')}`;
    calendarDaysList.push({ day: i, dateStr, isCurrentMonth: false });
  }

  const todayStr = new Date().toISOString().split('T')[0];
  const selectedDayTasks = selectedCalendarDay ? tasksByDate[selectedCalendarDay] || [] : [];

  // Helper to extract clean image or preview URL
  const getTaskCoverUrl = (task: any) => {
    if (task.cover_image_url) {
      const url = task.cover_image_url;
      if (/\.(jpg|jpeg|png|webp|gif|svg)$/i.test(url) || url.startsWith('data:image')) {
        return url;
      }
      // If it's a YouTube link, generate standard high-res thumbnail
      const ytMatch = url.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))([\w-]{11})/);
      if (ytMatch) {
        return `https://img.youtube.com/vi/${ytMatch[1]}/hqdefault.jpg`;
      }
    }
    return null;
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-16">
      {mode === 'dashboard' ? (
        /* ======================================================== */
        /* DASHBOARD EXCLUSIVO DO CLIENTE (/dashboard)              */
        /* ======================================================== */
        <>
          {/* Welcome Banner */}
      <div className="bg-gradient-to-r from-blue-700 via-indigo-700 to-blue-800 rounded-3xl p-6 sm:p-8 text-white shadow-xl relative overflow-hidden">
        <div className="absolute right-0 top-0 bottom-0 w-96 bg-white/5 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 text-blue-100 text-xs font-semibold mb-3 backdrop-blur-xs">
              <Sparkles size={14} className="text-yellow-300" />
              <span>Portal do Cliente • {user.client_name || user.workspace_name || 'Agência'}</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Olá, {user.name}!
            </h1>
            <p className="text-blue-100 text-xs sm:text-sm mt-1 max-w-2xl leading-relaxed">
              Acompanhe suas demandas criativas em tempo real, aprove conteúdos para publicação e solicite alterações diretamente com a equipe.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {linkedClients.length > 1 && (
              <button
                type="button"
                onClick={() => setShowSwitchModal(true)}
                className="px-3.5 py-2.5 bg-white/20 hover:bg-white/30 text-white rounded-2xl text-xs font-bold border border-white/25 backdrop-blur-sm transition-all active:scale-95 flex items-center gap-2 shadow-sm"
                title="Trocar de empresa ou conta vinculada"
              >
                <ArrowLeftRight size={15} />
                <span>Trocar Empresa ({linkedClients.length})</span>
              </button>
            )}

            <Link
              href="/tasks?status=para_aprovacao"
              className="px-4 py-2.5 bg-white text-blue-800 hover:bg-blue-50 rounded-2xl text-xs font-bold shadow-lg transition-all active:scale-95 flex items-center gap-2"
            >
              <FileCheck2 size={16} className="text-amber-600" />
              <span>Aprovações Pendentes ({counts?.awaiting_approval || awaitingApprovalCount})</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Metric Cards (Total Abertas, Em Aprovação, Atrasadas) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {/* Total de Tarefas Abertas */}
        <Link
          href="/tasks?status=pendentes"
          className="p-5 rounded-2xl border border-gray-200 transition-all cursor-pointer shadow-xs hover:shadow-md bg-white group hover:border-blue-300 block"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-gray-500 uppercase tracking-wider group-hover:text-blue-600 transition-colors">
              Tarefas Abertas
            </span>
            <div className="p-2.5 bg-blue-50 text-blue-600 rounded-xl">
              <Clock size={20} />
            </div>
          </div>
          <p className="text-3xl font-extrabold text-blue-600 mt-3">{openTasksCount}</p>
          <p className="text-[11px] text-gray-400 mt-1">Total de demandas em andamento &bull; Ver na lista &rarr;</p>
        </Link>

        {/* Total em Aprovação */}
        <Link
          href="/tasks?status=para_aprovacao"
          className="p-5 rounded-2xl border border-gray-200 transition-all cursor-pointer shadow-xs hover:shadow-md bg-white group hover:border-amber-300 block"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-gray-500 uppercase tracking-wider group-hover:text-amber-600 transition-colors">
              Em Aprovação
            </span>
            <div className="p-2.5 bg-amber-50 text-amber-600 rounded-xl">
              <FileCheck2 size={20} />
            </div>
          </div>
          <p className="text-3xl font-extrabold text-amber-600 mt-3">{awaitingApprovalCount}</p>
          <p className="text-[11px] text-gray-400 mt-1">Materiais prontos para sua revisão &bull; Ver na lista &rarr;</p>
        </Link>

        {/* Total Atrasadas */}
        <Link
          href="/tasks?status=pendentes"
          className="p-5 rounded-2xl border transition-all cursor-pointer shadow-xs hover:shadow-md bg-white group border-gray-200 hover:border-red-300 block"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-gray-500 uppercase tracking-wider group-hover:text-red-600 transition-colors">
              Atrasadas
            </span>
            <div className="p-2.5 bg-red-50 text-red-600 rounded-xl">
              <AlertTriangle size={20} />
            </div>
          </div>
          <p className="text-3xl font-extrabold text-red-600 mt-3">{overdueTasksCount}</p>
          <p className="text-[11px] text-gray-400 mt-1">Entregas que requerem atenção &bull; Ver na lista &rarr;</p>
        </Link>
      </div>

      {/* ======================================================== */}
      {/* SEÇÃO PRINCIPAL: PRÓXIMAS ENTREGAS E CALENDÁRIO AO LADO     */}
      {/* ======================================================== */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Coluna Esquerda: Próximas Entregas */}
        <div className="lg:col-span-7 bg-white rounded-3xl p-5 sm:p-6 border border-gray-200 shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-gray-100">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
                <Clock size={16} />
              </div>
              <div>
                <h3 className="text-sm font-bold text-gray-900">Próximas Entregas</h3>
                <p className="text-[11px] text-gray-400">Demandas agendadas com entrega mais próxima</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-blue-50 text-blue-700">
                {upcomingDeliveries.length} entregas
              </span>
              <Link
                href="/tasks"
                className="px-2.5 py-1 text-xs font-bold text-blue-600 hover:text-blue-800 hover:bg-blue-50 rounded-lg transition-colors flex items-center gap-1"
                title="Ir para a página de Tarefas"
              >
                <span>Ver Todas</span>
                <ArrowRight size={13} />
              </Link>
            </div>
          </div>

          {upcomingDeliveries.length === 0 ? (
            <div className="py-12 text-center text-gray-400">
              <CheckCircle2 size={36} className="mx-auto mb-2 text-emerald-500 opacity-80" />
              <p className="text-xs font-semibold text-gray-600">Todas as entregas estão em dia!</p>
              <p className="text-[11px] text-gray-400 mt-0.5">Nenhuma entrega pendente para os próximos dias.</p>
            </div>
          ) : (
            <div className="divide-y divide-gray-100">
              {upcomingDeliveries.map((task) => {
                const isOverdue = task.delivery_date && task.delivery_date.split('T')[0] < todayStr;
                const isToday = task.delivery_date && task.delivery_date.split('T')[0] === todayStr;
                const badge = getStatusBadge(task.status);

                return (
                  <div
                    key={task.id}
                    onClick={() => openTask(task.id)}
                    className="py-3 sm:py-3.5 flex items-center justify-between gap-3 group cursor-pointer hover:bg-gray-50/80 -mx-2 px-2 rounded-2xl transition-all"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {/* Thumbnail ou Ícone */}
                      <div className="relative w-12 h-12 rounded-xl overflow-hidden bg-gray-100 border border-gray-200 shrink-0 flex items-center justify-center">
                        <ClientTaskCoverMedia
                          task={task}
                          imgClassName="w-full h-full object-cover group-hover:scale-105 transition-transform"
                          fallback={<ImageIcon size={18} className="text-gray-400" />}
                        />
                      </div>

                      {/* Info */}
                      <div className="min-w-0">
                        <h4 className="text-xs sm:text-sm font-bold text-gray-900 group-hover:text-blue-600 transition-colors line-clamp-2 leading-tight">
                          {task.name}
                        </h4>
                        <div className="flex flex-wrap items-center gap-2 mt-1 text-[11px] text-gray-500">
                          {task.category_name && (
                            <span className="px-1.5 py-0.2 rounded bg-gray-100 text-gray-700 font-medium">
                              {task.category_name}
                            </span>
                          )}
                          <span
                            className={cn(
                              'font-semibold flex items-center gap-1',
                              isOverdue ? 'text-red-600 font-bold' : isToday ? 'text-amber-600 font-bold' : 'text-gray-600'
                            )}
                          >
                            <Calendar size={12} />
                            {isOverdue ? 'Atrasada (' + formatDate(task.delivery_date) + ')' : isToday ? 'Entrega Hoje!' : formatDate(task.delivery_date)}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5 shrink-0">
                      <span className={cn('px-2.5 py-1 rounded-full text-[11px] font-bold border hidden sm:inline-block', badge.bg)}>
                        {badge.label}
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          openTask(task.id);
                        }}
                        className="px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold transition-all shadow-xs shrink-0"
                      >
                        Ver Detalhes
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Coluna Direita: Calendário de Entregas */}
        <div className="lg:col-span-5 bg-white rounded-3xl p-5 sm:p-6 border border-gray-200 shadow-sm space-y-4">
          {/* Header do Calendário */}
          <div className="flex items-center justify-between pb-3 border-b border-gray-100">
            <div className="flex items-center gap-2">
              <Calendar size={16} className="text-blue-600" />
              <h3 className="text-sm font-bold text-gray-900 capitalize">
                {calendarDate.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })}
              </h3>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setCalendarDate(new Date(calendarYear, calendarMonth - 1, 1))}
                className="p-1.5 hover:bg-gray-100 rounded-lg text-gray-600 transition-colors"
                title="Mês anterior"
              >
                <ChevronRight size={16} className="rotate-180" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setCalendarDate(new Date());
                  setSelectedCalendarDay(todayStr);
                }}
                className="px-2 py-1 text-[11px] font-bold text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
              >
                Hoje
              </button>
              <button
                type="button"
                onClick={() => setCalendarDate(new Date(calendarYear, calendarMonth + 1, 1))}
                className="p-1.5 hover:bg-gray-100 rounded-lg text-gray-600 transition-colors"
                title="Próximo mês"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>

          {/* Grid de Dias */}
          <div>
            <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-bold text-gray-400 mb-1">
              <span>D</span>
              <span>S</span>
              <span>T</span>
              <span>Q</span>
              <span>Q</span>
              <span>S</span>
              <span>S</span>
            </div>

            <div className="grid grid-cols-7 gap-1">
              {calendarDaysList.map((cell, idx) => {
                const dayTasks = tasksByDate[cell.dateStr] || [];
                const hasTasks = dayTasks.length > 0;
                const isSelected = selectedCalendarDay === cell.dateStr;
                const isToday = cell.dateStr === todayStr;

                // Color of indicator dot
                const hasApproval = dayTasks.some((t) => {
                  const s = (t.status || '').toLowerCase();
                  return s.includes('aprova') && !s.includes('aprovad') && !s.includes('conclu') && !s.includes('altera');
                });
                const hasOverdue = dayTasks.some((t) => {
                  const s = (t.status || '').toLowerCase();
                  return !s.includes('conclu') && !s.includes('aprovad') && cell.dateStr < todayStr;
                });

                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setSelectedCalendarDay(isSelected ? null : cell.dateStr)}
                    className={cn(
                      'h-10 rounded-xl flex flex-col items-center justify-center relative transition-all text-xs font-semibold',
                      !cell.isCurrentMonth ? 'text-gray-300' : 'text-gray-800',
                      isToday ? 'border-2 border-blue-500 font-bold' : '',
                      isSelected ? 'bg-blue-600 !text-white shadow-xs font-bold' : 'hover:bg-gray-50'
                    )}
                  >
                    <span>{cell.day}</span>
                    {hasTasks && (
                      <span
                        className={cn(
                          'w-1.5 h-1.5 rounded-full mt-0.5',
                          isSelected
                            ? 'bg-white'
                            : hasOverdue
                            ? 'bg-red-500'
                            : hasApproval
                            ? 'bg-amber-500'
                            : 'bg-blue-500'
                        )}
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Detalhes do Dia Selecionado */}
          {selectedCalendarDay && (
            <div className="pt-3 border-t border-gray-100 animate-in fade-in duration-200">
              <span className="text-[11px] font-bold text-gray-500 block mb-2">
                Entregas em {formatDate(selectedCalendarDay)}:
              </span>
              {selectedDayTasks.length === 0 ? (
                <p className="text-xs text-gray-400 italic">Nenhuma entrega programada para este dia.</p>
              ) : (
                <div className="space-y-1.5">
                  {selectedDayTasks.map((t) => (
                    <div
                      key={t.id}
                      onClick={() => openTask(t.id)}
                      className="p-2.5 rounded-xl bg-gray-50 hover:bg-blue-50 border border-gray-200 text-xs flex items-center justify-between gap-2 cursor-pointer transition-colors"
                    >
                      <span className="font-semibold text-gray-900 truncate">{t.name}</span>
                      <span className="text-[10px] font-bold text-blue-600 shrink-0">Ver &rarr;</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

        </>
      ) : (
        /* ======================================================== */
        /* MÓDULO EXCLUSIVO DE TAREFAS DO CLIENTE (/tasks)          */
        /* ======================================================== */
        <>
          {/* Header Superior de Tarefas */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-xl sm:text-2xl font-bold text-gray-900 flex items-center gap-2.5">
                <CheckSquare className="w-6 h-6 text-blue-600" />
                Minhas Tarefas & Demandas
              </h1>
              <p className="text-xs sm:text-sm text-gray-500 mt-1">
                Acompanhe suas entregas, aprove materiais criativos ou solicite alterações em formato de lista ou kanban.
              </p>
            </div>

            <div className="flex items-center gap-2.5">
              {linkedClients.length > 1 && (
                <button
                  type="button"
                  onClick={() => setShowSwitchModal(true)}
                  className="px-3.5 py-2 bg-white hover:bg-gray-50 text-gray-700 rounded-xl text-xs font-bold border border-gray-200 shadow-xs flex items-center gap-2 transition-all active:scale-95"
                  title="Trocar de empresa ou conta vinculada"
                >
                  <ArrowLeftRight size={14} className="text-blue-600" />
                  <span>Trocar Empresa ({linkedClients.length})</span>
                </button>
              )}
            </div>
          </div>

          {/* Superior Controls & Filters Bar */}
      <div className="bg-white p-4 sm:p-5 rounded-2xl border border-gray-200 shadow-sm space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* Search Input */}
          <div className="relative flex-1 max-w-md">
            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Pesquisar por título, briefing ou categoria..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 text-xs bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
            />
          </div>

          {/* Toggle View: Lista vs Kanban */}
          <div className="flex items-center gap-2 self-end lg:self-auto">
            <span className="text-xs text-gray-400 font-medium hidden sm:inline">Visualização:</span>
            <div className="bg-gray-100 p-1 rounded-xl flex items-center gap-1 border border-gray-200/60">
              <button
                type="button"
                onClick={() => setViewMode('list')}
                className={cn(
                  'px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all',
                  viewMode === 'list'
                    ? 'bg-white text-blue-600 shadow-xs'
                    : 'text-gray-500 hover:text-gray-800'
                )}
                title="Visualização em Lista"
              >
                <LayoutList size={15} />
                <span>Lista</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('kanban')}
                className={cn(
                  'px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all',
                  viewMode === 'kanban'
                    ? 'bg-white text-blue-600 shadow-xs'
                    : 'text-gray-500 hover:text-gray-800'
                )}
                title="Visualização em Kanban"
              >
                <Kanban size={15} />
                <span>Kanban</span>
              </button>

              <button
                type="button"
                onClick={() => setViewMode('grid')}
                className={cn(
                  'px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all',
                  viewMode === 'grid'
                    ? 'bg-white text-blue-600 shadow-xs'
                    : 'text-gray-500 hover:text-gray-800'
                )}
                title="Visualização em Grade"
              >
                <LayoutGrid size={15} />
                <span>Grade</span>
              </button>

              <button
                type="button"
                onClick={() => setViewMode('feed')}
                className={cn(
                  'px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all',
                  viewMode === 'feed'
                    ? 'bg-white text-pink-600 shadow-xs'
                    : 'text-gray-500 hover:text-gray-800'
                )}
                title="Visualização em Feed Instagram (Formato 4x5)"
              >
                <InstagramIcon size={15} className={viewMode === 'feed' ? 'text-pink-600' : ''} />
                <span>Feed Instagram</span>
              </button>
            </div>
          </div>
        </div>

        {/* Dropdown Filters: Período (Semana / Mês), Status, Mês, Ano */}
        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-gray-100 text-xs">
          {/* Filtro Período: Semana ou Mês */}
          <div className="flex items-center gap-1.5">
            <Calendar size={13} className="text-gray-400" />
            <span className="text-gray-500 font-semibold">Período:</span>
            <select
              value={periodFilter}
              onChange={(e) => {
                const val = e.target.value as 'todos' | 'semana' | 'mes';
                setPeriodFilter(val);
                if (val === 'mes') {
                  const now = new Date();
                  if (monthFilter === 'todos') setMonthFilter(String(now.getMonth() + 1).padStart(2, '0'));
                  if (yearFilter === 'todos') setYearFilter(String(now.getFullYear()));
                }
              }}
              className="px-2.5 py-1.5 bg-gray-50 border border-gray-200 rounded-xl font-semibold text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="todos">Todos os períodos</option>
              <option value="semana">Por Semana</option>
              <option value="mes">Por Mês</option>
            </select>
          </div>

          {periodFilter === 'semana' && (
            <div className="flex items-center gap-1 bg-slate-900 dark:bg-slate-800 border border-slate-700 rounded-xl px-1.5 py-1 text-white shadow-xs">
              <button
                type="button"
                onClick={() => setSelectedWeekAnchor((prev) => shiftWeekAnchor(prev, -1))}
                className="p-1 rounded-lg hover:bg-slate-700 text-slate-200 hover:text-white transition-colors"
                title="Semana anterior"
              >
                <ChevronLeft size={14} />
              </button>
              <span className="px-1.5 font-bold text-white whitespace-nowrap">
                {getWeekRange(selectedWeekAnchor).label}
              </span>
              <input
                type="date"
                value={selectedWeekAnchor}
                onChange={(e) => e.target.value && setSelectedWeekAnchor(e.target.value)}
                title="Escolher uma data para visualizar a semana"
                className="w-[24px] bg-transparent text-white cursor-pointer focus:outline-none text-xs [color-scheme:dark]"
              />
              <button
                type="button"
                onClick={() => setSelectedWeekAnchor((prev) => shiftWeekAnchor(prev, 1))}
                className="p-1 rounded-lg hover:bg-slate-700 text-slate-200 hover:text-white transition-colors"
                title="Próxima semana"
              >
                <ChevronRight size={14} />
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={() => setSortOrder((prev) => (prev === 'newest' ? 'oldest' : 'newest'))}
            title={
              sortOrder === 'newest'
                ? 'Ordenado do mais novo para o mais antigo (clique para inverter)'
                : 'Ordenado do mais antigo para o mais novo (clique para inverter)'
            }
            className="px-2.5 py-1.5 bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 dark:hover:bg-slate-700 text-white border border-slate-700 rounded-xl font-semibold flex items-center gap-1.5 transition-colors shadow-xs"
          >
            {sortOrder === 'newest' ? (
              <>
                <ArrowDown size={13} className="text-blue-400 shrink-0" />
                <span>Mais novo → Mais antigo</span>
              </>
            ) : (
              <>
                <ArrowUp size={13} className="text-blue-400 shrink-0" />
                <span>Mais antigo → Mais novo</span>
              </>
            )}
          </button>

          <div className="flex items-center gap-1.5">
            <Filter size={13} className="text-gray-400" />
            <span className="text-gray-500 font-semibold">Status:</span>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-2.5 py-1.5 bg-gray-50 border border-gray-200 rounded-xl font-semibold text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="todos">Todos os status</option>
              <option value="abertas">Tarefas Abertas (Em andamento)</option>
              <option value="pre_producao">Pré-produção (Para Aprovar)</option>
              <option value="para_aprovacao">Aguardando Aprovação</option>
              <option value="em_producao">Em Produção</option>
              <option value="em_alteracao">Em Alteração</option>
              <option value="pendentes">Não Iniciadas / Pendentes</option>
              <option value="concluidas">Concluídas / Aprovadas</option>
            </select>
          </div>

          {periodFilter !== 'semana' && (
            <>
              <div className="flex items-center gap-1.5">
                <span className="text-gray-500 font-semibold">Mês:</span>
                <select
                  value={monthFilter}
                  onChange={(e) => setMonthFilter(e.target.value)}
                  className="px-2.5 py-1.5 bg-gray-50 border border-gray-200 rounded-xl font-semibold text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="todos">Todos os meses</option>
                  <option value="01">Janeiro</option>
                  <option value="02">Fevereiro</option>
                  <option value="03">Março</option>
                  <option value="04">Abril</option>
                  <option value="05">Maio</option>
                  <option value="06">Junho</option>
                  <option value="07">Julho</option>
                  <option value="08">Agosto</option>
                  <option value="09">Setembro</option>
                  <option value="10">Outubro</option>
                  <option value="11">Novembro</option>
                  <option value="12">Dezembro</option>
                </select>
              </div>

              <div className="flex items-center gap-1.5">
                <span className="text-gray-500 font-semibold">Ano:</span>
                <select
                  value={yearFilter}
                  onChange={(e) => setYearFilter(e.target.value)}
                  className="px-2.5 py-1.5 bg-gray-50 border border-gray-200 rounded-xl font-semibold text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="todos">Todos os anos</option>
                  {availableYears.map((yr) => (
                    <option key={yr} value={yr}>{yr}</option>
                  ))}
                </select>
              </div>
            </>
          )}

          {(statusFilter !== 'todos' || periodFilter !== 'todos' || monthFilter !== 'todos' || yearFilter !== 'todos' || searchQuery) && (
            <button
              onClick={() => {
                setStatusFilter('todos');
                setPeriodFilter('todos');
                setSelectedWeekAnchor(getTodayLocalISO());
                setMonthFilter('todos');
                setYearFilter('todos');
                setSearchQuery('');
              }}
              className="px-2.5 py-1.5 text-blue-600 hover:text-blue-800 hover:bg-blue-50 rounded-xl font-semibold transition-colors"
            >
              Limpar filtros
            </button>
          )}

          <span className="ml-auto text-xs text-gray-400 font-medium">
            {filteredTasks.length} {filteredTasks.length === 1 ? 'tarefa encontrada' : 'tarefas encontradas'}
          </span>
        </div>
      </div>

      {/* Main Content: Lista or Cards View */}
      {filteredTasks.length === 0 ? (
        <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 p-12 text-center shadow-sm">
          <div className="w-16 h-16 rounded-2xl bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 flex items-center justify-center mx-auto mb-4">
            <FileCheck2 size={32} />
          </div>
          <h3 className="text-base font-bold text-gray-900 dark:text-gray-100">Nenhuma tarefa encontrada</h3>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 max-w-sm mx-auto">
            Não foram encontradas demandas com os filtros selecionados. Tente ajustar o status, mês ou ano.
          </p>
        </div>
      ) : viewMode === 'list' ? (
        /* ======================================================== */
        /* VISUALIZAÇÃO EM LISTA (Mesmo padrão visual do Admin)     */
        /* ======================================================== */
        <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 shadow-sm overflow-hidden">
          {/* VISUALIZAÇÃO MOBILE */}
          <div className="block md:hidden divide-y divide-gray-100 dark:divide-gray-800">
            {filteredTasks.map((task) => {
              const s = (task.status || '').toLowerCase();
              const isPreProd = s.includes('pré-produ') || s.includes('pre-produ') || s.includes('pré produ') || s.includes('pre produ');
              const isDone = s.includes('conclu') || s.includes('finaliz') || s.includes('aprovad');
              const isAwaitingApproval = isPreProd || (s.includes('aprova') && !isDone && !s.includes('altera'));
              const isOverdue = !isDone && Boolean(task.delivery_date && task.delivery_date.split('T')[0] < todayStr);
              const catColor = task.category_color || '#3b82f6';
              const catName = task.category_name;

              return (
                <div
                  key={task.id}
                  onClick={() => openTask(task.id)}
                  style={catName ? { borderLeft: `4px solid ${catColor}` } : undefined}
                  className="p-3 flex flex-col justify-between min-h-[84px] gap-1.5 transition-colors cursor-pointer bg-white dark:bg-gray-800 hover:bg-gray-50/80 dark:hover:bg-gray-750"
                >
                  <div className="flex items-center justify-between gap-2 text-[11px] text-gray-500 dark:text-gray-400 min-w-0 leading-none">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="font-semibold text-gray-700 dark:text-gray-300 shrink-0">
                        {formatDate(task.delivery_date)}
                      </span>
                      <span className="shrink-0">•</span>
                      <span className="font-medium text-gray-600 dark:text-gray-300 truncate">
                        {task.client_name || user?.client_name || 'Empresa'}
                      </span>
                    </div>
                    {isAwaitingApproval && (
                      <span className={cn(
                        'px-2 py-0.5 rounded-lg text-[10px] font-bold text-white shrink-0',
                        isPreProd ? 'bg-indigo-600' : 'bg-amber-600'
                      )}>
                        {isPreProd ? 'Aprovar Pré-prod' : 'Aprovar'}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2.5 min-w-0">
                    {(() => {
                      const prevInfo = resolveTaskMediaPreviewInfo(task);
                      if (!prevInfo.imageCandidates.length && !prevInfo.directVideoUrl) return null;
                      return (
                        <div className="relative w-9 h-9 rounded-lg overflow-hidden bg-gray-100 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 shrink-0 flex items-center justify-center">
                          <ClientTaskCoverMedia
                            task={task}
                            imgClassName="w-full h-full object-cover"
                            fallback={<ImageIcon size={14} className="text-gray-400" />}
                          />
                        </div>
                      );
                    })()}
                    <div className="font-bold text-xs text-gray-900 dark:text-gray-100 truncate leading-tight flex items-center justify-between gap-1.5 min-w-0">
                      <span className="truncate">{task.name}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 min-w-0 overflow-hidden flex-wrap">
                    <span className={cn(
                      'w-3.5 h-3.5 rounded-full flex items-center justify-center shrink-0 shadow-xs',
                      getAdminStyleStatusDot(task.status)
                    )}>
                      {(task.status === 'Concluída' || s.includes('conclu')) && (
                        <Check size={8} strokeWidth={3} className="text-white shrink-0" />
                      )}
                    </span>

                    {isOverdue && (
                      <span className="px-1.5 py-0.5 rounded-full text-[9px] font-bold shrink-0 leading-none bg-red-100 dark:bg-red-950/40 text-red-800 dark:text-red-300 border border-red-300 dark:border-red-800">
                        Atrasado
                      </span>
                    )}

                    <span className={cn('px-2 py-0.5 rounded-full text-[9px] uppercase font-bold shrink-0 leading-none', getAdminStyleStatusBadge(task.status))}>
                      {task.status || 'Pendente'}
                    </span>

                    {catName && (
                      <span
                        className="px-2 py-0.5 rounded-full text-[9px] font-semibold truncate max-w-[120px] border shrink-0 leading-none"
                        style={{
                          backgroundColor: catColor,
                          borderColor: catColor,
                          color: getCategoryTextColor(catColor),
                        }}
                      >
                        {catName}
                      </span>
                    )}

                    {task.media_links_count ? (
                      <span className="inline-flex items-center gap-1 text-[9px] text-blue-600 dark:text-blue-400 font-semibold shrink-0">
                        <Film size={10} /> {task.media_links_count}
                      </span>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>

          {/* VISUALIZAÇÃO DESKTOP (TABELA NO PADRÃO DO ADMIN) */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left text-xs whitespace-nowrap">
              <thead className="bg-gray-50/90 dark:bg-gray-800/80 text-gray-500 dark:text-gray-400 border-b border-gray-100 dark:border-gray-800 text-[11px] font-semibold uppercase tracking-wider h-8">
                <tr>
                  <th className="py-2 px-3 align-middle min-w-[240px]">Tarefa</th>
                  <th className="py-2 px-3 align-middle">Empresa</th>
                  <th className="py-2 px-3 align-middle">Status</th>
                  <th className="py-2 px-3 align-middle">Categorias</th>
                  <th className="py-2 px-3 align-middle">Entrega</th>
                  <th className="py-2 px-3 align-middle text-right">Ação</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {filteredTasks.map((task) => {
                  const s = (task.status || '').toLowerCase();
                  const isPreProd = s.includes('pré-produ') || s.includes('pre-produ') || s.includes('pré produ') || s.includes('pre produ');
                  const isDone = s.includes('conclu') || s.includes('finaliz') || s.includes('aprovad');
                  const isAwaitingApproval = isPreProd || (s.includes('aprova') && !isDone && !s.includes('altera'));
                  const isOverdue = !isDone && Boolean(task.delivery_date && task.delivery_date.split('T')[0] < todayStr);
                  const catColor = task.category_color || '#3b82f6';
                  const catName = task.category_name;

                  return (
                    <tr
                      key={task.id}
                      onClick={() => openTask(task.id)}
                      style={catName ? { borderLeft: `4px solid ${catColor}` } : undefined}
                      className="transition-colors cursor-pointer h-10 max-h-10 border-b border-gray-100 dark:border-gray-800 bg-white dark:bg-gray-800 hover:bg-gray-50/80 dark:hover:bg-gray-750"
                    >
                      {/* 1. Tarefa */}
                      <td className="py-1.5 px-3 align-middle h-11 overflow-hidden text-ellipsis whitespace-nowrap">
                        <div className="flex items-center gap-2.5 min-w-0 h-full">
                          <span className={cn(
                            'w-4 h-4 rounded-full flex items-center justify-center shrink-0 shadow-2xs',
                            getAdminStyleStatusDot(task.status)
                          )}>
                            {(task.status === 'Concluída' || s.includes('conclu')) && (
                              <Check size={10} strokeWidth={3} className="text-white shrink-0" />
                            )}
                          </span>

                          {(() => {
                            const prevInfo = resolveTaskMediaPreviewInfo(task);
                            if (!prevInfo.imageCandidates.length && !prevInfo.directVideoUrl) return null;
                            return (
                              <div className="relative w-7 h-7 rounded-md overflow-hidden bg-gray-100 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 shrink-0 flex items-center justify-center">
                                <ClientTaskCoverMedia
                                  task={task}
                                  imgClassName="w-full h-full object-cover"
                                  fallback={<ImageIcon size={12} className="text-gray-400" />}
                                />
                              </div>
                            );
                          })()}

                          <span className="truncate font-medium text-gray-900 dark:text-gray-100 text-xs" title={task.name}>
                            {task.name}
                          </span>

                          {task.media_links_count ? (
                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 border border-blue-200 dark:border-blue-800 shrink-0">
                              <Film size={11} /> {task.media_links_count}
                            </span>
                          ) : null}

                          {task.comments_count ? (
                            <span className="inline-flex items-center gap-1 text-[10px] text-gray-400 shrink-0">
                              <MessageSquare size={11} /> {task.comments_count}
                            </span>
                          ) : null}
                        </div>
                      </td>

                      {/* 2. Empresa */}
                      <td className="hidden md:table-cell py-1 px-3 align-middle h-10 max-h-10 text-gray-600 dark:text-gray-300 text-xs overflow-hidden text-ellipsis whitespace-nowrap">
                        <span className="truncate block">{task.client_name || user?.client_name || '-'}</span>
                      </td>

                      {/* 3. Status */}
                      <td className="hidden md:table-cell py-1 px-3 align-middle h-10 max-h-10 whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          {isOverdue && (
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold shrink-0 tracking-tight bg-red-100 dark:bg-red-950/40 text-red-800 dark:text-red-300 border border-red-300 dark:border-red-800">
                              Atrasado
                            </span>
                          )}
                          <span className={cn('inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold', getAdminStyleStatusBadge(task.status))}>
                            {task.status || 'Pendente'}
                          </span>
                        </div>
                      </td>

                      {/* 4. Categorias */}
                      <td className="hidden md:table-cell py-1 px-3 align-middle h-10 max-h-10 whitespace-nowrap overflow-hidden text-ellipsis" title={catName || ''}>
                        {catName ? (
                          <span
                            className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold shadow-2xs border truncate max-w-full"
                            style={{
                              backgroundColor: catColor,
                              borderColor: catColor,
                              color: getCategoryTextColor(catColor),
                            }}
                          >
                            <span className="truncate">{catName}</span>
                          </span>
                        ) : (
                          <span className="text-gray-300 dark:text-gray-600 text-xs">-</span>
                        )}
                      </td>

                      {/* 5. Entrega */}
                      <td className="hidden md:table-cell py-1 px-3 align-middle h-10 max-h-10 text-gray-600 dark:text-gray-300 text-xs font-medium whitespace-nowrap">
                        {formatDate(task.delivery_date)}
                      </td>

                      {/* 6. Ação */}
                      <td className="hidden md:table-cell py-1 px-3 align-middle h-10 max-h-10 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            openTask(task.id);
                          }}
                          className={cn(
                            'px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all inline-flex items-center gap-1 shadow-2xs cursor-pointer',
                            isPreProd
                              ? 'bg-indigo-600 hover:bg-indigo-500 text-white'
                              : isAwaitingApproval
                              ? 'bg-amber-600 hover:bg-amber-500 text-white'
                              : 'bg-gray-100 dark:bg-gray-700 hover:bg-blue-600 hover:text-white dark:hover:bg-blue-600 text-gray-700 dark:text-gray-200'
                          )}
                        >
                          <span>{isPreProd ? 'Aprovar Pré-produção' : isAwaitingApproval ? 'Revisar & Aprovar' : 'Abrir'}</span>
                          <ArrowRight size={12} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : viewMode === 'kanban' ? (
        /* ======================================================== */
        /* VISUALIZAÇÃO KANBAN (Mesmo padrão visual do Admin)       */
        /* ======================================================== */
        <div className="flex flex-row gap-4 overflow-x-auto pb-6 items-start w-full">
          {[
            { id: 'pre_producao', title: 'Pré-produção', dot: 'bg-indigo-500' },
            { id: 'nao_iniciada', title: 'Não iniciada', dot: 'bg-slate-400' },
            { id: 'em_producao', title: 'Em produção', dot: 'bg-yellow-500' },
            { id: 'em_aprovacao', title: 'Em aprovação', dot: 'bg-purple-500' },
            { id: 'em_alteracao', title: 'Em alteração', dot: 'bg-amber-500' },
            { id: 'aprovada', title: 'Aprovada', dot: 'bg-blue-500' },
            { id: 'concluida', title: 'Concluída', dot: 'bg-emerald-500' },
          ].map((column) => {
            const colTasks = filteredTasks.filter((t) => getClientKanbanColumnId(t.status) === column.id);

            return (
              <div
                key={column.id}
                className="w-[290px] xl:w-[320px] 2xl:flex-1 min-w-[280px] flex-shrink-0 bg-white dark:bg-gray-800 rounded-2xl p-3.5 border border-gray-200 dark:border-gray-700 flex flex-col shadow-sm transition-all duration-150"
              >
                {/* Column Header (Padrão Admin) */}
                <div className="flex items-center justify-between mb-3 px-1">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className={cn('w-2.5 h-2.5 rounded-full shrink-0', column.dot)} />
                    <h3 className="font-bold text-xs text-gray-700 dark:text-gray-200 uppercase tracking-wider truncate">
                      {column.title}
                    </h3>
                  </div>
                  <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200 shrink-0">
                    {colTasks.length}
                  </span>
                </div>

                {/* Column Task Cards (Padrão Admin) */}
                <div className="space-y-3 flex-1 overflow-y-auto max-h-[70vh] pr-0.5">
                  {colTasks.length === 0 ? (
                    <div className="text-center py-8 text-xs text-gray-400 border border-dashed border-gray-200 dark:border-gray-700 rounded-xl">
                      Nenhuma tarefa
                    </div>
                  ) : (
                    colTasks.map((task) => {
                      const isAwaitingApproval = column.id === 'em_aprovacao' || column.id === 'pre_producao';
                      const isPreProdCol = column.id === 'pre_producao';
                      const isDone = column.id === 'concluida' || column.id === 'aprovada';
                      const isOverdue = !isDone && Boolean(task.delivery_date && task.delivery_date.split('T')[0] < todayStr);
                      const catColor = task.category_color || '#3b82f6';
                      const catName = task.category_name || 'Geral';

                      return (
                        <div
                          key={task.id}
                          onClick={() => openTask(task.id)}
                          style={{ borderLeft: `4px solid ${catColor}` }}
                          className="p-3.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 shadow-xs hover:shadow-md transition-all cursor-pointer select-none group"
                        >
                          {(() => {
                            const prevInfo = resolveTaskMediaPreviewInfo(task);
                            if (!prevInfo.imageCandidates.length && !prevInfo.directVideoUrl && !prevInfo.driveFallbackId) return null;
                            return (
                              <div className="relative w-full aspect-[16/10] rounded-lg overflow-hidden mb-2.5 bg-gray-900 border border-gray-200 dark:border-gray-700 flex items-center justify-center">
                                <ClientTaskCoverMedia
                                  task={task}
                                  imgClassName="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                  allowIframeDriveFallback={true}
                                  showVideoIndicator={true}
                                  fallback={
                                    <div className="w-full h-full flex items-center justify-center bg-gray-100 dark:bg-gray-800 text-gray-400">
                                      <ImageIcon size={22} />
                                    </div>
                                  }
                                />
                              </div>
                            );
                          })()}

                          <div className="flex items-center justify-between gap-1 mb-1.5 flex-wrap">
                            <span
                              className="text-[10px] font-semibold px-2 py-0.5 rounded-md text-white"
                              style={{ backgroundColor: catColor }}
                            >
                              {catName}
                            </span>
                            <span className="text-[10px] text-gray-500 dark:text-gray-400 font-medium">
                              {formatDate(task.delivery_date)}
                            </span>
                          </div>

                          {isOverdue && (
                            <div className="mb-1.5">
                              <span className="text-[10px] bg-red-50 dark:bg-red-950/40 text-red-800 dark:text-red-300 border border-red-300 dark:border-red-800 font-bold px-1.5 py-0.5 rounded inline-block">
                                Atrasada
                              </span>
                            </div>
                          )}

                          <h4 className="font-semibold text-xs text-gray-900 dark:text-gray-100 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors line-clamp-2">
                            {task.name}
                          </h4>

                          <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-1 truncate">
                            {task.client_name || user?.client_name || ''}
                          </p>

                          <div className="mt-3 pt-2.5 border-t border-gray-100 dark:border-gray-700 flex items-center justify-between text-[11px] text-gray-500 dark:text-gray-400">
                            <div className="flex items-center gap-2">
                              {task.media_links_count ? (
                                <span className="flex items-center gap-1 text-blue-600 dark:text-blue-400 font-medium">
                                  <Film size={12} /> {task.media_links_count}
                                </span>
                              ) : null}
                            </div>

                            {task.comments_count ? (
                              <span className="flex items-center gap-1 text-gray-400">
                                <MessageSquare size={12} /> {task.comments_count}
                              </span>
                            ) : null}
                          </div>

                          {isAwaitingApproval && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                openTask(task.id);
                              }}
                              className={cn(
                                'mt-2.5 w-full py-1.5 text-white rounded-lg text-xs font-bold shadow-xs transition-colors flex items-center justify-center gap-1.5 cursor-pointer',
                                isPreProdCol ? 'bg-indigo-600 hover:bg-indigo-500' : 'bg-amber-600 hover:bg-amber-500'
                              )}
                            >
                              <FileCheck2 size={13} />
                              <span>{isPreProdCol ? 'Aprovar Pré-produção' : 'Revisar & Aprovar'}</span>
                            </button>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : viewMode === 'grid' ? (
        /* ======================================================== */
        /* VISUALIZAÇÃO EM GRADE MENSAL (Com miniaturas de mídia)   */
        /* ======================================================== */
        <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 shadow-sm p-3 sm:p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4 sm:mb-6 pb-4 border-b border-gray-100 dark:border-gray-700">
            <div>
              <h3 className="text-lg font-bold text-gray-900 dark:text-gray-100 capitalize">
                {calendarDate.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })}
              </h3>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                Grade mensal com miniaturas de mídia, categoria e status
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setCalendarDate(new Date(calendarYear, calendarMonth - 1, 1))}
                className="p-2 border border-gray-200 dark:border-gray-700 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-750 text-gray-600 dark:text-gray-300 transition-colors"
                title="Mês Anterior"
              >
                <ChevronLeft size={16} />
              </button>
              <button
                type="button"
                onClick={() => setCalendarDate(new Date())}
                className="px-3 py-1.5 text-xs font-semibold border border-gray-200 dark:border-gray-700 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-750 text-gray-700 dark:text-gray-300 transition-colors"
              >
                Hoje
              </button>
              <button
                type="button"
                onClick={() => setCalendarDate(new Date(calendarYear, calendarMonth + 1, 1))}
                className="p-2 border border-gray-200 dark:border-gray-700 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-750 text-gray-600 dark:text-gray-300 transition-colors"
                title="Próximo Mês"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>

          <div className="w-full rounded-xl overflow-hidden border border-gray-200 dark:border-gray-700">
            <div className="grid grid-cols-7 border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800">
              {['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'].map((day) => (
                <div key={day} className="py-1.5 sm:py-2.5 text-center text-[10px] sm:text-xs font-bold text-gray-600 dark:text-gray-300 uppercase tracking-wider">
                  <span className="hidden sm:inline">{day}</span>
                  <span className="inline sm:hidden">{day.charAt(0)}</span>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7 divide-x divide-y divide-gray-100 dark:divide-gray-700">
              {calendarDaysList.map((cell, idx) => {
                const dayTasks = filteredTasks.filter((t) => {
                  const dateKey = (t.delivery_date || t.start_date || '').split('T')[0];
                  return dateKey === cell.dateStr;
                });
                const isToday = cell.dateStr === todayStr;

                return (
                  <div
                    key={idx}
                    className={cn(
                      'min-h-[110px] sm:min-h-[140px] p-1 sm:p-1.5 flex flex-col gap-1.5',
                      !cell.isCurrentMonth && 'bg-gray-50/60 dark:bg-gray-900/30 opacity-45'
                    )}
                  >
                    <div className="flex items-center justify-between px-0.5">
                      <span
                        className={cn(
                          'w-5 h-5 sm:w-6 sm:h-6 rounded-full flex items-center justify-center text-[10px] sm:text-xs font-bold',
                          isToday
                            ? 'bg-blue-600 text-white'
                            : 'text-gray-700 dark:text-gray-300'
                        )}
                      >
                        {cell.day}
                      </span>
                    </div>

                    <div className="space-y-1.5">
                      {dayTasks.map((task) => {
                        const badge = getStatusBadge(task.status);
                        return (
                          <div
                            key={task.id}
                            onClick={() => openTask(task.id)}
                            className="p-1.5 rounded-xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 shadow-xs hover:shadow-md hover:border-blue-300 dark:hover:border-blue-600 transition-all cursor-pointer flex flex-col gap-1.5 min-w-0"
                          >
                            <div className="flex flex-col gap-1 min-w-0">
                              <p className="font-bold text-[10px] sm:text-[11px] text-gray-900 dark:text-gray-100 leading-tight line-clamp-2">
                                {task.name}
                              </p>
                              <div className="flex flex-wrap items-center gap-1 min-w-0">
                                {task.category_name && (
                                  <span
                                    className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[8px] sm:text-[9px] font-semibold text-white truncate max-w-full leading-none"
                                    style={{ backgroundColor: task.category_color || '#3b82f6' }}
                                  >
                                    {task.category_name}
                                  </span>
                                )}
                                <span className={cn('inline-flex items-center px-1.5 py-0.5 rounded text-[8px] sm:text-[9px] font-bold border leading-none', badge.bg)}>
                                  {badge.label}
                                </span>
                              </div>
                            </div>

                            <MediaThumbnail
                              url={task.cover_image_url}
                              mediaType={task.cover_media_type}
                              title={task.name}
                              variant="card"
                            />
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      ) : (
        /* ======================================================== */
        /* VISUALIZAÇÃO EM FEED INSTAGRAM (Formato 4x5, 3 por linha) */
        /* ======================================================== */
        <div className="grid grid-cols-3 gap-1.5 sm:gap-4 lg:gap-6">
          {filteredTasks.map((task) => {
            const badge = getStatusBadge(task.status);
            const s = (task.status || '').toLowerCase();
            const isPreProd = s.includes('pré-produ') || s.includes('pre-produ') || s.includes('pré produ') || s.includes('pre produ');
            const isAwaitingApproval = isPreProd || (s.includes('aprova') && !s.includes('aprovad') && !s.includes('conclu') && !s.includes('altera'));
            const isOverdue = task.delivery_date && task.delivery_date.split('T')[0] < todayStr;

            return (
              <div
                key={task.id}
                onClick={() => openTask(task.id)}
                className={cn(
                  'relative w-full aspect-[4/5] rounded-xl sm:rounded-3xl overflow-hidden shadow-md sm:shadow-lg border bg-[#0b1329] group cursor-pointer hover:shadow-2xl hover:scale-[1.01] transition-all duration-300 flex flex-col justify-between',
                  isAwaitingApproval ? 'border-amber-400 ring-2 ring-amber-400/50' : 'border-gray-200 dark:border-slate-800'
                )}
              >
                {/* Imagem ou Vídeo de Mídia Anexada na Tarefa */}
                <ClientTaskCoverMedia
                  task={task}
                  imgClassName="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  allowIframeDriveFallback={true}
                  showVideoIndicator={true}
                  fallback={
                    <div
                      className="absolute inset-0 w-full h-full flex flex-col items-center justify-center p-2 sm:p-6 text-center"
                      style={{
                        background: `linear-gradient(135deg, ${task.category_color || '#1e3a8a'} 0%, #0b1329 100%)`,
                      }}
                    >
                      <ImageIcon size={28} className="sm:w-12 sm:h-12 text-white/40 mb-1.5 sm:mb-3" />
                      <span className="text-[9px] sm:text-xs font-bold text-white/70 uppercase tracking-wider sm:tracking-widest line-clamp-2">
                        {task.category_name || 'Arte do Post'}
                      </span>
                    </div>
                  }
                />

                {/* TOPO: Degradê Azul Marinho com Nome da Tarefa */}
                <div className="relative z-10 p-1.5 pt-2 sm:p-4 sm:pt-5 bg-gradient-to-b from-[#0b1329]/95 via-[#0b1329]/75 to-transparent space-y-1 sm:space-y-1.5 pointer-events-none">
                  <div className="flex items-center justify-between gap-1 sm:gap-2">
                    <span className="px-1.5 sm:px-2.5 py-0.5 rounded-full text-[8px] sm:text-[10px] font-bold uppercase tracking-wider bg-white/20 text-white backdrop-blur-md truncate max-w-full">
                      {task.category_name || 'Post'}
                    </span>
                    {task.comments_count ? (
                      <span className="hidden sm:flex items-center gap-1 text-[11px] font-semibold text-white/90 bg-black/40 px-2 py-0.5 rounded-full backdrop-blur-md shrink-0">
                        <MessageSquare size={12} /> {task.comments_count}
                      </span>
                    ) : null}
                  </div>
                  <h4 className="text-[10px] sm:text-sm md:text-base font-bold text-white line-clamp-1 sm:line-clamp-2 leading-tight drop-shadow-md">
                    {task.name}
                  </h4>
                </div>

                {/* BASE: Degradê Azul Marinho com Status e Data Final do Post */}
                <div className="relative z-10 p-1.5 pb-2 sm:p-4 sm:pb-5 bg-gradient-to-t from-[#0b1329]/95 via-[#0b1329]/80 to-transparent space-y-1 sm:space-y-2 pointer-events-none">
                  <div className="flex items-center justify-between gap-1 sm:gap-2 flex-wrap">
                    <span className={cn('px-1.5 sm:px-2.5 py-0.5 sm:py-1 rounded-full text-[8px] sm:text-[11px] font-bold border backdrop-blur-md shadow-xs truncate max-w-full', badge.bg)}>
                      {badge.label}
                    </span>
                    <span className={cn('hidden sm:flex items-center gap-1.5 text-xs font-bold drop-shadow-sm', isOverdue ? 'text-red-400' : 'text-white/90')}>
                      <Calendar size={13} className={isOverdue ? 'text-red-400' : 'text-blue-300'} />
                      {formatDate(task.delivery_date)}
                    </span>
                  </div>

                  {isAwaitingApproval ? (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        openTask(task.id);
                      }}
                      className="w-full py-1 sm:py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold rounded-lg sm:rounded-xl text-[9px] sm:text-xs flex items-center justify-center gap-1 sm:gap-1.5 shadow-md pointer-events-auto transition-colors"
                    >
                      <FileCheck2 size={11} className="sm:w-3.5 sm:h-3.5 shrink-0" />
                      <span className="truncate">Aprovar</span>
                    </button>
                  ) : (
                    <div className="hidden sm:block text-[11px] text-blue-200/90 font-medium text-center pointer-events-none group-hover:text-white transition-colors">
                      Clique para visualizar e comentar
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
        </>
      )}

      {/* ======================================================== */}
      {/* MODAL DETALHES DA TAREFA EXCLUSIVO DO CLIENTE             */}
      {/* ======================================================== */}
      {selectedTaskId && (() => {
        const taskMediaList: TaskMediaLink[] = taskDetail?.media || taskDetail?.media_links || [];

        const getMediaCategory = (m: TaskMediaLink): 'video' | 'image' | 'document' => {
          if (!m || !m.url) return 'document';
          const cleanUrl = (m.url || '').toLowerCase().trim();
          if (m.media_type === 'video') return 'video';
          if (m.media_type === 'document') return 'document';
          if (m.media_type === 'image') return 'image';

          if (
            cleanUrl.includes('youtube.com') ||
            cleanUrl.includes('youtu.be') ||
            cleanUrl.includes('vimeo.com') ||
            cleanUrl.includes('loom.com') ||
            cleanUrl.includes('tiktok.com') ||
            cleanUrl.includes('/shorts/') ||
            cleanUrl.includes('/reel/') ||
            /\.(mp4|webm|mov|avi|mkv|m4v)(\?.*)?$/i.test(cleanUrl)
          ) {
            return 'video';
          }

          if (
            /\.(pdf|doc|docx|xls|xlsx|ppt|pptx|txt|csv)(\?.*)?$/i.test(cleanUrl) ||
            cleanUrl.includes('docs.google.com/document') ||
            cleanUrl.includes('docs.google.com/spreadsheets') ||
            cleanUrl.includes('docs.google.com/presentation') ||
            cleanUrl.includes('notion.so')
          ) {
            return 'document';
          }

          if (
            /\.(jpg|jpeg|png|webp|gif|svg|avif|bmp)(\?.*)?$/i.test(cleanUrl) ||
            cleanUrl.includes('images.unsplash.com') ||
            cleanUrl.includes('imgur.com') ||
            cleanUrl.startsWith('data:image')
          ) {
            return 'image';
          }

          if (cleanUrl.includes('drive.google.com') || cleanUrl.includes('/file/d/')) {
            if (cleanUrl.includes('video') || /\.(mp4|webm|mov|avi|mkv|m4v)/i.test(cleanUrl)) return 'video';
            if (/\.(pdf|doc|docx|xls|xlsx|ppt|pptx|txt|csv)/i.test(cleanUrl)) return 'document';
            return 'image';
          }

          if (cleanUrl.includes('dropbox.com') || cleanUrl.includes('dropboxusercontent.com')) {
            if (cleanUrl.includes('video') || /\.(mp4|webm|mov|avi|mkv|m4v)/i.test(cleanUrl)) return 'video';
            if (/\.(pdf|doc|docx|xls|xlsx|ppt|pptx|txt|csv)/i.test(cleanUrl)) return 'document';
            return 'image';
          }

          return 'document';
        };

        const isImageMedia = (m: TaskMediaLink) => getMediaCategory(m) === 'image';
        const isVideoMedia = (m: TaskMediaLink) => getMediaCategory(m) === 'video';
        const hasLateralPreviews = taskMediaList.length > 0;
        const activeMedia = taskMediaList.find((m) => m.id === selectedMediaId) || taskMediaList[0];
        const activeCategory = activeMedia ? getMediaCategory(activeMedia) : 'image';

        return (
          <ModalPortal>
            <div
              onClick={closeTask}
              className="fixed inset-0 !m-0 z-50 flex items-center justify-center sm:p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200"
            >
              <div
                onClick={(e) => e.stopPropagation()}
                className={cn(
                  'w-full h-full sm:h-[94vh] sm:max-h-[96vh] sm:rounded-2xl bg-white dark:bg-gray-900 shadow-2xl flex flex-col overflow-hidden animate-in zoom-in-95 duration-200 transition-all',
                  hasLateralPreviews
                    ? 'sm:max-w-5xl md:max-w-6xl lg:max-w-7xl xl:max-w-[1550px] 2xl:max-w-[1720px]'
                    : 'sm:max-w-3xl'
                )}
              >
                {!taskDetail ? (
                  <div className="p-16 text-center space-y-3 my-auto">
                    <Loader2 size={36} className="animate-spin text-blue-600 mx-auto" />
                    <p className="text-xs text-gray-500 font-medium">Carregando detalhes e mídias da tarefa...</p>
                  </div>
                ) : (
                  <>
                    {/* Header do Modal */}
                    <div className="p-5 sm:p-6 border-b border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-850 flex items-start justify-between gap-4 shrink-0">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                          <span
                            className="px-2.5 py-0.5 rounded-full text-[10px] font-bold text-white uppercase tracking-wider"
                            style={{ backgroundColor: taskDetail.category_color || '#3b82f6' }}
                          >
                            {taskDetail.category_name || 'Geral'}
                          </span>
                          <span className={cn('px-2.5 py-0.5 rounded-full text-[11px] font-semibold border', getStatusBadge(taskDetail.status).bg)}>
                            {getStatusBadge(taskDetail.status).label}
                          </span>
                        </div>
                        <h3 className="text-lg sm:text-xl font-extrabold text-gray-900 dark:text-gray-100 leading-snug">
                          {taskDetail.name}
                        </h3>
                        <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 flex items-center gap-2">
                          <span>Prazo de Entrega: <strong className="text-gray-800 dark:text-gray-200">{formatDate(taskDetail.delivery_date)}</strong></span>
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={closeTask}
                        className="p-2 text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-200/60 dark:hover:bg-gray-800 rounded-xl transition-colors"
                        title="Fechar janela"
                      >
                        <X size={20} />
                      </button>
                    </div>

                    {/* Body do Modal + Coluna Lateral de Mídia */}
                    <div className="flex-1 flex flex-col lg:flex-row min-h-0 overflow-hidden">
                      {/* Coluna Esquerda: Dados da Tarefa, Anexos e Comentários */}
                      <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-6 min-w-0 bg-white dark:bg-gray-900">
                        {/* Descrição / Briefing (Exibe o texto limpo sem mostrar tags HTML brutas) */}
                        {stripHtmlTags(taskDetail.description) && (
                          <div>
                            <h4 className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-2">
                              Descrição / Briefing
                            </h4>
                            <div className="p-4 bg-gray-50 dark:bg-gray-800/60 rounded-2xl border border-gray-100 dark:border-gray-800 text-xs sm:text-sm text-gray-700 dark:text-gray-200 whitespace-pre-wrap leading-relaxed">
                              {stripHtmlTags(taskDetail.description)}
                            </div>
                          </div>
                        )}

                        {/* Lista de Mídias / Links de Entrega */}
                        <div>
                          <h4 className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-2.5 flex items-center gap-1.5">
                            <Paperclip size={13} className="text-blue-600" />
                            <span>Mídias & Entregáveis Anexados ({taskMediaList.length})</span>
                          </h4>

                          {taskMediaList.length === 0 ? (
                            <div className="p-4 bg-gray-50 dark:bg-gray-800/50 rounded-2xl border border-dashed border-gray-200 dark:border-gray-700 text-center text-xs text-gray-400">
                              Nenhum link ou arquivo anexado a esta tarefa até o momento.
                            </div>
                          ) : (
                            <div className="space-y-2">
                              {taskMediaList.map((media: TaskMediaLink, idx: number) => {
                                const isVid = isVideoMedia(media);
                                const isImg = isImageMedia(media);
                                const isSelected =
                                  media.id === selectedMediaId ||
                                  (!selectedMediaId && (activeMedia?.id === media.id || idx === 0));

                                return (
                                  <div
                                    key={media.id}
                                    onClick={() => {
                                      setSelectedMediaId(media.id);
                                      if (typeof window !== 'undefined' && window.innerWidth < 1024) {
                                        setTimeout(() => {
                                          previewSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                                        }, 60);
                                      }
                                    }}
                                    className={cn(
                                      'p-3 rounded-2xl transition-all flex items-center justify-between gap-3 cursor-pointer group',
                                      isSelected
                                        ? 'border-2 border-blue-600 dark:border-blue-500 ring-2 ring-blue-500/20 bg-blue-50/30 dark:bg-blue-950/20 shadow-xs'
                                        : 'border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/60 hover:bg-gray-100/80 dark:hover:bg-gray-800'
                                    )}
                                    title="Clique para visualizar esta mídia ao lado"
                                  >
                                    <div className="flex items-center gap-3 min-w-0">
                                      <div className="w-10 h-10 rounded-xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 flex items-center justify-center shrink-0 shadow-2xs">
                                        {isVid ? (
                                          <Film size={18} className="text-blue-600 dark:text-blue-400" />
                                        ) : isImg ? (
                                          <ImageIcon size={18} className="text-emerald-600 dark:text-emerald-400" />
                                        ) : (
                                          <FileText size={18} className="text-amber-600 dark:text-amber-400" />
                                        )}
                                      </div>
                                      <div className="min-w-0">
                                        <p className={cn(
                                          'font-bold text-xs truncate',
                                          isSelected ? 'text-blue-600 dark:text-blue-400' : 'text-gray-900 dark:text-gray-100'
                                        )}>
                                          {media.title || media.description || 'Mídia da Tarefa'}
                                        </p>
                                        <p className="text-[11px] text-gray-400 truncate mt-0.5">
                                          {media.url}
                                        </p>
                                      </div>
                                    </div>

                                    <div className="flex items-center gap-2 shrink-0">
                                      {isSelected && (
                                        <span className="hidden sm:inline-block text-[10px] font-bold px-2 py-0.5 rounded-full border border-blue-500/40 bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400">
                                          Exibindo
                                        </span>
                                      )}
                                      <a
                                        href={media.url}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        onClick={(e) => e.stopPropagation()}
                                        className="px-3 py-1.5 bg-white dark:bg-gray-800 hover:bg-blue-600 hover:text-white text-gray-700 dark:text-gray-200 border border-gray-200 dark:border-gray-700 hover:border-blue-600 rounded-xl text-xs font-bold transition-all shadow-2xs shrink-0 flex items-center gap-1"
                                      >
                                        <span>Abrir</span>
                                        <ExternalLink size={12} />
                                      </a>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>

                        {/* Timeline de Comentários e Alterações */}
                        <div className="pt-4 border-t border-gray-100 dark:border-gray-800">
                          <h4 className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-3 flex items-center gap-1.5">
                            <MessageSquare size={13} className="text-blue-600" />
                            <span>Histórico & Comentários da Tarefa ({taskDetail.comments?.length || 0})</span>
                          </h4>

                          <div className="space-y-3 max-h-56 overflow-y-auto pr-1 mb-4">
                            {!taskDetail.comments || taskDetail.comments.length === 0 ? (
                              <p className="text-xs text-gray-400 italic">
                                Nenhum comentário registrado ainda. Envie uma mensagem abaixo para falar com a equipe.
                              </p>
                            ) : (
                              taskDetail.comments.map((comment: any) => {
                                const isChangeReq = comment.type === 'change_request' || comment.type === 'rejection';
                                const isApproval = comment.type === 'approval';

                                return (
                                  <div
                                    key={comment.id}
                                    className={cn(
                                      'p-3 rounded-2xl text-xs border leading-relaxed',
                                      isApproval
                                        ? 'bg-teal-50 border-teal-200 text-teal-900'
                                        : isChangeReq
                                        ? 'bg-amber-50 border-amber-200 text-amber-900'
                                        : 'bg-gray-50 dark:bg-gray-800/60 border-gray-200 dark:border-gray-700 text-gray-800 dark:text-gray-200'
                                    )}
                                  >
                                    <div className="flex items-center justify-between text-[11px] font-semibold text-gray-500 mb-1">
                                      <span className="flex items-center gap-1">
                                        <UserIcon size={12} />
                                        {comment.user_name || 'Usuário'}
                                      </span>
                                      <span>{formatDate(comment.created_at)}</span>
                                    </div>
                                    <p className="whitespace-pre-wrap">{comment.content}</p>
                                  </div>
                                );
                              })
                            )}
                          </div>

                          {/* Campo para o Cliente Comentar */}
                          <form onSubmit={handleSendComment} className="flex items-center gap-2">
                            <input
                              type="text"
                              placeholder="Adicione um comentário ou dúvida para a equipe da agência..."
                              value={commentText}
                              onChange={(e) => setCommentText(e.target.value)}
                              className="flex-1 px-4 py-2.5 text-xs bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
                            />
                            <button
                              type="submit"
                              disabled={submittingComment || !commentText.trim()}
                              className="px-4 py-2.5 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white rounded-xl text-xs font-bold transition-all shadow-sm flex items-center gap-1.5 shrink-0"
                            >
                              {submittingComment ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
                              <span>Enviar</span>
                            </button>
                          </form>
                        </div>

                        {/* Pré-visualização de Mídia no Mobile */}
                        {hasLateralPreviews && activeMedia && (
                          <div ref={previewSectionRef} className="block lg:hidden pt-6 border-t border-gray-200 dark:border-gray-800 space-y-4">
                            <div className="flex items-center justify-between pb-2 border-b border-gray-200 dark:border-gray-700">
                              <span className="text-xs font-bold text-gray-700 dark:text-gray-300 uppercase tracking-wider">
                                Pré-visualização da Mídia
                              </span>
                              {taskMediaList.length > 1 && (
                                <div className="flex items-center gap-1.5 bg-gray-100 dark:bg-gray-800 px-2 py-0.5 rounded-lg border border-gray-200 dark:border-gray-700">
                                  <button
                                    type="button"
                                    disabled={taskMediaList.indexOf(activeMedia) <= 0}
                                    onClick={() => {
                                      const curIdx = taskMediaList.indexOf(activeMedia);
                                      if (curIdx > 0) setSelectedMediaId(taskMediaList[curIdx - 1].id);
                                    }}
                                    className="p-1 rounded-md hover:bg-gray-200 dark:hover:bg-gray-700 disabled:opacity-30"
                                  >
                                    <ChevronLeft size={14} />
                                  </button>
                                  <span className="text-[11px] font-bold text-gray-700 dark:text-gray-300 px-1 select-none">
                                    {taskMediaList.indexOf(activeMedia) + 1} de {taskMediaList.length}
                                  </span>
                                  <button
                                    type="button"
                                    disabled={taskMediaList.indexOf(activeMedia) >= taskMediaList.length - 1}
                                    onClick={() => {
                                      const curIdx = taskMediaList.indexOf(activeMedia);
                                      if (curIdx < taskMediaList.length - 1) setSelectedMediaId(taskMediaList[curIdx + 1].id);
                                    }}
                                    className="p-1 rounded-md hover:bg-gray-200 dark:hover:bg-gray-700 disabled:opacity-30"
                                  >
                                    <ChevronRight size={14} />
                                  </button>
                                </div>
                              )}
                            </div>

                            {activeCategory === 'video' ? (
                              <ClientTaskVideoPreviewCard
                                key={`mob-${activeMedia.url || activeMedia.id}`}
                                media={activeMedia}
                                taskName={taskDetail?.name}
                                onExpand={(isVert) => {
                                  const orig = taskMediaList.findIndex((m) => m.id === activeMedia.id);
                                  setMediaViewerState({ list: taskMediaList, index: Math.max(0, orig), isVertical: isVert });
                                }}
                              />
                            ) : activeCategory === 'image' ? (
                              <ClientTaskImagePreviewCard
                                key={`mob-${activeMedia.url || activeMedia.id}`}
                                media={activeMedia}
                                onExpand={() => {
                                  const orig = taskMediaList.findIndex((m) => m.id === activeMedia.id);
                                  setMediaViewerState({ list: taskMediaList, index: Math.max(0, orig) });
                                }}
                              />
                            ) : (
                              <ClientTaskDocumentPreviewCard key={`mob-${activeMedia.url || activeMedia.id}`} media={activeMedia} />
                            )}
                          </div>
                        )}
                      </div>

                      {/* Coluna Direita (Desktop): Mídia Anexada ao Lado da Visualização da Tarefa */}
                      {hasLateralPreviews && activeMedia && (
                        <div className="hidden lg:flex w-[500px] xl:w-[580px] 2xl:w-[660px] shrink-0 border-l border-gray-200 dark:border-gray-800 bg-gray-50/80 dark:bg-gray-850 p-5 sm:p-6 flex-col gap-4 overflow-y-auto">
                          <div className="flex items-center justify-between pb-2 border-b border-gray-200 dark:border-gray-700">
                            <span className="text-xs font-bold text-gray-700 dark:text-gray-300 uppercase tracking-wider">
                              Pré-visualização da Mídia
                            </span>

                            {taskMediaList.length > 1 && (
                              <div className="flex items-center gap-1.5 bg-gray-100 dark:bg-gray-800 px-2 py-0.5 rounded-lg border border-gray-200 dark:border-gray-700">
                                <button
                                  type="button"
                                  disabled={taskMediaList.indexOf(activeMedia) <= 0}
                                  onClick={() => {
                                    const curIdx = taskMediaList.indexOf(activeMedia);
                                    if (curIdx > 0) setSelectedMediaId(taskMediaList[curIdx - 1].id);
                                  }}
                                  className="p-1 rounded-md hover:bg-gray-200 dark:hover:bg-gray-700 disabled:opacity-30 disabled:cursor-not-allowed transition-colors text-gray-600 dark:text-gray-300"
                                  title="Mídia anterior"
                                >
                                  <ChevronLeft size={14} />
                                </button>
                                <span className="text-[11px] font-bold text-gray-700 dark:text-gray-300 px-1 select-none">
                                  {taskMediaList.indexOf(activeMedia) + 1} de {taskMediaList.length}
                                </span>
                                <button
                                  type="button"
                                  disabled={taskMediaList.indexOf(activeMedia) >= taskMediaList.length - 1}
                                  onClick={() => {
                                    const curIdx = taskMediaList.indexOf(activeMedia);
                                    if (curIdx < taskMediaList.length - 1) setSelectedMediaId(taskMediaList[curIdx + 1].id);
                                  }}
                                  className="p-1 rounded-md hover:bg-gray-200 dark:hover:bg-gray-700 disabled:opacity-30 disabled:cursor-not-allowed transition-colors text-gray-600 dark:text-gray-300"
                                  title="Próxima mídia"
                                >
                                  <ChevronRight size={14} />
                                </button>
                              </div>
                            )}
                          </div>

                          {/* Card de Pré-visualização Ativa */}
                          {activeCategory === 'video' ? (
                            <ClientTaskVideoPreviewCard
                              key={activeMedia.url || activeMedia.id}
                              media={activeMedia}
                              taskName={taskDetail?.name}
                              onExpand={(isVert) => {
                                const orig = taskMediaList.findIndex((m) => m.id === activeMedia.id);
                                setMediaViewerState({ list: taskMediaList, index: Math.max(0, orig), isVertical: isVert });
                              }}
                            />
                          ) : activeCategory === 'image' ? (
                            <ClientTaskImagePreviewCard
                              key={activeMedia.url || activeMedia.id}
                              media={activeMedia}
                              onExpand={() => {
                                const orig = taskMediaList.findIndex((m) => m.id === activeMedia.id);
                                setMediaViewerState({ list: taskMediaList, index: Math.max(0, orig) });
                              }}
                            />
                          ) : (
                            <ClientTaskDocumentPreviewCard key={activeMedia.url || activeMedia.id} media={activeMedia} />
                          )}

                          {/* Barra seletora quando houver mais de 1 mídia */}
                          {taskMediaList.length > 1 && (
                            <div className="space-y-1.5 pt-1">
                              <span className="text-[11px] font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                                Outras mídias desta tarefa ({taskMediaList.length})
                              </span>
                              <div className="flex items-center gap-2 overflow-x-auto pb-1 pt-1">
                                {taskMediaList.map((m, idx) => {
                                  const isCur = m.id === activeMedia.id;
                                  const isVid = isVideoMedia(m);
                                  const isImg = isImageMedia(m);
                                  return (
                                    <button
                                      key={m.id}
                                      type="button"
                                      onClick={() => setSelectedMediaId(m.id)}
                                      className={cn(
                                        'flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs transition-all outline-none focus:outline-none shrink-0 cursor-pointer',
                                        isCur
                                          ? 'border-2 border-blue-600 dark:border-blue-500 ring-2 ring-blue-500/20 bg-blue-50/30 dark:bg-blue-950/30 text-blue-600 dark:text-blue-400 font-bold shadow-xs'
                                          : 'border border-gray-200 dark:border-gray-700 bg-gray-100/80 dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-750 font-medium'
                                      )}
                                    >
                                      {isVid ? (
                                        <Film size={13} className={isCur ? 'text-blue-600 dark:text-blue-400' : 'text-gray-500 dark:text-gray-400'} />
                                      ) : isImg ? (
                                        <ImageIcon size={13} className={isCur ? 'text-blue-600 dark:text-blue-400' : 'text-gray-500 dark:text-gray-400'} />
                                      ) : (
                                        <FileText size={13} className={isCur ? 'text-blue-600 dark:text-blue-400' : 'text-gray-500 dark:text-gray-400'} />
                                      )}
                                      <span className="truncate max-w-[130px]">{m.title || m.description || `Item ${idx + 1}`}</span>
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Footer com Ações Permitidas para o Cliente (Exibir quando a tarefa está em Pré-produção ou Em aprovação) */}
                    {(() => {
                      const s = (taskDetail.status || '').toLowerCase();
                      const isDetailPreProd =
                        s.includes('pré-produ') || s.includes('pre-produ') || s.includes('pré produ') || s.includes('pre produ');
                      const isDetailAwaitingApproval =
                        isDetailPreProd || (s.includes('aprova') && !s.includes('aprovad') && !s.includes('conclu') && !s.includes('altera'));
                      if (!isDetailAwaitingApproval) return null;
                      return (
                        <div className="p-4 sm:p-5 border-t border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-850 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 shrink-0">
                          <span className="text-xs text-gray-500 dark:text-gray-400 text-center sm:text-left">
                            {isDetailPreProd
                              ? 'Esta tarefa está em Pré-produção. Aprove para iniciar a Produção ou solicite alterações.'
                              : 'Revise o material com atenção antes de aprovar.'}
                          </span>

                          <div className="flex items-center justify-end gap-2 flex-wrap">
                            {/* Botão Solicitar Alteração */}
                            <button
                              type="button"
                              onClick={() =>
                                setActionModal({
                                  isOpen: true,
                                  type: 'request_change',
                                  reason: '',
                                  submitting: false,
                                })
                              }
                              className="px-3.5 py-2 rounded-xl text-xs font-bold bg-amber-50 hover:bg-amber-100 text-amber-700 border border-amber-200 transition-colors flex items-center gap-1.5 cursor-pointer"
                            >
                              <AlertTriangle size={15} />
                              <span>Solicitar Alteração</span>
                            </button>

                            {/* Botão Aprovar */}
                            <button
                              type="button"
                              onClick={() =>
                                setActionModal({
                                  isOpen: true,
                                  type: 'approve',
                                  reason: '',
                                  submitting: false,
                                })
                              }
                              className={cn(
                                'px-4 py-2 rounded-xl text-xs font-bold text-white shadow-sm transition-all active:scale-95 flex items-center gap-1.5 cursor-pointer',
                                isDetailPreProd ? 'bg-indigo-600 hover:bg-indigo-500' : 'bg-emerald-600 hover:bg-emerald-500'
                              )}
                            >
                              <CheckCircle2 size={16} />
                              <span>{isDetailPreProd ? 'Aprovar para Produção' : 'Aprovar Tarefa'}</span>
                            </button>
                          </div>
                        </div>
                      );
                    })()}
                  </>
                )}
              </div>
            </div>
          </ModalPortal>
        );
      })()}

      {/* ======================================================== */}
      {/* MODAL DE CONFIRMAÇÃO DE AÇÃO (Aprovar / Alteração / Reprovar) */}
      {/* ======================================================== */}
      {actionModal.isOpen && (
        <ModalPortal>
          <div
            onClick={() => setActionModal((prev) => ({ ...prev, isOpen: false }))}
            className="fixed inset-0 !m-0 z-[60] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl animate-in zoom-in-95 duration-200"
            >
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div
                    className={cn(
                      'w-10 h-10 rounded-2xl flex items-center justify-center shrink-0',
                      actionModal.type === 'approve'
                        ? 'bg-emerald-100 text-emerald-700'
                        : actionModal.type === 'reject'
                        ? 'bg-rose-100 text-rose-700'
                        : 'bg-amber-100 text-amber-700'
                    )}
                  >
                    {actionModal.type === 'approve' ? (
                      <CheckCircle2 size={22} />
                    ) : actionModal.type === 'reject' ? (
                      <XCircle size={22} />
                    ) : (
                      <AlertTriangle size={22} />
                    )}
                  </div>
                  <div>
                    <h3 className="text-base font-extrabold text-gray-900">
                      {actionModal.type === 'approve'
                        ? 'Confirmar Aprovação'
                        : actionModal.type === 'reject'
                        ? 'Reprovar Tarefa'
                        : 'Solicitar Alterações'}
                    </h3>
                    <p className="text-xs text-gray-500">
                      {actionModal.type === 'approve'
                        ? 'O material será marcado como aprovado.'
                        : 'Descreva os motivos para a equipe de criação.'}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setActionModal((prev) => ({ ...prev, isOpen: false }))}
                  className="p-1 text-gray-400 hover:text-gray-700 rounded-lg"
                >
                  <X size={18} />
                </button>
              </div>

              {actionModal.type === 'approve' ? (
                <p className="text-xs text-gray-600 mb-6 leading-relaxed">
                  {(() => {
                    const s = (taskDetail?.status || '').toLowerCase();
                    const isPre = s.includes('pré-produ') || s.includes('pre-produ') || s.includes('pré produ') || s.includes('pre produ');
                    return isPre
                      ? 'Tem certeza que deseja aprovar esta pré-produção? O responsável será notificado e a tarefa entrará imediatamente Em produção.'
                      : 'Tem certeza que deseja aprovar este material? A equipe será notificada e a demanda será finalizada para veiculação/entrega.';
                  })()}
                </p>
              ) : (
                <div className="space-y-2 mb-5">
                  <label className="block text-xs font-semibold text-gray-700">
                    Descreva o que você deseja de alteração: *
                  </label>
                  <textarea
                    rows={4}
                    placeholder="Ex: Gostaria de alterar o texto do segundo parágrafo e ajustar o roteiro..."
                    value={actionModal.reason}
                    onChange={(e) => setActionModal({ ...actionModal, reason: e.target.value })}
                    className="w-full p-3 text-xs border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 leading-relaxed"
                    required
                  />
                </div>
              )}

              <div className="flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setActionModal((prev) => ({ ...prev, isOpen: false }))}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-gray-600 hover:bg-gray-100 transition-colors"
                >
                  Voltar
                </button>

                <button
                  type="button"
                  onClick={handleExecuteAction}
                  disabled={actionModal.submitting}
                  className={cn(
                    'px-4 py-2 rounded-xl text-xs font-bold text-white transition-all shadow-sm flex items-center gap-1.5 active:scale-95 disabled:opacity-50',
                    actionModal.type === 'approve'
                      ? 'bg-emerald-600 hover:bg-emerald-500'
                      : actionModal.type === 'reject'
                      ? 'bg-rose-600 hover:bg-rose-500'
                      : 'bg-amber-600 hover:bg-amber-500'
                  )}
                >
                  {actionModal.submitting ? (
                    <Loader2 size={14} className="animate-spin" />
                  ) : actionModal.type === 'approve' ? (
                    'Sim, Aprovar'
                  ) : actionModal.type === 'reject' ? (
                    'Reprovar e Enviar'
                  ) : (
                    'Enviar Alterações'
                  )}
                </button>
              </div>
            </div>
          </div>
        </ModalPortal>
      )}

      {/* Toast Feedback */}
      {toast && (
        <div
          className={cn(
            'fixed bottom-5 right-5 z-[100] px-4 py-3 rounded-2xl shadow-2xl text-xs font-bold flex items-center gap-2 animate-in fade-in slide-in-from-bottom-4 duration-200 backdrop-blur-md border text-white',
            toast.type === 'success' ? 'bg-emerald-600 border-emerald-500' : 'bg-red-600 border-red-500'
          )}
        >
          {toast.type === 'success' ? <CheckCircle2 size={16} /> : <XCircle size={16} />}
          <span>{toast.message}</span>
        </div>
      )}
      {/* ======================================================== */}
      {/* MODAL: TROCAR DE EMPRESA / CONTA                          */}
      {/* ======================================================== */}
      {showSwitchModal && (
        <ModalPortal>
          <div
            onClick={() => setShowSwitchModal(false)}
            className="fixed inset-0 !m-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-200"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-3xl p-6 sm:p-7 max-w-lg w-full shadow-2xl relative animate-in zoom-in-95 duration-200"
            >
              <button
                onClick={() => setShowSwitchModal(false)}
                className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 rounded-lg p-1"
              >
                <X size={20} />
              </button>

              <div className="text-center mb-6">
                <div className="w-12 h-12 rounded-2xl bg-indigo-100 text-indigo-700 flex items-center justify-center mx-auto mb-3 shadow-inner">
                  <ArrowLeftRight size={22} />
                </div>
                <h3 className="text-lg font-bold text-gray-900">Trocar de Empresa / Conta</h3>
                <p className="text-xs text-gray-500 mt-1 max-w-sm mx-auto">
                  Seu e-mail está vinculado a múltiplas empresas. Selecione qual conta deseja gerenciar agora:
                </p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5 my-4 max-h-[60vh] overflow-y-auto p-1">
                {linkedClients.map((c) => {
                  const isActive = c.id === user.client_id || c.name === user.client_name;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      disabled={switchingClient}
                      onClick={() => handleSwitchClient(c.id)}
                      className={`flex flex-col items-center p-3.5 rounded-2xl border-2 transition-all group text-center relative active:scale-95 ${
                        isActive
                          ? 'border-indigo-600 bg-indigo-50/60 shadow-sm'
                          : 'border-gray-100 hover:border-indigo-300 hover:bg-gray-50 bg-white'
                      }`}
                    >
                      {isActive && (
                        <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-indigo-600" title="Conta ativa" />
                      )}
                      <div className={`w-16 h-16 rounded-full overflow-hidden border-2 mb-2 flex items-center justify-center shadow-xs transition-colors ${
                        isActive ? 'border-indigo-600 bg-indigo-100' : 'border-gray-200 group-hover:border-indigo-400 bg-gray-100'
                      }`}>
                        {c.avatar_url ? (
                          <img src={c.avatar_url} alt={c.name} className="w-full h-full object-cover" />
                        ) : (
                          <span className="text-xl font-bold text-indigo-700">
                            {c.name?.charAt(0).toUpperCase() || 'C'}
                          </span>
                        )}
                      </div>
                      <span className="text-xs font-bold text-gray-900 group-hover:text-indigo-700 line-clamp-2 leading-tight">
                        {c.company_name || c.trade_name || c.corporate_name || c.name}
                      </span>
                      {c.name && (c.company_name || c.corporate_name) && (c.company_name || c.corporate_name) !== c.name && (
                        <span className="text-[10px] text-gray-400 mt-0.5 line-clamp-1">Cliente: {c.name}</span>
                      )}
                      {isActive && (
                        <span className="text-[10px] font-semibold text-indigo-700 mt-1 bg-indigo-100 px-2 py-0.2 rounded-full">
                          Ativa
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="mt-6 pt-4 border-t border-gray-100 flex items-center justify-end">
                <button
                  type="button"
                  onClick={() => setShowSwitchModal(false)}
                  className="px-4 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-100 rounded-xl transition-colors"
                >
                  Fechar
                </button>
              </div>
            </div>
          </div>
        </ModalPortal>
      )}

      {/* Visualizador de Mídia em Tela Cheia */}
      {mediaViewerState && (
        <ModalPortal>
          <MediaViewer
            isOpen={true}
            mediaList={mediaViewerState.list}
            initialIndex={mediaViewerState.index}
            defaultIsVertical={mediaViewerState.isVertical}
            onClose={() => setMediaViewerState(null)}
          />
        </ModalPortal>
      )}
    </div>
  );
}
