import { useEffect, useRef } from 'react';
import {
  createFestivalParticles,
  drawFestivalParticlesFrame,
} from '../lib/festivalParticles';
import type { FestivalId } from '../types';

interface AmbientParticlesProps {
  edition: FestivalId;
  surface?: 'light' | 'dark';
  count?: number;
}

/**
 * Lightweight, non-intrusive HTML5 Canvas overlay for ambient festival particles.
 * Automatically honors prefers-reduced-motion and caps particle count at 15–18.
 */
export function AmbientParticles({
  edition,
  surface = 'light',
  count = 16,
}: AmbientParticlesProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const particles = createFestivalParticles(edition, surface, count);
    let width = 0;
    let height = 0;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    if (reducedMotion) {
      ctx.clearRect(0, 0, width, height);
      drawFestivalParticlesFrame(ctx, particles, width, height, 0, 1);
      return () => {
        window.removeEventListener('resize', resize);
      };
    }

    let rafId = 0;
    const startTime = performance.now();

    const render = (now: number) => {
      const elapsedSec = (now - startTime) / 1000;
      ctx.clearRect(0, 0, width, height);
      drawFestivalParticlesFrame(ctx, particles, width, height, elapsedSec, 1);
      rafId = window.requestAnimationFrame(render);
    };

    rafId = window.requestAnimationFrame(render);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [edition, surface, count]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-10 h-full w-full"
    />
  );
}
