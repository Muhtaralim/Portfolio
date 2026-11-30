import { MouseEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  FileText,
  Maximize,
  Maximize2,
  Minimize2,
  MoveHorizontal,
  RotateCw,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  formatFileSize,
  getFileExtensionLabel,
  isImageType,
  isPdfType,
  isVideoType,
  UploadedDocumentRecord,
} from '../lib/portfolioStorage';
import { PdfCanvasViewer } from './PdfCanvasViewer';
import { useFocusTrap } from '../lib/useFocusTrap';

type ImageFitMode = 'contain' | 'width' | 'manual';

interface DocumentViewerModalProps {
  documents: UploadedDocumentRecord[];
  activeDocId: string | null;
  onClose: () => void;
  onNavigate: (id: string) => void;
}

function ImageStageViewer({
  src,
  title,
}: {
  src: string;
  title: string;
}) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [stageSize, setStageSize] = useState({ width: 0, height: 0 });
  const [naturalSize, setNaturalSize] = useState<{ width: number; height: number } | null>(null);
  const [fitMode, setFitMode] = useState<ImageFitMode>('contain');
  const [manualScale, setManualScale] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [isPanning, setIsPanning] = useState(false);

  const panStateRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    scrollLeft: number;
    scrollTop: number;
  }>({ active: false, startX: 0, startY: 0, scrollLeft: 0, scrollTop: 0 });

  // Reset per image
  useEffect(() => {
    setFitMode('contain');
    setManualScale(1);
    setRotation(0);
    setNaturalSize(null);
  }, [src]);

  // Measure available stage container
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;

    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      setStageSize((prev) => {
        const nextW = Math.floor(rect.width);
        const nextH = Math.floor(rect.height);
        if (prev.width === nextW && prev.height === nextH) return prev;
        return { width: nextW, height: nextH };
      });
    };

    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const isRotatedQuarter = rotation === 90 || rotation === 270;

  // Compute exact display scale relative to natural pixel size
  const { effectiveScale, displayW, displayH, boxW, boxH } = useMemo(() => {
    if (!naturalSize || stageSize.width < 40 || stageSize.height < 40) {
      return { effectiveScale: 1, displayW: 0, displayH: 0, boxW: 0, boxH: 0 };
    }

    const rotatedNatW = isRotatedQuarter ? naturalSize.height : naturalSize.width;
    const rotatedNatH = isRotatedQuarter ? naturalSize.width : naturalSize.height;

    const availW = Math.max(160, stageSize.width - 40);
    const availH = Math.max(160, stageSize.height - 32);

    let scale: number;
    if (fitMode === 'contain') {
      scale = Math.min(availW / rotatedNatW, availH / rotatedNatH);
    } else if (fitMode === 'width') {
      scale = availW / rotatedNatW;
    } else {
      scale = manualScale;
    }

    scale = Math.max(0.1, Math.min(scale, 4));

    const dW = Math.round(naturalSize.width * scale);
    const dH = Math.round(naturalSize.height * scale);
    return {
      effectiveScale: scale,
      displayW: dW,
      displayH: dH,
      boxW: isRotatedQuarter ? dH : dW,
      boxH: isRotatedQuarter ? dW : dH,
    };
  }, [naturalSize, stageSize, isRotatedQuarter, fitMode, manualScale]);

  const handleZoomOut = useCallback(() => {
    const next = Math.max(0.15, +(effectiveScale * 0.82).toFixed(3));
    setFitMode('manual');
    setManualScale(next);
  }, [effectiveScale]);

  const handleZoomIn = useCallback(() => {
    const next = Math.min(4, +(effectiveScale * 1.22).toFixed(3));
    setFitMode('manual');
    setManualScale(next);
  }, [effectiveScale]);

  const handleFitScreen = useCallback(() => {
    setFitMode('contain');
  }, []);

  const handleFitWidth = useCallback(() => {
    setFitMode('width');
  }, []);

  const handleRotate = useCallback(() => {
    setRotation((r) => (r + 90) % 360);
  }, []);

  // Ctrl/Cmd + Wheel zoom
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;

    const onWheel = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      if (e.deltaY < 0) {
        handleZoomIn();
      } else {
        handleZoomOut();
      }
    };

    stage.addEventListener('wheel', onWheel, { passive: false });
    return () => stage.removeEventListener('wheel', onWheel);
  }, [handleZoomIn, handleZoomOut]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === '+' || e.key === '=') {
        e.preventDefault();
        handleZoomIn();
      } else if (e.key === '-') {
        e.preventDefault();
        handleZoomOut();
      } else if (e.key === '0') {
        e.preventDefault();
        handleFitScreen();
      } else if (e.key === 'r' || e.key === 'R' || e.key === 'к' || e.key === 'К') {
        e.preventDefault();
        handleRotate();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleFitScreen, handleRotate, handleZoomIn, handleZoomOut]);

  const handleMouseDown = (e: MouseEvent<HTMLDivElement>) => {
    const stage = stageRef.current;
    if (!stage) return;
    const canScroll =
      stage.scrollWidth > stage.clientWidth + 4 || stage.scrollHeight > stage.clientHeight + 4;
    if (!canScroll) return;

    panStateRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      scrollLeft: stage.scrollLeft,
      scrollTop: stage.scrollTop,
    };
    setIsPanning(true);
  };

  const handleMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    if (!panStateRef.current.active || !stageRef.current) return;
    const dx = e.clientX - panStateRef.current.startX;
    const dy = e.clientY - panStateRef.current.startY;
    stageRef.current.scrollLeft = panStateRef.current.scrollLeft - dx;
    stageRef.current.scrollTop = panStateRef.current.scrollTop - dy;
  };

  const stopPanning = () => {
    if (panStateRef.current.active) {
      panStateRef.current.active = false;
      setIsPanning(false);
    }
  };

  // Relative percentage display: 100% equals fit-to-screen baseline if naturalSize loaded
  const zoomPercent = useMemo(() => {
    if (!naturalSize || stageSize.width < 40 || stageSize.height < 40) return 100;
    const rotatedNatW = isRotatedQuarter ? naturalSize.height : naturalSize.width;
    const rotatedNatH = isRotatedQuarter ? naturalSize.width : naturalSize.height;
    const availW = Math.max(160, stageSize.width - 40);
    const availH = Math.max(160, stageSize.height - 32);
    const containScale = Math.min(availW / rotatedNatW, availH / rotatedNatH);
    if (containScale <= 0) return 100;
    return Math.round((effectiveScale / containScale) * 100);
  }, [naturalSize, stageSize, isRotatedQuarter, effectiveScale]);

  return (
    <div className="w-full h-full flex flex-col min-h-0">
      {/* Compact Top Control Bar */}
      <div className="shrink-0 py-2 px-4 border-b border-[var(--border-hairline)] bg-[var(--bg-surface)] flex flex-wrap items-center justify-center gap-1.5 sm:gap-2">
        <button
          type="button"
          onClick={handleZoomOut}
          aria-label="Уменьшить"
          title="Уменьшить (-)"
          className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
        >
          <ZoomOut className="w-4 h-4" />
        </button>
        <span className="font-mono-num text-xs text-[var(--text-muted)] w-12 text-center select-none">
          {zoomPercent}%
        </span>
        <button
          type="button"
          onClick={handleZoomIn}
          aria-label="Увеличить"
          title="Увеличить (+)"
          className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
        >
          <ZoomIn className="w-4 h-4" />
        </button>

        <span
          className="w-px h-5 bg-[var(--border-hairline)] mx-0.5 hidden sm:inline-block"
          aria-hidden="true"
        />

        <button
          type="button"
          onClick={handleFitScreen}
          aria-label="Показать изображение целиком по окну"
          aria-pressed={fitMode === 'contain'}
          title="Показать целиком по окну (0)"
          className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
            fitMode === 'contain'
              ? 'bg-[var(--btn-primary-bg)] text-white'
              : 'bg-[var(--bg-subtle)] text-[var(--text-primary)] hover:bg-[var(--bg-subtle-hover)]'
          }`}
        >
          <Maximize className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Целиком</span>
        </button>

        <button
          type="button"
          onClick={handleFitWidth}
          aria-label="Подогнать изображение по ширине окна"
          aria-pressed={fitMode === 'width'}
          title="Подогнать по ширине окна"
          className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
            fitMode === 'width'
              ? 'bg-[var(--btn-primary-bg)] text-white'
              : 'bg-[var(--bg-subtle)] text-[var(--text-primary)] hover:bg-[var(--bg-subtle-hover)]'
          }`}
        >
          <MoveHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
          <span>По ширине</span>
        </button>

        <button
          type="button"
          onClick={handleRotate}
          aria-label="Повернуть на 90 градусов"
          title="Повернуть на 90° (R)"
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-[var(--bg-subtle)] text-[var(--text-primary)] hover:bg-[var(--bg-subtle-hover)] transition-colors whitespace-nowrap"
        >
          <RotateCw className="w-3.5 h-3.5" aria-hidden="true" />
          <span className="hidden sm:inline">Повернуть</span>
        </button>
      </div>

      {/* Scroll-safe Stage with explicit pixel dimensions so certificates NEVER clip */}
      <div
        ref={stageRef}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={stopPanning}
        onMouseLeave={stopPanning}
        className={`flex-1 min-h-0 w-full overflow-auto bg-[var(--bg-stage)] p-3 sm:p-4 flex select-none touch-pan-x touch-pan-y ${
          isPanning ? 'cursor-grabbing' : fitMode === 'manual' ? 'cursor-grab' : ''
        }`}
      >
        <div
          className="m-auto flex items-center justify-center shrink-0 relative"
          style={
            naturalSize && boxW > 0 && boxH > 0
              ? { width: `${boxW}px`, height: `${boxH}px` }
              : { width: '100%', height: '100%' }
          }
        >
          <img
            src={src}
            alt={title}
            draggable={false}
            onLoad={(e) => {
              const img = e.currentTarget;
              if (img.naturalWidth > 0 && img.naturalHeight > 0) {
                setNaturalSize({ width: img.naturalWidth, height: img.naturalHeight });
              }
            }}
            style={
              naturalSize && displayW > 0 && displayH > 0
                ? {
                    width: `${displayW}px`,
                    height: `${displayH}px`,
                    maxWidth: 'none',
                    maxHeight: 'none',
                    transform: rotation ? `rotate(${rotation}deg)` : undefined,
                  }
                : undefined
            }
            className={
              naturalSize
                ? 'block rounded-lg shadow-lg border border-[#D4DCEE] bg-white transition-transform duration-150'
                : 'max-w-full max-h-full w-auto h-auto object-contain rounded-lg shadow-lg bg-white'
            }
          />
        </div>
      </div>
    </div>
  );
}

export function DocumentViewerModal({
  documents,
  activeDocId,
  onClose,
  onNavigate,
}: DocumentViewerModalProps) {
  // Default to true full-viewport presentation so certificates and PDFs display at maximum clarity
  const [isFullscreen, setIsFullscreen] = useState(true);
  const dialogRef = useRef<HTMLDivElement | null>(null);

  const activeIndex = documents.findIndex((d) => d.id === activeDocId);
  const doc = activeIndex >= 0 ? documents[activeIndex] : null;

  useFocusTrap(dialogRef, Boolean(doc));

  const objectUrl = useMemo(() => {
    if (!doc) return null;
    return URL.createObjectURL(doc.blob);
  }, [doc]);

  useEffect(() => {
    return () => {
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [objectUrl]);

  // Lock background page scroll while modal is open
  useEffect(() => {
    if (!doc) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [doc]);

  // Keyboard navigation inside modal (stops propagation to prevent background section switch)
  useEffect(() => {
    if (!doc) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        e.stopPropagation();
        if (activeIndex > 0) {
          onNavigate(documents[activeIndex - 1].id);
        }
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        e.stopPropagation();
        if (activeIndex < documents.length - 1) {
          onNavigate(documents[activeIndex + 1].id);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [doc, activeIndex, documents, onClose, onNavigate]);

  const handleDownload = () => {
    if (!doc || !objectUrl) return;
    const link = document.createElement('a');
    link.href = objectUrl;
    link.download = doc.fileName;
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  if (typeof document === 'undefined') return null;

  // Render via Portal directly into document.body so ancestor motion transforms / overflow-hidden
  // NEVER constrain or clip the fullscreen modal viewport.
  return createPortal(
    <AnimatePresence>
      {doc && objectUrl && (
        <div
          ref={dialogRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby="document-viewer-title"
          className={`fixed inset-0 z-[130] flex items-center justify-center no-print ${
            isFullscreen ? 'p-0' : 'p-2 sm:p-5'
          }`}
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#0B1238]/85 backdrop-blur-sm"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.985 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.985 }}
            transition={{ duration: 0.16 }}
            className={`relative bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-2xl overflow-hidden flex flex-col border border-[var(--border-hairline)] ${
              isFullscreen
                ? 'w-screen h-dvh rounded-none border-0'
                : 'w-[95vw] max-w-6xl h-[92dvh] rounded-2xl'
            }`}
          >
            {/* Top Bar */}
            <div className="shrink-0 px-3 sm:px-6 pt-[max(0.75rem,env(safe-area-inset-top))] pb-3 border-b border-[var(--border-hairline)] bg-[var(--bg-surface)] flex items-center justify-between gap-2 sm:gap-3">
              <div className="min-w-0">
                <h2
                  id="document-viewer-title"
                  className="text-sm sm:text-base font-bold text-[var(--text-primary)] truncate"
                >
                  {doc.title}
                </h2>
                <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-muted)] mt-0.5">
                  <span className="font-mono-num font-semibold text-[var(--accent-cobalt)]">
                    {getFileExtensionLabel(doc.fileName)}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-num">{formatFileSize(doc.fileSize)}</span>
                  {doc.dateLabel && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-num">{doc.dateLabel}</span>
                    </>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setIsFullscreen((f) => !f)}
                  aria-label={isFullscreen ? 'Свернуть в окно' : 'Развернуть на весь экран'}
                  title={isFullscreen ? 'В окне' : 'На весь экран'}
                  className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 h-9 rounded-xl text-[var(--text-primary)] bg-[var(--bg-subtle)] hover:bg-[var(--bg-subtle-hover)] text-xs font-semibold transition-colors"
                >
                  {isFullscreen ? (
                    <>
                      <Minimize2 className="w-4 h-4 text-[var(--accent-cobalt)]" aria-hidden="true" />
                      <span className="hidden md:inline">В окне</span>
                    </>
                  ) : (
                    <>
                      <Maximize2 className="w-4 h-4 text-[var(--accent-cobalt)]" aria-hidden="true" />
                      <span className="hidden md:inline">Во весь экран</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleDownload}
                  aria-label="Скачать документ"
                  title="Скачать документ"
                  className="inline-flex items-center gap-1.5 px-3 h-9 rounded-xl bg-[var(--bg-subtle)] hover:bg-[var(--bg-subtle-hover)] text-[var(--text-primary)] text-xs font-semibold transition-colors whitespace-nowrap"
                >
                  <Download className="w-4 h-4 text-[var(--accent-cobalt)]" aria-hidden="true" />
                  <span className="hidden sm:inline">Скачать</span>
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Закрыть просмотр"
                  title="Закрыть (Esc)"
                  className="w-9 h-9 rounded-xl flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Content Preview Stage */}
            <div className="flex-1 min-h-0 bg-[var(--bg-stage)] overflow-hidden flex flex-col">
              {isImageType(doc.fileType, doc.fileName) ? (
                <ImageStageViewer src={objectUrl} title={doc.title} />
              ) : isPdfType(doc.fileType, doc.fileName) ? (
                <PdfCanvasViewer blob={doc.blob} onDownload={handleDownload} />
              ) : isVideoType(doc.fileType, doc.fileName) ? (
                <div className="w-full h-full flex items-center justify-center p-4 bg-[#0B1238]">
                  <video
                    src={objectUrl}
                    controls
                    className="max-w-full max-h-full rounded-lg shadow-lg bg-black"
                  />
                </div>
              ) : (
                <div className="w-full h-full flex items-center justify-center p-6">
                  <div className="max-w-md text-center py-10 px-6 bg-[var(--bg-surface)] rounded-2xl border border-[var(--border-hairline)] shadow-sm">
                    <div className="w-14 h-14 mx-auto mb-4 rounded-2xl bg-[var(--bg-subtle)] text-[var(--accent-cobalt)] flex items-center justify-center">
                      <FileText className="w-7 h-7" aria-hidden="true" />
                    </div>
                    <p className="text-base font-bold text-[var(--text-primary)] break-words">
                      {doc.fileName}
                    </p>
                    <p className="text-xs text-[var(--text-muted)] mt-1.5 mb-6">
                      Предпросмотр файлов формата {getFileExtensionLabel(doc.fileName)} недоступен в
                      браузере. Вы можете скачать файл для просмотра на устройстве.
                    </p>
                    <button
                      type="button"
                      onClick={handleDownload}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[var(--btn-primary-bg)] hover:bg-[var(--btn-primary-hover)] text-white text-sm font-semibold transition-colors"
                    >
                      <Download className="w-4 h-4" aria-hidden="true" />
                      <span>Скачать документ</span>
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Footer Description + Document Switcher */}
            <div className="shrink-0 px-3 sm:px-6 pt-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))] border-t border-[var(--border-hairline)] bg-[var(--bg-surface)] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div className="text-xs sm:text-sm text-[var(--text-muted)] truncate">
                {doc.description || doc.fileName}
              </div>

              {documents.length > 1 && (
                <nav aria-label="Навигация между документами" className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={activeIndex <= 0}
                    onClick={() => onNavigate(documents[activeIndex - 1].id)}
                    aria-label="Предыдущий документ"
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[var(--border-hairline)] text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] disabled:opacity-35 disabled:pointer-events-none"
                  >
                    <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                    <span>Пред.</span>
                  </button>
                  <span className="font-mono-num text-xs text-[var(--text-muted)] px-1" aria-live="polite">
                    {activeIndex + 1} / {documents.length}
                  </span>
                  <button
                    type="button"
                    disabled={activeIndex >= documents.length - 1}
                    onClick={() => onNavigate(documents[activeIndex + 1].id)}
                    aria-label="Следующий документ"
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[var(--border-hairline)] text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] disabled:opacity-35 disabled:pointer-events-none"
                  >
                    <span>След.</span>
                    <ChevronRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                </nav>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
}
