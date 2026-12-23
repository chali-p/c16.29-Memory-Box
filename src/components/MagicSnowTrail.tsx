import { useEffect, useRef } from 'react';

type ParticleKind = 'star' | 'flake' | 'dust';

interface SparkleParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rotation: number;
  vr: number;
  life: number;
  maxLife: number;
  kind: ParticleKind;
  twinklePhase: number;
}

interface MagicSnowTrailProps {
  active?: boolean;
}

const MAX_PARTICLES = 90;

function drawFourPointStar(
  ctx: CanvasRenderingContext2D,
  r: number,
  fill: string,
  stroke?: string,
) {
  const inner = r * 0.28;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const angle = (i * Math.PI) / 4;
    const rad = i % 2 === 0 ? r : inner;
    const px = Math.cos(angle) * rad;
    const py = Math.sin(angle) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 0.65;
    ctx.stroke();
  }
}

function drawSnowflake(ctx: CanvasRenderingContext2D, r: number, stroke: string) {
  ctx.strokeStyle = stroke;
  ctx.lineWidth = Math.max(1, r * 0.16);
  ctx.lineCap = 'round';
  for (let i = 0; i < 3; i++) {
    const angle = (i * Math.PI) / 3;
    const dx = Math.cos(angle) * r;
    const dy = Math.sin(angle) * r;
    ctx.beginPath();
    ctx.moveTo(-dx, -dy);
    ctx.lineTo(dx, dy);
    ctx.stroke();

    // Subtle crystalline side ticks
    if (r >= 5.2) {
      const tick = r * 0.34;
      for (const dir of [-1, 1]) {
        const bx = dx * 0.58 * dir;
        const by = dy * 0.58 * dir;
        const a1 = angle + (dir === 1 ? Math.PI * 0.72 : -Math.PI * 0.28);
        const a2 = angle - (dir === 1 ? Math.PI * 0.72 : -Math.PI * 0.28);
        ctx.beginPath();
        ctx.moveTo(bx, by);
        ctx.lineTo(bx + Math.cos(a1) * tick, by + Math.sin(a1) * tick);
        ctx.moveTo(bx, by);
        ctx.lineTo(bx + Math.cos(a2) * tick, by + Math.sin(a2) * tick);
        ctx.stroke();
      }
    }
  }
}

/**
 * Lightweight, DPR-scaled canvas trail rendering glowing white magic snowflakes,
 * 4-point twinkling stars, and pearly stardust that follow mouse and touch gestures.
 */
export function MagicSnowTrail({ active = true }: MagicSnowTrailProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!active) return;
    if (typeof window === 'undefined') return;
    const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let width = window.innerWidth;
    let height = window.innerHeight;
    let lastSpawnAt = 0;
    let lastX = -999;
    let lastY = -999;
    const particles: SparkleParticle[] = [];

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const spawn = (x: number, y: number, count: number, burst = false) => {
      for (let i = 0; i < count; i++) {
        if (particles.length >= MAX_PARTICLES) {
          particles.shift();
        }
        const roll = Math.random();
        const kind: ParticleKind = roll < 0.48 ? 'star' : roll < 0.78 ? 'flake' : 'dust';
        const angle = burst
          ? (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45
          : Math.random() * Math.PI * 2;
        const speed = burst ? 0.8 + Math.random() * 1.9 : 0.18 + Math.random() * 0.65;
        const maxLife = burst ? 52 + Math.random() * 28 : 38 + Math.random() * 28;
        particles.push({
          x: x + (Math.random() - 0.5) * (burst ? 10 : 18),
          y: y + (Math.random() - 0.5) * (burst ? 10 : 18),
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - (burst ? 0.35 : 0.12),
          size:
            kind === 'star'
              ? 4.6 + Math.random() * 4.8
              : kind === 'flake'
                ? 4.4 + Math.random() * 3.8
                : 1.8 + Math.random() * 2.2,
          rotation: Math.random() * Math.PI * 2,
          vr: (Math.random() - 0.5) * 0.045,
          life: 0,
          maxLife,
          kind,
          twinklePhase: Math.random() * Math.PI * 2,
        });
      }
    };

    const handlePointerMove = (e: PointerEvent) => {
      const now = performance.now();
      const dist = Math.hypot(e.clientX - lastX, e.clientY - lastY);
      if (now - lastSpawnAt < 26 && dist < 12) return;
      lastSpawnAt = now;
      lastX = e.clientX;
      lastY = e.clientY;
      spawn(e.clientX, e.clientY, dist > 26 ? 3 : 2, false);
    };

    const handlePointerDown = (e: PointerEvent) => {
      lastX = e.clientX;
      lastY = e.clientY;
      spawn(e.clientX, e.clientY, 11, true);
    };

    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('pointerdown', handlePointerDown, { passive: true });

    const tick = () => {
      ctx.clearRect(0, 0, width, height);

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life += 1;
        if (p.life >= p.maxLife) {
          particles.splice(i, 1);
          continue;
        }

        // Gentle snow gravity & soft air drag
        p.vx *= 0.985;
        p.vy = p.vy * 0.985 + 0.022;
        p.x += p.vx;
        p.y += p.vy;
        p.rotation += p.vr;

        const progress = p.life / p.maxLife;
        const fade =
          progress < 0.16 ? progress / 0.16 : Math.pow(1 - (progress - 0.16) / 0.84, 1.35);
        const twinkle = 0.72 + 0.28 * Math.sin(p.life * 0.28 + p.twinklePhase);
        const alpha = Math.max(0, Math.min(1, fade * twinkle));
        const scale = 0.75 + 0.35 * twinkle;

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.globalAlpha = alpha;

        // Soft icy-pearl halo so white magic glows clearly on warm cream backgrounds
        ctx.shadowColor = 'rgba(186, 206, 232, 0.72)';
        ctx.shadowBlur = p.kind === 'dust' ? 6 : 10;

        if (p.kind === 'star') {
          drawFourPointStar(
            ctx,
            p.size * scale,
            '#FFFFFF',
            'rgba(196, 212, 232, 0.55)',
          );
          // Crisp tiny pure-white center dot
          ctx.shadowBlur = 0;
          ctx.beginPath();
          ctx.arc(0, 0, Math.max(1, p.size * 0.16), 0, Math.PI * 2);
          ctx.fillStyle = '#FFFFFF';
          ctx.fill();
        } else if (p.kind === 'flake') {
          drawSnowflake(ctx, p.size * scale, 'rgba(255, 255, 255, 0.96)');
          ctx.shadowBlur = 0;
          ctx.strokeStyle = 'rgba(190, 208, 228, 0.42)';
          ctx.lineWidth = 0.55;
          drawSnowflake(ctx, p.size * scale, 'rgba(190, 208, 228, 0.36)');
        } else {
          ctx.beginPath();
          ctx.arc(0, 0, p.size * scale, 0, Math.PI * 2);
          ctx.fillStyle = '#FFFFFF';
          ctx.fill();
        }

        ctx.restore();
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerdown', handlePointerDown);
    };
  }, [active]);

  if (!active) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-30 h-full w-full"
    />
  );
}
