'use client';

import { useState, useEffect, useRef, useMemo } from 'react';
import ModalPortal from '@/components/ModalPortal';
import SafeModalBackdrop from '@/components/SafeModalBackdrop';
import ConfirmModal from '@/components/ConfirmModal';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import {
  List,
  Kanban,
  Calendar as CalendarIcon,
  LayoutGrid,
  Plus,
  Search,
  Filter,
  Film,
  Image as ImageIcon,
  FileText,
  MessageSquare,
  AlertTriangle,
  CheckCircle2,
  Clock,
  ExternalLink,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Trash2,
  Edit2,
  X,
  UserPlus,
  Send,
  Sparkles,
  Check,
  CheckSquare,
  Maximize2,
  SlidersHorizontal,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  GripVertical,
} from 'lucide-react';
import { Task, TaskMediaLink, TaskComment, TaskStatus, TaskChecklistItem } from '@/types';
import { formatDate, formatCurrency, cn } from '@/lib/utils';
import { useSessionState } from '@/lib/useSessionState';
import { detectMediaType, extractMediaFileName, getGoogleDriveFileId, getDropboxDirectUrl, getEmbedInfo } from '@/lib/media';
import MediaViewer from '@/components/MediaViewer';
import MediaThumbnail from '@/components/MediaThumbnail';
import TaskCoverMedia from '@/components/TaskCoverMedia';
import TaskTimeTracker from '@/components/TaskTimeTracker';
import RichTextEditor from '@/components/RichTextEditor';
import ClientPortalView from '@/components/ClientPortalView';

function TaskImagePreviewCard({
  media,
  onExpand,
}: {
  media: TaskMediaLink;
  onExpand: () => void;
}) {
  const gDriveId = getGoogleDriveFileId(media.url);
  const dropboxDirectUrl = getDropboxDirectUrl(media.url);
  const [loading, setLoading] = useState(true);
  const [imgAttempt, setImgAttempt] = useState(0);

  useEffect(() => {
    setLoading(true);
    setImgAttempt(0);
  }, [media.url]);

  // URLs candidatas para imagem direta de alta qualidade sem cair no iframe com moldura do Google Drive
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
            {media.title || 'Imagem da Tarefa'}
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
        className="relative w-full aspect-[4/5] min-h-[500px] sm:min-h-[560px] lg:min-h-[640px] xl:min-h-[700px] bg-gray-950 overflow-hidden group flex items-center justify-center cursor-pointer"
        style={{ aspectRatio: '4/5' }}
        onClick={onExpand}
      >
        {useIframeFallback ? (
          <div className="w-full h-full relative" onClick={(e) => e.stopPropagation()}>
            <iframe
              src={`https://drive.google.com/file/d/${gDriveId}/preview`}
              className="w-full h-full min-h-[500px] sm:min-h-[560px] lg:min-h-[640px] xl:min-h-[700px] border-0 bg-black"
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
              onLoad={() => setLoading(false)}
              onError={() => {
                if (imgAttempt < candidateUrls.length - 1) {
                  setImgAttempt(prev => prev + 1);
                } else {
                  setImgAttempt(candidateUrls.length);
                  setLoading(false);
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

function TaskVideoPreviewCard({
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
    titleClean.includes('9:16') ||
    titleClean.includes('9x16') ||
    descClean.includes('vertical') ||
    descClean.includes('reels') ||
    descClean.includes('shorts') ||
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
            {media.title || 'Vídeo da Tarefa'}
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
            "relative rounded-xl overflow-hidden bg-black flex items-center justify-center shadow-2xl transition-all mx-auto",
            isVertical
              ? "w-full max-w-[280px] sm:max-w-[340px] aspect-[9/16] max-h-[68vh]"
              : "w-full max-w-full aspect-video max-h-[68vh]"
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
                onClick={(e) => {
                  const v = e.currentTarget;
                  if (v.paused) v.play().catch(() => {});
                  else v.pause();
                }}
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

const STATUS_COLUMNS: TaskStatus[] = [
  'Pré-produção',
  'Não iniciada',
  'Em produção',
  'Em aprovação',
  'Em alteração',
  'Aprovada',
  'Concluída',
];

type TaskDisplayFieldKey =
  | 'tipo'
  | 'categoria'
  | 'cliente'
  | 'empresa'
  | 'status'
  | 'entrega'
  | 'checklist'
  | 'valor'
  | 'responsaveis';

const TASK_DISPLAY_FIELDS: { key: TaskDisplayFieldKey; label: string; description: string }[] = [
  { key: 'tipo', label: 'Tipo', description: 'Etapa da tarefa (Produção ou Pré-produção)' },
  { key: 'categoria', label: 'Categoria', description: 'Nome e cor da categoria no item' },
  { key: 'cliente', label: 'Cliente', description: 'Nome do cliente vinculado' },
  { key: 'empresa', label: 'Empresa', description: 'Nome da empresa do cliente' },
  { key: 'status', label: 'Status', description: 'Status atual e alerta de atraso' },
  { key: 'entrega', label: 'Prazo / Entrega', description: 'Data de entrega da tarefa' },
  { key: 'checklist', label: 'Checklist', description: 'Contador de itens do checklist' },
  { key: 'valor', label: 'Valor (R$)', description: 'Valor financeiro da tarefa' },
  { key: 'responsaveis', label: 'Responsáveis', description: 'Membros responsáveis pela tarefa' },
];

const DEFAULT_TASK_DISPLAY_FIELDS: TaskDisplayFieldKey[] = [
  'tipo',
  'categoria',
  'cliente',
  'empresa',
  'status',
  'entrega',
  'checklist',
  'valor',
];

const TASK_DISPLAY_STORAGE_KEY = 'agencia_tasks_display_fields_v1';
const TASK_SORT_STORAGE_KEY = 'agencia_tasks_sort_v1';

type TaskSortColumn = 'tipo' | 'empresa' | 'status' | 'categoria' | 'entrega';
type TaskSortConfig = { column: TaskSortColumn; direction: 'asc' | 'desc' };

const SORTABLE_TASK_COLUMNS: TaskSortColumn[] = ['tipo', 'empresa', 'status', 'categoria', 'entrega'];

function parseStoredTaskSort(raw: string | null): TaskSortConfig | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    if (
      parsed &&
      typeof parsed === 'object' &&
      SORTABLE_TASK_COLUMNS.includes(parsed.column) &&
      (parsed.direction === 'asc' || parsed.direction === 'desc')
    ) {
      return { column: parsed.column, direction: parsed.direction };
    }
  } catch {}
  return null;
}

export default function TasksPage() {
  const searchParams = useSearchParams();
  const initialTaskId = searchParams.get('id');

  const [confirmState, setConfirmState] = useState({ isOpen: false, title: '', message: '', onConfirm: () => {}, type: 'danger' as 'danger' | 'warning' });
  const [rawViewMode, setViewMode] = useSessionState<'list' | 'kanban' | 'grid' | 'feed'>('agencia_tasks_view_mode', 'list');
  const viewMode: 'list' | 'kanban' | 'grid' | 'feed' = (rawViewMode as string) === 'calendar' ? 'grid' : rawViewMode;
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [clients, setClients] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [customCalendars, setCustomCalendars] = useState<any[]>([]);

  // Drag and drop state
  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null);
  const [dragOverTaskCol, setDragOverTaskCol] = useState<string | null>(null);
  const [dragOverCalendarDate, setDragOverCalendarDate] = useState<string | null>(null);
  const isDraggingTaskRef = useRef<boolean>(false);
  const dragMouseStartRef = useRef<{ x: number; y: number } | null>(null);

  const createTaskDragHandlers = (
    taskId: string,
    options?: { stopPropagation?: boolean; onCleanup?: () => void }
  ) => ({
    draggable: true,
    onMouseDown: (e: React.MouseEvent<HTMLDivElement>) => {
      isDraggingTaskRef.current = false;
      dragMouseStartRef.current = { x: e.clientX, y: e.clientY };
    },
    onDragStart: (e: React.DragEvent<HTMLDivElement>) => {
      if (options?.stopPropagation) {
        e.stopPropagation();
      }
      e.dataTransfer.setData('taskId', taskId.toString());
      e.dataTransfer.setData('text/plain', taskId.toString());
      e.dataTransfer.effectAllowed = 'move';
      setDraggedTaskId(taskId);
      if (!dragMouseStartRef.current) {
        dragMouseStartRef.current = { x: e.clientX, y: e.clientY };
      }
      isDraggingTaskRef.current = false;
    },
    onDrag: (e: React.DragEvent<HTMLDivElement>) => {
      if (e.clientX !== 0 || e.clientY !== 0) {
        if (
          dragMouseStartRef.current &&
          (Math.abs(e.clientX - dragMouseStartRef.current.x) > 6 ||
            Math.abs(e.clientY - dragMouseStartRef.current.y) > 6)
        ) {
          isDraggingTaskRef.current = true;
        }
      }
    },
    onDragEnd: (e: React.DragEvent<HTMLDivElement>) => {
      const wasCancelledMicroDrag =
        e.dataTransfer?.dropEffect === 'none' && !isDraggingTaskRef.current;
      setDraggedTaskId(null);
      options?.onCleanup?.();
      setTimeout(() => {
        isDraggingTaskRef.current = false;
        dragMouseStartRef.current = null;
      }, 100);
      if (wasCancelledMicroDrag) {
        openTaskDetail(taskId);
      }
    },
  });

  useEffect(() => {
    const handler = () => setShowCreateModal(true);
    window.addEventListener('open-new-task', handler);
    return () => window.removeEventListener('open-new-task', handler);
  }, []);

  // Filters reset cleanly when opening /tasks so no tasks are silently hidden by stale sessionStorage filters
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [clientFilter, setClientFilter] = useState<string>('');
  const [categoryFilter, setCategoryFilter] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const autoAlignedCalendarMonthRef = useRef<boolean>(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const savedOpenId = sessionStorage.getItem('agencia_tasks_open_id');
      if (savedOpenId && !initialTaskId) {
        openTaskDetail(savedOpenId);
      }
    } catch {}
  }, []);

  // Selected Task for Detail Modal
  const [selectedTask, setSelectedTask] = useState<any | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const selectedTaskIdRef = useRef<string | null>(null);
  const openRequestSeqRef = useRef<number>(0);
  const pendingStatusRef = useRef<Record<string, TaskStatus>>({});
  const handledInitialTaskIdRef = useRef<string | null>(null);
  const [activeLateralImgIdx, setActiveLateralImgIdx] = useState(0);
  const [activeLateralVidIdx, setActiveLateralVidIdx] = useState(0);
  const [selectedMediaId, setSelectedMediaId] = useState<string | null>(null);
  const [draggedMediaId, setDraggedMediaId] = useState<string | null>(null);
  const [dragOverMediaId, setDragOverMediaId] = useState<string | null>(null);
  const [savingMediaOrder, setSavingMediaOrder] = useState(false);
  const previewSectionRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setActiveLateralImgIdx(0);
    setActiveLateralVidIdx(0);
    const mediaArr = selectedTask?.media || selectedTask?.media_links || [];
    if (mediaArr.length > 0 && mediaArr[0]?.id) {
      setSelectedMediaId(mediaArr[0].id);
    } else {
      setSelectedMediaId(null);
    }
  }, [selectedTask?.id]);

  // Media Viewer state
  const [mediaViewerState, setMediaViewerState] = useState<{ list: TaskMediaLink[]; index: number; isVertical?: boolean } | null>(null);

  // Floating Status Dropdown state
  const [statusMenuState, setStatusMenuState] = useState<{
    taskId: string;
    currentStatus: TaskStatus;
    x: number;
    y: number;
    openUpward: boolean;
  } | null>(null);

  // Hovered Day in Calendar View
  const [hoveredCalendarDate, setHoveredCalendarDate] = useState<string | null>(null);

  // Visible Fields in Tasks (Lista, Kanban, Calendário) persisted permanently in localStorage
  const [visibleFields, setVisibleFields] = useState<TaskDisplayFieldKey[]>(() => {
    if (typeof window !== 'undefined') {
      try {
        const raw = window.localStorage.getItem(TASK_DISPLAY_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) {
            return parsed as TaskDisplayFieldKey[];
          }
        }
      } catch {}
    }
    return DEFAULT_TASK_DISPLAY_FIELDS;
  });
  const [draftVisibleFields, setDraftVisibleFields] = useState<TaskDisplayFieldKey[]>(DEFAULT_TASK_DISPLAY_FIELDS);
  const [fieldsMenuState, setFieldsMenuState] = useState<{ x: number; y: number; openUpward: boolean } | null>(null);
  const [fieldsSavedToast, setFieldsSavedToast] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const userKey = currentUser?.id ? `${TASK_DISPLAY_STORAGE_KEY}_${currentUser.id}` : null;
      const raw = (userKey && window.localStorage.getItem(userKey)) || window.localStorage.getItem(TASK_DISPLAY_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          setVisibleFields(parsed as TaskDisplayFieldKey[]);
          setDraftVisibleFields(parsed as TaskDisplayFieldKey[]);
        }
      }
    } catch {}
  }, [currentUser?.id]);

  const showField = (key: TaskDisplayFieldKey) => visibleFields.includes(key);

  const handleSaveVisibleFields = () => {
    setVisibleFields(draftVisibleFields);
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(TASK_DISPLAY_STORAGE_KEY, JSON.stringify(draftVisibleFields));
        if (currentUser?.id) {
          window.localStorage.setItem(`${TASK_DISPLAY_STORAGE_KEY}_${currentUser.id}`, JSON.stringify(draftVisibleFields));
        }
      } catch {}
    }
    setFieldsMenuState(null);
    setFieldsSavedToast(true);
    setTimeout(() => setFieldsSavedToast(false), 2200);
  };

  // Column sorting persisted permanently in localStorage
  const [sortConfig, setSortConfig] = useState<TaskSortConfig | null>(() => {
    if (typeof window !== 'undefined') {
      try {
        return parseStoredTaskSort(window.localStorage.getItem(TASK_SORT_STORAGE_KEY));
      } catch {}
    }
    return null;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !currentUser?.id) return;
    try {
      const userKey = `${TASK_SORT_STORAGE_KEY}_${currentUser.id}`;
      const raw = window.localStorage.getItem(userKey) || window.localStorage.getItem(TASK_SORT_STORAGE_KEY);
      setSortConfig(parseStoredTaskSort(raw));
    } catch {}
  }, [currentUser?.id]);

  const handleColumnSortClick = (column: TaskSortColumn) => {
    let nextSort: TaskSortConfig | null;
    if (column === 'entrega') {
      // 1º clique: mais novo -> mais antigo ('desc'); 2º clique: mais antigo -> mais novo ('asc'); 3º clique: padrão (null)
      if (sortConfig?.column !== 'entrega') {
        nextSort = { column: 'entrega', direction: 'desc' };
      } else if (sortConfig.direction === 'desc') {
        nextSort = { column: 'entrega', direction: 'asc' };
      } else {
        nextSort = null;
      }
    } else {
      // Colunas de texto: 1º clique: A-Z ('asc'); 2º clique: Z-A ('desc'); 3º clique: padrão (null)
      if (sortConfig?.column !== column) {
        nextSort = { column, direction: 'asc' };
      } else if (sortConfig.direction === 'asc') {
        nextSort = { column, direction: 'desc' };
      } else {
        nextSort = null;
      }
    }

    setSortConfig(nextSort);
    if (typeof window !== 'undefined') {
      try {
        const userKey = currentUser?.id ? `${TASK_SORT_STORAGE_KEY}_${currentUser.id}` : null;
        if (nextSort) {
          const serialized = JSON.stringify(nextSort);
          window.localStorage.setItem(TASK_SORT_STORAGE_KEY, serialized);
          if (userKey) window.localStorage.setItem(userKey, serialized);
        } else {
          window.localStorage.removeItem(TASK_SORT_STORAGE_KEY);
          if (userKey) window.localStorage.removeItem(userKey);
        }
      } catch {}
    }
  };

  const getTaskStageInfo = (task: any): { isPreProd: boolean; label: 'Pré-produção' | 'Produção' } => {
    const st = (task?.status || '').toLowerCase();
    const isPreProd =
      task?.stage_type === 'pre_producao' ||
      st.includes('pré-produ') ||
      st.includes('pre-produ') ||
      st.includes('pré produ') ||
      st.includes('pre produ');
    return {
      isPreProd,
      label: isPreProd ? 'Pré-produção' : 'Produção',
    };
  };

  const getTaskClientAndCompany = (task: any) => {
    const clientObj = clients.find((c) => c.id === task.client_id);
    const personName = String((task as any).client_person_name || clientObj?.name || task.client_name || '').trim();
    const companyName = String(
      (task as any).client_company_name ||
        clientObj?.company_name ||
        clientObj?.trade_name ||
        clientObj?.corporate_name ||
        task.client_name ||
        ''
    ).trim();
    return { personName, companyName };
  };

  const formatClientCompanyDisplay = (task: any) => {
    const { personName, companyName } = getTaskClientAndCompany(task);
    const wantsClient = showField('cliente');
    const wantsCompany = showField('empresa');
    if (!wantsClient && !wantsCompany) return '';
    if (wantsClient && wantsCompany) {
      if (companyName && personName && companyName.toLowerCase() !== personName.toLowerCase()) {
        return `${companyName} • ${personName}`;
      }
      return companyName || personName || '';
    }
    if (wantsCompany) return companyName || personName || '';
    return personName || companyName || '';
  };

  // New Task Modal
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [isCreatingTask, setIsCreatingTask] = useState(false);
  const creatingTaskRef = useRef(false);
  const createEmptyMediaLink = () => ({
    id: 'link_' + Math.random().toString(36).substring(2, 9) + Date.now().toString(36),
    url: '',
    title: '',
    media_type: 'other',
  });
  const [newTask, setNewTask] = useState({
    name: '',
    description: '',
    client_id: '',
    category_id: '',
    start_date: '',
    delivery_date: '',
    value: 0,
    status: 'Não iniciada' as TaskStatus,
    stage_type: 'producao' as 'producao' | 'pre_producao',
    assignee_ids: [] as string[],
    visibility: 'grupo',
    calendar_id: '',
    media_links: [createEmptyMediaLink()],
    checklist: [] as TaskChecklistItem[],
  });
  const [newChecklistItemText, setNewChecklistItemText] = useState('');

  // Edit Task Modal
  const [showEditTaskModal, setShowEditTaskModal] = useState(false);
  const [editTaskForm, setEditTaskForm] = useState({
    name: '',
    description: '',
    client_id: '',
    category_id: '',
    start_date: '',
    delivery_date: '',
    value: 0,
    status: 'Não iniciada',
    visibility: 'grupo',
    calendar_id: '',
    assignee_ids: [] as string[],
    checklist: [] as TaskChecklistItem[],
  });
  const [editChecklistItemText, setEditChecklistItemText] = useState('');

  // Checklist inside Task Detail Modal
  const [detailChecklistItemText, setDetailChecklistItemText] = useState('');
  const [showDetailChecklistInput, setShowDetailChecklistInput] = useState(false);

  const getTaskChecklistStats = (task: any): { items: TaskChecklistItem[]; total: number; completed: number; allDone: boolean } => {
    if (!task) return { items: [], total: 0, completed: 0, allDone: false };
    let items: TaskChecklistItem[] = [];
    if (Array.isArray(task.checklist)) {
      items = task.checklist;
    } else if (typeof task.checklist === 'string' && task.checklist.trim()) {
      try {
        const parsed = JSON.parse(task.checklist);
        if (Array.isArray(parsed)) items = parsed;
      } catch {}
    }
    const total = items.length;
    const completed = items.filter((i) => i && i.completed).length;
    return { items, total, completed, allDone: total > 0 && completed === total };
  };

  const isNewTaskDirty = Boolean(
    newTask.name.trim() ||
    newTask.description.trim() ||
    newTask.client_id ||
    newTask.category_id ||
    newTask.start_date ||
    newTask.delivery_date ||
    newTask.value > 0 ||
    newTask.assignee_ids.length > 0 ||
    newTask.media_links.some((m) => m.url.trim() || m.title.trim()) ||
    newTask.checklist.length > 0 ||
    newChecklistItemText.trim()
  );

  const handleCloseCreateTaskModal = () => {
    if (isCreatingTask) return;
    const doClose = () => {
      setShowCreateModal(false);
      setNewChecklistItemText('');
      setNewTask({
        name: '',
        description: '',
        client_id: '',
        category_id: '',
        start_date: '',
        delivery_date: '',
        value: 0,
        status: 'Não iniciada',
        stage_type: 'producao',
        assignee_ids: [],
        visibility: 'grupo',
        calendar_id: '',
        media_links: [createEmptyMediaLink()],
        checklist: [],
      });
    };

    if (isNewTaskDirty) {
      setConfirmState({
        isOpen: true,
        title: 'Descartar nova tarefa?',
        message: 'Você possui dados preenchidos para a nova tarefa. Se fechar agora, todas as informações serão perdidas.',
        type: 'warning',
        confirmText: 'Descartar e Fechar',
        cancelText: 'Continuar Editando',
        onConfirm: () => {
          setConfirmState((prev: any) => ({ ...prev, isOpen: false }));
          doClose();
        },
      } as any);
      return;
    }
    doClose();
  };

  const [initialEditTaskState, setInitialEditTaskState] = useState('');
  const isEditTaskDirty = Boolean(initialEditTaskState && JSON.stringify(editTaskForm) !== initialEditTaskState);

  const handleCloseEditTaskModal = () => {
    if (isEditTaskDirty) {
      setConfirmState({
        isOpen: true,
        title: 'Descartar alterações?',
        message: 'Você possui alterações não salvas na tarefa. Se fechar agora, todas as alterações serão perdidas.',
        type: 'warning',
        confirmText: 'Descartar e Fechar',
        cancelText: 'Continuar Editando',
        onConfirm: () => {
          setConfirmState((prev: any) => ({ ...prev, isOpen: false }));
          setShowEditTaskModal(false);
        },
      } as any);
      return;
    }
    setShowEditTaskModal(false);
  };

  // Change request description modal
  const [showChangeRequestModal, setShowChangeRequestModal] = useState(false);
  const [changeDescription, setChangeDescription] = useState('');

  // New media modal inside task detail
  const [showAddMediaModal, setShowAddMediaModal] = useState(false);
  const [newMedia, setNewMedia] = useState({ title: '', url: '', description: '', media_type: 'other' });

  // Media management inside Edit Task modal
  const [editNewMedia, setEditNewMedia] = useState({ title: '', url: '', media_type: 'other' });
  const [addingEditMedia, setAddingEditMedia] = useState(false);
  const [removingMediaId, setRemovingMediaId] = useState<string | null>(null);

  // New comment input
  const [commentText, setCommentText] = useState('');

  // Assignees Dropdown States
  const [showCreateAssigneeDropdown, setShowCreateAssigneeDropdown] = useState(false);
  const [showEditAssigneeDropdown, setShowEditAssigneeDropdown] = useState(false);

  // Initial load
  useEffect(() => {
    fetchInitialData();
    const handleOpenCreate = () => setShowCreateModal(true);
    window.addEventListener('open-create-task', handleOpenCreate);
    if (typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('new') === 'true') {
      setShowCreateModal(true);
    }
    return () => window.removeEventListener('open-create-task', handleOpenCreate);
  }, []);

  const fetchInitialData = async () => {
    try {
      setLoading(true);
      const [userRes, tasksRes, clientsRes, catRes, usersRes, calRes] = await Promise.all([
        fetch('/api/auth/me', { cache: 'no-store' }),
        fetch('/api/tasks?limit=1000', { cache: 'no-store' }),
        fetch('/api/clients', { cache: 'no-store' }),
        fetch('/api/categories?type=tasks', { cache: 'no-store' }),
        fetch('/api/users', { cache: 'no-store' }),
        fetch('/api/custom-calendars', { cache: 'no-store' }),
      ]);

      if (userRes.ok) {
        const u = await userRes.json();
        setCurrentUser(u.user);
      }
      if (tasksRes.ok) {
        const t = await tasksRes.json();
        setTasks(t.tasks || t.data || []);
      }
      if (clientsRes.ok) {
        const c = await clientsRes.json();
        setClients(c.clients || c.data || []);
      }
      if (catRes.ok) {
        const ct = await catRes.json();
        setCategories(ct.task_categories || []);
      }
      if (usersRes.ok) {
        const usr = await usersRes.json();
        setUsers(usr.users || usr.data || []);
      }
      if (calRes && calRes.ok) {
        const cd = await calRes.json();
        setCustomCalendars(cd.data || []);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const closeTaskDetail = () => {
    selectedTaskIdRef.current = null;
    openRequestSeqRef.current += 1;
    setSelectedTask(null);
    setLoadingDetail(false);
    if (typeof window !== 'undefined') {
      try {
        sessionStorage.removeItem('agencia_tasks_open_id');
      } catch {}
      if (window.location.search.includes('id=')) {
        const url = new URL(window.location.href);
        url.searchParams.delete('id');
        window.history.replaceState({}, '', url.pathname + url.search);
      }
    }
  };

  // If initialTaskId provided in URL, open it once
  useEffect(() => {
    if (initialTaskId && handledInitialTaskIdRef.current !== initialTaskId) {
      handledInitialTaskIdRef.current = initialTaskId;
      openTaskDetail(initialTaskId);
    } else if (!initialTaskId) {
      handledInitialTaskIdRef.current = null;
    }
  }, [initialTaskId]);

  const applyTaskDetailData = (taskData: any, cleanId: string, originalId?: string) => {
    const normalizedMedia = taskData.media || taskData.media_links || [];
    const pendingStatus = pendingStatusRef.current[cleanId];
    const firstCover = normalizedMedia[0] || null;
    setSelectedMediaId((prevId) => {
      if (prevId && normalizedMedia.some((m: any) => m.id === prevId)) return prevId;
      return normalizedMedia[0]?.id || null;
    });
    setSelectedTask((prev: any) => {
      if (selectedTaskIdRef.current !== cleanId) return null;
      return {
        ...(prev || {}),
        ...taskData,
        ...(pendingStatus ? { status: pendingStatus } : {}),
        media: normalizedMedia,
        media_links: normalizedMedia,
      };
    });
    setTasks((prev) =>
      prev.map((t) =>
        t.id === cleanId || (originalId && t.id === originalId)
          ? {
              ...t,
              ...taskData,
              ...(pendingStatus ? { status: pendingStatus } : {}),
              media: normalizedMedia,
              media_links: normalizedMedia,
              media_links_count: normalizedMedia.length,
              cover_image_url: firstCover?.url || null,
              cover_media_type: firstCover?.media_type || null,
              cover_cache_key: Date.now(),
            }
          : t
      )
    );
  };

  const openTaskDetail = async (taskId: string) => {
    if (!taskId) return;
    const cleanId = taskId.toString().replace(/^task-/, '');
    selectedTaskIdRef.current = cleanId;
    const reqSeq = ++openRequestSeqRef.current;
    if (typeof window !== 'undefined') {
      try {
        sessionStorage.setItem('agencia_tasks_open_id', cleanId);
      } catch {}
    }

    // Abre instantaneamente com dados e mídias em cache local se existirem
    const cachedTask = tasks.find((t) => t.id === cleanId || t.id === taskId);
    if (cachedTask) {
      let normalizedMedia = (cachedTask as any).media || (cachedTask as any).media_links || [];
      if (normalizedMedia.length === 0 && (cachedTask as any).cover_image_url) {
        normalizedMedia = [
          {
            id: `cover_${cleanId}`,
            task_id: cleanId,
            url: (cachedTask as any).cover_image_url,
            media_type: (cachedTask as any).cover_media_type || detectMediaType((cachedTask as any).cover_image_url),
            title: 'Mídia da Tarefa',
          },
        ];
      }
      const pendingStatus = pendingStatusRef.current[cleanId];
      setSelectedMediaId(normalizedMedia[0]?.id || null);
      setSelectedTask({
        ...cachedTask,
        ...(pendingStatus ? { status: pendingStatus } : {}),
        media: normalizedMedia,
        media_links: normalizedMedia,
        comments: (cachedTask as any).comments || [],
        assignees: (cachedTask as any).assignees || [],
      });
    }

    try {
      setLoadingDetail(true);
      const res = await fetch(`/api/tasks/${cleanId}`, { cache: 'no-store' });
      if (selectedTaskIdRef.current !== cleanId || openRequestSeqRef.current !== reqSeq) {
        return;
      }
      if (res.ok) {
        const data = await res.json();
        if (selectedTaskIdRef.current !== cleanId || openRequestSeqRef.current !== reqSeq) {
          return;
        }
        applyTaskDetailData(data.task || data, cleanId, taskId);
      }
    } catch (err) {
      console.error('Erro ao abrir detalhes da tarefa:', err);
    } finally {
      if (selectedTaskIdRef.current === cleanId && openRequestSeqRef.current === reqSeq) {
        setLoadingDetail(false);
      }
    }
  };

  const refreshOpenTaskDetail = async (taskId: string) => {
    if (!taskId) return;
    const cleanId = taskId.toString().replace(/^task-/, '');
    if (selectedTaskIdRef.current !== cleanId) return;

    try {
      const res = await fetch(`/api/tasks/${cleanId}`, { cache: 'no-store' });
      if (selectedTaskIdRef.current !== cleanId) return;
      if (res.ok) {
        const data = await res.json();
        if (selectedTaskIdRef.current !== cleanId) return;
        applyTaskDetailData(data.task || data, cleanId, taskId);
      }
    } catch (err) {
      console.error('Erro ao atualizar detalhes da tarefa:', err);
    }
  };

  const handleUpdateStatus = async (taskId: string, newStatus: TaskStatus) => {
    if (!taskId) return;
    const cleanId = taskId.toString().replace(/^task-/, '');
    const previousTasks = tasks;
    pendingStatusRef.current[cleanId] = newStatus;

    // Atualização otimista imediata para resposta visual instantânea
    setTasks(prev => prev.map(t => (t.id === taskId || t.id === cleanId) ? { ...t, status: newStatus } : t));
    if (selectedTaskIdRef.current === cleanId) {
      setSelectedTask((prev: any) => (prev && (prev.id === taskId || prev.id === cleanId)) ? { ...prev, status: newStatus } : prev);
    }

    try {
      const res = await fetch(`/api/tasks/${cleanId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      });
      if (!res.ok) {
        if (pendingStatusRef.current[cleanId] === newStatus) {
          delete pendingStatusRef.current[cleanId];
        }
        setTasks(previousTasks);
      } else {
        const data = await res.json().catch(() => null);
        const updatedTask = data?.task;
        if (pendingStatusRef.current[cleanId] === newStatus) {
          delete pendingStatusRef.current[cleanId];
        }
        if (updatedTask) {
          setTasks(prev => prev.map(t => (t.id === taskId || t.id === cleanId) ? { ...t, ...updatedTask, status: newStatus } : t));
          if (selectedTaskIdRef.current === cleanId) {
            setSelectedTask((prev: any) => {
              if (!prev || selectedTaskIdRef.current !== cleanId) return null;
              return { ...prev, ...updatedTask, status: newStatus };
            });
          }
        }
      }
    } catch (err) {
      console.error(err);
      if (pendingStatusRef.current[cleanId] === newStatus) {
        delete pendingStatusRef.current[cleanId];
      }
      setTasks(previousTasks);
    }
  };

  const handleUpdateTaskDeliveryDate = async (taskId: string, newDeliveryDate: string) => {
    if (!taskId || !newDeliveryDate || currentUser?.role === 'CLIENTE') return;
    const cleanId = taskId.toString().replace(/^task-/, '');
    const targetTask = tasks.find((t) => t.id === taskId || t.id === cleanId);
    if (!targetTask) return;

    const currentDelivery = String(targetTask.delivery_date || (targetTask as any).due_date || '')
      .split('T')[0]
      .split(' ')[0];
    const currentStart = String(targetTask.start_date || '')
      .split('T')[0]
      .split(' ')[0];
    const needsStartAdjustment = Boolean(currentStart && newDeliveryDate < currentStart);

    if (currentDelivery === newDeliveryDate && !needsStartAdjustment) return;

    const previousTasks = tasks;
    const payload: Record<string, any> = {
      delivery_date: newDeliveryDate,
      ...(needsStartAdjustment ? { start_date: newDeliveryDate } : {}),
    };

    // Atualização otimista imediata na visualização de calendário
    setTasks((prev) =>
      prev.map((t) =>
        t.id === taskId || t.id === cleanId
          ? {
              ...t,
              delivery_date: newDeliveryDate,
              due_date: newDeliveryDate,
              ...(needsStartAdjustment ? { start_date: newDeliveryDate } : {}),
            }
          : t
      )
    );
    if (selectedTaskIdRef.current === cleanId) {
      setSelectedTask((prev: any) =>
        prev && (prev.id === taskId || prev.id === cleanId)
          ? {
              ...prev,
              delivery_date: newDeliveryDate,
              due_date: newDeliveryDate,
              ...(needsStartAdjustment ? { start_date: newDeliveryDate } : {}),
            }
          : prev
      );
    }

    try {
      const res = await fetch(`/api/tasks/${cleanId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        setTasks(previousTasks);
      } else {
        const data = await res.json().catch(() => null);
        const updatedTask = data?.task;
        if (updatedTask) {
          setTasks((prev) =>
            prev.map((t) =>
              t.id === taskId || t.id === cleanId
                ? {
                    ...t,
                    ...updatedTask,
                    delivery_date: newDeliveryDate,
                    due_date: newDeliveryDate,
                    ...(needsStartAdjustment ? { start_date: newDeliveryDate } : {}),
                  }
                : t
            )
          );
          if (selectedTaskIdRef.current === cleanId) {
            setSelectedTask((prev: any) => {
              if (!prev || selectedTaskIdRef.current !== cleanId) return null;
              return {
                ...prev,
                ...updatedTask,
                delivery_date: newDeliveryDate,
                due_date: newDeliveryDate,
                ...(needsStartAdjustment ? { start_date: newDeliveryDate } : {}),
              };
            });
          }
        }
      }
    } catch (err) {
      console.error('Erro ao atualizar data final da tarefa:', err);
      setTasks(previousTasks);
    }
  };

  const handleSaveDetailChecklist = async (taskId: string, nextChecklist: TaskChecklistItem[]) => {
    if (!taskId) return;
    const cleanId = taskId.toString().replace(/^task-/, '');
    const total = nextChecklist.length;
    const completed = nextChecklist.filter((i) => i.completed).length;

    // Optimistic update on selectedTask and tasks list
    setSelectedTask((prev: any) =>
      prev && (prev.id === taskId || prev.id === cleanId)
        ? { ...prev, checklist: nextChecklist, checklist_total: total, checklist_completed: completed }
        : prev
    );
    setTasks((prev) =>
      prev.map((t) =>
        t.id === taskId || t.id === cleanId
          ? { ...t, checklist: nextChecklist, checklist_total: total, checklist_completed: completed }
          : t
      )
    );

    try {
      const res = await fetch(`/api/tasks/${cleanId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ checklist: nextChecklist }),
      });
      if (res.ok) {
        const data = await res.json().catch(() => null);
        if (data?.task) {
          setTasks((prev) =>
            prev.map((t) =>
              t.id === taskId || t.id === cleanId
                ? { ...t, ...data.task, checklist: nextChecklist, checklist_total: total, checklist_completed: completed }
                : t
            )
          );
        }
      }
    } catch (err) {
      console.error('Erro ao salvar checklist da tarefa:', err);
    }
  };

  const handleAddDetailChecklistItem = async () => {
    if (!selectedTask || !detailChecklistItemText.trim()) return;
    const currentItems = getTaskChecklistStats(selectedTask).items;
    const newItem: TaskChecklistItem = {
      id: 'chk_' + Math.random().toString(36).substring(2, 9) + Date.now().toString(36),
      text: detailChecklistItemText.trim(),
      completed: false,
    };
    const nextChecklist = [...currentItems, newItem];
    setDetailChecklistItemText('');
    await handleSaveDetailChecklist(selectedTask.id, nextChecklist);
  };

  const handleToggleDetailChecklistItem = async (itemId: string) => {
    if (!selectedTask) return;
    const currentItems = getTaskChecklistStats(selectedTask).items;
    const nextChecklist = currentItems.map((item) =>
      item.id === itemId ? { ...item, completed: !item.completed } : item
    );
    await handleSaveDetailChecklist(selectedTask.id, nextChecklist);
  };

  const handleRemoveDetailChecklistItem = async (itemId: string) => {
    if (!selectedTask) return;
    const currentItems = getTaskChecklistStats(selectedTask).items;
    const nextChecklist = currentItems.filter((item) => item.id !== itemId);
    await handleSaveDetailChecklist(selectedTask.id, nextChecklist);
  };

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (creatingTaskRef.current || isCreatingTask) return;
    if (!newTask.name || !newTask.client_id) return;

    creatingTaskRef.current = true;
    setIsCreatingTask(true);

    const finalChecklist = [...(newTask.checklist || [])];
    if (newChecklistItemText.trim()) {
      finalChecklist.push({
        id: 'chk_' + Math.random().toString(36).substring(2, 9) + Date.now().toString(36),
        text: newChecklistItemText.trim(),
        completed: false,
      });
    }

    const validMediaLinks = (newTask.media_links || [])
      .filter((m) => m.url && m.url.trim())
      .map((m) => ({
        url: m.url.trim(),
        title: (m.title || '').trim(),
        media_type: m.media_type || 'other',
      }));

    try {
      const resolvedStatus =
        newTask.stage_type === 'pre_producao'
          ? 'Pré-produção'
          : (newTask.status && newTask.status !== 'Pré-produção' ? newTask.status : 'Não iniciada');

      const res = await fetch('/api/tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({
          ...newTask,
          media_links: validMediaLinks,
          status: resolvedStatus,
          checklist: finalChecklist,
        }),
      });
      if (res.ok) {
        setShowCreateModal(false);
        setNewChecklistItemText('');
        setNewTask({
          name: '',
          description: '',
          client_id: '',
          category_id: '',
          start_date: '',
          delivery_date: '',
          value: 0,
          status: 'Não iniciada',
          stage_type: 'producao',
          visibility: 'grupo',
          calendar_id: '',
          assignee_ids: [],
          media_links: [createEmptyMediaLink()],
          checklist: [],
        });
        // Reload tasks
        const tRes = await fetch('/api/tasks?limit=1000', { credentials: 'same-origin', cache: 'no-store' });
        if (tRes.ok) {
          const t = await tRes.json();
          setTasks(t.tasks || t.data || []);
        }
      } else {
        const errData = await res.json().catch(() => ({}));
        if (res.status === 401) {
          alert('Sua sessão expirou. Redirecionando para o login...');
          window.location.href = '/login';
          return;
        }
        alert(errData.error || 'Erro ao criar tarefa.');
      }
    } catch (err) {
      console.error(err);
      alert('Erro de conexão ao criar tarefa.');
    } finally {
      creatingTaskRef.current = false;
      setIsCreatingTask(false);
    }
  };

  const openEditTask = (task: any) => {
    const existingChecklist = getTaskChecklistStats(task).items;
    const formState = {
      name: task.name || task.title || '',
      description: task.description || '',
      client_id: task.client_id || '',
      category_id: task.category_id || '',
      start_date: (task.start_date || '').split('T')[0],
      delivery_date: (task.delivery_date || task.due_date || '').split('T')[0],
      value: task.value || 0,
      status: task.status || 'Não iniciada',
      assignee_ids: task.assignees ? task.assignees.map((a: any) => a.id) : [],
      visibility: task.visibility || 'grupo',
      calendar_id: task.calendar_id || '',
      checklist: existingChecklist,
    };
    setEditTaskForm(formState);
    setInitialEditTaskState(JSON.stringify(formState));
    setEditChecklistItemText('');
    setEditNewMedia({ title: '', url: '', media_type: 'other' });
    setShowEditTaskModal(true);
  };

  const handleUpdateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTask || !editTaskForm.name || !editTaskForm.client_id) return;

    try {
      const cleanId = (selectedTask.id || '').toString().replace(/^task-/, '');

      const finalChecklist = [...(editTaskForm.checklist || [])];
      if (editChecklistItemText.trim()) {
        finalChecklist.push({
          id: 'chk_' + Math.random().toString(36).substring(2, 9) + Date.now().toString(36),
          text: editChecklistItemText.trim(),
          completed: false,
        });
      }

      // Se o usuário digitou/colou uma mídia nova no modal de edição e clicou direto em Salvar Alterações, adiciona automaticamente
      if (editNewMedia.url?.trim()) {
        await submitTaskMediaLink(cleanId, {
          url: editNewMedia.url,
          title: editNewMedia.title,
          media_type: editNewMedia.media_type,
        });
        setEditNewMedia({ title: '', url: '', media_type: 'other' });
      }

      const res = await fetch(`/api/tasks/${cleanId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...editTaskForm,
          checklist: finalChecklist,
        }),
      });

      if (res.ok) {
        setShowEditTaskModal(false);
        setEditChecklistItemText('');
        await refreshOpenTaskDetail(cleanId);
        const tRes = await fetch('/api/tasks?limit=1000', { cache: 'no-store' });
        if (tRes.ok) {
          const t = await tRes.json();
          setTasks(t.tasks || t.data || []);
        }
      } else {
        const err = await res.json();
        alert(err.error || 'Erro ao atualizar tarefa.');
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleApprove = async () => {
    if (!selectedTask) return;
    try {
      const res = await fetch(`/api/tasks/${selectedTask.id}/approve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'approve' }),
      });
      if (res.ok) {
        refreshOpenTaskDetail(selectedTask.id);
        setTasks(prev => prev.map(t => t.id === selectedTask.id ? { ...t, status: 'Aprovada' } : t));
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleRequestChange = async () => {
    if (!selectedTask || !changeDescription.trim()) return;
    try {
      const res = await fetch(`/api/tasks/${selectedTask.id}/approve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'request_change', description: changeDescription }),
      });
      if (res.ok) {
        setShowChangeRequestModal(false);
        setChangeDescription('');
        refreshOpenTaskDetail(selectedTask.id);
        setTasks(prev => prev.map(t => t.id === selectedTask.id ? { ...t, status: 'Em alteração' } : t));
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteTask = async () => {
    if (!selectedTask) return;
    const isCollab = currentUser?.role === 'COLABORADOR';

    if (isCollab) {
      const reason = prompt('Informe o motivo da solicitação de exclusão para o Administrador:');
      if (!reason) return;

      const res = await fetch(`/api/tasks/${selectedTask.id}/deletion-request`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'request', reason }),
      });
      if (res.ok) {
        alert('Solicitação de exclusão enviada ao Administrador.');
        refreshOpenTaskDetail(selectedTask.id);
        setTasks(prev => prev.map(t => t.id === selectedTask.id ? { ...t, deletion_request_status: 'pending' } : t));
      }
    } else {
      setConfirmState({
        isOpen: true,
        title: 'Confirmar Exclusão',
        message: 'Deseja realmente excluir esta tarefa permanentemente?',
        type: 'danger',
        onConfirm: async () => {
          setConfirmState(prev => ({ ...prev, isOpen: false }));
          const res = await fetch(`/api/tasks/${selectedTask.id}`, { method: 'DELETE' });
          if (res.ok) {
            closeTaskDetail();
            setTasks(prev => prev.filter(t => t.id !== selectedTask.id));
          }
        }
      });
    }
  };

  const submitTaskMediaLink = async (
    cleanId: string,
    payload: { url: string; title?: string; description?: string; media_type?: string }
  ) => {
    const detectedType =
      payload.media_type && payload.media_type !== 'other'
        ? payload.media_type
        : detectMediaType(payload.url);

    const titleToSend =
      payload.title?.trim() ||
      extractMediaFileName(payload.url, detectedType);

    const res = await fetch(`/api/tasks/${cleanId}/media`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        url: payload.url.trim(),
        title: titleToSend,
        ...(payload.description !== undefined ? { description: payload.description } : {}),
        media_type: detectedType,
      }),
    });

    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      return { ok: false as const, error: errData.error || 'Erro ao adicionar link de mídia.' };
    }

    const data = await res.json().catch(() => ({}));
    const created = data.media;
    if (created) {
      setSelectedMediaId(created.id);
      setSelectedTask((prev: any) => {
        if (!prev) return null;
        const prevList = (prev.media || prev.media_links || []).filter((m: any) => !String(m.id).startsWith('cover_'));
        const nextList = [...prevList, created];
        return { ...prev, media: nextList, media_links: nextList };
      });
      setTasks((prev) =>
        prev.map((t) => {
          if (t.id === cleanId || t.id === selectedTask?.id) {
            const prevList = ((t as any).media || (t as any).media_links || []).filter((m: any) => !String(m.id).startsWith('cover_'));
            const nextList = [...prevList, created];
            const firstCover = nextList[0] || null;
            return {
              ...t,
              media: nextList,
              media_links: nextList,
              media_links_count: nextList.length,
              cover_cache_key: Date.now(),
              ...(firstCover ? { cover_image_url: firstCover.url, cover_media_type: firstCover.media_type } : {}),
            } as any;
          }
          return t;
        })
      );
    }

    return { ok: true as const };
  };

  const handleAddMedia = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTask || !newMedia.url?.trim()) return;

    try {
      const cleanId = (selectedTask.id || '').toString().replace(/^task-/, '');
      const result = await submitTaskMediaLink(cleanId, {
        url: newMedia.url,
        title: newMedia.title,
        description: newMedia.description,
        media_type: newMedia.media_type,
      });

      if (result.ok) {
        setShowAddMediaModal(false);
        setNewMedia({ title: '', url: '', description: '', media_type: 'other' });
        await refreshOpenTaskDetail(cleanId);
      } else {
        alert(result.error);
      }
    } catch (err) {
      console.error(err);
      alert('Erro ao conectar com o servidor para adicionar mídia.');
    }
  };

  const handleAddMediaInEdit = async () => {
    if (!selectedTask || !editNewMedia.url?.trim() || addingEditMedia) return;

    try {
      setAddingEditMedia(true);
      const cleanId = (selectedTask.id || '').toString().replace(/^task-/, '');
      const result = await submitTaskMediaLink(cleanId, {
        url: editNewMedia.url,
        title: editNewMedia.title,
        media_type: editNewMedia.media_type,
      });

      if (result.ok) {
        setEditNewMedia({ title: '', url: '', media_type: 'other' });
        await refreshOpenTaskDetail(cleanId);
      } else {
        alert(result.error);
      }
    } catch (err) {
      console.error(err);
      alert('Erro ao conectar com o servidor para adicionar mídia.');
    } finally {
      setAddingEditMedia(false);
    }
  };

  const handleDeleteMedia = async (mediaId: string) => {
    if (!selectedTask || !mediaId) return;

    const cleanId = (selectedTask.id || '').toString().replace(/^task-/, '');
    const previousMedia = selectedTask.media || selectedTask.media_links || [];
    const updatedMedia = previousMedia.filter((m: any) => m.id !== mediaId);
    const nextCover = updatedMedia[0] || null;

    // Atualização otimista imediata na tarefa selecionada e na lista
    setRemovingMediaId(mediaId);
    if (selectedMediaId === mediaId) {
      setSelectedMediaId(updatedMedia[0]?.id || null);
    }
    setSelectedTask((prev: any) =>
      prev ? { ...prev, media: updatedMedia, media_links: updatedMedia } : null
    );
    setTasks((prev) =>
      prev.map((t) =>
        t.id === cleanId || t.id === selectedTask.id
          ? ({
              ...t,
              media: updatedMedia,
              media_links: updatedMedia,
              media_links_count: updatedMedia.length,
              cover_image_url: nextCover?.url || null,
              cover_media_type: nextCover?.media_type || null,
              cover_cache_key: Date.now(),
            } as any)
          : t
      )
    );

    if (String(mediaId).startsWith('cover_')) {
      setRemovingMediaId(null);
      return;
    }

    try {
      const res = await fetch(`/api/tasks/${cleanId}/media/${mediaId}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        await refreshOpenTaskDetail(cleanId);
      } else {
        const errData = await res.json().catch(() => ({}));
        alert(errData.error || 'Erro ao remover mídia.');
        await refreshOpenTaskDetail(cleanId);
      }
    } catch (err) {
      console.error(err);
      alert('Erro de conexão ao excluir mídia.');
      await refreshOpenTaskDetail(cleanId);
    } finally {
      setRemovingMediaId(null);
    }
  };

  const handleReorderMedia = async (sourceId: string, targetId: string) => {
    if (!selectedTask || !sourceId || !targetId || sourceId === targetId) return;
    if (currentUser?.role === 'CLIENTE') return;

    const cleanId = (selectedTask.id || '').toString().replace(/^task-/, '');
    const previousMedia: TaskMediaLink[] = selectedTask.media || selectedTask.media_links || [];
    const fromIndex = previousMedia.findIndex((m) => m.id === sourceId);
    const toIndex = previousMedia.findIndex((m) => m.id === targetId);
    if (fromIndex === -1 || toIndex === -1) return;

    const reordered = [...previousMedia];
    const [moved] = reordered.splice(fromIndex, 1);
    reordered.splice(toIndex, 0, moved);
    const withSortOrder = reordered.map((m, idx) => ({ ...m, sort_order: idx }));

    const firstCover = withSortOrder[0] || null;

    // Atualização otimista imediata na visualização da tarefa e na lista
    setSelectedTask((prev: any) =>
      prev
        ? {
            ...prev,
            media: withSortOrder,
            media_links: withSortOrder,
            cover_cache_key: Date.now(),
            ...(firstCover ? { cover_image_url: firstCover.url, cover_media_type: firstCover.media_type } : {}),
          }
        : null
    );
    setTasks((prev) =>
      prev.map((t) =>
        t.id === cleanId || t.id === selectedTask.id
          ? ({
              ...t,
              media: withSortOrder,
              media_links: withSortOrder,
              cover_cache_key: Date.now(),
              ...(firstCover ? { cover_image_url: firstCover.url, cover_media_type: firstCover.media_type } : {}),
            } as any)
          : t
      )
    );

    const orderedIds = withSortOrder
      .filter((m) => !String(m.id).startsWith('cover_'))
      .map((m) => m.id);
    if (orderedIds.length === 0) return;

    try {
      setSavingMediaOrder(true);
      const res = await fetch(`/api/tasks/${cleanId}/media`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderedIds }),
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || 'Erro ao salvar ordem das mídias.');
      }
    } catch (err: any) {
      console.error(err);
      // Reverter em caso de erro
      setSelectedTask((prev: any) =>
        prev ? { ...prev, media: previousMedia, media_links: previousMedia } : null
      );
      setTasks((prev) =>
        prev.map((t) =>
          t.id === cleanId || t.id === selectedTask.id
            ? ({ ...t, media: previousMedia, media_links: previousMedia } as any)
            : t
        )
      );
      alert(err?.message || 'Erro de conexão ao salvar nova sequência.');
    } finally {
      setSavingMediaOrder(false);
    }
  };

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTask || !commentText.trim()) return;

    try {
      const res = await fetch(`/api/tasks/${selectedTask.id}/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: commentText, type: 'comment' }),
      });
      if (res.ok) {
        setCommentText('');
        refreshOpenTaskDetail(selectedTask.id);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Calendar View month state persisted in sessionStorage across F5 / refresh
  const [currentMonthISO, setCurrentMonthISO] = useSessionState<string>(
    'agencia_tasks_calendar_month',
    new Date().toISOString()
  );
  const currentMonthDate = new Date(currentMonthISO);
  const setCurrentMonthDate = (d: Date) => setCurrentMonthISO(d.toISOString());

  const prevMonth = () => {
    setCurrentMonthDate(new Date(currentMonthDate.getFullYear(), currentMonthDate.getMonth() - 1, 1));
  };

  const nextMonth = () => {
    setCurrentMonthDate(new Date(currentMonthDate.getFullYear(), currentMonthDate.getMonth() + 1, 1));
  };

  const todayMonth = () => {
    setCurrentMonthDate(new Date());
  };

  const getTaskStatusBadgeStyle = (status: string) => {
    switch (status) {
      case 'Concluída':
      case 'Finalizada':
        return 'bg-emerald-100 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800 font-semibold';
      case 'Aprovada':
        return 'bg-blue-100 dark:bg-blue-950/40 text-blue-800 dark:text-blue-300 border border-blue-300 dark:border-blue-800 font-semibold';
      case 'Em aprovação':
        return 'bg-purple-100 dark:bg-purple-950/40 text-purple-800 dark:text-purple-300 border border-purple-300 dark:border-purple-800 font-semibold';
      case 'Em alteração':
        return 'bg-amber-100 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-800 font-semibold';
      case 'Em produção':
        return 'bg-yellow-100 dark:bg-yellow-950/40 text-yellow-800 dark:text-yellow-300 border border-yellow-300 dark:border-yellow-800 font-semibold';
      case 'Pré-produção':
        return 'bg-indigo-100 dark:bg-indigo-950/40 text-indigo-800 dark:text-indigo-300 border border-indigo-300 dark:border-indigo-800 font-semibold';
      case 'Atrasada':
      case 'Atrasado':
        return 'bg-red-100 dark:bg-red-950/40 text-red-800 dark:text-red-300 border border-red-300 dark:border-red-800 font-semibold';
      case 'Não iniciada':
      default:
        return 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 font-semibold';
    }
  };

  const getCategoryTextColor = (hexColor?: string) => {
    if (!hexColor || !hexColor.startsWith('#')) return '#ffffff';
    try {
      let hex = hexColor.replace('#', '');
      if (hex.length === 3) {
        hex = hex.split('').map((c) => c + c).join('');
      }
      const r = parseInt(hex.substring(0, 2), 16) || 0;
      const g = parseInt(hex.substring(2, 4), 16) || 0;
      const b = parseInt(hex.substring(4, 6), 16) || 0;
      const yiq = (r * 299 + g * 587 + b * 114) / 1000;
      return yiq >= 165 ? '#1e293b' : '#ffffff';
    } catch {
      return '#ffffff';
    }
  };

  const getStatusDotColor = (status: string) => {
    switch (status) {
      case 'Concluída':
      case 'Finalizada':
        return 'bg-emerald-500 text-white';
      case 'Aprovada':
        return 'bg-blue-500 text-white';
      case 'Em aprovação':
        return 'bg-purple-500 text-white';
      case 'Em alteração':
        return 'bg-amber-500 text-white';
      case 'Em produção':
        return 'bg-yellow-500 text-white';
      case 'Pré-produção':
        return 'bg-indigo-500 text-white';
      case 'Atrasada':
        return 'bg-red-500 text-white';
      case 'Não iniciada':
      default:
        return 'bg-slate-400 text-white';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Concluída':
      case 'Finalizada':
        return { bg: 'bg-emerald-50 dark:bg-emerald-950/30', border: 'border-emerald-300 dark:border-emerald-800', text: 'text-emerald-700 dark:text-emerald-300', badge: 'bg-emerald-100 dark:bg-emerald-900/60 text-emerald-800 dark:text-emerald-200 font-bold' };
      case 'Aprovada':
        return { bg: 'bg-blue-50 dark:bg-blue-950/30', border: 'border-blue-300 dark:border-blue-800', text: 'text-blue-700 dark:text-blue-300', badge: 'bg-blue-100 dark:bg-blue-900/60 text-blue-800 dark:text-blue-200 font-bold' };
      case 'Em aprovação':
        return { bg: 'bg-purple-50 dark:bg-purple-950/30', border: 'border-purple-300 dark:border-purple-800', text: 'text-purple-700 dark:text-purple-300', badge: 'bg-purple-100 dark:bg-purple-900/60 text-purple-800 dark:text-purple-200 font-bold' };
      case 'Em alteração':
        return { bg: 'bg-amber-50 dark:bg-amber-950/30', border: 'border-amber-300 dark:border-amber-800', text: 'text-amber-700 dark:text-amber-300', badge: 'bg-amber-100 dark:bg-amber-900/60 text-amber-800 dark:text-amber-200 font-bold' };
      case 'Em produção':
        return { bg: 'bg-yellow-50 dark:bg-yellow-950/30', border: 'border-yellow-300 dark:border-yellow-800', text: 'text-yellow-700 dark:text-yellow-300', badge: 'bg-yellow-100 dark:bg-yellow-900/60 text-yellow-800 dark:text-yellow-200 font-bold' };
      case 'Pré-produção':
        return { bg: 'bg-indigo-50 dark:bg-indigo-950/30', border: 'border-indigo-300 dark:border-indigo-800', text: 'text-indigo-700 dark:text-indigo-300', badge: 'bg-indigo-100 dark:bg-indigo-900/60 text-indigo-800 dark:text-indigo-200 font-bold' };
      default:
        return { bg: 'bg-slate-50 dark:bg-slate-800/40', border: 'border-slate-300 dark:border-slate-700', text: 'text-slate-700 dark:text-slate-300', badge: 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-bold' };
    }
  };

  const filterParam = searchParams.get('filter'); // 'abertas' | 'aprovacao' | 'atrasadas'
  const todayStr = new Date().toISOString().split('T')[0];

  const isTaskOverdue = (t: any) => {
    const s = (t.status || '').toLowerCase();
    if (s.includes('atrasad')) return true;

    const isConcluded = s.includes('conclu') || s.includes('aprovad');

    // Rule: Quando a tarefa é finalizada/concluída e tem valor, se não foi marcado como pago, entra como atrasada
    if (isConcluded) {
      if ((t.value && Number(t.value) > 0) || t.financial_id) {
        if (!t.financial_status || t.financial_status.toLowerCase() !== 'pago') {
          return true;
        }
      }
      return false;
    }

    // Rule: Não concluída e data de vencimento anterior a hoje
    if (!t.delivery_date) return false;
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const [y, m, d] = String(t.delivery_date).split('T')[0].split('-').map(Number);
    if (!y || !m || !d) return false;
    const delivery = new Date(y, m - 1, d);
    return delivery.getTime() < today.getTime();
  };

  const normalizeTaskStatusToColumn = (status?: string | null): TaskStatus => {
    const s = (status || '').trim().toLowerCase();
    if (s.includes('pré-produ') || s.includes('pre-produ') || s.includes('pré produ') || s.includes('pre produ')) return 'Pré-produção';
    if (s.includes('conclu') || s.includes('finaliz')) return 'Concluída';
    if (s === 'aprovada' || s === 'aprovado' || s.includes('aprovad')) return 'Aprovada';
    if (s.includes('aprova')) return 'Em aprovação';
    if (s.includes('altera') || s.includes('revis')) return 'Em alteração';
    if (s.includes('produ') || s.includes('andamento')) return 'Em produção';
    return 'Não iniciada';
  };

  // Filter & sort tasks (memoized to avoid re-running on unrelated UI hovers/renders)
  const filteredTasks = useMemo(() => {
    const list = tasks.filter((t) => {
      const normStatus = normalizeTaskStatusToColumn(t.status);
      if (filterParam === 'abertas') {
        if (normStatus === 'Concluída' || normStatus === 'Aprovada') return false;
      } else if (filterParam === 'aprovacao') {
        if (normStatus !== 'Em aprovação' && normStatus !== 'Pré-produção') return false;
      } else if (filterParam === 'atrasadas') {
        if (!isTaskOverdue(t)) return false;
      }

      if (statusFilter && normStatus !== statusFilter && t.status !== statusFilter) return false;
      if (clientFilter && t.client_id !== clientFilter) return false;
      if (categoryFilter) {
        const catObj = categories.find((c) => c.id === categoryFilter);
        const matchesCatId = t.category_id === categoryFilter;
        const matchesCatName = Boolean(
          catObj?.name &&
            ((t.category_name && t.category_name.toLowerCase() === catObj.name.toLowerCase()) ||
              (t.category_id && t.category_id.toLowerCase() === catObj.name.toLowerCase()))
        );
        if (!matchesCatId && !matchesCatName) return false;
      }
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        return (t.name || '').toLowerCase().includes(q) || Boolean(t.client_name && t.client_name.toLowerCase().includes(q));
      }
      return true;
    });

    const getSortTextValue = (task: any, column: Exclude<TaskSortColumn, 'entrega'>): string => {
      switch (column) {
        case 'tipo':
          return getTaskStageInfo(task).label;
        case 'empresa': {
          const { personName, companyName } = getTaskClientAndCompany(task);
          return companyName || personName || '';
        }
        case 'status':
          return String(task.status || '').trim();
        case 'categoria': {
          const catObj = categories.find((c) => c.id === task.category_id || c.name === task.category_name);
          return String(task.category_name || catObj?.name || '').trim();
        }
      }
    };

    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const ONE_DAY = 1000 * 60 * 60 * 24;

    list.sort((a, b) => {
      const compareByName = () => (a.name || '').localeCompare(b.name || '', 'pt-BR', { sensitivity: 'base' });

      if (sortConfig) {
        if (sortConfig.column === 'entrega') {
          const rawDateA = a.delivery_date || (a as any).due_date;
          const rawDateB = b.delivery_date || (b as any).due_date;
          if (!rawDateA && !rawDateB) return compareByName();
          if (!rawDateA) return 1;
          if (!rawDateB) return -1;

          const timeA = new Date(String(rawDateA).split('T')[0] + 'T00:00:00').getTime();
          const timeB = new Date(String(rawDateB).split('T')[0] + 'T00:00:00').getTime();
          if (Number.isNaN(timeA) && Number.isNaN(timeB)) return compareByName();
          if (Number.isNaN(timeA)) return 1;
          if (Number.isNaN(timeB)) return -1;

          if (timeA !== timeB) {
            return sortConfig.direction === 'desc' ? timeB - timeA : timeA - timeB;
          }
          return compareByName();
        }

        const valA = getSortTextValue(a, sortConfig.column);
        const valB = getSortTextValue(b, sortConfig.column);
        if (!valA && !valB) return compareByName();
        if (!valA) return 1;
        if (!valB) return -1;

        const cmp = valA.localeCompare(valB, 'pt-BR', { sensitivity: 'base' });
        if (cmp !== 0) {
          return sortConfig.direction === 'asc' ? cmp : -cmp;
        }
        return compareByName();
      }

      const rawDateA = a.delivery_date || (a as any).due_date;
      const rawDateB = b.delivery_date || (b as any).due_date;

      if (!rawDateA && !rawDateB) return (a.name || '').localeCompare(b.name || '');
      if (!rawDateA) return 1;
      if (!rawDateB) return -1;

      const timeA = new Date(rawDateA.split('T')[0] + 'T00:00:00').getTime();
      const timeB = new Date(rawDateB.split('T')[0] + 'T00:00:00').getTime();

      const diffDaysA = Math.round((timeA - today) / ONE_DAY);
      const diffDaysB = Math.round((timeB - today) / ONE_DAY);

      const getScore = (diff: number, task: any) => {
        const isDone = (task.status || '').toLowerCase().includes('conclu') || (task.status || '').toLowerCase().includes('aprovad');
        if (isDone && diff < 0) return 100000 + Math.abs(diff);
        if (diff < 0) return Math.abs(diff) - 0.5;
        return diff;
      };

      const scoreA = getScore(diffDaysA, a);
      const scoreB = getScore(diffDaysB, b);

      if (scoreA !== scoreB) {
        return scoreA - scoreB;
      }

      return (a.name || '').localeCompare(b.name || '');
    });

    return list;
  }, [tasks, filterParam, statusFilter, clientFilter, categoryFilter, categories, searchQuery, sortConfig]);

  // Se o mês atual do calendário não possuir nenhuma tarefa, mas houver tarefas em outro mês, alinha automaticamente o calendário na primeira carga
  useEffect(() => {
    if (autoAlignedCalendarMonthRef.current || tasks.length === 0) return;
    autoAlignedCalendarMonthRef.current = true;
    const curY = currentMonthDate.getFullYear();
    const curM = String(currentMonthDate.getMonth() + 1).padStart(2, '0');
    const curPrefix = `${curY}-${curM}`;
    const hasTaskInCurrentMonth = tasks.some((t) => {
      const d = String(t.delivery_date || t.start_date || (t as any).due_date || t.created_at || '').split('T')[0].split(' ')[0];
      return d.startsWith(curPrefix);
    });
    if (!hasTaskInCurrentMonth) {
      const taskDates = tasks
        .map((t) => String(t.delivery_date || t.start_date || (t as any).due_date || t.created_at || '').split('T')[0].split(' ')[0])
        .filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d))
        .sort();
      if (taskDates.length > 0) {
        const latestDate = taskDates[taskDates.length - 1];
        const [y, m] = latestDate.split('-').map(Number);
        if (y && m) {
          setCurrentMonthDate(new Date(y, m - 1, 1));
        }
      }
    }
  }, [tasks]);

  if (currentUser?.role === 'CLIENTE') {
    return (
      <ClientPortalView
        initialTasks={tasks}
        user={currentUser}
        onRefresh={fetchInitialData}
        mode="tasks"
      />
    );
  }

  return (
    <div className="space-y-6 w-full px-[10px]">
      {/* Quick Filter Active Banner */}
      {filterParam && (
        <div className="bg-blue-50 border border-blue-200 px-4 py-2.5 rounded-xl flex items-center justify-between text-xs text-blue-900 shadow-sm animate-in fade-in duration-150">
          <span className="font-semibold flex items-center gap-1.5">
            <Filter size={14} className="text-blue-600" />
            Filtro ativo do Dashboard:{' '}
            <strong className="underline">
              {filterParam === 'abertas' && 'Tarefas Abertas'}
              {filterParam === 'aprovacao' && 'Tarefas Em Aprovação'}
              {filterParam === 'atrasadas' && 'Tarefas Atrasadas'}
            </strong>
          </span>
          <Link
            href="/tasks"
            className="text-xs bg-blue-600 text-white font-bold px-3 py-1 rounded-lg hover:bg-blue-700 transition-colors shadow-xs"
          >
            Ver Todas Sem Filtro
          </Link>
        </div>
      )}
      {/* Filters Bar */}
      <div className="bg-white p-4 rounded-2xl border border-gray-200 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[280px]">
          {/* Search */}
          <div className="relative flex-1 min-w-[200px]">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Buscar por nome ou cliente..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 text-xs bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* Status Filter */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 text-xs bg-gray-50 border border-gray-200 rounded-xl focus:outline-none text-gray-700"
          >
            <option value="">Todos os Status</option>
            {STATUS_COLUMNS.map((st) => (
              <option key={st} value={st}>{st}</option>
            ))}
          </select>

          {/* Client Filter (Admin/Collaborator) */}
          {currentUser?.role !== 'CLIENTE' && (
            <select
              value={clientFilter}
              onChange={(e) => setClientFilter(e.target.value)}
              className="px-3 py-2 text-xs bg-gray-50 border border-gray-200 rounded-xl focus:outline-none text-gray-700 max-w-[180px]"
            >
              <option value="">Todos os Clientes</option>
              {clients.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.company_name || c.trade_name || c.corporate_name || c.name}
                </option>
              ))}
            </select>
          )}

          {/* Category Filter */}
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-3 py-2 text-xs bg-gray-50 border border-gray-200 rounded-xl focus:outline-none text-gray-700"
          >
            <option value="">Todas as Categorias</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>{cat.name}</option>
            ))}
          </select>

          {(statusFilter || clientFilter || categoryFilter || searchQuery) && (
            <button
              type="button"
              onClick={() => {
                setStatusFilter('');
                setClientFilter('');
                setCategoryFilter('');
                setSearchQuery('');
              }}
              className="px-3 py-2 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/40 rounded-xl transition-colors cursor-pointer"
            >
              Limpar Filtros
            </button>
          )}

          {/* Seletor Flutuante: O que exibir na tarefa (Lista, Kanban e Calendário) */}
          <button
            type="button"
            onClick={(e) => {
              if (fieldsMenuState) {
                setFieldsMenuState(null);
              } else {
                setDraftVisibleFields(visibleFields);
                const rect = e.currentTarget.getBoundingClientRect();
                const openUpward = rect.bottom + 390 > (typeof window !== 'undefined' ? window.innerHeight : 800);
                setFieldsMenuState({
                  x: rect.left,
                  y: openUpward ? rect.top - 8 : rect.bottom + 6,
                  openUpward,
                });
              }
            }}
            className={cn(
              'px-3 py-2 text-xs font-semibold rounded-xl border transition-all flex items-center gap-1.5 cursor-pointer select-none',
              fieldsMenuState
                ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                : fieldsSavedToast
                ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800'
                : 'bg-gray-50 dark:bg-gray-800 text-gray-700 dark:text-gray-200 border-gray-200 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-750'
            )}
            title="Selecionar quais informações exibir nos itens da Lista, Kanban e Calendário"
          >
            <SlidersHorizontal size={14} className="shrink-0" />
            <span>{fieldsSavedToast ? 'Exibição Salva!' : 'Exibir nos Itens'}</span>
            <span
              className={cn(
                'px-1.5 py-0.2 rounded-full text-[10px] font-bold leading-tight',
                fieldsMenuState
                  ? 'bg-white/20 text-white'
                  : 'bg-blue-100 dark:bg-blue-950/70 text-blue-700 dark:text-blue-300'
              )}
            >
              {visibleFields.length}
            </span>
            <ChevronDown size={13} className={cn('shrink-0 transition-transform', fieldsMenuState && 'rotate-180')} />
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between sm:justify-end gap-2 sm:gap-3 w-full lg:w-auto">
          <span className="text-xs text-gray-400 font-medium">
            {filteredTasks.length} {filteredTasks.length === 1 ? 'tarefa' : 'tarefas'}
          </span>

          {/* View Mode switcher */}
          <div className="flex items-center justify-between sm:justify-start w-full sm:w-auto max-w-full bg-gray-100 p-1 rounded-xl gap-0.5 sm:gap-1">
            <button
              onClick={() => setViewMode('list')}
              className={cn(
                'flex items-center justify-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-1.5 rounded-lg text-[11px] sm:text-xs font-semibold transition-all min-w-0',
                viewMode === 'list' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-800'
              )}
            >
              <List size={14} className="shrink-0" />
              <span className="truncate">Lista</span>
            </button>
            <button
              onClick={() => setViewMode('kanban')}
              className={cn(
                'flex items-center justify-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-1.5 rounded-lg text-[11px] sm:text-xs font-semibold transition-all min-w-0',
                viewMode === 'kanban' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-800'
              )}
            >
              <Kanban size={14} className="shrink-0" />
              <span className="truncate">Kanban</span>
            </button>
            <button
              onClick={() => setViewMode('grid')}
              className={cn(
                'flex items-center justify-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-1.5 rounded-lg text-[11px] sm:text-xs font-semibold transition-all min-w-0',
                viewMode === 'grid' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-800'
              )}
            >
              <LayoutGrid size={14} className="shrink-0" />
              <span className="truncate">Grade</span>
            </button>
            <button
              onClick={() => setViewMode('feed')}
              className={cn(
                'flex items-center justify-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-1.5 rounded-lg text-[11px] sm:text-xs font-semibold transition-all min-w-0',
                viewMode === 'feed' ? 'bg-white text-pink-600 shadow-sm' : 'text-gray-500 hover:text-gray-800'
              )}
              title="Visualização em Feed Instagram (Formato 4x5)"
            >
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className={cn('shrink-0', viewMode === 'feed' ? 'text-pink-600' : '')}
                aria-hidden="true"
              >
                <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
              </svg>
              <span className="hidden sm:inline">Feed Instagram</span>
              <span className="sm:hidden truncate">Instagram</span>
            </button>
          </div>
        </div>
      </div>

      {/* CAIXA FLUTUANTE DE MULTI-SELEÇÃO DE CAMPOS VISÍVEIS */}
      {fieldsMenuState && (
        <ModalPortal>
          <div
            onClick={() => setFieldsMenuState(null)}
            className="fixed inset-0 z-[9999] bg-transparent"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              style={{
                position: 'fixed',
                left: `${Math.max(12, Math.min(fieldsMenuState.x, (typeof window !== 'undefined' ? window.innerWidth : 500) - 310))}px`,
                top: fieldsMenuState.openUpward ? undefined : `${fieldsMenuState.y}px`,
                bottom: fieldsMenuState.openUpward ? `${(typeof window !== 'undefined' ? window.innerHeight : 800) - fieldsMenuState.y}px` : undefined,
              }}
              className="w-72 sm:w-80 bg-white dark:bg-gray-800 rounded-2xl shadow-2xl border border-gray-200 dark:border-gray-700 p-3.5 text-xs animate-in fade-in zoom-in-95 duration-150 z-[10000]"
            >
              <div className="flex items-start justify-between gap-2 pb-2.5 mb-2 border-b border-gray-100 dark:border-gray-700">
                <div>
                  <h4 className="font-bold text-gray-900 dark:text-gray-100 text-xs">
                    O que exibir nas tarefas
                  </h4>
                  <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5">
                    Aplica na Lista, Kanban e Calendário
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const allKeys = TASK_DISPLAY_FIELDS.map((f) => f.key);
                    if (draftVisibleFields.length === allKeys.length) {
                      setDraftVisibleFields(DEFAULT_TASK_DISPLAY_FIELDS);
                    } else {
                      setDraftVisibleFields(allKeys);
                    }
                  }}
                  className="text-[11px] font-semibold text-blue-600 dark:text-blue-400 hover:underline shrink-0 cursor-pointer"
                >
                  {draftVisibleFields.length === TASK_DISPLAY_FIELDS.length ? 'Padrão' : 'Marcar todos'}
                </button>
              </div>

              <div className="space-y-1 max-h-64 overflow-y-auto pr-0.5">
                {TASK_DISPLAY_FIELDS.map((field) => {
                  const isChecked = draftVisibleFields.includes(field.key);
                  return (
                    <button
                      key={field.key}
                      type="button"
                      onClick={() => {
                        setDraftVisibleFields((prev) =>
                          prev.includes(field.key)
                            ? prev.filter((k) => k !== field.key)
                            : [...prev, field.key]
                        );
                      }}
                      className={cn(
                        'w-full flex items-center justify-between gap-2.5 px-2.5 py-2 rounded-xl text-left transition-all cursor-pointer border',
                        isChecked
                          ? 'bg-blue-50/70 dark:bg-blue-950/40 border-blue-200 dark:border-blue-800/80 text-gray-900 dark:text-gray-100'
                          : 'bg-transparent border-transparent hover:bg-gray-50 dark:hover:bg-gray-750 text-gray-600 dark:text-gray-400'
                      )}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div
                          className={cn(
                            'w-4 h-4 rounded-md flex items-center justify-center shrink-0 border transition-colors',
                            isChecked
                              ? 'bg-blue-600 border-blue-600 text-white'
                              : 'bg-white dark:bg-gray-900 border-gray-300 dark:border-gray-600'
                          )}
                        >
                          {isChecked && <Check size={11} strokeWidth={3} />}
                        </div>
                        <div className="min-w-0">
                          <p className="font-bold text-xs leading-tight truncate">
                            {field.label}
                          </p>
                          <p className="text-[10px] text-gray-400 dark:text-gray-500 truncate mt-0.5">
                            {field.description}
                          </p>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 mt-2.5 border-t border-gray-100 dark:border-gray-700">
                <button
                  type="button"
                  onClick={() => setFieldsMenuState(null)}
                  className="px-3 py-1.5 rounded-xl text-xs font-semibold text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={handleSaveVisibleFields}
                  className="px-4 py-1.5 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-500 text-white shadow-sm transition-all active:scale-95 flex items-center gap-1.5 cursor-pointer"
                >
                  <Check size={13} strokeWidth={2.5} />
                  <span>Salvar</span>
                </button>
              </div>
            </div>
          </div>
        </ModalPortal>
      )}

      {/* VIEW 1: LIST VIEW (Default - Requisito 19 & 20) */}
      {viewMode === 'list' && (
        <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 shadow-sm overflow-hidden">
          {/* VISUALIZAÇÃO MOBILE (LINHAS INDIVIDUAIS COM O MESMO TAMANHO, SEM CORTES) */}
          <div className="block md:hidden divide-y divide-gray-100 dark:divide-gray-800">
            {filteredTasks.length === 0 ? (
              <div className="p-8 text-center text-xs text-gray-400">
                Nenhuma tarefa encontrada.
              </div>
            ) : (
              filteredTasks.map((task) => {
                const isDeletionPending = task.deletion_request_status === 'pending';
                const isOverdue = Boolean(isTaskOverdue(task));
                const catObj = categories.find((c) => c.id === task.category_id || c.name === task.category_name);
                const catColor = task.category_color || catObj?.color || '#3b82f6';
                const catName = task.category_name || catObj?.name;
                const chk = getTaskChecklistStats(task);
                const stageInfo = getTaskStageInfo(task);
                const clientCompanyLabel = formatClientCompanyDisplay(task);

                return (
                  <div
                    key={task.id}
                    onClick={() => openTaskDetail(task.id)}
                    style={showField('categoria') && catName ? { borderLeft: `4px solid ${catColor}` } : undefined}
                    className={cn(
                      'p-3 flex flex-col justify-between min-h-[84px] gap-1.5 transition-colors cursor-pointer',
                      isDeletionPending
                        ? 'bg-red-50/60 dark:bg-red-950/20 text-red-900 dark:text-red-300 border-l-4 border-red-500'
                        : 'bg-white dark:bg-gray-800 hover:bg-gray-50/80 dark:hover:bg-gray-750'
                    )}
                  >
                    {/* Acima: Data de entrega e na frente o cliente/empresa */}
                    {(showField('entrega') || clientCompanyLabel || (showField('responsaveis') && task.assignees && task.assignees.length > 0)) && (
                      <div className="flex items-center justify-between gap-2 text-[11px] text-gray-500 dark:text-gray-400 min-w-0 leading-none">
                        <div className="flex items-center gap-1.5 min-w-0">
                          {showField('entrega') && (
                            <span className="font-semibold text-gray-700 dark:text-gray-300 shrink-0">
                              {formatDate(task.delivery_date)}
                            </span>
                          )}
                          {showField('entrega') && clientCompanyLabel && <span className="shrink-0">•</span>}
                          {clientCompanyLabel && (
                            <span className="font-medium text-gray-600 dark:text-gray-300 truncate">
                              {clientCompanyLabel}
                            </span>
                          )}
                        </div>
                        {showField('responsaveis') && task.assignees && task.assignees.length > 0 && (
                          <div className="flex -space-x-1 shrink-0">
                            {task.assignees.slice(0, 3).map((a: any, i: number) => (
                              <div key={i} className="w-4 h-4 rounded-full bg-blue-600 border border-white dark:border-gray-800 flex items-center justify-center text-[8px] text-white font-bold" title={a.name}>
                                {a.name.charAt(0).toUpperCase()}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Meio: Só o título */}
                    <div className="font-bold text-xs text-gray-900 dark:text-gray-100 truncate leading-tight flex items-center justify-between gap-1.5">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="truncate">{task.name}</span>
                        {isDeletionPending && (
                          <span className="px-1.5 py-0.5 bg-red-600 text-white rounded text-[9px] font-bold shrink-0">
                            Exclusão
                          </span>
                        )}
                      </div>
                      {showField('valor') && task.value && task.value > 0 ? (
                        <span className="text-[11px] font-bold text-gray-700 dark:text-gray-300 shrink-0">
                          {formatCurrency(task.value)}
                        </span>
                      ) : null}
                    </div>

                    {/* Abaixo do card: Tags de status, tipo, categoria e checklist */}
                    <div className="flex items-center gap-1.5 min-w-0 overflow-hidden flex-wrap">
                      {showField('status') && (
                        <>
                          <button
                            type="button"
                            title={`Status: ${task.status}. Clique para alterar`}
                            onClick={(e) => {
                              e.stopPropagation();
                              if (statusMenuState?.taskId === task.id) {
                                setStatusMenuState(null);
                              } else {
                                const rect = e.currentTarget.getBoundingClientRect();
                                const openUpward = rect.bottom + 240 > (typeof window !== 'undefined' ? window.innerHeight : 800);
                                setStatusMenuState({
                                  taskId: task.id,
                                  currentStatus: task.status,
                                  x: rect.left,
                                  y: openUpward ? rect.top - 8 : rect.bottom + 6,
                                  openUpward,
                                });
                              }
                            }}
                            className={cn(
                              "w-3.5 h-3.5 rounded-full flex items-center justify-center shrink-0 shadow-xs transition-transform hover:scale-110 active:scale-95 cursor-pointer",
                              getStatusDotColor(task.status)
                            )}
                          >
                            {task.status === 'Concluída' && (
                              <Check size={8} strokeWidth={3} className="text-white shrink-0" />
                            )}
                          </button>

                          {isOverdue && (
                            <span className={cn("px-1.5 py-0.5 rounded-full text-[9px] font-bold shrink-0 leading-none", getTaskStatusBadgeStyle('Atrasado'))}>
                              Atrasado
                            </span>
                          )}

                          <span className={cn("px-2 py-0.5 rounded-full text-[9px] uppercase font-bold shrink-0 leading-none", getTaskStatusBadgeStyle(task.status))}>
                            {task.status}
                          </span>
                        </>
                      )}

                      {showField('tipo') && (
                        <span
                          className={cn(
                            'px-2 py-0.5 rounded-full text-[9px] font-bold shrink-0 leading-none border',
                            stageInfo.isPreProd
                              ? 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800'
                              : 'bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 border-sky-200 dark:border-sky-800'
                          )}
                        >
                          {stageInfo.label}
                        </span>
                      )}

                      {showField('categoria') && catName && (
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

                      {showField('checklist') && chk.total > 0 && (
                        <span
                          className={cn(
                            "inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[9px] font-bold shrink-0 leading-none border",
                            chk.allDone
                              ? "bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800"
                              : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700"
                          )}
                          title={`Checklist: ${chk.completed} de ${chk.total} concluídos`}
                        >
                          <CheckSquare size={9} className="shrink-0" />
                          <span>{chk.completed}/{chk.total}</span>
                        </span>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* VISUALIZAÇÃO DESKTOP (TABELA) */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left text-xs whitespace-nowrap">
              <thead className="bg-gray-50/90 dark:bg-gray-800/80 text-gray-500 dark:text-gray-400 border-b border-gray-100 dark:border-gray-800 text-[11px] font-semibold uppercase tracking-wider h-8">
                <tr>
                  <th className="py-2 px-3 align-middle min-w-[210px]">Tarefa</th>
                  {(['tipo', 'cliente', 'empresa', 'status', 'categoria', 'responsaveis', 'valor', 'entrega'] as const).map((colKey) => {
                    const isVisible = showField(colKey);
                    if (!isVisible) return null;

                    const headerLabels: Record<typeof colKey, string> = {
                      tipo: 'Tipo',
                      cliente: 'Cliente',
                      empresa: 'Empresa',
                      status: 'Status',
                      categoria: 'Categorias',
                      responsaveis: 'Responsáveis',
                      valor: 'Valor',
                      entrega: 'Entrega',
                    };

                    const isSortable = (SORTABLE_TASK_COLUMNS as readonly string[]).includes(colKey);
                    if (!isSortable) {
                      return (
                        <th key={colKey} className="py-2 px-3 align-middle">
                          {headerLabels[colKey]}
                        </th>
                      );
                    }

                    const sortableCol = colKey as TaskSortColumn;
                    const isActive = sortConfig?.column === sortableCol;
                    const dir = isActive ? sortConfig.direction : null;
                    const tooltip =
                      sortableCol === 'entrega'
                        ? dir === 'desc'
                          ? 'Ordenado: mais novo para mais antigo (clique para inverter)'
                          : dir === 'asc'
                          ? 'Ordenado: mais antigo para mais novo (clique para voltar ao padrão)'
                          : 'Clique para ordenar do mais novo para mais antigo'
                        : dir === 'asc'
                        ? 'Ordenado: A-Z (clique para Z-A)'
                        : dir === 'desc'
                        ? 'Ordenado: Z-A (clique para voltar ao padrão)'
                        : 'Clique para ordenar de A-Z';

                    return (
                      <th
                        key={colKey}
                        onClick={() => handleColumnSortClick(sortableCol)}
                        title={tooltip}
                        className={cn(
                          'py-2 px-3 align-middle cursor-pointer select-none transition-colors group',
                          isActive
                            ? 'text-indigo-600 dark:text-indigo-400'
                            : 'hover:text-gray-800 dark:hover:text-gray-200'
                        )}
                      >
                        <span className="inline-flex items-center gap-1">
                          <span>{headerLabels[colKey]}</span>
                          {dir === 'asc' ? (
                            <ArrowUp size={12} className="shrink-0 text-indigo-600 dark:text-indigo-400" />
                          ) : dir === 'desc' ? (
                            <ArrowDown size={12} className="shrink-0 text-indigo-600 dark:text-indigo-400" />
                          ) : (
                            <ArrowUpDown size={12} className="shrink-0 text-gray-400/70 group-hover:text-gray-600 dark:group-hover:text-gray-300 transition-colors" />
                          )}
                        </span>
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {filteredTasks.length === 0 ? (
                  <tr className="block md:table-row">
                    <td colSpan={10} className="p-8 text-center text-gray-400 block md:table-cell">
                      Nenhuma tarefa encontrada.
                    </td>
                  </tr>
                ) : (
                  filteredTasks.map((task) => {
                    const isDeletionPending = task.deletion_request_status === 'pending';
                    const isOverdue = Boolean(isTaskOverdue(task));
                    const catObj = categories.find((c) => c.id === task.category_id || c.name === task.category_name);
                    const catColor = task.category_color || catObj?.color || '#3b82f6';
                    const catName = task.category_name || catObj?.name;
                    const chk = getTaskChecklistStats(task);
                    const stageInfo = getTaskStageInfo(task);
                    const { personName, companyName } = getTaskClientAndCompany(task);

                    return (
                      <tr
                        key={task.id}
                        style={!isDeletionPending && showField('categoria') && catName ? { borderLeft: `4px solid ${catColor}` } : undefined}
                        className={cn(
                          'transition-colors cursor-pointer h-10 max-h-10 border-b border-gray-100 dark:border-gray-800',
                          isDeletionPending
                            ? 'bg-red-50/60 dark:bg-red-950/20 opacity-60 text-red-900 dark:text-red-300 border-l-4 border-red-500 hover:bg-red-100/50'
                            : 'bg-white dark:bg-gray-800 hover:bg-gray-50/80 dark:hover:bg-gray-750'
                        )}
                        onClick={() => openTaskDetail(task.id)}
                      >
                        {/* 1. Tarefa */}
                        <td className="py-1 px-3 align-middle h-10 max-h-10 overflow-hidden text-ellipsis whitespace-nowrap">
                          <div className="flex items-center gap-2 min-w-0 h-full">
                            {/* Bolinha interativa de status */}
                            {showField('status') && (
                              <button
                                type="button"
                                title={`Status: ${task.status}. Clique para alterar`}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  if (statusMenuState?.taskId === task.id) {
                                    setStatusMenuState(null);
                                  } else {
                                    const rect = e.currentTarget.getBoundingClientRect();
                                    const openUpward = rect.bottom + 240 > (typeof window !== 'undefined' ? window.innerHeight : 800);
                                    setStatusMenuState({
                                      taskId: task.id,
                                      currentStatus: task.status,
                                      x: rect.left,
                                      y: openUpward ? rect.top - 8 : rect.bottom + 6,
                                      openUpward,
                                    });
                                  }
                                }}
                                className={cn(
                                  "w-4 h-4 rounded-full flex items-center justify-center shrink-0 transition-transform hover:scale-110 active:scale-95 shadow-2xs focus:outline-hidden cursor-pointer",
                                  getStatusDotColor(task.status)
                                )}
                              >
                                {task.status === 'Concluída' && (
                                  <Check size={10} strokeWidth={3} className="text-white shrink-0" />
                                )}
                              </button>
                            )}

                            {/* Título da tarefa */}
                            <span className="truncate font-medium text-gray-900 dark:text-gray-100 text-xs" title={task.name}>
                              {task.name}
                            </span>

                            {/* Indicador de Checklist (ex: 2/5) */}
                            {showField('checklist') && chk.total > 0 && (
                              <span
                                className={cn(
                                  "inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-bold shrink-0 border",
                                  chk.allDone
                                    ? "bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800"
                                    : "bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-600"
                                )}
                                title={`Checklist: ${chk.completed} de ${chk.total} concluídos`}
                              >
                                <CheckSquare size={11} className="shrink-0" />
                                <span>{chk.completed}/{chk.total}</span>
                              </span>
                            )}

                            {/* Badge de exclusão */}
                            {isDeletionPending && (
                              <span className="px-1.5 py-0.5 bg-red-600 text-white rounded text-[10px] font-bold shrink-0">
                                Exclusão
                              </span>
                            )}
                          </div>
                        </td>

                        {/* 2. Tipo (Produção / Pré-produção) */}
                        {showField('tipo') && (
                          <td className="hidden md:table-cell py-1 px-3 align-middle h-10 max-h-10 whitespace-nowrap">
                            <span
                              className={cn(
                                'inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold border',
                                stageInfo.isPreProd
                                  ? 'bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800'
                                  : 'bg-sky-50 dark:bg-sky-950/50 text-sky-700 dark:text-sky-300 border-sky-200 dark:border-sky-800'
                              )}
                            >
                              {stageInfo.label}
                            </span>
                          </td>
                        )}

                        {/* 3. Cliente */}
                        {showField('cliente') && (
                          <td className="hidden md:table-cell py-1 px-3 align-middle h-10 max-h-10 text-gray-600 dark:text-gray-300 text-xs overflow-hidden text-ellipsis whitespace-nowrap" title={personName || companyName || ''}>
                            <span className="truncate block">{personName || companyName || '-'}</span>
                          </td>
                        )}

                        {/* 4. Empresa */}
                        {showField('empresa') && (
                          <td className="hidden md:table-cell py-1 px-3 align-middle h-10 max-h-10 text-gray-600 dark:text-gray-300 text-xs overflow-hidden text-ellipsis whitespace-nowrap" title={companyName || personName || ''}>
                            <span className="truncate block">{companyName || personName || '-'}</span>
                          </td>
                        )}

                        {/* 5. Status */}
                        {showField('status') && (
                          <td className="hidden md:table-cell py-1 px-3 align-middle h-10 max-h-10 whitespace-nowrap">
                            <div className="flex items-center gap-1.5">
                              {isOverdue && (
                                <span className={cn(
                                  "inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold shrink-0 tracking-tight",
                                  getTaskStatusBadgeStyle('Atrasado')
                                )}>
                                  Atrasado
                                </span>
                              )}
                              <span className={cn("inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold", getTaskStatusBadgeStyle(task.status))}>
                                {task.status}
                              </span>
                            </div>
                          </td>
                        )}

                        {/* 6. Categorias */}
                        {showField('categoria') && (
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
                        )}

                        {/* 7. Responsáveis */}
                        {showField('responsaveis') && (
                          <td className="hidden md:table-cell py-1 px-3 align-middle h-10 max-h-10 whitespace-nowrap">
                            {task.assignees && task.assignees.length > 0 ? (
                              <div className="flex items-center gap-1">
                                <span className="truncate max-w-[140px] text-gray-600 dark:text-gray-300">
                                  {task.assignees.map((a: any) => a.name).join(', ')}
                                </span>
                              </div>
                            ) : (
                              <span className="text-gray-300 dark:text-gray-600 text-xs">-</span>
                            )}
                          </td>
                        )}

                        {/* 8. Valor */}
                        {showField('valor') && (
                          <td className="hidden md:table-cell py-1 px-3 align-middle h-10 max-h-10 font-medium text-gray-900 dark:text-gray-100 text-xs whitespace-nowrap">
                            {task.value && task.value > 0 ? formatCurrency(task.value) : <span className="text-gray-300 dark:text-gray-600">-</span>}
                          </td>
                        )}

                        {/* 9. Entrega */}
                        {showField('entrega') && (
                          <td className="hidden md:table-cell py-1 px-3 align-middle h-10 max-h-10 text-gray-600 dark:text-gray-300 text-xs font-medium whitespace-nowrap">
                            {formatDate(task.delivery_date)}
                          </td>
                        )}
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* MENU FLUTUANTE DE STATUS (PORTAL - Renderizado no body, imune a clipping) */}
      {statusMenuState && (
        <ModalPortal>
          <div
            onClick={() => setStatusMenuState(null)}
            className="fixed inset-0 z-[9999] bg-transparent"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              style={{
                position: 'fixed',
                left: `${Math.max(8, Math.min(statusMenuState.x, (typeof window !== 'undefined' ? window.innerWidth : 500) - 200))}px`,
                top: statusMenuState.openUpward ? undefined : `${statusMenuState.y}px`,
                bottom: statusMenuState.openUpward ? `${(typeof window !== 'undefined' ? window.innerHeight : 800) - statusMenuState.y}px` : undefined,
              }}
              className="w-48 bg-white dark:bg-gray-800 rounded-xl shadow-2xl border border-gray-200 dark:border-gray-700 p-1.5 text-xs animate-in fade-in zoom-in-95 duration-100 z-[10000]"
            >
              <div className="px-2 py-1 text-[10px] font-semibold text-gray-400 uppercase tracking-wider">
                Alterar status
              </div>
              <div className="space-y-0.5">
                {STATUS_COLUMNS.map((colStatus) => {
                  const isCurrent = statusMenuState.currentStatus === colStatus;
                  return (
                    <button
                      key={colStatus}
                      type="button"
                      onClick={async (e) => {
                        e.stopPropagation();
                        const targetId = statusMenuState.taskId;
                        setStatusMenuState(null);
                        if (!isCurrent) {
                          await handleUpdateStatus(targetId, colStatus);
                        }
                      }}
                      className={cn(
                        "w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-left transition-colors cursor-pointer",
                        isCurrent
                          ? "bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 font-semibold"
                          : "text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700/50"
                      )}
                    >
                      <div className="flex items-center gap-2">
                        <span className={cn(
                          "w-2.5 h-2.5 rounded-full shrink-0 flex items-center justify-center",
                          getStatusDotColor(colStatus)
                        )}>
                          {colStatus === 'Concluída' && (
                            <Check size={7} strokeWidth={3} className="text-white" />
                          )}
                        </span>
                        <span>{colStatus}</span>
                      </div>
                      {isCurrent && (
                        <Check size={13} className="text-blue-600 dark:text-blue-400 shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </ModalPortal>
      )}

      {/* VIEW 2: KANBAN VIEW (Requisito 21) */}
      {viewMode === 'kanban' && (
        <div className="flex flex-row gap-4 overflow-x-auto pb-6 items-start w-full">
          {STATUS_COLUMNS.map((colStatus) => {
            const columnTasks = filteredTasks.filter((t) => normalizeTaskStatusToColumn(t.status) === colStatus);
            const isColOver = dragOverTaskCol === colStatus;

            return (
              <div
                key={colStatus}
                onDragOver={(e) => {
                  e.preventDefault();
                  e.dataTransfer.dropEffect = 'move';
                  if (dragOverTaskCol !== colStatus) {
                    setDragOverTaskCol(colStatus);
                  }
                }}
                onDragLeave={(e) => {
                  if (e.currentTarget.contains(e.relatedTarget as Node)) return;
                  if (dragOverTaskCol === colStatus) {
                    setDragOverTaskCol(null);
                  }
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragOverTaskCol(null);
                  const taskId = e.dataTransfer.getData('taskId') || e.dataTransfer.getData('text/plain') || draggedTaskId;
                  if (taskId) {
                    handleUpdateStatus(taskId, colStatus);
                  }
                  setDraggedTaskId(null);
                }}
                className={cn(
                  "w-[290px] xl:w-[320px] 2xl:flex-1 min-w-[280px] flex-shrink-0 bg-white dark:bg-gray-800 rounded-2xl p-3.5 border flex flex-col shadow-sm transition-all duration-150",
                  isColOver
                    ? "border-blue-500 ring-2 ring-blue-500/30 bg-blue-50/20"
                    : "border-gray-200 dark:border-gray-700"
                )}
              >
                <div className="flex items-center justify-between mb-3 px-1">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className={cn(
                      "w-2.5 h-2.5 rounded-full shrink-0",
                      colStatus === 'Concluída' ? "bg-emerald-500" :
                      colStatus === 'Aprovada' ? "bg-blue-500" :
                      colStatus === 'Em aprovação' ? "bg-purple-500" :
                      colStatus === 'Em alteração' ? "bg-amber-500" :
                      colStatus === 'Em produção' ? "bg-yellow-500" :
                      colStatus === 'Pré-produção' ? "bg-indigo-500" :
                      "bg-slate-400"
                    )} />
                    <h3 className="font-bold text-xs text-gray-700 uppercase tracking-wider truncate">
                      {colStatus}
                    </h3>
                  </div>
                  <span className={cn(
                    "text-xs font-bold px-2 py-0.5 rounded-full transition-colors shrink-0",
                    isColOver ? "bg-blue-100 text-blue-700" : "bg-gray-100 text-gray-700"
                  )}>
                    {columnTasks.length}
                  </span>
                </div>

                <div className="space-y-3 flex-1 overflow-y-auto max-h-[70vh] pr-0.5">
                  {isColOver && draggedTaskId && !columnTasks.some(t => t.id === draggedTaskId) && (
                    <div className="p-3 rounded-xl border-2 border-dashed border-blue-400 bg-blue-50/50 text-blue-600 text-center text-xs font-semibold animate-pulse">
                      Soltar tarefa aqui
                    </div>
                  )}

                  {columnTasks.map((task) => {
                    const isDeletionPending = task.deletion_request_status === 'pending';
                    const isDraggingThis = draggedTaskId === task.id;
                    const chk = getTaskChecklistStats(task);
                    const catObj = categories.find(
                      (c) =>
                        c.id === task.category_id ||
                        (task.category_name && c.name && c.name.toLowerCase() === task.category_name.toLowerCase()) ||
                        (task.category_id && c.name && c.name.toLowerCase() === task.category_id.toLowerCase())
                    );
                    const catColor = task.category_color || catObj?.color || '#3b82f6';
                    const catName = task.category_name || catObj?.name || 'Geral';
                    const stageInfo = getTaskStageInfo(task);
                    const clientCompanyLabel = formatClientCompanyDisplay(task);

                    return (
                      <div
                        key={task.id}
                        {...createTaskDragHandlers(task.id, {
                          onCleanup: () => setDragOverTaskCol(null),
                        })}
                        onClick={(e) => {
                          e.stopPropagation();
                          if (isDraggingTaskRef.current) {
                            return;
                          }
                          openTaskDetail(task.id);
                        }}
                        style={showField('categoria') ? { borderLeft: `4px solid ${catColor}` } : undefined}
                        className={cn(
                          'p-3.5 rounded-xl border shadow-xs hover:shadow-md transition-all cursor-pointer active:cursor-grabbing select-none group',
                          isDraggingThis && 'opacity-40 scale-[0.98] border-dashed border-blue-400 shadow-none',
                          isDeletionPending
                            ? 'bg-red-50/70 border-red-300 opacity-60'
                            : 'bg-white border-gray-200'
                        )}
                      >
                        {(showField('categoria') || showField('tipo') || showField('entrega')) && (
                          <div className="flex items-center justify-between gap-1 mb-1.5 flex-wrap">
                            <div className="flex items-center gap-1 flex-wrap">
                              {showField('categoria') && (
                                <span
                                  className="text-[10px] font-semibold px-2 py-0.5 rounded-md text-white"
                                  style={{ backgroundColor: catColor }}
                                >
                                  {catName}
                                </span>
                              )}
                              {showField('tipo') && (
                                <span
                                  className={cn(
                                    'text-[10px] font-bold px-2 py-0.5 rounded-md border',
                                    stageInfo.isPreProd
                                      ? 'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800'
                                      : 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-800'
                                  )}
                                >
                                  {stageInfo.label}
                                </span>
                              )}
                            </div>
                            {showField('entrega') && (
                              <span className="text-[10px] text-gray-500 font-medium">
                                {formatDate(task.delivery_date)}
                              </span>
                            )}
                          </div>
                        )}

                        {showField('status') && isTaskOverdue(task) && (
                          <div className="mb-1.5">
                            {(task.status === 'Concluída' || task.status === 'Aprovada') ? (
                              <span className="text-[10px] bg-amber-50 text-amber-900 border border-amber-300 font-bold px-1.5 py-0.5 rounded inline-block">
                                Recebimento Pendente
                              </span>
                            ) : (
                              <span className="text-[10px] bg-red-50 text-red-800 border border-red-300 font-bold px-1.5 py-0.5 rounded inline-block">
                                Atrasada
                              </span>
                            )}
                          </div>
                        )}

                        <h4 className="font-semibold text-xs text-gray-900 group-hover:text-blue-600 transition-colors line-clamp-2">
                          {task.name}
                        </h4>

                        {clientCompanyLabel && (
                          <p className="text-[11px] text-gray-500 mt-1 truncate">
                            {clientCompanyLabel}
                          </p>
                        )}

                        {showField('valor') && task.value && task.value > 0 ? (
                          <p className="text-[11px] font-bold text-gray-700 dark:text-gray-300 mt-1">
                            {formatCurrency(task.value)}
                          </p>
                        ) : null}

                        {showField('responsaveis') && task.assignees && task.assignees.length > 0 && (
                          <div className="flex items-center gap-1 mt-1.5 flex-wrap">
                            {task.assignees.map((a: any, i: number) => (
                              <span
                                key={i}
                                className="px-1.5 py-0.5 rounded bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 text-[10px] font-medium truncate max-w-[110px]"
                              >
                                {a.name}
                              </span>
                            ))}
                          </div>
                        )}

                        <div className="mt-3 pt-2.5 border-t border-gray-100 flex items-center justify-between text-[11px] text-gray-500">
                          <div className="flex items-center gap-2">
                            {showField('checklist') && chk.total > 0 && (
                              <span
                                className={cn(
                                  "inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-bold border",
                                  chk.allDone
                                    ? "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800"
                                    : "bg-gray-100 text-gray-700 border-gray-200 dark:bg-gray-700 dark:text-gray-300 dark:border-gray-600"
                                )}
                                title={`Checklist: ${chk.completed} de ${chk.total} concluídos`}
                              >
                                <CheckSquare size={11} className="shrink-0" />
                                <span>{chk.completed}/{chk.total}</span>
                              </span>
                            )}
                            {task.media_links_count ? (
                              <span className="flex items-center gap-1 text-blue-600 font-medium">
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
                      </div>
                    );
                  })}
                  {columnTasks.length === 0 && (
                    <div className="text-center py-8 text-xs text-gray-400 border border-dashed border-gray-200 rounded-xl">
                      Nenhuma tarefa
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* VIEW 3: GRID (GRADE) VIEW */}
      {viewMode === 'grid' && (() => {
        const isGridMode = true;
        return (
        <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 shadow-sm p-3 sm:p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4 sm:mb-6 pb-4 border-b border-gray-100 dark:border-gray-700">
            <div>
              <h3 className="text-lg font-bold text-gray-900 dark:text-gray-100 capitalize">
                {currentMonthDate.toLocaleString('pt-BR', { month: 'long', year: 'numeric' })}
              </h3>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                {isGridMode
                  ? 'Grade mensal com miniaturas de mídia, categoria, cliente e status'
                  : 'Calendário mensal com prazos de entrega e cores de status'}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={prevMonth}
                className="p-2 border border-gray-200 dark:border-gray-700 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-750 text-gray-600 dark:text-gray-300 transition-colors"
                title="Mês Anterior"
              >
                <ChevronLeft size={16} />
              </button>
              <button
                onClick={todayMonth}
                className="px-3 py-1.5 text-xs font-semibold border border-gray-200 dark:border-gray-700 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-750 text-gray-700 dark:text-gray-300 transition-colors"
              >
                Hoje
              </button>
              <button
                onClick={nextMonth}
                className="p-2 border border-gray-200 dark:border-gray-700 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-750 text-gray-600 dark:text-gray-300 transition-colors"
                title="Próximo Mês"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>

          {/* Calendar Table Grid (Suporte a tarefas de 1 dia e múltiplos dias com linha do card até a data final) */}
          <div className="w-full">
            <div className="w-full rounded-xl overflow-hidden border border-gray-200 dark:border-gray-700">
              <div className="grid grid-cols-7 border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800">
                {['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'].map((day) => (
                  <div key={day} className="py-1.5 sm:py-2.5 text-center text-[10px] sm:text-xs font-bold text-gray-600 dark:text-gray-300 uppercase tracking-wider">
                    <span className="hidden sm:inline">{day}</span>
                    <span className="inline sm:hidden">{day.charAt(0)}</span>
                  </div>
                ))}
              </div>

              {(() => {
                const year = currentMonthDate.getFullYear();
                const month = currentMonthDate.getMonth();
                const firstDayOfWeek = new Date(year, month, 1).getDay();
                const daysInMonth = new Date(year, month + 1, 0).getDate();
                const daysInPrevMonth = new Date(year, month, 0).getDate();

                const calDays: { day: number; currentMonth: boolean; dateStr: string }[] = [];

                for (let i = 0; i < firstDayOfWeek; i++) {
                  const prevDayNum = daysInPrevMonth - firstDayOfWeek + i + 1;
                  const prevMonthIdx = month === 0 ? 11 : month - 1;
                  const prevYear = month === 0 ? year - 1 : year;
                  const dateStr = `${prevYear}-${String(prevMonthIdx + 1).padStart(2, '0')}-${String(prevDayNum).padStart(2, '0')}`;
                  calDays.push({ day: prevDayNum, currentMonth: false, dateStr });
                }

                for (let day = 1; day <= daysInMonth; day++) {
                  const monthStr = String(month + 1).padStart(2, '0');
                  const dayStr = String(day).padStart(2, '0');
                  calDays.push({ day, currentMonth: true, dateStr: `${year}-${monthStr}-${dayStr}` });
                }

                const remaining = (7 - (calDays.length % 7)) % 7;
                for (let i = 1; i <= remaining; i++) {
                  const nextMonthIdx = month === 11 ? 0 : month + 1;
                  const nextYear = month === 11 ? year + 1 : year;
                  const dateStr = `${nextYear}-${String(nextMonthIdx + 1).padStart(2, '0')}-${String(i).padStart(2, '0')}`;
                  calDays.push({ day: i, currentMonth: false, dateStr });
                }

                const weeks: { day: number; currentMonth: boolean; dateStr: string }[][] = [];
                for (let w = 0; w < calDays.length; w += 7) {
                  weeks.push(calDays.slice(w, w + 7));
                }

                const getTaskCalendarColor = (task: Task) => {
                  if (task.status === 'Concluída' || (task.status as any) === 'Finalizada') return '#059669';
                  if (isTaskOverdue(task)) return '#e11d48';
                  if (task.status === 'Aprovada') return '#2563eb';
                  if (task.status === 'Em aprovação') return '#9333ea';
                  if (task.status === 'Em alteração') return '#f59e0b';
                  if (task.status === 'Em produção') return '#eab308';
                  if (task.status === 'Pré-produção') return '#4f46e5';
                  return '#475569';
                };

                const normalizedTasks = filteredTasks
                  .filter((t) => t.delivery_date || t.start_date || (t as any).due_date || t.created_at)
                  .map((t) => {
                    const fallbackDate = String((t as any).due_date || t.created_at || '').split('T')[0].split(' ')[0];
                    const rawDelivery = String(t.delivery_date || fallbackDate).split('T')[0].split(' ')[0];
                    const rawStart = String(t.start_date || rawDelivery).split('T')[0].split(' ')[0];
                    const sDate = rawStart && rawDelivery && rawStart <= rawDelivery ? rawStart : (rawDelivery || rawStart);
                    const eDate = rawDelivery && rawStart && rawDelivery >= rawStart ? rawDelivery : (rawDelivery || rawStart);
                    const catObj = categories.find(
                      (c) =>
                        c.id === t.category_id ||
                        (t.category_name && c.name && c.name.toLowerCase() === t.category_name.toLowerCase()) ||
                        (t.category_id && c.name && c.name.toLowerCase() === t.category_id.toLowerCase())
                    );
                    const hasCategory = Boolean(t.category_id || t.category_name);
                    const catColor = t.category_color || catObj?.color || (hasCategory ? '#3b82f6' : null);
                    const catName = t.category_name || catObj?.name || null;
                    return {
                      ...t,
                      startDate: sDate,
                      endDate: eDate,
                      isMultiDay: Boolean(sDate && eDate && eDate > sDate),
                      calColor: getTaskCalendarColor(t),
                      catColor,
                      catName,
                    };
                  });

                const canDragCalendarTask = currentUser?.role !== 'CLIENTE';

                const getWeekColumnDate = (
                  e: React.DragEvent<HTMLDivElement> | React.MouseEvent<HTMLDivElement>,
                  days: { dateStr: string }[]
                ) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  if (rect.width <= 0) return null;
                  const colIdx = Math.min(6, Math.max(0, Math.floor(((e.clientX - rect.left) / rect.width) * 7)));
                  return days[colIdx]?.dateStr || null;
                };

                const getCalendarDragHandlers = (taskId: string) =>
                  canDragCalendarTask
                    ? createTaskDragHandlers(taskId, {
                        stopPropagation: true,
                        onCleanup: () => setDragOverCalendarDate(null),
                      })
                    : {};

                return (
                  <div className="divide-y divide-gray-200 dark:divide-gray-700">
                    {weeks.map((weekDays, wIdx) => {
                      const weekStart = weekDays[0].dateStr;
                      const weekEnd = weekDays[6].dateStr;
                      const weekMultiDayTasks = normalizedTasks.filter(
                        (t) => t.isMultiDay && t.startDate <= weekEnd && t.endDate >= weekStart
                      );

                      return (
                        <div
                          key={wIdx}
                          className="relative min-h-[75px] sm:min-h-[115px] flex flex-col"
                          onMouseMove={(e) => {
                            const targetDate = getWeekColumnDate(e, weekDays);
                            if (hoveredCalendarDate !== targetDate) {
                              setHoveredCalendarDate(targetDate);
                            }
                          }}
                          onMouseLeave={() => setHoveredCalendarDate(null)}
                          onDragOver={(e) => {
                            if (!canDragCalendarTask || !draggedTaskId) return;
                            e.preventDefault();
                            e.dataTransfer.dropEffect = 'move';
                            const targetDate = getWeekColumnDate(e, weekDays);
                            if (targetDate && dragOverCalendarDate !== targetDate) {
                              setDragOverCalendarDate(targetDate);
                            }
                          }}
                          onDragLeave={(e) => {
                            if (e.currentTarget.contains(e.relatedTarget as Node)) return;
                            if (dragOverCalendarDate && weekDays.some((d) => d.dateStr === dragOverCalendarDate)) {
                              setDragOverCalendarDate(null);
                            }
                          }}
                          onDrop={(e) => {
                            if (!canDragCalendarTask) return;
                            e.preventDefault();
                            const targetDate = getWeekColumnDate(e, weekDays);
                            const taskId = e.dataTransfer.getData('taskId') || e.dataTransfer.getData('text/plain') || draggedTaskId;
                            setDragOverCalendarDate(null);
                            setDraggedTaskId(null);
                            if (taskId && targetDate) {
                              handleUpdateTaskDeliveryDate(taskId, targetDate);
                            }
                          }}
                        >
                          {/* Fundo das 7 colunas */}
                          <div className="absolute inset-0 grid grid-cols-7 divide-x divide-gray-200 dark:divide-gray-700 pointer-events-none">
                            {weekDays.map((cell, cIdx) => {
                              const isToday = cell.dateStr === todayStr;
                              const isDragOverDay = Boolean(draggedTaskId && dragOverCalendarDate === cell.dateStr);
                              return (
                                <div
                                  key={cIdx}
                                  className={cn(
                                    'h-full transition-colors duration-150',
                                    isDragOverDay
                                      ? 'ring-2 ring-blue-500 ring-inset bg-blue-50/70 dark:bg-blue-900/30'
                                      : cell.currentMonth
                                      ? isToday
                                        ? 'ring-2 ring-blue-500 ring-inset bg-blue-50/10'
                                        : 'bg-white dark:bg-gray-800'
                                      : 'bg-gray-50/60 dark:bg-gray-800/40 opacity-40'
                                  )}
                                />
                              );
                            })}
                          </div>

                          {/* Números dos dias + Botão pequeno "+" ao lado do dia ao passar o mouse */}
                          <div className="relative z-10 grid grid-cols-7">
                            {weekDays.map((cell, cIdx) => {
                              const isToday = cell.dateStr === todayStr;
                              const isDayHovered = hoveredCalendarDate === cell.dateStr;
                              return (
                                <div
                                  key={cIdx}
                                  className={cn(
                                    'px-1 sm:px-2 pt-1 sm:pt-1.5 flex items-center gap-1 group/day',
                                    !cell.currentMonth && 'opacity-50'
                                  )}
                                >
                                  <span
                                    className={cn(
                                      'text-[10px] sm:text-xs font-bold w-5 h-5 sm:w-6 sm:h-6 flex items-center justify-center rounded-full shrink-0',
                                      isToday ? 'bg-blue-600 text-white' : 'text-gray-700 dark:text-gray-300'
                                    )}
                                  >
                                    {cell.day}
                                  </span>
                                  {currentUser?.role !== 'CLIENTE' && (
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setNewTask((prev) => ({
                                          ...prev,
                                          start_date: cell.dateStr,
                                          delivery_date: cell.dateStr,
                                        }));
                                        setShowCreateModal(true);
                                      }}
                                      className={cn(
                                        'w-4 h-4 sm:w-5 sm:h-5 rounded-md flex items-center justify-center text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/70 hover:bg-blue-600 hover:text-white dark:hover:bg-blue-600 dark:hover:text-white border border-blue-200 dark:border-blue-800 shadow-2xs transition-all cursor-pointer shrink-0',
                                        isDayHovered
                                          ? 'opacity-100 scale-100'
                                          : 'opacity-0 scale-95 pointer-events-none group-hover/day:opacity-100 group-hover/day:scale-100 group-hover/day:pointer-events-auto'
                                      )}
                                      title={`Criar tarefa em ${formatDate(cell.dateStr)}`}
                                    >
                                      <Plus className="w-3 h-3 stroke-[2.5]" />
                                    </button>
                                  )}
                                </div>
                              );
                            })}
                          </div>

                          {/* Tarefas de múltiplos dias (Card + Linha até a Data Final) - apenas no modo Calendário */}
                          {!isGridMode && weekMultiDayTasks.length > 0 && (
                            <div className="relative z-10 grid grid-cols-7 gap-y-1 mt-1">
                              {weekMultiDayTasks.map((task) => {
                                let startCol = weekDays.findIndex((d) => d.dateStr >= task.startDate);
                                if (startCol < 0) startCol = 0;
                                let endCol = 6;
                                for (let i = 0; i < 7; i++) {
                                  if (weekDays[i].dateStr <= task.endDate) endCol = i;
                                }
                                const span = Math.max(1, endCol - startCol + 1);
                                const isActualEnd = task.endDate <= weekEnd;
                                const endDayFormatted = task.endDate.split('-').slice(1).reverse().join('/');
                                const chk = getTaskChecklistStats(task);
                                const stageInfo = getTaskStageInfo(task);
                                const clientCompanyLabel = formatClientCompanyDisplay(task);
                                const cardBgColor = showField('status') ? task.calColor : '#334155';
                                const showCatLine = showField('categoria') && Boolean(task.catColor);

                                return (
                                  <div
                                    key={`${task.id}-w${wIdx}`}
                                    style={{ gridColumn: `${startCol + 1} / span ${span}` }}
                                    {...getCalendarDragHandlers(task.id)}
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      if (isDraggingTaskRef.current) return;
                                      openTaskDetail(task.id);
                                    }}
                                    className={cn(
                                      'px-1 sm:px-1.5 flex items-center group/span min-w-0 transition-opacity cursor-pointer',
                                      canDragCalendarTask && 'active:cursor-grabbing',
                                      draggedTaskId === task.id && 'opacity-50'
                                    )}
                                    title={`Tarefa: ${task.name}${task.catName ? ` | Categoria: ${task.catName}` : ''}${chk.total > 0 ? ` [${chk.completed}/${chk.total}]` : ''} (${formatDate(task.startDate)} até ${formatDate(task.endDate)})`}
                                  >
                                    <div
                                      style={{ backgroundColor: cardBgColor }}
                                      className={cn(
                                        'relative overflow-hidden py-0.5 rounded text-left shadow-2xs text-white flex flex-col gap-0.5 min-w-0 max-w-[145px] sm:max-w-[205px] shrink-0 group-hover/span:brightness-110 transition-all',
                                        showCatLine ? 'pl-2.5 sm:pl-3 pr-1.5' : 'px-1.5'
                                      )}
                                    >
                                      {showCatLine && (
                                        <span
                                          className="absolute inset-y-0 left-0 w-1.5 sm:w-2 border-r border-white/40"
                                          style={{ backgroundColor: task.catColor! }}
                                          title={task.catName ? `Categoria: ${task.catName}` : 'Cor da categoria'}
                                        />
                                      )}
                                      <div className="flex items-center justify-between gap-1">
                                        <p className="font-bold text-[9px] sm:text-[11px] text-white leading-tight truncate">
                                          {task.name}
                                        </p>
                                        {showField('checklist') && chk.total > 0 && (
                                          <span
                                            className="inline-flex items-center gap-0.5 px-1 py-0.2 rounded bg-black/25 text-white text-[8px] sm:text-[9px] font-bold shrink-0 leading-none"
                                            title={`Checklist: ${chk.completed} de ${chk.total} concluídos`}
                                          >
                                            <CheckSquare size={8} className="shrink-0" />
                                            <span>{chk.completed}/{chk.total}</span>
                                          </span>
                                        )}
                                      </div>
                                      {clientCompanyLabel && (
                                        <p className="text-[8px] sm:text-[10px] text-white/85 truncate leading-none">
                                          {clientCompanyLabel}
                                        </p>
                                      )}
                                      {(showField('tipo') || (showField('categoria') && task.catName) || (showField('valor') && task.value && task.value > 0)) && (
                                        <div className="flex items-center gap-1 flex-wrap">
                                          {showField('tipo') && (
                                            <span className="px-1 py-0.2 rounded bg-black/25 text-white text-[8px] font-bold leading-none shrink-0">
                                              {stageInfo.isPreProd ? 'Pré-prod' : 'Produção'}
                                            </span>
                                          )}
                                          {showField('categoria') && task.catName && (
                                            <span className="px-1 py-0.2 rounded bg-black/20 text-white/95 text-[8px] font-semibold leading-none truncate max-w-[85px]">
                                              {task.catName}
                                            </span>
                                          )}
                                          {showField('valor') && task.value && task.value > 0 ? (
                                            <span className="text-[8px] font-bold text-white/90 leading-none shrink-0">
                                              {formatCurrency(task.value)}
                                            </span>
                                          ) : null}
                                        </div>
                                      )}
                                    </div>
                                    <div className="flex-1 flex items-center min-w-[12px]">
                                      <div
                                        style={{ backgroundColor: cardBgColor }}
                                        className="h-1 sm:h-1.5 flex-1 rounded-r-full opacity-90 group-hover/span:opacity-100 transition-opacity"
                                      />
                                      {isActualEnd ? (
                                        <div
                                          style={{ backgroundColor: cardBgColor }}
                                          className="px-1.5 py-0.2 rounded-full text-[8px] sm:text-[9px] font-bold text-white shadow-2xs shrink-0 -ml-1 flex items-center gap-1"
                                        >
                                          <span className="w-1.5 h-1.5 rounded-full bg-white inline-block" />
                                          <span>até {endDayFormatted}</span>
                                        </div>
                                      ) : (
                                        <span style={{ color: cardBgColor }} className="text-[10px] font-extrabold leading-none ml-0.5">
                                          →
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          )}

                          {/* Tarefas do dia (Calendário compacto ou Grade com miniaturas) */}
                          <div className="relative z-10 grid grid-cols-7 flex-1 mt-1 pb-1 sm:pb-1.5">
                            {weekDays.map((cell, cIdx) => {
                              const dayTasks = isGridMode
                                ? normalizedTasks.filter((t) => t.endDate === cell.dateStr)
                                : normalizedTasks.filter((t) => !t.isMultiDay && t.startDate === cell.dateStr);
                              return (
                                <div
                                  key={cIdx}
                                  className={cn(
                                    isGridMode
                                      ? 'px-1 sm:px-1.5 space-y-1.5 pb-1'
                                      : 'px-1 sm:px-2 space-y-1 overflow-y-auto max-h-[100px] sm:max-h-[120px]',
                                    !cell.currentMonth && 'opacity-40'
                                  )}
                                >
                                  {dayTasks.map((task) => {
                                    const chk = getTaskChecklistStats(task);
                                    const stageInfo = getTaskStageInfo(task);
                                    const clientCompanyLabel = formatClientCompanyDisplay(task);
                                    const cardBgColor = showField('status') ? task.calColor : '#334155';
                                    const showCatLine = showField('categoria') && Boolean(task.catColor);

                                    if (isGridMode) {
                                      return (
                                        <div
                                          key={task.id}
                                          {...getCalendarDragHandlers(task.id)}
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            if (isDraggingTaskRef.current) return;
                                            openTaskDetail(task.id);
                                          }}
                                          className={cn(
                                            'relative overflow-hidden p-1.5 rounded-xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 shadow-xs hover:shadow-md hover:border-blue-300 dark:hover:border-blue-600 transition-all cursor-pointer active:cursor-grabbing flex flex-col gap-1.5 min-w-0 select-none',
                                            draggedTaskId === task.id && 'opacity-50 scale-[0.98]'
                                          )}
                                          title={`Tarefa: ${task.name}${task.catName ? ` | Categoria: ${task.catName}` : ''}${clientCompanyLabel ? ` | Cliente: ${clientCompanyLabel}` : ''} | Status: ${task.status}`}
                                        >
                                          {/* Título, Categoria, Cliente e Status acima da miniatura */}
                                          <div className="flex flex-col gap-1 min-w-0">
                                            <p className="font-bold text-[10px] sm:text-[11px] text-gray-900 dark:text-gray-100 leading-tight line-clamp-2">
                                              {task.name}
                                            </p>
                                            <div className="flex flex-wrap items-center gap-1 min-w-0">
                                              {task.catName && (
                                                <span
                                                  className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[8px] sm:text-[9px] font-semibold text-white truncate max-w-full leading-none"
                                                  style={{ backgroundColor: task.catColor || '#3b82f6' }}
                                                >
                                                  {task.catName}
                                                </span>
                                              )}
                                              <span
                                                className="inline-flex items-center px-1.5 py-0.5 rounded text-[8px] sm:text-[9px] font-bold text-white shrink-0 leading-none"
                                                style={{ backgroundColor: task.calColor }}
                                              >
                                                {task.status}
                                              </span>
                                            </div>
                                            {clientCompanyLabel && (
                                              <p className="text-[9px] sm:text-[10px] font-medium text-gray-500 dark:text-gray-400 truncate leading-tight">
                                                {clientCompanyLabel}
                                              </p>
                                            )}
                                          </div>

                                          {/* Miniatura única da mídia */}
                                          <MediaThumbnail
                                            url={(task as any).cover_image_url}
                                            mediaType={(task as any).cover_media_type}
                                            title={task.name}
                                            variant="card"
                                            cacheKey={(task as any).cover_cache_key || (task as any).updated_at}
                                          />
                                        </div>
                                      );
                                    }

                                    return (
                                      <div
                                        key={task.id}
                                        {...getCalendarDragHandlers(task.id)}
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          if (isDraggingTaskRef.current) return;
                                          openTaskDetail(task.id);
                                        }}
                                        style={{ backgroundColor: cardBgColor }}
                                        className={cn(
                                          'relative overflow-hidden py-0.5 sm:py-1 rounded text-left transition-all shadow-2xs text-white flex flex-col gap-0.5 min-w-0 hover:brightness-110 cursor-pointer',
                                          canDragCalendarTask && 'active:cursor-grabbing',
                                          draggedTaskId === task.id && 'opacity-50 scale-[0.98]',
                                          showCatLine ? 'pl-2.5 sm:pl-3 pr-1 sm:pr-2' : 'px-1 sm:px-2'
                                        )}
                                        title={`Tarefa: ${task.name}${task.catName ? ` | Categoria: ${task.catName}` : ''}${chk.total > 0 ? ` [${chk.completed}/${chk.total}]` : ''}${task.client_name ? ` (${task.client_name})` : ''}`}
                                      >
                                        {showCatLine && (
                                          <span
                                            className="absolute inset-y-0 left-0 w-1.5 sm:w-2 border-r border-white/40"
                                            style={{ backgroundColor: task.catColor! }}
                                            title={task.catName ? `Categoria: ${task.catName}` : 'Cor da categoria'}
                                          />
                                        )}
                                        <div className="flex items-center justify-between gap-1">
                                          <p className="font-bold text-[9px] sm:text-[11px] text-white leading-tight truncate">
                                            {task.name}
                                          </p>
                                          {showField('checklist') && chk.total > 0 && (
                                            <span
                                              className="inline-flex items-center gap-0.5 px-1 py-0.2 rounded bg-black/25 text-white text-[8px] sm:text-[9px] font-bold shrink-0 leading-none"
                                              title={`Checklist: ${chk.completed} de ${chk.total} concluídos`}
                                            >
                                              <CheckSquare size={8} className="shrink-0" />
                                              <span>{chk.completed}/{chk.total}</span>
                                            </span>
                                          )}
                                        </div>
                                        {clientCompanyLabel && (
                                          <p className="text-[8px] sm:text-[10px] text-white/80 truncate leading-none">
                                            {clientCompanyLabel}
                                          </p>
                                        )}
                                        {(showField('tipo') || (showField('categoria') && task.catName) || (showField('valor') && task.value && task.value > 0)) && (
                                          <div className="flex items-center gap-1 flex-wrap">
                                            {showField('tipo') && (
                                              <span className="px-1 py-0.2 rounded bg-black/25 text-white text-[8px] font-bold leading-none shrink-0">
                                                {stageInfo.isPreProd ? 'Pré-prod' : 'Produção'}
                                              </span>
                                            )}
                                            {showField('categoria') && task.catName && (
                                              <span className="px-1 py-0.2 rounded bg-black/20 text-white/95 text-[8px] font-semibold leading-none truncate max-w-[85px]">
                                                {task.catName}
                                              </span>
                                            )}
                                            {showField('valor') && task.value && task.value > 0 ? (
                                              <span className="text-[8px] font-bold text-white/90 leading-none shrink-0">
                                                {formatCurrency(task.value)}
                                              </span>
                                            ) : null}
                                          </div>
                                        )}
                                      </div>
                                    );
                                  })}
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                );
              })()}
            </div>
          </div>
        </div>
        );
      })()}

      {/* VIEW 4: FEED INSTAGRAM (Formato 4x5, 3 por linha) */}
      {viewMode === 'feed' && (
        <div className="grid grid-cols-3 gap-1.5 sm:gap-4 lg:gap-6">
          {filteredTasks.map((task) => {
            const cat = categories.find((c) => c.id === task.category_id);
            const catName = (task as any).category_name || cat?.name;
            const catColor = (task as any).category_color || cat?.color || '#1e3a8a';
            const clientLabel = formatClientCompanyDisplay(task);
            const badge = getStatusColor(task.status);
            const isOverdue = isTaskOverdue(task);

            return (
              <div
                key={task.id}
                onClick={() => openTaskDetail(task.id)}
                className="relative w-full aspect-[4/5] rounded-xl sm:rounded-3xl overflow-hidden shadow-md sm:shadow-lg border border-gray-200 dark:border-slate-800 bg-[#0b1329] group cursor-pointer hover:shadow-2xl hover:scale-[1.01] transition-all duration-300 flex flex-col justify-between"
              >
                <TaskCoverMedia
                  task={task}
                  imgClassName="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  allowIframeDriveFallback={true}
                  showVideoIndicator={true}
                  fallback={
                    <div
                      className="absolute inset-0 w-full h-full flex flex-col items-center justify-center p-2 sm:p-6 text-center"
                      style={{
                        background: `linear-gradient(135deg, ${catColor} 0%, #0b1329 100%)`,
                      }}
                    >
                      <ImageIcon size={28} className="sm:w-12 sm:h-12 text-white/40 mb-1.5 sm:mb-3" />
                      <span className="text-[9px] sm:text-xs font-bold text-white/70 uppercase tracking-wider sm:tracking-widest line-clamp-2">
                        {catName || 'Arte do Post'}
                      </span>
                    </div>
                  }
                />

                {/* TOPO: Degradê com Categoria, Cliente e Nome da Tarefa */}
                <div className="relative z-10 p-1.5 pt-2 sm:p-4 sm:pt-5 bg-gradient-to-b from-[#0b1329]/95 via-[#0b1329]/75 to-transparent space-y-1 sm:space-y-1.5 pointer-events-none">
                  <div className="flex items-center justify-between gap-1 sm:gap-2">
                    <span className="px-1.5 sm:px-2.5 py-0.5 rounded-full text-[8px] sm:text-[10px] font-bold uppercase tracking-wider bg-white/20 text-white backdrop-blur-md truncate max-w-full">
                      {catName || 'Post'}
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
                  {clientLabel && (
                    <p className="hidden sm:block text-[11px] text-blue-200/90 font-medium truncate">
                      {clientLabel}
                    </p>
                  )}
                </div>

                {/* BASE: Degradê com Status e Data Final */}
                <div className="relative z-10 p-1.5 pb-2 sm:p-4 sm:pb-5 bg-gradient-to-t from-[#0b1329]/95 via-[#0b1329]/80 to-transparent space-y-1 sm:space-y-2 pointer-events-none">
                  <div className="flex items-center justify-between gap-1 sm:gap-2 flex-wrap">
                    <span className={cn('px-1.5 sm:px-2.5 py-0.5 sm:py-1 rounded-full text-[8px] sm:text-[11px] font-bold border backdrop-blur-md shadow-xs truncate max-w-full', badge)}>
                      {task.status}
                    </span>
                    <span className={cn('hidden sm:flex items-center gap-1.5 text-xs font-bold drop-shadow-sm', isOverdue ? 'text-red-400' : 'text-white/90')}>
                      <CalendarIcon size={13} className={isOverdue ? 'text-red-400' : 'text-blue-300'} />
                      {formatDate(task.delivery_date)}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ======================================================== */}
      {/* TASK DETAIL MODAL / DRAWER                               */}
      {/* ======================================================== */}
      {loadingDetail && !selectedTask && (
        <ModalPortal>
          <div className="fixed inset-0 !m-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
            <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-2xl flex items-center gap-3">
              <div className="w-5 h-5 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
              <span className="text-sm font-semibold text-gray-700 dark:text-gray-200">Carregando detalhes da tarefa...</span>
            </div>
          </div>
        </ModalPortal>
      )}

      {selectedTask && (() => {
        const taskMediaList: TaskMediaLink[] = selectedTask.media || selectedTask.media_links || [];
        const getMediaCategory = (m: TaskMediaLink): 'video' | 'image' | 'document' => {
          if (!m || !m.url) return 'document';
          const cleanUrl = (m.url || '').toLowerCase().trim();

          // 1. Respeitar media_type se especificado explicitamente
          if (m.media_type === 'video') return 'video';
          if (m.media_type === 'document') return 'document';
          if (m.media_type === 'image') return 'image';

          // 2. Extensões e plataformas de vídeo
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

          // 3. Extensões e plataformas de documentos
          if (
            /\.(pdf|doc|docx|xls|xlsx|ppt|pptx|txt|csv)(\?.*)?$/i.test(cleanUrl) ||
            cleanUrl.includes('docs.google.com/document') ||
            cleanUrl.includes('docs.google.com/spreadsheets') ||
            cleanUrl.includes('docs.google.com/presentation') ||
            cleanUrl.includes('notion.so')
          ) {
            return 'document';
          }

          // 4. Extensões de imagem
          if (
            /\.(jpg|jpeg|png|webp|gif|svg|avif|bmp)(\?.*)?$/i.test(cleanUrl) ||
            cleanUrl.includes('images.unsplash.com') ||
            cleanUrl.includes('imgur.com') ||
            cleanUrl.startsWith('data:image')
          ) {
            return 'image';
          }

          // 5. Google Drive
          if (cleanUrl.includes('drive.google.com') || cleanUrl.includes('/file/d/')) {
            if (cleanUrl.includes('video') || /\.(mp4|webm|mov|avi|mkv|m4v)/i.test(cleanUrl)) return 'video';
            if (/\.(pdf|doc|docx|xls|xlsx|ppt|pptx|txt|csv)/i.test(cleanUrl)) return 'document';
            return 'image';
          }

          // 6. Dropbox
          if (cleanUrl.includes('dropbox.com') || cleanUrl.includes('dropboxusercontent.com')) {
            if (cleanUrl.includes('video') || /\.(mp4|webm|mov|avi|mkv|m4v)/i.test(cleanUrl)) return 'video';
            if (/\.(pdf|doc|docx|xls|xlsx|ppt|pptx|txt|csv)/i.test(cleanUrl)) return 'document';
            return 'image';
          }

          return 'document';
        };

        const isImageMedia = (m: TaskMediaLink) => getMediaCategory(m) === 'image';
        const isVideoMedia = (m: TaskMediaLink) => getMediaCategory(m) === 'video';
        const isDocumentMedia = (m: TaskMediaLink) => getMediaCategory(m) === 'document';

        const imageMediaList = taskMediaList.filter(isImageMedia);
        const videoMediaList = taskMediaList.filter(isVideoMedia);

        const hasImagePreview = imageMediaList.length > 0;
        const hasVideoPreview = videoMediaList.length > 0;
        const hasLateralPreviews = taskMediaList.length > 0;

        const activeMedia = taskMediaList.find(m => m.id === selectedMediaId) || taskMediaList[0];
        const activeIsVideo = activeMedia ? isVideoMedia(activeMedia) : false;

        return (
          <ModalPortal>
            <SafeModalBackdrop
              onClose={closeTaskDetail}
              className="fixed inset-0 !m-0 z-50 flex items-center justify-center sm:p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200"
            >
              <div
                onClick={(e) => e.stopPropagation()}
                className={cn(
                  "w-full h-full sm:h-[94vh] sm:max-h-[96vh] sm:rounded-2xl bg-white dark:bg-gray-900 shadow-2xl flex flex-col overflow-hidden animate-in zoom-in-95 duration-300 transition-all",
                  hasLateralPreviews
                    ? "sm:max-w-5xl md:max-w-6xl lg:max-w-7xl xl:max-w-[1550px] 2xl:max-w-[1720px]"
                    : "sm:max-w-3xl lg:max-w-4xl"
                )}
              >
                {/* Modal Header */}
                <div className="p-6 border-b border-gray-200 dark:border-gray-800 flex items-start justify-between bg-gray-50 dark:bg-gray-850 sticky top-0 z-10 shrink-0">
                  <div className="min-w-0 pr-4">
                    <h3 className="text-lg font-bold text-gray-900 dark:text-gray-100 leading-snug">
                      {selectedTask.name}
                    </h3>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                      Cliente: <span className="font-semibold text-gray-800 dark:text-gray-200">{selectedTask.client_name}</span>
                    </p>
                    {selectedTask.visibility === 'privado' && (
                      <span className="inline-flex items-center gap-1.5 text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 mt-1.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                        Privado (Apenas Administrador)
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className="text-[10px] font-bold px-2.5 py-1 rounded-full text-white uppercase tracking-wider"
                      style={{ backgroundColor: selectedTask.category_color || '#3b82f6' }}
                    >
                      {selectedTask.category_name || 'Geral'}
                    </span>
                    <button
                      onClick={closeTaskDetail}
                      className="p-1.5 text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-200 dark:hover:bg-gray-800 rounded-lg transition-colors"
                      title="Fechar"
                    >
                      <X size={20} />
                    </button>
                  </div>
                </div>

                {/* Modal Body & Lateral Preview */}
                <div className="flex-1 flex flex-col lg:flex-row min-h-0 overflow-hidden">
                  {/* Left Column: Task Details (Flex + responsive order para Mobile e Desktop) */}
                  <div className="flex-1 overflow-y-auto p-4 sm:p-6 flex flex-col gap-5 min-w-0 bg-white dark:bg-gray-900">
              {/* Deletion Pending Alert */}
              {selectedTask.deletion_request_status === 'pending' && (
                <div className="order-1 p-4 bg-red-50 border border-red-200 rounded-xl flex items-start gap-3">
                  <AlertTriangle className="text-red-600 flex-shrink-0 mt-0.5" size={18} />
                  <div className="flex-1">
                    <p className="text-xs font-bold text-red-800">Exclusão Solicitada</p>
                    <p className="text-xs text-red-700 mt-0.5">
                      Esta tarefa está aguardando revisão do administrador para ser excluída ou mantida.
                    </p>
                    {currentUser?.role === 'ADMINISTRADOR' && (
                      <div className="flex items-center gap-2 mt-3">
                        <button
                          onClick={handleDeleteTask}
                          className="px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded-lg text-xs font-semibold"
                        >
                          Aprovar Exclusão
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Status and Action Buttons */}
              <div className="order-1 p-4 bg-gray-50 rounded-xl border border-gray-100 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-semibold text-gray-600">Status Atual:</span>
                  <select
                    value={selectedTask.status}
                    onChange={(e) => handleUpdateStatus(selectedTask.id, e.target.value as TaskStatus)}
                    className="px-3 py-1.5 text-xs font-bold bg-white border border-gray-300 rounded-lg shadow-sm"
                  >
                    {STATUS_COLUMNS.map((st) => (
                      <option key={st} value={st}>{st}</option>
                    ))}
                  </select>

                  {currentUser?.role !== 'CLIENTE' && selectedTask.status === 'Em alteração' && (
                    <div className="flex items-center gap-1.5 pl-1">
                      <button
                        type="button"
                        onClick={() => handleUpdateStatus(selectedTask.id, 'Pré-produção')}
                        className="px-2.5 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-bold transition-colors shadow-xs cursor-pointer"
                        title="Devolver a tarefa para o cliente aprovar a Pré-produção"
                      >
                        Voltar para Pré-produção
                      </button>
                      <button
                        type="button"
                        onClick={() => handleUpdateStatus(selectedTask.id, 'Em aprovação')}
                        className="px-2.5 py-1.5 bg-purple-600 hover:bg-purple-500 text-white rounded-lg text-xs font-bold transition-colors shadow-xs cursor-pointer"
                        title="Enviar para Aprovação Final do Cliente"
                      >
                        Enviar para Aprovação
                      </button>
                    </div>
                  )}
                </div>

                {/* Client Approval Controls (Exibir apenas para o cliente quando abre a tarefa para aprovar) */}
                {currentUser?.role === 'CLIENTE' && selectedTask.status === 'Em aprovação' && (
                  <div className="flex items-center gap-2">
                    <button
                      onClick={handleApprove}
                      className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-bold transition-colors shadow-sm"
                    >
                      APROVAR
                    </button>
                    <button
                      onClick={() => setShowChangeRequestModal(true)}
                      className="px-3 py-1.5 bg-amber-600 hover:bg-amber-500 text-white rounded-lg text-xs font-bold transition-colors shadow-sm"
                    >
                      SOLICITAR ALTERAÇÃO
                    </button>
                  </div>
                )}
              </div>

              {/* Task Details Info (Prazo de Entrega e Valor do Serviço) */}
              <div className="order-2 grid grid-cols-2 gap-4 text-xs">
                <div className="p-3 bg-gray-50 dark:bg-gray-800/60 rounded-xl border border-gray-100 dark:border-gray-700/60">
                  <span className="text-gray-500 dark:text-gray-400 font-medium">Prazo de Entrega:</span>
                  <p className="font-bold text-gray-900 dark:text-gray-100 mt-1">{formatDate(selectedTask.delivery_date)}</p>
                </div>
                <div className="p-3 bg-gray-50 dark:bg-gray-800/60 rounded-xl border border-gray-100 dark:border-gray-700/60">
                  <div className="flex items-center justify-between">
                    <span className="text-gray-500 dark:text-gray-400 font-medium">Valor do Serviço:</span>
                    {selectedTask.value > 0 && (
                      <span className={cn(
                        "text-[10px] font-bold px-2 py-0.5 rounded-full border",
                        selectedTask.financial_status === 'Pago'
                          ? "bg-emerald-50 text-emerald-700 border-emerald-300 dark:bg-emerald-950/40 dark:text-emerald-300"
                          : "bg-amber-50 text-amber-700 border-amber-300 dark:bg-amber-950/40 dark:text-amber-300"
                      )}>
                        {selectedTask.financial_status === 'Pago' ? 'Recebido' : 'Recebimento Pendente'}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center justify-between mt-1">
                    <p className="font-bold text-gray-900 dark:text-gray-100">
                      {selectedTask.value ? formatCurrency(selectedTask.value) : 'Não informado'}
                    </p>
                    {selectedTask.value > 0 && selectedTask.financial_status !== 'Pago' && currentUser?.role !== 'CLIENTE' && (
                      <button
                        onClick={async () => {
                          if (selectedTask.financial_id) {
                            const targetId = String(selectedTask.id).replace(/^task-/, '');
                            await fetch(`/api/finance/${selectedTask.financial_id}`, {
                              method: 'PATCH',
                              headers: { 'Content-Type': 'application/json' },
                              body: JSON.stringify({ status: 'Pago' }),
                            });
                            if (selectedTaskIdRef.current === targetId) {
                              setSelectedTask((prev: any) => (prev && selectedTaskIdRef.current === targetId) ? { ...prev, financial_status: 'Pago' } : null);
                            }
                            fetchInitialData();
                          }
                        }}
                        className="text-[10px] bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-2.5 py-1 rounded-md transition-colors cursor-pointer shadow-xs"
                        title="Marcar recebimento como pago"
                      >
                        Marcar Pago
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Pré-visualização da Mídia Inserida no Mobile (logo após Prazo de Entrega e Valor do Serviço) */}
              {hasLateralPreviews && activeMedia && (
                <div ref={previewSectionRef} className="order-3 block lg:hidden space-y-3">
                  <div className="flex items-center justify-between pb-2 border-b border-gray-200 dark:border-gray-700">
                    <span className="text-xs font-bold text-gray-700 dark:text-gray-300 uppercase tracking-wider">
                      Mídia Inserida
                    </span>

                    {taskMediaList.length > 1 && (
                      <div className="flex items-center gap-1.5 bg-gray-100 dark:bg-gray-800 px-2 py-0.5 rounded-lg border border-gray-200 dark:border-gray-700">
                        <button
                          type="button"
                          disabled={taskMediaList.indexOf(activeMedia) <= 0}
                          onClick={() => {
                            const curIdx = taskMediaList.indexOf(activeMedia);
                            if (curIdx > 0) {
                              setSelectedMediaId(taskMediaList[curIdx - 1].id);
                            }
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
                            if (curIdx < taskMediaList.length - 1) {
                              setSelectedMediaId(taskMediaList[curIdx + 1].id);
                            }
                          }}
                          className="p-1 rounded-md hover:bg-gray-200 dark:hover:bg-gray-700 disabled:opacity-30 disabled:cursor-not-allowed transition-colors text-gray-600 dark:text-gray-300"
                          title="Próxima mídia"
                        >
                          <ChevronRight size={14} />
                        </button>
                      </div>
                    )}
                  </div>

                  {activeIsVideo ? (
                    <TaskVideoPreviewCard
                      key={`mob-${activeMedia.url || activeMedia.id}`}
                      media={activeMedia}
                      taskName={selectedTask?.name}
                      onExpand={(isVert) => {
                        const orig = taskMediaList.findIndex(m => m.id === activeMedia.id);
                        setMediaViewerState({ list: taskMediaList, index: Math.max(0, orig), isVertical: isVert });
                      }}
                    />
                  ) : (
                    <TaskImagePreviewCard
                      key={`mob-${activeMedia.url || activeMedia.id}`}
                      media={activeMedia}
                      onExpand={() => {
                        const orig = taskMediaList.findIndex(m => m.id === activeMedia.id);
                        setMediaViewerState({ list: taskMediaList, index: Math.max(0, orig) });
                      }}
                    />
                  )}
                </div>
              )}

              {/* TIME TRACKER (Mobile: após Descrição | Desktop: após Prazo/Valor) */}
              <div className="order-5 lg:order-3">
                <TaskTimeTracker taskId={selectedTask.id} currentUser={currentUser} />
              </div>

              {/* Description (Mobile: após Mídia inserida | Desktop: após Timer) */}
              {selectedTask.description && (
                <div className="order-4 lg:order-4">
                  <h4 className="text-xs font-bold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-2">Descrição / Briefing / Roteiro</h4>
                  <div
                    className="p-4 bg-gray-50 dark:bg-gray-800/80 rounded-xl text-xs text-gray-800 dark:text-gray-100 leading-relaxed border border-gray-100 dark:border-gray-700/60 break-words"
                    dangerouslySetInnerHTML={{ __html: selectedTask.description }}
                  />
                </div>
              )}

              {/* ======================================================== */}
              {/* CHECKLIST & MÍDIA (Desktop: lado a lado | Mobile: Mídia -> Checklist) */}
              {/* ======================================================== */}
              <div className="order-6 md:order-5 grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
              {/* CHECKLIST SECTION */}
              {(() => {
                const chk = getTaskChecklistStats(selectedTask);
                const progressPct = chk.total > 0 ? Math.round((chk.completed / chk.total) * 100) : 0;

                return (
                  <div className="order-2 md:order-1 p-4 bg-gray-50/80 dark:bg-gray-800/60 rounded-xl border border-gray-200/80 dark:border-gray-700/70 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <CheckSquare size={15} className="text-blue-600 dark:text-blue-400 shrink-0" />
                        <h4 className="text-xs font-bold text-gray-700 dark:text-gray-200 uppercase tracking-wider">
                          Checklist
                        </h4>
                        {chk.total > 0 && (
                          <span
                            className={cn(
                              "text-xs font-bold px-2 py-0.5 rounded-full border",
                              chk.allDone
                                ? "bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800"
                                : "bg-blue-100 dark:bg-blue-950/60 text-blue-800 dark:text-blue-300 border-blue-200 dark:border-blue-800"
                            )}
                          >
                            {chk.completed}/{chk.total}
                          </span>
                        )}
                      </div>

                      {currentUser?.role !== 'CLIENTE' && !showDetailChecklistInput && chk.total === 0 && (
                        <button
                          type="button"
                          onClick={() => setShowDetailChecklistInput(true)}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300"
                        >
                          <Plus size={14} /> Adicionar Checklist
                        </button>
                      )}
                    </div>

                    {/* Barra de progresso quando há itens */}
                    {chk.total > 0 && (
                      <div className="space-y-1">
                        <div className="flex items-center justify-between text-[11px] font-semibold text-gray-500 dark:text-gray-400">
                          <span>{chk.completed} de {chk.total} concluídos</span>
                          <span>{progressPct}%</span>
                        </div>
                        <div className="w-full h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                          <div
                            className={cn(
                              "h-full transition-all duration-300 rounded-full",
                              chk.allDone ? "bg-emerald-500" : "bg-blue-600"
                            )}
                            style={{ width: `${progressPct}%` }}
                          />
                        </div>
                      </div>
                    )}

                    {/* Lista de itens do checklist */}
                    {chk.total > 0 ? (
                      <div className="space-y-1.5">
                        {chk.items.map((item) => (
                          <div
                            key={item.id}
                            onClick={() => handleToggleDetailChecklistItem(item.id)}
                            className={cn(
                              "p-2.5 rounded-xl border flex items-center justify-between gap-2.5 cursor-pointer transition-all select-none group",
                              item.completed
                                ? "bg-emerald-50/50 dark:bg-emerald-950/20 border-emerald-200/80 dark:border-emerald-900/50"
                                : "bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700 hover:border-blue-300 dark:hover:border-blue-600"
                            )}
                          >
                            <div className="flex items-center gap-2.5 min-w-0 flex-1">
                              <div
                                className={cn(
                                  "w-4 h-4 rounded-md flex items-center justify-center shrink-0 transition-colors border",
                                  item.completed
                                    ? "bg-emerald-600 border-emerald-600 text-white"
                                    : "bg-white dark:bg-gray-900 border-gray-300 dark:border-gray-600 group-hover:border-blue-500"
                                )}
                              >
                                {item.completed && <Check size={11} strokeWidth={3} />}
                              </div>
                              <span
                                className={cn(
                                  "text-xs break-words transition-all",
                                  item.completed
                                    ? "line-through text-gray-400 dark:text-gray-500 font-normal"
                                    : "text-gray-800 dark:text-gray-100 font-medium"
                                )}
                              >
                                {item.text}
                              </span>
                            </div>

                            {currentUser?.role !== 'CLIENTE' && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleRemoveDetailChecklistItem(item.id);
                                }}
                                className="p-1 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 opacity-70 group-hover:opacity-100 transition-all shrink-0"
                                title="Remover item"
                              >
                                <Trash2 size={13} />
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                    ) : (
                      !showDetailChecklistInput && (
                        <div
                          onClick={() => currentUser?.role !== 'CLIENTE' && setShowDetailChecklistInput(true)}
                          className="p-3 text-center text-xs text-gray-400 bg-white/70 dark:bg-gray-800/50 rounded-xl border border-dashed border-gray-200 dark:border-gray-700 cursor-pointer hover:border-blue-300 hover:text-blue-600 transition-colors"
                        >
                          Nenhum item no checklist. Clique para adicionar itens à tarefa.
                        </div>
                      )
                    )}

                    {/* Campo para adicionar novo item ao checklist direto na tarefa */}
                    {currentUser?.role !== 'CLIENTE' && (chk.total > 0 || showDetailChecklistInput) && (
                      <div className="flex items-center gap-2 pt-1">
                        <input
                          type="text"
                          placeholder="Digite um item do checklist e pressione Enter..."
                          value={detailChecklistItemText}
                          onChange={(e) => setDetailChecklistItemText(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleAddDetailChecklistItem();
                            }
                          }}
                          className="flex-1 px-3 py-2 text-xs bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-800 dark:text-gray-100"
                        />
                        <button
                          type="button"
                          disabled={!detailChecklistItemText.trim()}
                          onClick={handleAddDetailChecklistItem}
                          className="px-3 py-2 bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white rounded-xl text-xs font-semibold flex items-center gap-1 shrink-0 transition-colors shadow-2xs"
                        >
                          <Plus size={14} /> Adicionar
                        </button>
                      </div>
                    )}
                  </div>
                );
              })()}

              {/* ======================================================== */}
              {/* MEDIA SECTION                                            */}
              {/* ======================================================== */}
              <div className="order-1 md:order-2 p-4 bg-gray-50/80 dark:bg-gray-800/60 rounded-xl border border-gray-200/80 dark:border-gray-700/70">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <h4 className="text-xs font-bold text-gray-700 dark:text-gray-300 uppercase tracking-wider">
                      Mídia
                    </h4>
                    <span className="text-xs bg-blue-100 dark:bg-blue-950/60 text-blue-800 dark:text-blue-300 font-bold px-2 py-0.5 rounded-full">
                      {taskMediaList.length}
                    </span>
                    {savingMediaOrder && (
                      <span className="text-[10px] font-semibold text-blue-600 dark:text-blue-400 animate-pulse">
                        Salvando ordem...
                      </span>
                    )}
                  </div>

                  {currentUser?.role !== 'CLIENTE' && (
                    <button
                      onClick={() => setShowAddMediaModal(true)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300"
                    >
                      <Plus size={14} /> Adicionar Link
                    </button>
                  )}
                </div>

                <div className="space-y-2">
                  {taskMediaList.length === 0 ? (
                    <div className="p-4 text-center text-xs text-gray-400 bg-gray-50 dark:bg-gray-800/50 rounded-xl border border-gray-100 dark:border-gray-800">
                      Nenhum link de mídia anexado a esta tarefa.
                    </div>
                  ) : (
                    taskMediaList.map((med: TaskMediaLink, idx: number) => {
                      const isSelected =
                        med.id === selectedMediaId ||
                        (!selectedMediaId && (activeMedia?.id === med.id || idx === 0));
                      const canDragMedia = currentUser?.role !== 'CLIENTE' && taskMediaList.length > 1;
                      const isDragging = draggedMediaId === med.id;
                      const isDragOver = dragOverMediaId === med.id && draggedMediaId !== med.id;

                      return (
                        <div
                          key={med.id}
                          draggable={canDragMedia}
                          onDragStart={(e) => {
                            if (!canDragMedia) return;
                            setDraggedMediaId(med.id);
                            e.dataTransfer.effectAllowed = 'move';
                            e.dataTransfer.setData('text/plain', med.id);
                          }}
                          onDragOver={(e) => {
                            if (!canDragMedia) return;
                            e.preventDefault();
                            e.dataTransfer.dropEffect = 'move';
                            if (dragOverMediaId !== med.id) {
                              setDragOverMediaId(med.id);
                            }
                          }}
                          onDragLeave={() => {
                            if (dragOverMediaId === med.id) {
                              setDragOverMediaId(null);
                            }
                          }}
                          onDrop={(e) => {
                            if (!canDragMedia) return;
                            e.preventDefault();
                            const sourceId = draggedMediaId || e.dataTransfer.getData('text/plain');
                            setDraggedMediaId(null);
                            setDragOverMediaId(null);
                            if (sourceId && sourceId !== med.id) {
                              handleReorderMedia(sourceId, med.id);
                            }
                          }}
                          onDragEnd={() => {
                            setDraggedMediaId(null);
                            setDragOverMediaId(null);
                          }}
                          onClick={() => {
                            setSelectedMediaId(med.id);
                            if (typeof window !== 'undefined' && window.innerWidth < 1024) {
                              setTimeout(() => {
                                previewSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                              }, 60);
                            }
                          }}
                          className={cn(
                            "p-3.5 rounded-xl flex items-center justify-between gap-3 cursor-pointer transition-all group outline-none",
                            isSelected
                              ? "border-2 border-blue-600 dark:border-blue-500 ring-2 ring-blue-500/25 bg-blue-50/20 dark:bg-blue-950/20 shadow-xs"
                              : "border border-gray-200 dark:border-gray-700 bg-gray-50/80 dark:bg-gray-800/60 hover:bg-gray-100/80 dark:hover:bg-gray-800",
                            isDragging && "opacity-50 scale-[0.99]",
                            isDragOver && "ring-2 ring-blue-500 border-blue-500 bg-blue-50/40 dark:bg-blue-950/30"
                          )}
                          title={canDragMedia ? "Clique para exibir na pré-visualização ou arraste para reordenar" : "Clique para exibir este item na pré-visualização"}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            {canDragMedia && (
                              <span
                                className="text-gray-400 group-hover:text-gray-600 dark:group-hover:text-gray-300 cursor-grab active:cursor-grabbing shrink-0"
                                title="Arraste para cima ou para baixo para reordenar"
                              >
                                <GripVertical size={16} />
                              </span>
                            )}
                            <MediaThumbnail
                              url={med.url}
                              mediaType={med.media_type}
                              title={med.title || med.description || 'Mídia da Tarefa'}
                              variant="compact"
                              className={cn(
                                isSelected && 'ring-2 ring-blue-500 border-blue-500'
                              )}
                            />
                            <div className="min-w-0">
                              <p className={cn(
                                "text-xs truncate transition-colors",
                                isSelected
                                  ? "font-bold text-blue-600 dark:text-blue-400"
                                  : "font-semibold text-gray-900 dark:text-gray-100 group-hover:text-blue-600 dark:group-hover:text-blue-400"
                              )}>
                                {med.title || med.description || 'Mídia da Tarefa'}
                              </p>
                              <p className="text-[11px] truncate mt-0.5 text-gray-500 dark:text-gray-400">
                                {med.url}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 flex-shrink-0">
                            {isSelected && (
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full border border-blue-500/40 bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 tracking-wider">
                                Ativo
                              </span>
                            )}
                            {currentUser?.role !== 'CLIENTE' && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleDeleteMedia(med.id);
                                }}
                                className="p-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors"
                                title="Remover anexo"
                              >
                                <Trash2 size={15} />
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
              </div>

              {/* ======================================================== */}
              {/* COMMENTS & TIMELINE (Requisito 22)                       */}
              {/* ======================================================== */}
              <div className="order-7 lg:order-6">
                <h4 className="text-xs font-bold text-gray-700 uppercase tracking-wider mb-3">
                  Comentários e Histórico de Alterações
                </h4>

                <div className="space-y-3 mb-4">
                  {selectedTask.comments?.length === 0 ? (
                    <p className="text-xs text-gray-400 py-3 text-center">Nenhum comentário registrado.</p>
                  ) : (
                    selectedTask.comments?.map((c: TaskComment) => (
                      <div
                        key={c.id}
                        className={cn(
                          'p-3.5 rounded-xl border text-xs leading-relaxed',
                          c.type === 'change_request' ? 'bg-amber-50/60 border-amber-200 text-amber-900' :
                          c.type === 'approval' ? 'bg-emerald-50/60 border-emerald-200 text-emerald-900' :
                          'bg-gray-50 border-gray-200 text-gray-800'
                        )}
                      >
                        <div className="flex items-center justify-between font-semibold mb-1">
                          <span>{c.user_name || 'Usuário'}</span>
                          <span className="text-[10px] text-gray-400 font-normal">
                            {formatDate(c.created_at)}
                          </span>
                        </div>
                        <p>{c.content}</p>
                      </div>
                    ))
                  )}
                </div>

                {/* Add comment box */}
                <form onSubmit={handleAddComment} className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Escreva um comentário ou feedback..."
                    value={commentText}
                    onChange={(e) => setCommentText(e.target.value)}
                    className="flex-1 px-3.5 py-2 text-xs bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors"
                  >
                    <Send size={14} /> Enviar
                  </button>
                </form>
              </div>
            </div>

            {/* Lateral Previews Column (Apenas em telas Desktop / Grandes) */}
            {hasLateralPreviews && activeMedia && (
              <div className="hidden lg:flex w-[500px] xl:w-[580px] 2xl:w-[660px] shrink-0 border-l border-gray-200 dark:border-gray-800 bg-gray-50/80 dark:bg-gray-850 p-5 sm:p-6 flex-col gap-4 overflow-y-auto">
                <div className="flex items-center justify-between pb-2 border-b border-gray-200 dark:border-gray-700">
                  <span className="text-xs font-bold text-gray-700 dark:text-gray-300 uppercase tracking-wider">
                    Pré-visualização
                  </span>

                  {taskMediaList.length > 1 && (
                    <div className="flex items-center gap-1.5 bg-gray-100 dark:bg-gray-800 px-2 py-0.5 rounded-lg border border-gray-200 dark:border-gray-700">
                      <button
                        type="button"
                        disabled={taskMediaList.indexOf(activeMedia) <= 0}
                        onClick={() => {
                          const curIdx = taskMediaList.indexOf(activeMedia);
                          if (curIdx > 0) {
                            setSelectedMediaId(taskMediaList[curIdx - 1].id);
                          }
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
                          if (curIdx < taskMediaList.length - 1) {
                            setSelectedMediaId(taskMediaList[curIdx + 1].id);
                          }
                        }}
                        className="p-1 rounded-md hover:bg-gray-200 dark:hover:bg-gray-700 disabled:opacity-30 disabled:cursor-not-allowed transition-colors text-gray-600 dark:text-gray-300"
                        title="Próxima mídia"
                      >
                        <ChevronRight size={14} />
                      </button>
                    </div>
                  )}
                </div>

                {/* Active Media Preview Card */}
                {activeIsVideo ? (
                  <TaskVideoPreviewCard
                    key={activeMedia.url || activeMedia.id}
                    media={activeMedia}
                    taskName={selectedTask?.name}
                    onExpand={(isVert) => {
                      const orig = taskMediaList.findIndex(m => m.id === activeMedia.id);
                      setMediaViewerState({ list: taskMediaList, index: Math.max(0, orig), isVertical: isVert });
                    }}
                  />
                ) : (
                  <TaskImagePreviewCard
                    key={activeMedia.url || activeMedia.id}
                    media={activeMedia}
                    onExpand={() => {
                      const orig = taskMediaList.findIndex(m => m.id === activeMedia.id);
                      setMediaViewerState({ list: taskMediaList, index: Math.max(0, orig) });
                    }}
                  />
                )}

                {/* Multiple media selector bar */}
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
                              "flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs transition-all outline-none focus:outline-none shrink-0",
                              isCur
                                ? "border-2 border-blue-600 dark:border-blue-500 ring-2 ring-blue-500/20 bg-blue-50/30 dark:bg-blue-950/30 text-blue-600 dark:text-blue-400 font-bold shadow-xs"
                                : "border border-gray-200 dark:border-gray-700 bg-gray-100/80 dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-750 font-medium"
                            )}
                          >
                            {isVid ? (
                              <Film size={13} className={isCur ? "text-blue-600 dark:text-blue-400" : "text-gray-500 dark:text-gray-400"} />
                            ) : isImg ? (
                              <ImageIcon size={13} className={isCur ? "text-blue-600 dark:text-blue-400" : "text-gray-500 dark:text-gray-400"} />
                            ) : (
                              <FileText size={13} className={isCur ? "text-blue-600 dark:text-blue-400" : "text-gray-500 dark:text-gray-400"} />
                            )}
                            <span className="truncate max-w-[130px]">{m.title || `Item ${idx + 1}`}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Modal Footer */}
          <div className="p-4 border-t border-gray-200 bg-gray-50 flex items-center justify-between shrink-0">
            <button
              onClick={handleDeleteTask}
              className="flex items-center gap-1.5 text-xs text-red-600 hover:text-red-700 font-medium px-3 py-1.5 rounded-lg hover:bg-red-50 transition-colors"
            >
              <Trash2 size={14} />
              {currentUser?.role === 'COLABORADOR' ? 'Solicitar Exclusão' : 'Excluir Tarefa'}
            </button>

            <button
              onClick={() => openEditTask(selectedTask)}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold transition-all shadow-sm flex items-center gap-1.5 active:scale-95"
            >
              <Edit2 size={14} />
              <span>Editar Tarefa</span>
            </button>
          </div>
        </div>
      </SafeModalBackdrop>
    </ModalPortal>
  );
})()}

      {/* ======================================================== */}
      {/* MODAL: SOLICITAR ALTERAÇÃO (Obrigatório descrever)       */}
      {/* ======================================================== */}
      {showChangeRequestModal && (<ModalPortal>
        <SafeModalBackdrop
          onClose={() => setShowChangeRequestModal(false)}
          className="fixed inset-0 !m-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl p-6 max-w-md w-full shadow-2xl"
          >
            <h3 className="text-base font-bold text-gray-900 mb-1">Solicitar Alteração</h3>
            <p className="text-xs text-gray-500 mb-4">
              Descreva detalhadamente o que a equipe da agência precisa ajustar.
            </p>

            <textarea
              rows={4}
              placeholder="Descreva o que precisa ser alterado..."
              value={changeDescription}
              onChange={(e) => setChangeDescription(e.target.value)}
              required
              className="w-full p-3 text-xs border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500 mb-4"
            />

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowChangeRequestModal(false)}
                className="px-4 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-100 rounded-xl"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleRequestChange}
                disabled={!changeDescription.trim()}
                className="px-4 py-2 text-xs font-semibold bg-amber-600 hover:bg-amber-500 disabled:opacity-50 text-white rounded-xl shadow-sm"
              >
                Enviar Solicitação
              </button>
            </div>
          </div>
        </SafeModalBackdrop>
      </ModalPortal>)}

      {/* ======================================================== */}
      {/* MODAL: ADICIONAR LINK DE MÍDIA                           */}
      {/* ======================================================== */}
      {showAddMediaModal && (<ModalPortal>
        <SafeModalBackdrop
          onClose={() => setShowAddMediaModal(false)}
          className="fixed inset-0 !m-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl p-6 max-w-md w-full shadow-2xl"
          >
            <h3 className="text-base font-bold text-gray-900 mb-1">Adicionar Link de Mídia</h3>
            <p className="text-xs text-gray-500 mb-4">
              Insira o link externo (YouTube, Google Drive, Dropbox, Vimeo, etc.).
            </p>

            <form onSubmit={handleAddMedia} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  URL / Link do Vídeo ou Imagem <span className="text-red-500">*</span>
                </label>
                <input
                  type="url"
                  placeholder="https://..."
                  value={newMedia.url}
                  onChange={(e) => {
                    const val = e.target.value;
                    const detected = detectMediaType(val);
                    setNewMedia(prev => ({
                      ...prev,
                      url: val,
                      media_type: prev.media_type === 'other' || !prev.media_type ? detected : prev.media_type,
                    }));
                  }}
                  required
                  className="w-full px-3 py-2 text-xs border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Tipo de Mídia</label>
                <select
                  value={newMedia.media_type}
                  onChange={(e) => setNewMedia({ ...newMedia, media_type: e.target.value })}
                  className="w-full px-3 py-2 text-xs border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none"
                >
                  <option value="other">Auto-detectar pelo link</option>
                  <option value="video">Vídeo</option>
                  <option value="image">Imagem</option>
                  <option value="document">Documento / PDF</option>
                </select>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setShowAddMediaModal(false)}
                  className="px-4 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-100 rounded-xl"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold bg-blue-600 hover:bg-blue-500 text-white rounded-xl shadow-sm"
                >
                  Salvar Mídia
                </button>
              </div>
            </form>
          </div>
        </SafeModalBackdrop>
      </ModalPortal>)}

      {/* ======================================================== */}
      {/* MODAL: CRIAR NOVA TAREFA                                 */}
      {/* ======================================================== */}
      {showCreateModal && (<ModalPortal>
        <SafeModalBackdrop
          onClose={handleCloseCreateTaskModal}
          isDirty={isNewTaskDirty}
          confirmMessage="Você possui informações preenchidas para a nova tarefa. Deseja realmente descartar e fechar?"
          className="fixed inset-0 !m-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl p-4 sm:p-6 max-w-5xl w-full shadow-2xl relative max-h-[92vh] overflow-y-auto"
          >
            <button
              onClick={handleCloseCreateTaskModal}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-700 p-1"
            >
              <X size={20} />
            </button>
            <h3 className="text-lg font-bold text-gray-900 mb-1 pr-6">Criar Nova Tarefa</h3>
            <p className="text-xs text-gray-500 mb-5">
              Cadastre a demanda criativa. O prazo de entrega é exclusivo da produção.
            </p>

            <form onSubmit={handleCreateTask} className="space-y-4">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                {/* Coluna Esquerda: Dados Principais */}
                <div className="lg:col-span-5 space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">Nome da Tarefa *</label>
                    <input
                      type="text"
                      placeholder="Ex: Edição vídeo institucional 60s"
                      value={newTask.name}
                      onChange={(e) => setNewTask({ ...newTask, name: e.target.value })}
                      required
                      className="w-full px-3 py-2 text-xs border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none"
                    />
                  </div>

                  {/* Opção: Produção ou Pré-produção */}
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">
                      Etapa da Tarefa (Produção ou Pré-produção)
                    </label>
                    <div className="grid grid-cols-2 gap-2 p-1 bg-gray-100 rounded-xl border border-gray-200">
                      <button
                        type="button"
                        onClick={() =>
                          setNewTask({
                            ...newTask,
                            stage_type: 'producao',
                            status: 'Não iniciada',
                          })
                        }
                        className={cn(
                          'flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer',
                          newTask.stage_type !== 'pre_producao'
                            ? 'bg-blue-600 text-white shadow-xs'
                            : 'text-gray-600 hover:text-gray-900'
                        )}
                      >
                        <span className={cn('w-2 h-2 rounded-full', newTask.stage_type !== 'pre_producao' ? 'bg-white' : 'bg-blue-500')} />
                        <span>Produção</span>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          setNewTask({
                            ...newTask,
                            stage_type: 'pre_producao',
                            status: 'Pré-produção',
                          })
                        }
                        className={cn(
                          'flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer',
                          newTask.stage_type === 'pre_producao'
                            ? 'bg-indigo-600 text-white shadow-xs'
                            : 'text-gray-600 hover:text-gray-900'
                        )}
                      >
                        <span className={cn('w-2 h-2 rounded-full', newTask.stage_type === 'pre_producao' ? 'bg-white' : 'bg-indigo-500')} />
                        <span>Pré-produção</span>
                      </button>
                    </div>
                    <p className="text-[11px] text-gray-500 mt-1">
                      {newTask.stage_type === 'pre_producao'
                        ? 'Pré-produção: O cliente poderá aprovar para entrar em Produção ou solicitar alterações.'
                        : 'Produção: Segue o fluxo normal de produção da equipe.'}
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1">Cliente *</label>
                      <select
                        value={newTask.client_id}
                        onChange={(e) => setNewTask({ ...newTask, client_id: e.target.value })}
                        required
                        className="w-full px-3 py-2 text-xs border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none"
                      >
                        <option value="">Selecione a Empresa / Cliente</option>
                        {clients.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.company_name || c.trade_name || c.corporate_name || c.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1">Categoria</label>
                      <input
                        list="category-options-new"
                        value={categories.find(c => c.id === newTask.category_id)?.name || newTask.category_id}
                        onChange={(e) => {
                           const val = e.target.value;
                           const match = categories.find(c => c.name === val);
                           if (match) {
                               setNewTask({ ...newTask, category_id: match.id });
                           } else {
                               setNewTask({ ...newTask, category_id: val });
                           }
                        }}
                        onKeyDown={async (e) => {
                           if (e.key === 'Enter') {
                               e.preventDefault();
                               const val = (e.target as HTMLInputElement).value;
                               if (!val || categories.some(c => c.name === val)) return;
                               try {
                                   const res = await fetch('/api/categories?target=tasks', {
                                       method: 'POST',
                                       headers: { 'Content-Type': 'application/json' },
                                       body: JSON.stringify({ name: val })
                                   });
                                   if (res.ok) {
                                       const data = await res.json();
                                       const newCat = { id: data.id, name: val };
                                       setCategories([...categories, newCat]);
                                       setNewTask({ ...newTask, category_id: newCat.id });
                                   }
                               } catch (err) {}
                           }
                        }}
                        placeholder="Selecione ou digite e tecle Enter"
                        className="w-full px-3 py-2 text-xs border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none"
                      />
                      <datalist id="category-options-new">
                        {categories.map((cat) => (
                          <option key={cat.id} value={cat.name} />
                        ))}
                      </datalist>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1">Data Início</label>
                      <input
                        type="date"
                        value={newTask.start_date}
                        onChange={(e) => {
                          const val = e.target.value;
                          setNewTask((prev) => ({
                            ...prev,
                            start_date: val,
                            delivery_date: prev.delivery_date && prev.delivery_date < val ? val : prev.delivery_date,
                          }));
                        }}
                        className="w-full px-3 py-2 text-xs border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1">Data Final</label>
                      <input
                        type="date"
                        min={newTask.start_date || undefined}
                        value={newTask.delivery_date}
                        onChange={(e) => setNewTask({ ...newTask, delivery_date: e.target.value })}
                        className="w-full px-3 py-2 text-xs border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1">Valor (R$)</label>
                      <input
                        type="number"
                        step="0.01"
                        placeholder="0,00"
                        value={newTask.value || ''}
                        onChange={(e) => setNewTask({ ...newTask, value: parseFloat(e.target.value) || 0 })}
                        className="w-full px-3 py-2 text-xs border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5 flex items-center justify-between">
                      <span>Responsáveis</span>
                      {newTask.assignee_ids.length > 0 && (
                        <span className="text-[11px] text-blue-600 dark:text-blue-400 font-normal">
                          {newTask.assignee_ids.length} selecionado{newTask.assignee_ids.length > 1 ? 's' : ''}
                        </span>
                      )}
                    </label>
                    <div className="flex flex-wrap gap-1.5 p-2 bg-gray-50 dark:bg-gray-750/50 rounded-xl border border-gray-200 dark:border-gray-700 min-h-[42px] items-center">
                      {users.length === 0 ? (
                        <span className="text-xs text-gray-400 italic">Nenhum membro cadastrado</span>
                      ) : (
                        users.map((u) => {
                          const isSelected = newTask.assignee_ids.includes(u.id);
                          return (
                            <button
                              key={u.id}
                              type="button"
                              onClick={() => {
                                if (isSelected) {
                                  setNewTask({
                                    ...newTask,
                                    assignee_ids: newTask.assignee_ids.filter((id) => id !== u.id),
                                  });
                                } else {
                                  setNewTask({
                                    ...newTask,
                                    assignee_ids: [...newTask.assignee_ids, u.id],
                                  });
                                }
                              }}
                              className={cn(
                                'px-2.5 py-1 rounded-xl text-xs font-semibold transition-all border flex items-center gap-1.5 cursor-pointer select-none',
                                isSelected
                                  ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                                  : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600'
                              )}
                              title={u.position_name || u.role}
                            >
                              <span>{u.name}</span>
                              {isSelected && <Check size={12} className="stroke-[2.5]" />}
                            </button>
                          );
                        })
                      )}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">Visibilidade (Plano Equipe Pro)</label>
                    <div className="inline-flex p-1 bg-gray-100 rounded-xl border border-gray-200">
                      <button
                        type="button"
                        onClick={() => setNewTask({ ...newTask, visibility: 'grupo' })}
                        className={cn(
                          'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all',
                          newTask.visibility !== 'privado' ? 'bg-white text-gray-900 shadow-xs' : 'text-gray-500 hover:text-gray-700'
                        )}
                      >
                        <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block" />
                        Grupo
                      </button>
                      <button
                        type="button"
                        onClick={() => setNewTask({ ...newTask, visibility: 'privado' })}
                        className={cn(
                          'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all',
                          newTask.visibility === 'privado' ? 'bg-white text-gray-900 shadow-xs' : 'text-gray-500 hover:text-gray-700'
                        )}
                      >
                        <span className="w-2.5 h-2.5 rounded-full bg-rose-500 inline-block" />
                        Privado
                      </button>
                    </div>
                    <p className="text-[11px] text-gray-400 mt-1">
                      {newTask.visibility === 'privado' ? 'Privado: Visível exclusivamente para o administrador.' : 'Grupo: Visível para toda a equipe.'}
                    </p>
                  </div>

                  {customCalendars.length > 0 && (
                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1">Agenda Personalizada (Plano Corporativo)</label>
                      <select
                        value={newTask.calendar_id || ''}
                        onChange={(e) => {
                          const calId = e.target.value;
                          const cal = customCalendars.find((c: any) => c.id === calId);
                          setNewTask({
                            ...newTask,
                            calendar_id: calId,
                            ...(cal?.default_visibility ? { visibility: cal.default_visibility } : {}),
                          });
                        }}
                        className="w-full px-3 py-2 text-xs border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none"
                      >
                        <option value="">Criação Global (Sem agenda específica)</option>
                        {customCalendars.map((cal: any) => (
                          <option key={cal.id} value={cal.id}>
                            {cal.name} ({cal.default_visibility === 'privado' ? 'Privada' : 'Grupo'})
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  {/* Links da Mídia (Imagem, Vídeo ou Referência) */}
                  <div className="p-3 bg-blue-50/60 dark:bg-blue-950/20 border border-blue-200/80 dark:border-blue-900/40 rounded-xl space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <label className="text-xs font-semibold text-gray-700 dark:text-gray-300 flex items-center gap-1.5">
                        <Film size={14} className="text-blue-600" />
                        <span>Links de Imagem ou Vídeo (Opcional)</span>
                      </label>
                      {newTask.media_links.filter((m) => m.url.trim()).length > 0 && (
                        <span className="text-[10px] font-bold text-blue-600 bg-blue-100 dark:bg-blue-900/60 px-2 py-0.5 rounded-full uppercase tracking-wider">
                          {newTask.media_links.filter((m) => m.url.trim()).length} {newTask.media_links.filter((m) => m.url.trim()).length === 1 ? 'link' : 'links'}
                        </span>
                      )}
                    </div>

                    <div className="space-y-2.5">
                      {newTask.media_links.map((link, index) => (
                        <div
                          key={link.id}
                          className="p-2.5 bg-white/80 dark:bg-gray-900/40 border border-blue-100 dark:border-blue-900/40 rounded-xl space-y-2"
                        >
                          <div className="flex items-center gap-1.5">
                            <input
                              type="url"
                              placeholder="Ex: https://youtube.com/..., https://drive.google.com/..., https://.../foto.png"
                              value={link.url}
                              onChange={(e) => {
                                const val = e.target.value;
                                const detected = detectMediaType(val);
                                setNewTask((prev) => ({
                                  ...prev,
                                  media_links: prev.media_links.map((item, idx) =>
                                    idx === index
                                      ? {
                                          ...item,
                                          url: val,
                                          media_type:
                                            item.media_type === 'other' || !item.media_type
                                              ? detected
                                              : item.media_type,
                                        }
                                      : item
                                  ),
                                }));
                              }}
                              className="flex-1 px-3 py-2 text-xs border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none"
                            />
                            {newTask.media_links.length > 1 && (
                              <button
                                type="button"
                                onClick={() =>
                                  setNewTask((prev) => ({
                                    ...prev,
                                    media_links: prev.media_links.filter((_, idx) => idx !== index),
                                  }))
                                }
                                className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 rounded-lg transition-colors shrink-0"
                                title="Remover link"
                              >
                                <Trash2 size={14} />
                              </button>
                            )}
                          </div>

                          {link.url && (
                            <div className="grid grid-cols-2 gap-2 pt-0.5 animate-in fade-in duration-150">
                              <div>
                                <label className="block text-[11px] text-gray-500 mb-1">Título do Anexo</label>
                                <input
                                  type="text"
                                  placeholder="Ex: Vídeo de referência / Arte"
                                  value={link.title}
                                  onChange={(e) =>
                                    setNewTask((prev) => ({
                                      ...prev,
                                      media_links: prev.media_links.map((item, idx) =>
                                        idx === index ? { ...item, title: e.target.value } : item
                                      ),
                                    }))
                                  }
                                  className="w-full px-2.5 py-1.5 text-xs border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                                />
                              </div>
                              <div>
                                <label className="block text-[11px] text-gray-500 mb-1">Tipo de Mídia</label>
                                <select
                                  value={link.media_type || 'other'}
                                  onChange={(e) =>
                                    setNewTask((prev) => ({
                                      ...prev,
                                      media_links: prev.media_links.map((item, idx) =>
                                        idx === index ? { ...item, media_type: e.target.value } : item
                                      ),
                                    }))
                                  }
                                  className="w-full px-2.5 py-1.5 text-xs border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                                >
                                  <option value="other">Auto-detectar</option>
                                  <option value="video">Vídeo</option>
                                  <option value="image">Imagem</option>
                                  <option value="document">Documento</option>
                                </select>
                              </div>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        setNewTask((prev) => ({
                          ...prev,
                          media_links: [...prev.media_links, createEmptyMediaLink()],
                        }))
                      }
                      className="w-full py-1.5 px-3 border border-dashed border-blue-300 dark:border-blue-800 hover:border-blue-500 hover:bg-blue-100/50 dark:hover:bg-blue-900/30 text-blue-600 dark:text-blue-400 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <Plus size={14} />
                      <span>Adicionar mais links</span>
                    </button>
                  </div>
                </div>

                {/* Coluna Direita: Descrição / Roteiro + Checklist */}
                <div className="lg:col-span-7 flex flex-col space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">Descrição / Roteiro</label>
                    <div>
                      <RichTextEditor
                        value={newTask.description || ''}
                        onChange={(val) => setNewTask({ ...newTask, description: val })}
                        placeholder="Instruções de edição, formato, requisitos, roteiro..."
                        minHeight="210px"
                      />
                    </div>
                  </div>

                  {/* Checklist da Nova Tarefa */}
                  <div className="p-3.5 bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700 rounded-xl space-y-2.5">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-semibold text-gray-700 dark:text-gray-300 flex items-center gap-1.5">
                        <CheckSquare size={14} className="text-blue-600" />
                        <span>Checklist da Tarefa (Opcional)</span>
                      </label>
                      {newTask.checklist.length > 0 && (
                        <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300">
                          {newTask.checklist.filter((i) => i.completed).length}/{newTask.checklist.length}
                        </span>
                      )}
                    </div>

                    <div className="flex gap-2">
                      <input
                        type="text"
                        placeholder="Adicionar item ao checklist (Ex: Decupar vídeo, Legendar...)"
                        value={newChecklistItemText}
                        onChange={(e) => setNewChecklistItemText(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            if (!newChecklistItemText.trim()) return;
                            setNewTask((prev) => ({
                              ...prev,
                              checklist: [
                                ...prev.checklist,
                                {
                                  id: 'chk_' + Math.random().toString(36).substring(2, 9) + Date.now().toString(36),
                                  text: newChecklistItemText.trim(),
                                  completed: false,
                                },
                              ],
                            }));
                            setNewChecklistItemText('');
                          }
                        }}
                        className="flex-1 px-3 py-2 text-xs border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none"
                      />
                      <button
                        type="button"
                        disabled={!newChecklistItemText.trim()}
                        onClick={() => {
                          if (!newChecklistItemText.trim()) return;
                          setNewTask((prev) => ({
                            ...prev,
                            checklist: [
                              ...prev.checklist,
                              {
                                id: 'chk_' + Math.random().toString(36).substring(2, 9) + Date.now().toString(36),
                                text: newChecklistItemText.trim(),
                                completed: false,
                              },
                            ],
                          }));
                          setNewChecklistItemText('');
                        }}
                        className="px-3 py-2 bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white rounded-xl text-xs font-bold flex items-center gap-1 shrink-0 transition-colors"
                      >
                        <Plus size={14} />
                        <span>Adicionar</span>
                      </button>
                    </div>

                    {newTask.checklist.length > 0 && (
                      <div className="space-y-1.5 max-h-44 overflow-y-auto pr-1 pt-1">
                        {newTask.checklist.map((item) => (
                          <div
                            key={item.id}
                            onClick={() =>
                              setNewTask((prev) => ({
                                ...prev,
                                checklist: prev.checklist.map((i) =>
                                  i.id === item.id ? { ...i, completed: !i.completed } : i
                                ),
                              }))
                            }
                            className="px-3 py-2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl flex items-center justify-between gap-2 cursor-pointer select-none group"
                          >
                            <div className="flex items-center gap-2 min-w-0 flex-1">
                              <div
                                className={cn(
                                  "w-4 h-4 rounded flex items-center justify-center shrink-0 border transition-colors",
                                  item.completed
                                    ? "bg-emerald-600 border-emerald-600 text-white"
                                    : "bg-white dark:bg-gray-900 border-gray-300 dark:border-gray-600"
                                )}
                              >
                                {item.completed && <Check size={10} strokeWidth={3} />}
                              </div>
                              <span
                                className={cn(
                                  "text-xs truncate",
                                  item.completed ? "line-through text-gray-400" : "text-gray-800 dark:text-gray-100 font-medium"
                                )}
                              >
                                {item.text}
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setNewTask((prev) => ({
                                  ...prev,
                                  checklist: prev.checklist.filter((i) => i.id !== item.id),
                                }));
                              }}
                              className="p-1 text-gray-400 hover:text-red-600 rounded-lg transition-colors shrink-0"
                              title="Remover item"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-gray-100">
                <button
                  type="button"
                  disabled={isCreatingTask}
                  onClick={handleCloseCreateTaskModal}
                  className="px-4 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-100 disabled:opacity-50 rounded-xl"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isCreatingTask}
                  className="px-5 py-2 text-xs font-semibold bg-blue-600 hover:bg-blue-500 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-xl shadow-sm transition-colors"
                >
                  {isCreatingTask ? 'Criando...' : 'Criar Tarefa'}
                </button>
              </div>
            </form>
          </div>
        </SafeModalBackdrop>
      </ModalPortal>)}

      {/* ======================================================== */}
      {/* MODAL: EDITAR TAREFA                                      */}
      {/* ======================================================== */}
      {showEditTaskModal && selectedTask && (<ModalPortal>
        <SafeModalBackdrop
          onClose={handleCloseEditTaskModal}
          isDirty={isEditTaskDirty}
          confirmMessage="Você possui alterações não salvas na tarefa. Deseja realmente descartar as alterações e fechar?"
          className="fixed inset-0 !m-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl p-4 sm:p-6 max-w-5xl w-full shadow-2xl relative max-h-[92vh] overflow-y-auto"
          >
            <button
              onClick={handleCloseEditTaskModal}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-700 p-1"
            >
              <X size={20} />
            </button>

            <h3 className="text-lg font-bold text-gray-900 mb-1 flex items-center gap-2">
              <Edit2 size={18} className="text-blue-600" />
              Editar Dados da Tarefa
            </h3>
            <p className="text-xs text-gray-500 mb-5">
              Altere os parâmetros da tarefa, cliente, responsáveis ou prazo de entrega.
            </p>

            <form onSubmit={handleUpdateTask} className="space-y-4">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                {/* Coluna Esquerda: Dados Principais */}
                <div className="lg:col-span-5 space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">Nome da Tarefa *</label>
                    <input
                      type="text"
                      required
                      value={editTaskForm.name}
                      onChange={(e) => setEditTaskForm({ ...editTaskForm, name: e.target.value })}
                      className="w-full px-3 py-2 text-xs border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none"
                    />
                  </div>

                  {/* Opção Rápida: Produção ou Pré-produção na Edição */}
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">
                      Etapa da Tarefa (Produção ou Pré-produção)
                    </label>
                    <div className="grid grid-cols-2 gap-2 p-1 bg-gray-100 rounded-xl border border-gray-200">
                      <button
                        type="button"
                        onClick={() =>
                          setEditTaskForm({
                            ...editTaskForm,
                            status: editTaskForm.status === 'Pré-produção' ? 'Em produção' : editTaskForm.status,
                          })
                        }
                        className={cn(
                          'flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer',
                          editTaskForm.status !== 'Pré-produção'
                            ? 'bg-blue-600 text-white shadow-xs'
                            : 'text-gray-600 hover:text-gray-900'
                        )}
                      >
                        <span className={cn('w-2 h-2 rounded-full', editTaskForm.status !== 'Pré-produção' ? 'bg-white' : 'bg-blue-500')} />
                        <span>Produção</span>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          setEditTaskForm({
                            ...editTaskForm,
                            status: 'Pré-produção',
                          })
                        }
                        className={cn(
                          'flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer',
                          editTaskForm.status === 'Pré-produção'
                            ? 'bg-indigo-600 text-white shadow-xs'
                            : 'text-gray-600 hover:text-gray-900'
                        )}
                      >
                        <span className={cn('w-2 h-2 rounded-full', editTaskForm.status === 'Pré-produção' ? 'bg-white' : 'bg-indigo-500')} />
                        <span>Pré-produção</span>
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1">Cliente *</label>
                      <select
                        value={editTaskForm.client_id}
                        onChange={(e) => setEditTaskForm({ ...editTaskForm, client_id: e.target.value })}
                        required
                        className="w-full px-3 py-2 text-xs border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none"
                      >
                        <option value="">Selecione a Empresa / Cliente</option>
                        {clients.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.company_name || c.trade_name || c.corporate_name || c.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1">Categoria</label>
                      <input
                        list="category-options-edit"
                        value={categories.find(c => c.id === editTaskForm.category_id)?.name || editTaskForm.category_id}
                        onChange={(e) => {
                           const val = e.target.value;
                           const match = categories.find(c => c.name === val);
                           if (match) {
                               setEditTaskForm({ ...editTaskForm, category_id: match.id });
                           } else {
                               setEditTaskForm({ ...editTaskForm, category_id: val });
                           }
                        }}
                        onKeyDown={async (e) => {
                           if (e.key === 'Enter') {
                               e.preventDefault();
                               const val = (e.target as HTMLInputElement).value;
                               if (!val || categories.some(c => c.name === val)) return;
                               try {
                                   const res = await fetch('/api/categories?target=tasks', {
                                       method: 'POST',
                                       headers: { 'Content-Type': 'application/json' },
                                       body: JSON.stringify({ name: val })
                                   });
                                   if (res.ok) {
                                       const data = await res.json();
                                       const newCat = { id: data.id, name: val };
                                       setCategories([...categories, newCat]);
                                       setEditTaskForm({ ...editTaskForm, category_id: newCat.id });
                                   }
                               } catch (err) {}
                           }
                        }}
                        placeholder="Selecione ou digite e tecle Enter"
                        className="w-full px-3 py-2 text-xs border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none"
                      />
                      <datalist id="category-options-edit">
                        {categories.map((cat) => (
                          <option key={cat.id} value={cat.name} />
                        ))}
                      </datalist>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">Visibilidade (Plano Equipe Pro)</label>
                    <div className="inline-flex p-1 bg-gray-100 rounded-xl border border-gray-200">
                      <button
                        type="button"
                        onClick={() => setEditTaskForm({ ...editTaskForm, visibility: 'grupo' })}
                        className={cn(
                          'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all',
                          editTaskForm.visibility !== 'privado' ? 'bg-white text-gray-900 shadow-xs' : 'text-gray-500 hover:text-gray-700'
                        )}
                      >
                        <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block" />
                        Grupo
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditTaskForm({ ...editTaskForm, visibility: 'privado' })}
                        className={cn(
                          'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all',
                          editTaskForm.visibility === 'privado' ? 'bg-white text-gray-900 shadow-xs' : 'text-gray-500 hover:text-gray-700'
                        )}
                      >
                        <span className="w-2.5 h-2.5 rounded-full bg-rose-500 inline-block" />
                        Privado
                      </button>
                    </div>
                  </div>

                  {customCalendars.length > 0 && (
                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1">Agenda Personalizada (Plano Corporativo)</label>
                      <select
                        value={editTaskForm.calendar_id || ''}
                        onChange={(e) => {
                          const calId = e.target.value;
                          const cal = customCalendars.find((c) => c.id === calId);
                          setEditTaskForm({
                            ...editTaskForm,
                            calendar_id: calId,
                            ...(cal?.default_visibility ? { visibility: cal.default_visibility } : {}),
                          });
                        }}
                        className="w-full px-3 py-2 text-xs border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none"
                      >
                        <option value="">Criação Global (Sem agenda específica)</option>
                        {customCalendars.map((cal) => (
                          <option key={cal.id} value={cal.id}>
                            {cal.name} ({cal.default_visibility === 'privado' ? 'Privada' : 'Grupo'})
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1">Status</label>
                      <select
                        value={editTaskForm.status}
                        onChange={(e) => setEditTaskForm({ ...editTaskForm, status: e.target.value })}
                        className="w-full px-3 py-2 text-xs border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none"
                      >
                        {STATUS_COLUMNS.map((st) => (
                          <option key={st} value={st}>{st}</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1">Data Início</label>
                      <input
                        type="date"
                        value={editTaskForm.start_date}
                        onChange={(e) => {
                          const val = e.target.value;
                          setEditTaskForm((prev) => ({
                            ...prev,
                            start_date: val,
                            delivery_date: prev.delivery_date && prev.delivery_date < val ? val : prev.delivery_date,
                          }));
                        }}
                        className="w-full px-3 py-2 text-xs border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1">Data Final</label>
                      <input
                        type="date"
                        min={editTaskForm.start_date || undefined}
                        value={editTaskForm.delivery_date}
                        onChange={(e) => setEditTaskForm({ ...editTaskForm, delivery_date: e.target.value })}
                        className="w-full px-3 py-2 text-xs border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1">Valor (R$)</label>
                      <input
                        type="number"
                        step="0.01"
                        value={editTaskForm.value}
                        onChange={(e) => setEditTaskForm({ ...editTaskForm, value: parseFloat(e.target.value) || 0 })}
                        className="w-full px-3 py-2 text-xs border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5 flex items-center justify-between">
                      <span>Responsáveis</span>
                      {editTaskForm.assignee_ids.length > 0 && (
                        <span className="text-[11px] text-blue-600 dark:text-blue-400 font-normal">
                          {editTaskForm.assignee_ids.length} selecionado{editTaskForm.assignee_ids.length > 1 ? 's' : ''}
                        </span>
                      )}
                    </label>
                    <div className="flex flex-wrap gap-1.5 p-2 bg-gray-50 dark:bg-gray-750/50 rounded-xl border border-gray-200 dark:border-gray-700 min-h-[42px] items-center">
                      {users.length === 0 ? (
                        <span className="text-xs text-gray-400 italic">Nenhum membro cadastrado</span>
                      ) : (
                        users.map((u) => {
                          const isSelected = editTaskForm.assignee_ids.includes(u.id);
                          return (
                            <button
                              key={u.id}
                              type="button"
                              onClick={() => {
                                if (isSelected) {
                                  setEditTaskForm({
                                    ...editTaskForm,
                                    assignee_ids: editTaskForm.assignee_ids.filter((id: string) => id !== u.id),
                                  });
                                } else {
                                  setEditTaskForm({
                                    ...editTaskForm,
                                    assignee_ids: [...editTaskForm.assignee_ids, u.id],
                                  });
                                }
                              }}
                              className={cn(
                                'px-2.5 py-1 rounded-xl text-xs font-semibold transition-all border flex items-center gap-1.5 cursor-pointer select-none',
                                isSelected
                                  ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                                  : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600'
                              )}
                              title={u.position_name || u.role}
                            >
                              <span>{u.name}</span>
                              {isSelected && <Check size={12} className="stroke-[2.5]" />}
                            </button>
                          );
                        })
                      )}
                    </div>
                  </div>
                </div>

                {/* Coluna Direita: Descrição / Roteiro */}
                <div className="lg:col-span-7 flex flex-col space-y-4">
                  <div className="flex-1 flex flex-col">
                    <label className="block text-xs font-semibold text-gray-700 mb-1">Descrição / Roteiro</label>
                    <div className="flex-1">
                      <RichTextEditor
                        value={editTaskForm.description || ''}
                        onChange={(val) => setEditTaskForm({ ...editTaskForm, description: val })}
                        placeholder="Instruções de edição, formato, requisitos, roteiro..."
                        minHeight="280px"
                      />
                    </div>
                  </div>
                </div>

                {/* Linha Inferior: Checklist e Mídias lado a lado no Desktop */}
                <div className="lg:col-span-12 grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
                  {/* Checklist da Tarefa na Edição */}
                  <div className="p-3.5 bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700 rounded-xl space-y-2.5">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-semibold text-gray-700 dark:text-gray-300 flex items-center gap-1.5">
                        <CheckSquare size={14} className="text-blue-600" />
                        <span>Checklist da Tarefa</span>
                      </label>
                      {editTaskForm.checklist.length > 0 && (
                        <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300">
                          {editTaskForm.checklist.filter((i) => i.completed).length}/{editTaskForm.checklist.length}
                        </span>
                      )}
                    </div>

                    <div className="flex gap-2">
                      <input
                        type="text"
                        placeholder="Adicionar item ao checklist..."
                        value={editChecklistItemText}
                        onChange={(e) => setEditChecklistItemText(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            if (!editChecklistItemText.trim()) return;
                            setEditTaskForm((prev) => ({
                              ...prev,
                              checklist: [
                                ...prev.checklist,
                                {
                                  id: 'chk_' + Math.random().toString(36).substring(2, 9) + Date.now().toString(36),
                                  text: editChecklistItemText.trim(),
                                  completed: false,
                                },
                              ],
                            }));
                            setEditChecklistItemText('');
                          }
                        }}
                        className="flex-1 px-3 py-2 text-xs border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none"
                      />
                      <button
                        type="button"
                        disabled={!editChecklistItemText.trim()}
                        onClick={() => {
                          if (!editChecklistItemText.trim()) return;
                          setEditTaskForm((prev) => ({
                            ...prev,
                            checklist: [
                              ...prev.checklist,
                              {
                                id: 'chk_' + Math.random().toString(36).substring(2, 9) + Date.now().toString(36),
                                text: editChecklistItemText.trim(),
                                completed: false,
                              },
                            ],
                          }));
                          setEditChecklistItemText('');
                        }}
                        className="px-3 py-2 bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white rounded-xl text-xs font-bold flex items-center gap-1 shrink-0 transition-colors"
                      >
                        <Plus size={14} />
                        <span>Adicionar</span>
                      </button>
                    </div>

                    {editTaskForm.checklist.length > 0 && (
                      <div className="space-y-1.5 max-h-60 overflow-y-auto pr-1 pt-1">
                        {editTaskForm.checklist.map((item) => (
                          <div
                            key={item.id}
                            onClick={() =>
                              setEditTaskForm((prev) => ({
                                ...prev,
                                checklist: prev.checklist.map((i) =>
                                  i.id === item.id ? { ...i, completed: !i.completed } : i
                                ),
                              }))
                            }
                            className="px-3 py-2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl flex items-center justify-between gap-2 cursor-pointer select-none group"
                          >
                            <div className="flex items-center gap-2 min-w-0 flex-1">
                              <div
                                className={cn(
                                  "w-4 h-4 rounded flex items-center justify-center shrink-0 border transition-colors",
                                  item.completed
                                    ? "bg-emerald-600 border-emerald-600 text-white"
                                    : "bg-white dark:bg-gray-900 border-gray-300 dark:border-gray-600"
                                )}
                              >
                                {item.completed && <Check size={10} strokeWidth={3} />}
                              </div>
                              <span
                                className={cn(
                                  "text-xs truncate",
                                  item.completed ? "line-through text-gray-400" : "text-gray-800 dark:text-gray-100 font-medium"
                                )}
                              >
                                {item.text}
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setEditTaskForm((prev) => ({
                                  ...prev,
                                  checklist: prev.checklist.filter((i) => i.id !== item.id),
                                }));
                              }}
                              className="p-1 text-gray-400 hover:text-red-600 rounded-lg transition-colors shrink-0"
                              title="Remover item"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Mídias da Tarefa (Ver existentes, remover ou inserir novas) */}
                  {(() => {
                    const editMediaList: TaskMediaLink[] = selectedTask.media || selectedTask.media_links || [];
                    return (
                      <div className="p-3.5 bg-blue-50/60 dark:bg-blue-950/20 border border-blue-200/80 dark:border-blue-900/40 rounded-xl space-y-3">
                        <div className="flex items-center justify-between">
                          <label className="text-xs font-semibold text-gray-700 dark:text-gray-300 flex items-center gap-1.5">
                            <Film size={14} className="text-blue-600" />
                            <span>Mídias da Tarefa ({editMediaList.length})</span>
                          </label>
                          {editNewMedia.url && (
                            <span className="text-[10px] font-bold text-blue-600 bg-blue-100 dark:bg-blue-900/60 px-2 py-0.5 rounded-full uppercase tracking-wider">
                              {editNewMedia.media_type === 'video' ? 'Vídeo' : editNewMedia.media_type === 'image' ? 'Imagem' : 'Link'}
                            </span>
                          )}
                        </div>

                        {/* Lista de mídias já existentes na tarefa com miniatura e botão de remover */}
                        {editMediaList.length > 0 ? (
                          <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                            {editMediaList.map((med, idx) => (
                              <div
                                key={med.id || idx}
                                className="p-2.5 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 flex items-center justify-between gap-2.5 shadow-2xs"
                              >
                                <div
                                  onClick={() => setMediaViewerState({ list: editMediaList, index: idx })}
                                  className="flex items-center gap-2.5 min-w-0 flex-1 cursor-pointer group"
                                  title="Clique para visualizar a mídia"
                                >
                                  <MediaThumbnail
                                    url={med.url}
                                    mediaType={med.media_type}
                                    title={med.title || med.description || `Mídia ${idx + 1}`}
                                    variant="compact"
                                    className="w-12 h-12"
                                  />
                                  <div className="min-w-0 flex-1">
                                    <p className="text-xs font-bold text-gray-800 dark:text-gray-100 truncate group-hover:text-blue-600 transition-colors">
                                      {med.title || med.description || `Mídia ${idx + 1}`}
                                    </p>
                                    <p className="text-[11px] text-gray-400 truncate">
                                      {med.url}
                                    </p>
                                  </div>
                                </div>

                                <div className="flex items-center gap-1 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() => setMediaViewerState({ list: editMediaList, index: idx })}
                                    className="p-1.5 text-gray-500 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-gray-700 rounded-lg transition-colors"
                                    title="Ver mídia"
                                  >
                                    <Maximize2 size={14} />
                                  </button>
                                  <a
                                    href={med.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="p-1.5 text-gray-500 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-gray-700 rounded-lg transition-colors"
                                    title="Abrir link em nova aba"
                                  >
                                    <ExternalLink size={14} />
                                  </a>
                                  <button
                                    type="button"
                                    disabled={removingMediaId === med.id}
                                    onClick={() => handleDeleteMedia(med.id)}
                                    className="px-2 py-1 text-[11px] font-semibold text-red-600 hover:text-white hover:bg-red-600 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800/60 rounded-lg transition-colors flex items-center gap-1 disabled:opacity-50"
                                    title="Remover esta mídia"
                                  >
                                    <Trash2 size={13} />
                                    <span>Remover</span>
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div className="p-2.5 text-center text-[11px] text-gray-500 bg-white/80 dark:bg-gray-800/60 rounded-lg border border-dashed border-gray-300 dark:border-gray-700">
                            Nenhuma mídia cadastrada nesta tarefa.
                          </div>
                        )}

                        {/* Campos para inserir mais mídia */}
                        <div className="pt-2 border-t border-blue-200/60 dark:border-blue-900/40 space-y-2">
                          <label className="block text-[11px] font-bold text-gray-700 dark:text-gray-300">
                            Inserir nova mídia (Imagem, Vídeo ou Link)
                          </label>
                          <div className="flex gap-2">
                            <input
                              type="url"
                              placeholder="Cole o link aqui (YouTube, Google Drive, Foto...)"
                              value={editNewMedia.url}
                              onChange={(e) => {
                                const val = e.target.value;
                                const detected = detectMediaType(val);
                                setEditNewMedia((prev) => ({
                                  ...prev,
                                  url: val,
                                  media_type: prev.media_type === 'other' || !prev.media_type ? detected : prev.media_type,
                                }));
                              }}
                              className="flex-1 px-3 py-2 text-xs border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none"
                            />
                            <button
                              type="button"
                              disabled={!editNewMedia.url.trim() || addingEditMedia}
                              onClick={handleAddMediaInEdit}
                              className="px-3 py-2 bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white rounded-xl text-xs font-bold flex items-center gap-1 shrink-0 shadow-2xs transition-colors"
                              title="Inserir mídia na tarefa"
                            >
                              <Plus size={14} />
                              <span>{addingEditMedia ? 'Inserindo...' : 'Inserir'}</span>
                            </button>
                          </div>

                          {editNewMedia.url && (
                            <div className="grid grid-cols-2 gap-2 pt-1 animate-in fade-in duration-150">
                              <div>
                                <label className="block text-[11px] text-gray-500 mb-1">Título do Anexo</label>
                                <input
                                  type="text"
                                  placeholder="Ex: Vídeo versão 2 / Arte"
                                  value={editNewMedia.title}
                                  onChange={(e) => setEditNewMedia({ ...editNewMedia, title: e.target.value })}
                                  className="w-full px-2.5 py-1.5 text-xs border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                                />
                              </div>
                              <div>
                                <label className="block text-[11px] text-gray-500 mb-1">Tipo de Mídia</label>
                                <select
                                  value={editNewMedia.media_type}
                                  onChange={(e) => setEditNewMedia({ ...editNewMedia, media_type: e.target.value })}
                                  className="w-full px-2.5 py-1.5 text-xs border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                                >
                                  <option value="other">Auto-detectar</option>
                                  <option value="video">Vídeo</option>
                                  <option value="image">Imagem</option>
                                  <option value="document">Documento</option>
                                </select>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })()}
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-gray-100">
                <button
                  type="button"
                  onClick={handleCloseEditTaskModal}
                  className="px-4 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-100 rounded-xl"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-semibold bg-blue-600 hover:bg-blue-500 text-white rounded-xl shadow-sm"
                >
                  Salvar Alterações
                </button>
              </div>
            </form>
          </div>
        </SafeModalBackdrop>
      </ModalPortal>)}

      {/* MediaViewer Overlay (ModalPortal garante renderização acima da tarefa com z-[100]) */}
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
    
      <ConfirmModal
        isOpen={confirmState.isOpen}
        title={confirmState.title}
        message={confirmState.message}
        type={confirmState.type}
        onConfirm={confirmState.onConfirm}
        onCancel={() => setConfirmState(prev => ({ ...prev, isOpen: false }))}
      />
    </div>
  );
}
