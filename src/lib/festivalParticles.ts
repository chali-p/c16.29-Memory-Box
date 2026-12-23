import type { FestivalId } from '../types';

export type ParticleShape =
  | 'snowflake'
  | 'confetti'
  | 'sparkle'
  | 'petal'
  | 'plum_blossom'
  | 'heart'
  | 'droplet'
  | 'firefly'
  | 'leaf'
  | 'star'
  | 'cloud';

export interface AmbientParticle {
  x: number; // normalized 0..1
  y: number; // normalized 0..1
  size: number; // base radius/scale in px (scaled by canvasScale)
  speedY: number; // normalized height per second (negative = floats upward, e.g. firefly)
  driftX: number; // horizontal sway amplitude (normalized)
  driftFreq: number; // rad/s
  rotation: number; // initial angle rad
  rotSpeed: number; // rad/s
  opacity: number; // 0.40..0.60
  phase: number;
  shape: ParticleShape;
  color: string;
  strokeColor?: string;
}

interface ParticleSpec {
  shape: ParticleShape;
  lightColor: string;
  darkColor: string;
  lightStroke?: string;
  sizeRange: [number, number];
  speedRange: [number, number]; // normalized screen heights / sec
  rotSpeedRange: [number, number];
}

function getFestivalSpecs(edition: FestivalId): ParticleSpec[] {
  switch (edition) {
    case 'christmas':
      return [
        {
          shape: 'snowflake',
          lightColor: '#FFFFFF',
          darkColor: '#FFFDF8',
          lightStroke: '#C9D3CE',
          sizeRange: [6.5, 11.5],
          speedRange: [0.022, 0.042],
          rotSpeedRange: [-0.35, 0.35],
        },
      ];

    case 'new_year':
    case 'birthday':
    case 'graduation':
      return [
        {
          shape: 'confetti',
          lightColor: '#E59AA6',
          darkColor: '#F2B6BF',
          sizeRange: [5.5, 9],
          speedRange: [0.028, 0.052],
          rotSpeedRange: [-1.1, 1.1],
        },
        {
          shape: 'confetti',
          lightColor: '#9BBCD6',
          darkColor: '#B8D4EA',
          sizeRange: [5.5, 8.5],
          speedRange: [0.026, 0.048],
          rotSpeedRange: [-1.0, 1.0],
        },
        {
          shape: 'confetti',
          lightColor: '#B8D4B8',
          darkColor: '#CBE3CB',
          sizeRange: [5, 8],
          speedRange: [0.024, 0.046],
          rotSpeedRange: [-1.0, 1.0],
        },
        {
          shape: 'sparkle',
          lightColor: '#C9A45C',
          darkColor: '#F5DA84',
          sizeRange: [5.5, 9.5],
          speedRange: [0.018, 0.036],
          rotSpeedRange: [-0.4, 0.4],
        },
      ];

    case 'chinese_new_year':
      return [
        {
          shape: 'petal',
          lightColor: '#D4575D',
          darkColor: '#F28B90',
          sizeRange: [6.5, 10.5],
          speedRange: [0.022, 0.044],
          rotSpeedRange: [-0.7, 0.7],
        },
        {
          shape: 'plum_blossom',
          lightColor: '#E99CA4',
          darkColor: '#F8BDC4',
          sizeRange: [7.5, 11],
          speedRange: [0.02, 0.038],
          rotSpeedRange: [-0.5, 0.5],
        },
      ];

    case 'white_day':
      return [
        {
          shape: 'heart',
          lightColor: '#9BB7D4',
          darkColor: '#C8DDF2',
          sizeRange: [5.5, 8.5],
          speedRange: [0.02, 0.038],
          rotSpeedRange: [-0.3, 0.3],
        },
        {
          shape: 'petal',
          lightColor: '#FFFFFF',
          darkColor: '#F4F7FB',
          lightStroke: '#C2CEDB',
          sizeRange: [6.5, 9.5],
          speedRange: [0.022, 0.04],
          rotSpeedRange: [-0.6, 0.6],
        },
      ];

    case 'valentine':
    case 'anniversary':
    case 'sorry':
    case 'miss_you':
      return [
        {
          shape: 'heart',
          lightColor: '#E594A3',
          darkColor: '#F5B5C1',
          sizeRange: [5.5, 8.8],
          speedRange: [0.02, 0.038],
          rotSpeedRange: [-0.35, 0.35],
        },
        {
          shape: 'petal',
          lightColor: '#D97B8C',
          darkColor: '#F0A4B3',
          sizeRange: [6.5, 10.5],
          speedRange: [0.024, 0.042],
          rotSpeedRange: [-0.65, 0.65],
        },
      ];

    case 'songkran':
      return [
        {
          shape: 'droplet',
          lightColor: '#7AC0CF',
          darkColor: '#B5E4EE',
          lightStroke: '#5BA5B5',
          sizeRange: [5.5, 8.8],
          speedRange: [0.036, 0.062],
          rotSpeedRange: [0, 0],
        },
        {
          shape: 'plum_blossom',
          lightColor: '#F0CF6E',
          darkColor: '#F7E094',
          sizeRange: [6.5, 10],
          speedRange: [0.022, 0.038],
          rotSpeedRange: [-0.5, 0.5],
        },
      ];

    case 'mothers_day':
      return [
        {
          shape: 'petal',
          lightColor: '#FFFFFF',
          darkColor: '#FFFFFF',
          lightStroke: '#BFD3E6',
          sizeRange: [6.5, 10.5],
          speedRange: [0.02, 0.038],
          rotSpeedRange: [-0.6, 0.6],
        },
        {
          shape: 'petal',
          lightColor: '#8CBCE6',
          darkColor: '#B3D5F4',
          sizeRange: [6, 10],
          speedRange: [0.022, 0.04],
          rotSpeedRange: [-0.6, 0.6],
        },
      ];

    case 'fathers_day':
      return [
        {
          shape: 'petal',
          lightColor: '#E0BE52',
          darkColor: '#F5D97A',
          sizeRange: [7, 11],
          speedRange: [0.02, 0.038],
          rotSpeedRange: [-0.55, 0.55],
        },
        {
          shape: 'petal',
          lightColor: '#F2D779',
          darkColor: '#FAEAAC',
          sizeRange: [6, 9.5],
          speedRange: [0.024, 0.042],
          rotSpeedRange: [-0.65, 0.65],
        },
      ];

    case 'loy_krathong':
      return [
        {
          shape: 'petal',
          lightColor: '#E5A1B4',
          darkColor: '#F4BFD0',
          sizeRange: [7, 11],
          speedRange: [0.018, 0.034],
          rotSpeedRange: [-0.5, 0.5],
        },
        {
          shape: 'firefly',
          lightColor: '#E5B94C',
          darkColor: '#FFE891',
          sizeRange: [4.5, 7.5],
          speedRange: [-0.026, -0.014], // Gently floats upward
          rotSpeedRange: [0, 0],
        },
      ];

    case 'halloween':
      return [
        {
          shape: 'leaf',
          lightColor: '#DB8A58',
          darkColor: '#F0A87A',
          sizeRange: [7.5, 11.5],
          speedRange: [0.022, 0.042],
          rotSpeedRange: [-0.75, 0.75],
        },
        {
          shape: 'star',
          lightColor: '#D6A654',
          darkColor: '#F6D585',
          sizeRange: [5, 8],
          speedRange: [0.016, 0.032],
          rotSpeedRange: [-0.4, 0.4],
        },
      ];

    case 'get_well':
    case 'farewell':
    case 'wallpaper':
    case 'limited_tee':
    case 'couple_tee':
    case 'keyboard_bag':
    case 'limited_keychain':
    case 'plush_bear':
    case 'sticker_pack':
    case 'handmade_frame':
      return [
        {
          shape: 'sparkle',
          lightColor: '#D4B263',
          darkColor: '#F5DC8E',
          sizeRange: [5.5, 9],
          speedRange: [0.016, 0.032],
          rotSpeedRange: [-0.3, 0.3],
        },
        {
          shape: 'cloud',
          lightColor: '#FFFFFF',
          darkColor: '#F5F2EC',
          lightStroke: '#D5CFC5',
          sizeRange: [10, 15],
          speedRange: [0.01, 0.02],
          rotSpeedRange: [0, 0],
        },
      ];

    case 'gachapon_coupon':
    case 'group_card':
    case 'year_pass':
      return [
        {
          shape: 'confetti',
          lightColor: '#E59AA6',
          darkColor: '#F2B6BF',
          sizeRange: [5.5, 9],
          speedRange: [0.025, 0.046],
          rotSpeedRange: [-0.9, 0.9],
        },
        {
          shape: 'sparkle',
          lightColor: '#C9A45C',
          darkColor: '#F5DA84',
          sizeRange: [5.5, 9.5],
          speedRange: [0.018, 0.034],
          rotSpeedRange: [-0.4, 0.4],
        },
        {
          shape: 'heart',
          lightColor: '#E594A3',
          darkColor: '#F5B5C1',
          sizeRange: [5, 8],
          speedRange: [0.02, 0.038],
          rotSpeedRange: [-0.35, 0.35],
        },
      ];

    case 'time_capsule':
    case 'countdown':
      return [
        {
          shape: 'star',
          lightColor: '#C9A45C',
          darkColor: '#F6DC8A',
          sizeRange: [5, 8.5],
          speedRange: [0.014, 0.028],
          rotSpeedRange: [-0.35, 0.35],
        },
        {
          shape: 'firefly',
          lightColor: '#D4B263',
          darkColor: '#FFE891',
          sizeRange: [4, 6.8],
          speedRange: [-0.022, -0.012],
          rotSpeedRange: [0, 0],
        },
      ];

    case 'couple_set':
      return [
        {
          shape: 'heart',
          lightColor: '#E594A3',
          darkColor: '#F5B5C1',
          sizeRange: [5.5, 9],
          speedRange: [0.02, 0.038],
          rotSpeedRange: [-0.35, 0.35],
        },
        {
          shape: 'sparkle',
          lightColor: '#D4B263',
          darkColor: '#F5DC8E',
          sizeRange: [5, 8.5],
          speedRange: [0.016, 0.032],
          rotSpeedRange: [-0.3, 0.3],
        },
      ];
  }
}

/** Deterministic PRNG so particles distribute evenly with zero clumping */
function seeded(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export function createFestivalParticles(
  edition: FestivalId,
  surface: 'light' | 'dark',
  count = 16,
): AmbientParticle[] {
  const safeCount = Math.max(10, Math.min(18, count));
  const specs = getFestivalSpecs(edition);
  const rand = seeded(edition.length * 997 + 1629);

  return Array.from({ length: safeCount }, (_, i) => {
    const spec = specs[i % specs.length];
    const [minSz, maxSz] = spec.sizeRange;
    const [minSp, maxSp] = spec.speedRange;
    const [minRot, maxRot] = spec.rotSpeedRange;

    // Even horizontal slots with gentle jitter so nothing bunches up
    const baseX = (i + 0.5) / safeCount;
    const x = (baseX + (rand() - 0.5) * (0.7 / safeCount) + 1) % 1;

    return {
      x,
      y: rand(),
      size: minSz + rand() * (maxSz - minSz),
      speedY: minSp + rand() * (maxSp - minSp),
      driftX: 0.014 + rand() * 0.022,
      driftFreq: 0.55 + rand() * 0.65,
      rotation: rand() * Math.PI * 2,
      rotSpeed: minRot + rand() * (maxRot - minRot),
      opacity: 0.4 + rand() * 0.2, // Soft 0.40–0.60 range
      phase: rand() * Math.PI * 2,
      shape: spec.shape,
      color: surface === 'dark' ? spec.darkColor : spec.lightColor,
      strokeColor: surface === 'light' ? spec.lightStroke : undefined,
    };
  });
}

function drawShape(
  ctx: CanvasRenderingContext2D,
  p: AmbientParticle,
  r: number,
  elapsedSec: number,
) {
  ctx.fillStyle = p.color;
  if (p.strokeColor) {
    ctx.strokeStyle = p.strokeColor;
  }

  switch (p.shape) {
    case 'snowflake': {
      ctx.strokeStyle = p.strokeColor ?? p.color;
      ctx.lineWidth = Math.max(1.2, r * 0.17);
      ctx.lineCap = 'round';
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        const ex = Math.cos(a) * r;
        const ey = Math.sin(a) * r;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(ex, ey);
        ctx.stroke();

        // Tiny delicate branch ticks
        const bx = Math.cos(a) * (r * 0.58);
        const by = Math.sin(a) * (r * 0.58);
        const tick = r * 0.26;
        ctx.beginPath();
        ctx.moveTo(bx + Math.cos(a + 0.75) * tick, by + Math.sin(a + 0.75) * tick);
        ctx.lineTo(bx, by);
        ctx.lineTo(bx + Math.cos(a - 0.75) * tick, by + Math.sin(a - 0.75) * tick);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.18, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'confetti': {
      const w = r * 1.35;
      const h = r * 0.72;
      const flip = Math.cos(elapsedSec * 2.2 + p.phase);
      ctx.scale(1, Math.max(0.28, Math.abs(flip)));
      ctx.beginPath();
      ctx.roundRect(-w / 2, -h / 2, w, h, h * 0.35);
      ctx.fill();
      break;
    }

    case 'sparkle': {
      const pulse = 0.85 + 0.22 * Math.sin(elapsedSec * 2.6 + p.phase);
      const s = r * pulse;
      ctx.beginPath();
      ctx.moveTo(0, -s);
      ctx.quadraticCurveTo(s * 0.16, -s * 0.16, s, 0);
      ctx.quadraticCurveTo(s * 0.16, s * 0.16, 0, s);
      ctx.quadraticCurveTo(-s * 0.16, s * 0.16, -s, 0);
      ctx.quadraticCurveTo(-s * 0.16, -s * 0.16, 0, -s);
      ctx.closePath();
      ctx.fill();
      break;
    }

    case 'petal': {
      ctx.beginPath();
      ctx.moveTo(0, -r);
      ctx.bezierCurveTo(r * 0.78, -r * 0.55, r * 0.72, r * 0.55, 0, r * 0.92);
      ctx.bezierCurveTo(-r * 0.72, r * 0.55, -r * 0.78, -r * 0.55, 0, -r);
      ctx.closePath();
      ctx.fill();
      if (p.strokeColor) {
        ctx.lineWidth = Math.max(0.8, r * 0.1);
        ctx.stroke();
      }
      break;
    }

    case 'plum_blossom': {
      for (let i = 0; i < 5; i++) {
        const a = (i * Math.PI * 2) / 5;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * r * 0.44, Math.sin(a) * r * 0.44, r * 0.36, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#FFF3C4';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.22, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'heart': {
      const s = r * 0.95;
      ctx.beginPath();
      ctx.moveTo(0, s * 0.78);
      ctx.bezierCurveTo(-s * 1.15, s * 0.1, -s * 0.98, -s * 0.85, 0, -s * 0.28);
      ctx.bezierCurveTo(s * 0.98, -s * 0.85, s * 1.15, s * 0.1, 0, s * 0.78);
      ctx.closePath();
      ctx.fill();
      break;
    }

    case 'droplet': {
      ctx.beginPath();
      ctx.moveTo(0, -r);
      ctx.bezierCurveTo(r * 0.65, -r * 0.15, r * 0.72, r * 0.72, 0, r * 0.85);
      ctx.bezierCurveTo(-r * 0.72, r * 0.72, -r * 0.65, -r * 0.15, 0, -r);
      ctx.closePath();
      ctx.fill();
      if (p.strokeColor) {
        ctx.lineWidth = Math.max(0.8, r * 0.1);
        ctx.stroke();
      }
      // Subtle specular highlight
      ctx.fillStyle = 'rgba(255,255,255,0.65)';
      ctx.beginPath();
      ctx.arc(-r * 0.18, r * 0.15, r * 0.16, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'firefly': {
      const glowPulse = 0.65 + 0.35 * Math.sin(elapsedSec * 2.4 + p.phase);
      const grad = ctx.createRadialGradient(0, 0, r * 0.1, 0, 0, r * 2.1);
      grad.addColorStop(0, p.color);
      grad.addColorStop(1, 'rgba(255, 232, 145, 0)');
      ctx.fillStyle = grad;
      ctx.globalAlpha *= glowPulse;
      ctx.beginPath();
      ctx.arc(0, 0, r * 2.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFDF0';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.42, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'leaf': {
      ctx.beginPath();
      ctx.moveTo(0, -r);
      ctx.quadraticCurveTo(r * 0.85, -r * 0.15, 0, r * 0.95);
      ctx.quadraticCurveTo(-r * 0.85, -r * 0.15, 0, -r);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.35)';
      ctx.lineWidth = Math.max(0.8, r * 0.1);
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.7);
      ctx.lineTo(0, r * 0.9);
      ctx.stroke();
      break;
    }

    case 'star': {
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const rad = i % 2 === 0 ? r : r * 0.45;
        const a = (i * Math.PI) / 5 - Math.PI / 2;
        const sx = Math.cos(a) * rad;
        const sy = Math.sin(a) * rad;
        if (i === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.closePath();
      ctx.fill();
      break;
    }

    case 'cloud': {
      ctx.beginPath();
      ctx.arc(-r * 0.48, r * 0.12, r * 0.42, 0, Math.PI * 2);
      ctx.arc(0, -r * 0.08, r * 0.56, 0, Math.PI * 2);
      ctx.arc(r * 0.5, r * 0.12, r * 0.4, 0, Math.PI * 2);
      ctx.roundRect(-r * 0.82, r * 0.08, r * 1.64, r * 0.46, r * 0.22);
      ctx.fill();
      if (p.strokeColor) {
        ctx.lineWidth = Math.max(0.8, r * 0.08);
        ctx.stroke();
      }
      break;
    }
  }
}

/**
 * Renders all ambient particles at a deterministic elapsed time (seconds).
 * Works cleanly for both live 60fps overlay canvases and the 1080x1920 video exporter.
 */
export function drawFestivalParticlesFrame(
  ctx: CanvasRenderingContext2D,
  particles: AmbientParticle[],
  width: number,
  height: number,
  elapsedSec: number,
  sizeScale = 1,
) {
  for (const p of particles) {
    const rawY = p.y + elapsedSec * p.speedY;
    // Wrap smoothly in [-0.06 .. 1.06] so particles enter/exit softly offscreen
    const span = 1.12;
    const wrappedY = (((rawY + 0.06) % span) + span) % span - 0.06;
    const swayX = Math.sin(elapsedSec * p.driftFreq + p.phase) * p.driftX;
    const px = (p.x + swayX) * width;
    const py = wrappedY * height;

    // Gentle fade near top & bottom edges
    let edgeFade = 1;
    if (wrappedY < 0.06) edgeFade = Math.max(0, (wrappedY + 0.06) / 0.12);
    else if (wrappedY > 0.94) edgeFade = Math.max(0, (1.06 - wrappedY) / 0.12);

    ctx.save();
    ctx.globalAlpha = p.opacity * edgeFade;
    ctx.translate(px, py);
    ctx.rotate(p.rotation + elapsedSec * p.rotSpeed);
    drawShape(ctx, p, p.size * sizeScale, elapsedSec);
    ctx.restore();
  }
}
