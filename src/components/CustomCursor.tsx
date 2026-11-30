import { useEffect, useRef, useState } from 'react';

interface ClickRipple {
  id: number;
  x: number;
  y: number;
}

const INTERACTIVE_SELECTOR =
  'button, a, [role="button"], label[for], select, summary, input[type="checkbox"], input[type="radio"]';
const TEXT_INPUT_SELECTOR = 'input:not([type="button"]):not([type="submit"]):not([type="checkbox"]):not([type="radio"]), textarea, [contenteditable="true"]';

export function CustomCursor() {
  const [enabled, setEnabled] = useState(false);
  const [visible, setVisible] = useState(false);
  const [isHovering, setIsHovering] = useState(false);
  const [isTextField, setIsTextField] = useState(false);
  const [isPressed, setIsPressed] = useState(false);
  const [ripples, setRipples] = useState<ClickRipple[]>([]);

  const ringRef = useRef<HTMLDivElement | null>(null);
  const dotRef = useRef<HTMLDivElement | null>(null);
  const rippleIdRef = useRef(0);

  const targetRef = useRef({ x: -100, y: -100 });
  const ringPosRef = useRef({ x: -100, y: -100 });
  const dotPosRef = useRef({ x: -100, y: -100 });
  const hasMovedRef = useRef(false);

  // Only enable on fine-pointer desktop devices without reduced-motion preference
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const finePointer = window.matchMedia('(pointer: fine)');
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

    const updateEnabled = () => {
      setEnabled(finePointer.matches && !reducedMotion.matches);
    };
    updateEnabled();

    finePointer.addEventListener('change', updateEnabled);
    reducedMotion.addEventListener('change', updateEnabled);
    return () => {
      finePointer.removeEventListener('change', updateEnabled);
      reducedMotion.removeEventListener('change', updateEnabled);
    };
  }, []);

  useEffect(() => {
    if (!enabled) return;

    let rafId = 0;

    const animate = () => {
      const target = targetRef.current;
      const ring = ringPosRef.current;
      const dot = dotPosRef.current;

      // Smooth damped interpolation (compositor-only transforms)
      ring.x += (target.x - ring.x) * 0.16;
      ring.y += (target.y - ring.y) * 0.16;

      dot.x += (target.x - dot.x) * 0.42;
      dot.y += (target.y - dot.y) * 0.42;

      if (ringRef.current) {
        ringRef.current.style.transform = `translate3d(${ring.x}px, ${ring.y}px, 0) translate(-50%, -50%)`;
      }
      if (dotRef.current) {
        dotRef.current.style.transform = `translate3d(${dot.x}px, ${dot.y}px, 0) translate(-50%, -50%)`;
      }

      rafId = window.requestAnimationFrame(animate);
    };

    rafId = window.requestAnimationFrame(animate);

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
      targetRef.current.x = e.clientX;
      targetRef.current.y = e.clientY;

      if (!hasMovedRef.current) {
        hasMovedRef.current = true;
        ringPosRef.current = { x: e.clientX, y: e.clientY };
        dotPosRef.current = { x: e.clientX, y: e.clientY };
      }
      setVisible(true);

      const el = e.target as HTMLElement | null;
      if (el) {
        setIsTextField(Boolean(el.closest(TEXT_INPUT_SELECTOR)));
        setIsHovering(Boolean(el.closest(INTERACTIVE_SELECTOR)));
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
      setIsPressed(true);
      const id = ++rippleIdRef.current;
      setRipples((prev) => [...prev.slice(-3), { id, x: e.clientX, y: e.clientY }]);
      window.setTimeout(() => {
        setRipples((prev) => prev.filter((r) => r.id !== id));
      }, 520);
    };

    const onPointerUp = () => setIsPressed(false);
    const onPointerLeave = () => {
      setVisible(false);
      setIsPressed(false);
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('pointerup', onPointerUp, { passive: true });
    document.documentElement.addEventListener('mouseleave', onPointerLeave);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      document.documentElement.removeEventListener('mouseleave', onPointerLeave);
    };
  }, [enabled]);

  if (!enabled) return null;

  const isShown = visible && !isTextField;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[200] overflow-hidden no-print"
    >
      {/* Trailing Editorial Ring */}
      <div
        ref={ringRef}
        className="fixed top-0 left-0 will-change-transform"
        style={{ opacity: isShown ? 1 : 0, transition: 'opacity 180ms ease-out' }}
      >
        <div
          className={`rounded-full transition-all duration-200 ease-out ${
            isHovering
              ? 'w-11 h-11 border-[1.5px] border-[#F5C431] bg-[#F5C431]/12 shadow-[0_0_24px_rgba(245,196,49,0.28)]'
              : 'w-7 h-7 border-[1.5px] border-[#1E40C8]/45 bg-[#1E40C8]/[0.04]'
          }`}
          style={{
            transform: isPressed ? 'scale(0.8)' : 'scale(1)',
          }}
        />
      </div>

      {/* Subtle Leading Accent Dot */}
      <div
        ref={dotRef}
        className="fixed top-0 left-0 will-change-transform"
        style={{ opacity: isShown ? 1 : 0, transition: 'opacity 150ms ease-out' }}
      >
        <div
          className={`rounded-full transition-all duration-150 ${
            isHovering
              ? 'w-2 h-2 bg-[#F5C431] shadow-[0_0_8px_rgba(245,196,49,0.7)]'
              : 'w-1.5 h-1.5 bg-[#1E40C8]/75'
          }`}
          style={{
            transform: isPressed ? 'scale(1.4)' : 'scale(1)',
          }}
        />
      </div>

      {/* Soft Golden Click Ripples */}
      {ripples.map((r) => (
        <span
          key={r.id}
          className="fixed top-0 left-0 rounded-full border border-[#F5C431]/80 animate-[cursorRipple_520ms_cubic-bezier(0.16,1,0.3,1)_forwards]"
          style={{
            left: `${r.x}px`,
            top: `${r.y}px`,
            width: '12px',
            height: '12px',
          }}
        />
      ))}
    </div>
  );
}
