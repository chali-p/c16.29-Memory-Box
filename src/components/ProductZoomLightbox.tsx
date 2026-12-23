import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Move, RotateCcw, X, ZoomIn, ZoomOut } from 'lucide-react';

export type ZoomLevel = 1 | 2 | 3;

const ZOOM_LEVELS: ZoomLevel[] = [1, 2, 3];

interface ProductZoomLightboxProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  surfaceColor?: string;
  headerAction?: ReactNode;
  children: ReactNode;
}

/**
 * Clean, minimalist interactive full-size detail Lightbox with 1x / 2x / 3x zoom,
 * +/- controls, double-click zoom, wheel zoom, and smooth pointer drag-to-pan
 * for both mobile touch and desktop mouse.
 */
export function ProductZoomLightbox({
  open,
  onClose,
  title,
  subtitle,
  surfaceColor = '#F1ECE3',
  headerAction,
  children,
}: ProductZoomLightboxProps) {
  const [zoom, setZoom] = useState<ZoomLevel>(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const dragStartRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  } | null>(null);

  const clampPan = useCallback((x: number, y: number, level: ZoomLevel) => {
    if (level <= 1) return { x: 0, y: 0 };
    const stage = stageRef.current;
    const maxX = stage ? Math.round((stage.clientWidth * (level - 1)) / 2) + 80 : 280 * (level - 1);
    const maxY = stage ? Math.round((stage.clientHeight * (level - 1)) / 2) + 80 : 280 * (level - 1);
    return {
      x: Math.max(-maxX, Math.min(maxX, x)),
      y: Math.max(-maxY, Math.min(maxY, y)),
    };
  }, []);

  const applyZoom = useCallback(
    (next: ZoomLevel) => {
      setZoom(next);
      setPan((prev) => (next === 1 ? { x: 0, y: 0 } : clampPan(prev.x, prev.y, next)));
    },
    [clampPan],
  );

  // Reset zoom/pan whenever opened or closed
  useEffect(() => {
    if (!open) {
      setZoom(1);
      setPan({ x: 0, y: 0 });
      setDragging(false);
      dragStartRef.current = null;
    }
  }, [open]);

  // Escape key to close
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      } else if (e.key === '+' || e.key === '=') {
        setZoom((z) => {
          const next = (Math.min(3, z + 1) as ZoomLevel);
          setPan((p) => clampPan(p.x, p.y, next));
          return next;
        });
      } else if (e.key === '-') {
        setZoom((z) => {
          const next = (Math.max(1, z - 1) as ZoomLevel);
          setPan((p) => (next === 1 ? { x: 0, y: 0 } : clampPan(p.x, p.y, next)));
          return next;
        });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose, clampPan]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (zoom <= 1) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
    dragStartRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      origX: pan.x,
      origY: pan.y,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const start = dragStartRef.current;
    if (!start || start.pointerId !== e.pointerId) return;
    const dx = e.clientX - start.startX;
    const dy = e.clientY - start.startY;
    setPan(clampPan(start.origX + dx, start.origY + dy, zoom));
  };

  const handlePointerUpOrCancel = (e: React.PointerEvent<HTMLDivElement>) => {
    const start = dragStartRef.current;
    if (!start || start.pointerId !== e.pointerId) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    dragStartRef.current = null;
    setDragging(false);
  };

  const handleDoubleClick = () => {
    applyZoom(zoom === 1 ? 2 : 1);
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (Math.abs(e.deltaY) < 12) return;
    if (e.deltaY < 0 && zoom < 3) {
      applyZoom((zoom + 1) as ZoomLevel);
    } else if (e.deltaY > 0 && zoom > 1) {
      applyZoom((zoom - 1) as ZoomLevel);
    }
  };

  const stepOut = () => {
    if (zoom > 1) applyZoom((zoom - 1) as ZoomLevel);
  };

  const stepIn = () => {
    if (zoom < 3) applyZoom((zoom + 1) as ZoomLevel);
  };

  const isPanned = pan.x !== 0 || pan.y !== 0;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[90] flex flex-col items-center justify-center bg-black/65 p-3 sm:p-6 backdrop-blur-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          onClick={(e) => {
            e.stopPropagation();
            onClose();
          }}
        >
          <motion.div
            className="relative flex h-full max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl shadow-2xl"
            style={{ backgroundColor: surfaceColor, color: '#24211F' }}
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Top Minimal Header */}
            <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-start justify-between gap-3 p-3.5 sm:p-4">
              <div className="pointer-events-auto flex flex-wrap items-center gap-2">
                {(title || subtitle) && (
                  <div className="rounded-2xl bg-white/85 px-3.5 py-1.5 shadow-xs backdrop-blur-xs">
                    {title && <p className="text-xs font-semibold leading-tight">{title}</p>}
                    {subtitle && (
                      <p className="text-[10px] leading-tight text-[#6E6761]">{subtitle}</p>
                    )}
                  </div>
                )}
                {headerAction}
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="ปิดหน้าต่างซูม"
                className="pointer-events-auto flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/90 text-[#24211F] shadow-sm backdrop-blur-xs transition-transform hover:scale-105 hover:bg-white"
              >
                <X className="h-4.5 w-4.5" />
              </button>
            </div>

            {/* Interactive Zoom & Drag-to-Pan Stage */}
            <div
              ref={stageRef}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUpOrCancel}
              onPointerCancel={handlePointerUpOrCancel}
              onDoubleClick={handleDoubleClick}
              onWheel={handleWheel}
              className={`relative flex flex-1 items-center justify-center overflow-hidden p-8 sm:p-12 select-none ${
                zoom > 1
                  ? dragging
                    ? 'cursor-grabbing touch-none'
                    : 'cursor-grab touch-none'
                  : 'cursor-zoom-in'
              }`}
            >
              <div
                className="flex items-center justify-center will-change-transform"
                style={{
                  transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
                  transition: dragging ? 'none' : 'transform 220ms cubic-bezier(0.16, 1, 0.3, 1)',
                }}
              >
                {children}
              </div>
            </div>

            {/* Subtle Drag Hint when Zoomed */}
            {zoom > 1 && !isPanned && (
              <div className="pointer-events-none absolute bottom-18 inset-x-0 flex justify-center">
                <span className="inline-flex items-center gap-1 rounded-full bg-black/45 px-2.5 py-1 text-[10px] font-medium text-white backdrop-blur-xs">
                  <Move className="h-3 w-3" />
                  ลากเพื่อเลื่อนดูรายละเอียด
                </span>
              </div>
            )}

            {/* Uncluttered Bottom Zoom Controls */}
            <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 flex items-center justify-center p-3.5 sm:p-4">
              <div className="pointer-events-auto inline-flex items-center gap-1 rounded-full bg-white/92 p-1.5 shadow-lg backdrop-blur-xs ring-1 ring-black/6">
                <button
                  type="button"
                  onClick={stepOut}
                  disabled={zoom <= 1}
                  aria-label="ซูมออก"
                  className="flex h-8 w-8 items-center justify-center rounded-full text-[#24211F] transition-colors hover:bg-black/6 disabled:opacity-30 disabled:hover:bg-transparent"
                >
                  <ZoomOut className="h-4 w-4" />
                </button>

                <div className="flex items-center gap-0.5 rounded-full bg-[#F1ECE3] p-0.5">
                  {ZOOM_LEVELS.map((lvl) => {
                    const active = zoom === lvl;
                    return (
                      <button
                        key={lvl}
                        type="button"
                        onClick={() => applyZoom(lvl)}
                        className={`h-7 min-w-[36px] rounded-full px-2.5 font-mono text-xs font-semibold tabular-nums transition-all ${
                          active
                            ? 'bg-[#24211F] text-white shadow-2xs'
                            : 'text-[#6E6761] hover:text-[#24211F]'
                        }`}
                      >
                        {lvl}x
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={stepIn}
                  disabled={zoom >= 3}
                  aria-label="ซูมเข้า"
                  className="flex h-8 w-8 items-center justify-center rounded-full text-[#24211F] transition-colors hover:bg-black/6 disabled:opacity-30 disabled:hover:bg-transparent"
                >
                  <ZoomIn className="h-4 w-4" />
                </button>

                {(zoom > 1 || isPanned) && (
                  <button
                    type="button"
                    onClick={() => applyZoom(1)}
                    aria-label="รีเซ็ตมุมมอง"
                    title="รีเซ็ตมุมมอง"
                    className="ml-0.5 flex h-8 w-8 items-center justify-center rounded-full text-[#6E6761] transition-colors hover:bg-black/6 hover:text-[#24211F]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
