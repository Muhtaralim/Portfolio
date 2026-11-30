import { useEffect, useRef } from 'react';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  phase: number;
  speed: number;
  tone: 'gold' | 'cobalt' | 'navy';
  shape: 'dot' | 'diamond';
}

export function AnimatedBackdrop() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || typeof window === 'undefined') return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const pointer = { x: -9999, y: -9999, active: false };
    let particles: Particle[] = [];

    const createParticles = (w: number, h: number): Particle[] => {
      const isCompact = w < 640;
      const area = w * h;
      const count = isCompact
        ? Math.max(14, Math.min(22, Math.round(area / 22000)))
        : Math.max(28, Math.min(62, Math.round(area / 26000)));
      const list: Particle[] = [];

      for (let i = 0; i < count; i += 1) {
        const roll = Math.random();
        const tone: Particle['tone'] = roll < 0.45 ? 'gold' : roll < 0.85 ? 'cobalt' : 'navy';
        list.push({
          x: Math.random() * w,
          y: Math.random() * h,
          vx: (Math.random() - 0.5) * 0.28,
          vy: -(0.08 + Math.random() * 0.22),
          size: tone === 'gold' ? 1.6 + Math.random() * 2.2 : 1.3 + Math.random() * 1.9,
          alpha: 0.28 + Math.random() * 0.42,
          phase: Math.random() * Math.PI * 2,
          speed: 0.008 + Math.random() * 0.015,
          tone,
          shape: Math.random() < 0.34 ? 'diamond' : 'dot',
        });
      }
      return list;
    };

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      particles = createParticles(width, height);
    };

    resize();

    const drawFrame = (animateStep: boolean) => {
      ctx.clearRect(0, 0, width, height);

      const linkDistance = width < 768 ? 115 : 155;

      for (let i = 0; i < particles.length; i += 1) {
        const p = particles[i];

        if (animateStep) {
          p.phase += p.speed;
          p.x += p.vx + Math.sin(p.phase) * 0.14;
          p.y += p.vy;

          // Whisper-soft cursor resonance
          if (pointer.active) {
            const dx = pointer.x - p.x;
            const dy = pointer.y - p.y;
            const distSq = dx * dx + dy * dy;
            if (distSq < 26000 && distSq > 16) {
              const dist = Math.sqrt(distSq);
              const pull = (1 - dist / 160) * 0.018;
              p.x += (dx / dist) * pull * 8;
              p.y += (dy / dist) * pull * 8;
            }
          }

          // Wrap smoothly around viewport edges
          if (p.y < -20) {
            p.y = height + 20;
            p.x = Math.random() * width;
          }
          if (p.x < -20) p.x = width + 20;
          if (p.x > width + 20) p.x = -20;
        }
      }

      // Draw delicate academic/IT constellation connections
      ctx.lineWidth = 0.85;
      for (let i = 0; i < particles.length; i += 1) {
        const a = particles[i];
        for (let j = i + 1; j < particles.length; j += 1) {
          const b = particles[j];
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const dist = Math.hypot(dx, dy);
          if (dist < linkDistance) {
            const strength = (1 - dist / linkDistance) * 0.16;
            const isGoldLink = a.tone === 'gold' && b.tone === 'gold';
            ctx.strokeStyle = isGoldLink
              ? `rgba(217, 164, 4, ${strength * 1.15})`
              : `rgba(30, 64, 200, ${strength})`;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }
      }

      // Draw luminous particles (gold diamonds & cobalt dots)
      for (let i = 0; i < particles.length; i += 1) {
        const p = particles[i];
        const shimmer = 0.72 + Math.sin(p.phase * 1.6) * 0.28;
        const opacity = p.alpha * shimmer;

        let fillStyle: string;
        if (p.tone === 'gold') {
          fillStyle = `rgba(217, 164, 4, ${opacity * 0.95})`;
        } else if (p.tone === 'cobalt') {
          fillStyle = `rgba(30, 64, 200, ${opacity * 0.78})`;
        } else {
          fillStyle = `rgba(11, 18, 56, ${opacity * 0.45})`;
        }

        ctx.fillStyle = fillStyle;
        if (p.shape === 'diamond') {
          const s = p.size * 1.35;
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(Math.PI / 4);
          ctx.fillRect(-s / 2, -s / 2, s, s);
          ctx.restore();
        } else {
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    };

    if (reducedMotion) {
      drawFrame(false);
      window.addEventListener('resize', resize);
      return () => window.removeEventListener('resize', resize);
    }

    let rafId = 0;
    let isHidden = document.hidden;

    const loop = () => {
      if (!isHidden) {
        drawFrame(true);
      }
      rafId = window.requestAnimationFrame(loop);
    };
    rafId = window.requestAnimationFrame(loop);

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.active = true;
    };
    const onPointerLeave = () => {
      pointer.active = false;
    };
    const onVisibilityChange = () => {
      isHidden = document.hidden;
    };

    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    document.documentElement.addEventListener('mouseleave', onPointerLeave);
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointerMove);
      document.documentElement.removeEventListener('mouseleave', onPointerLeave);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#F5F7FC] no-print"
    >
      {/* Layer 1: Softly breathing editorial silk light orbs (GPU transform only) */}
      <div className="absolute -top-36 -left-32 w-[540px] h-[540px] sm:w-[760px] sm:h-[760px] rounded-full bg-[radial-gradient(circle,rgba(30,64,200,0.13)_0%,rgba(30,64,200,0.04)_48%,transparent_72%)] blur-2xl animate-[auroraDriftOne_22s_ease-in-out_infinite]" />
      <div className="absolute -top-24 -right-28 w-[460px] h-[460px] sm:w-[680px] sm:h-[680px] rounded-full bg-[radial-gradient(circle,rgba(245,196,49,0.20)_0%,rgba(245,196,49,0.06)_48%,transparent_72%)] blur-2xl animate-[auroraDriftTwo_26s_ease-in-out_infinite]" />
      <div className="absolute -bottom-44 left-1/3 w-[520px] h-[520px] sm:w-[740px] sm:h-[740px] rounded-full bg-[radial-gradient(circle,rgba(37,72,232,0.10)_0%,rgba(245,196,49,0.07)_45%,transparent_72%)] blur-3xl animate-[auroraDriftThree_30s_ease-in-out_infinite]" />

      {/* Layer 2: Subtle architectural coordinate mesh */}
      <div className="absolute inset-0 bg-editorial-grid opacity-45" />

      {/* Layer 3: Slow-rotating academic seal filigree rings */}
      <svg
        viewBox="0 0 600 600"
        className="absolute -top-56 -right-56 w-[460px] sm:w-[620px] h-auto text-[#1E40C8]/[0.08] animate-[slowOrbit_75s_linear_infinite]"
        fill="none"
      >
        <circle cx="300" cy="300" r="240" stroke="currentColor" strokeWidth="1" strokeDasharray="4 8" />
        <circle cx="300" cy="300" r="185" stroke="#D9A404" strokeOpacity="0.22" strokeWidth="0.9" />
      </svg>

      <svg
        viewBox="0 0 600 600"
        className="absolute -bottom-64 -left-56 w-[460px] sm:w-[640px] h-auto text-[#D9A404]/[0.14] animate-[slowOrbitReverse_90s_linear_infinite]"
        fill="none"
      >
        <circle cx="300" cy="300" r="250" stroke="currentColor" strokeWidth="1" strokeDasharray="3 10" />
        <circle cx="300" cy="300" r="190" stroke="#1E40C8" strokeOpacity="0.14" strokeWidth="0.9" />
      </svg>

      {/* Layer 4: Live Interactive Gold & Cobalt Constellation Canvas */}
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" />
    </div>
  );
}
