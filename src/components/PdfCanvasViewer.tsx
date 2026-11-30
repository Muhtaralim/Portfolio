import { MouseEvent, useCallback, useEffect, useRef, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Maximize,
  MoveHorizontal,
  RotateCw,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

type PdfFitMode = 'contain' | 'width' | 'manual';

interface PdfCanvasViewerProps {
  blob: Blob;
  onDownload: () => void;
}

export function PdfCanvasViewer({ blob, onDownload }: PdfCanvasViewerProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [pdfDoc, setPdfDoc] = useState<pdfjsLib.PDFDocumentProxy | null>(null);
  const [pageNumber, setPageNumber] = useState(1);
  const [numPages, setNumPages] = useState(0);
  const [fitMode, setFitMode] = useState<PdfFitMode>('contain');
  const [manualScale, setManualScale] = useState(1);
  const [effectiveScale, setEffectiveScale] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [stageSize, setStageSize] = useState({ width: 0, height: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isPanning, setIsPanning] = useState(false);

  const panStateRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    scrollLeft: number;
    scrollTop: number;
  }>({ active: false, startX: 0, startY: 0, scrollLeft: 0, scrollTop: 0 });

  // Measure available preview stage so every PDF / certificate fits 100% inside viewport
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
  }, [loading]);

  // Load PDF document directly from binary bytes (works reliably in Edge/Chrome/Safari)
  useEffect(() => {
    let cancelled = false;
    let loadingTask: pdfjsLib.PDFDocumentLoadingTask | null = null;

    setLoading(true);
    setError(null);
    setPageNumber(1);
    setNumPages(0);
    setPdfDoc(null);
    setFitMode('contain');
    setRotation(0);

    (async () => {
      try {
        const buffer = await blob.arrayBuffer();
        if (cancelled) return;
        loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(buffer) });
        const doc = await loadingTask.promise;
        if (cancelled) {
          void loadingTask.destroy();
          return;
        }
        setPdfDoc(doc);
        setNumPages(doc.numPages);
        setLoading(false);
      } catch {
        if (!cancelled) {
          setError('Не удалось отобразить PDF-документ в окне предпросмотра.');
          setLoading(false);
        }
      }
    })();

    return () => {
      cancelled = true;
      if (loadingTask) {
        void loadingTask.destroy();
      }
    };
  }, [blob]);

  // Render active page at auto-fit, fit-width, or manual zoom with high-DPI sharpness
  useEffect(() => {
    if (!pdfDoc || !canvasRef.current) return;
    if (stageSize.width < 40 || stageSize.height < 40) return;

    let cancelled = false;
    let renderTask: pdfjsLib.RenderTask | null = null;

    (async () => {
      try {
        const page = await pdfDoc.getPage(pageNumber);
        if (cancelled || !canvasRef.current) return;

        const pageRotation = (page.rotate + rotation) % 360;
        const baseViewport = page.getViewport({ scale: 1, rotation: pageRotation });
        const availW = Math.max(160, stageSize.width - 40);
        const availH = Math.max(160, stageSize.height - 32);

        let targetScale: number;
        if (fitMode === 'contain') {
          const fitScale = Math.min(availW / baseViewport.width, availH / baseViewport.height);
          targetScale = Math.max(0.2, Math.min(fitScale, 2.5));
        } else if (fitMode === 'width') {
          const widthScale = availW / baseViewport.width;
          targetScale = Math.max(0.25, Math.min(widthScale, 2.8));
        } else {
          targetScale = manualScale;
        }

        setEffectiveScale(targetScale);

        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const viewport = page.getViewport({ scale: targetScale, rotation: pageRotation });
        const canvas = canvasRef.current;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        canvas.width = Math.floor(viewport.width * dpr);
        canvas.height = Math.floor(viewport.height * dpr);
        canvas.style.width = `${Math.floor(viewport.width)}px`;
        canvas.style.height = `${Math.floor(viewport.height)}px`;

        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        renderTask = page.render({ canvasContext: ctx, viewport, canvas });
        await renderTask.promise;
      } catch {
        // Ignore cancelled renders during rapid resize/zoom
      }
    })();

    return () => {
      cancelled = true;
      if (renderTask) {
        renderTask.cancel();
      }
    };
  }, [pdfDoc, pageNumber, fitMode, manualScale, rotation, stageSize]);

  const handleZoomOut = useCallback(() => {
    setEffectiveScale((cur) => {
      const next = Math.max(0.35, +(cur - 0.2).toFixed(2));
      setFitMode('manual');
      setManualScale(next);
      return cur;
    });
  }, []);

  const handleZoomIn = useCallback(() => {
    setEffectiveScale((cur) => {
      const next = Math.min(3.0, +(cur + 0.2).toFixed(2));
      setFitMode('manual');
      setManualScale(next);
      return cur;
    });
  }, []);

  const handleFitScreen = useCallback(() => {
    setFitMode('contain');
  }, []);

  const handleFitWidth = useCallback(() => {
    setFitMode('width');
  }, []);

  const handleRotate = useCallback(() => {
    setRotation((r) => (r + 90) % 360);
  }, []);

  // Ctrl/Cmd + Wheel smooth zoom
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
  }, [handleZoomIn, handleZoomOut, loading]);

  // Keyboard shortcuts for zoom, rotation, and PDF pages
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
      } else if (e.key === 'PageDown' && numPages > 1) {
        e.preventDefault();
        setPageNumber((p) => Math.min(numPages, p + 1));
      } else if (e.key === 'PageUp' && numPages > 1) {
        e.preventDefault();
        setPageNumber((p) => Math.max(1, p - 1));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleFitScreen, handleRotate, handleZoomIn, handleZoomOut, numPages]);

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

  if (loading) {
    return (
      <div className="w-full h-full flex items-center justify-center text-sm text-[#5B6688]">
        Загрузка страниц PDF-документа...
      </div>
    );
  }

  if (error) {
    return (
      <div className="w-full h-full flex items-center justify-center p-6">
        <div className="max-w-md text-center py-10 px-6 bg-white rounded-2xl border border-[#E5E9F5]">
          <p className="text-sm text-[#0F173D] font-semibold mb-2">{error}</p>
          <p className="text-xs text-[#5B6688] mb-5">
            Вы можете скачать документ и открыть его на компьютере.
          </p>
          <button
            type="button"
            onClick={onDownload}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0F173D] hover:bg-[#2548E8] text-white text-sm font-semibold transition-colors"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            <span>Скачать PDF</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full h-full flex flex-col min-h-0">
      {/* Compact Top Control Bar */}
      <div className="shrink-0 py-2 px-4 border-b border-[#E5E9F5] bg-white/95 flex flex-wrap items-center justify-center gap-1.5 sm:gap-2">
        {numPages > 1 && (
          <>
            <button
              type="button"
              disabled={pageNumber <= 1}
              onClick={() => setPageNumber((p) => Math.max(1, p - 1))}
              aria-label="Предыдущая страница"
              className="w-8 h-8 rounded-lg flex items-center justify-center text-[#0F173D] hover:bg-[#F2F5FC] disabled:opacity-35 disabled:pointer-events-none"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span
              aria-live="polite"
              className="font-mono-num text-xs font-semibold text-[#0F173D] px-1 whitespace-nowrap"
            >
              Стр. {pageNumber} / {numPages}
            </span>
            <button
              type="button"
              disabled={pageNumber >= numPages}
              onClick={() => setPageNumber((p) => Math.min(numPages, p + 1))}
              aria-label="Следующая страница"
              className="w-8 h-8 rounded-lg flex items-center justify-center text-[#0F173D] hover:bg-[#F2F5FC] disabled:opacity-35 disabled:pointer-events-none"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <span className="w-px h-5 bg-[#E5E9F5] mx-1" aria-hidden="true" />
          </>
        )}

        <button
          type="button"
          disabled={effectiveScale <= 0.4}
          onClick={handleZoomOut}
          aria-label="Уменьшить масштаб"
          title="Уменьшить (-)"
          className="w-8 h-8 rounded-lg flex items-center justify-center text-[#0F173D] hover:bg-[#F2F5FC] disabled:opacity-35"
        >
          <ZoomOut className="w-4 h-4" />
        </button>
        <span className="font-mono-num text-xs text-[#5B6688] w-12 text-center select-none">
          {Math.round(effectiveScale * 100)}%
        </span>
        <button
          type="button"
          disabled={effectiveScale >= 2.95}
          onClick={handleZoomIn}
          aria-label="Увеличить масштаб"
          title="Увеличить (+)"
          className="w-8 h-8 rounded-lg flex items-center justify-center text-[#0F173D] hover:bg-[#F2F5FC] disabled:opacity-35"
        >
          <ZoomIn className="w-4 h-4" />
        </button>

        <span className="w-px h-5 bg-[#E5E9F5] mx-0.5 hidden sm:inline-block" aria-hidden="true" />

        <button
          type="button"
          onClick={handleFitScreen}
          aria-label="Показать страницу целиком"
          aria-pressed={fitMode === 'contain'}
          title="Показать страницу целиком (0)"
          className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
            fitMode === 'contain'
              ? 'bg-[#0F173D] text-white'
              : 'bg-[#F2F5FC] text-[#0F173D] hover:bg-[#E5EBF9]'
          }`}
        >
          <Maximize className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Целиком</span>
        </button>

        <button
          type="button"
          onClick={handleFitWidth}
          aria-label="Подогнать страницу по ширине окна"
          aria-pressed={fitMode === 'width'}
          title="Подогнать по ширине окна"
          className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
            fitMode === 'width'
              ? 'bg-[#0F173D] text-white'
              : 'bg-[#F2F5FC] text-[#0F173D] hover:bg-[#E5EBF9]'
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
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-[#F2F5FC] text-[#0F173D] hover:bg-[#E5EBF9] transition-colors whitespace-nowrap"
        >
          <RotateCw className="w-3.5 h-3.5" aria-hidden="true" />
          <span className="hidden sm:inline">Повернуть</span>
        </button>
      </div>

      {/* Scroll-safe Stage (uses margin-auto centering so zoomed pages NEVER clip top/left!) */}
      <div
        ref={stageRef}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={stopPanning}
        onMouseLeave={stopPanning}
        className={`flex-1 min-h-0 w-full overflow-auto bg-[#E8ECF6] p-4 flex select-none ${
          isPanning ? 'cursor-grabbing' : fitMode === 'manual' ? 'cursor-grab' : ''
        }`}
      >
        <div className="m-auto">
          <canvas
            ref={canvasRef}
            className="block rounded-lg shadow-lg border border-[#D4DCEE] bg-white"
          />
        </div>
      </div>
    </div>
  );
}
