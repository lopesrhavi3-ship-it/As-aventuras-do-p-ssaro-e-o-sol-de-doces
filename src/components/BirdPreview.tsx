import { useEffect, useRef } from 'react';
import { drawBirdSprite } from '../game/renderer';

interface BirdPreviewProps {
  skinId: string;
  outfitId: string;
  size?: number;
  scale?: number;
}

export function BirdPreview({ skinId, outfitId, size = 112, scale = 1.45 }: BirdPreviewProps) {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    let raf = 0;
    const start = performance.now();

    const render = (ts: number) => {
      const t = (ts - start) / 1000;
      ctx.clearRect(0, 0, size, size);
      ctx.save();
      ctx.translate(size * 0.5, size * 0.56 + Math.sin(t * 3.4) * 4);
      drawBirdSprite(ctx, {
        skinId,
        outfitId,
        time: t,
        wingAngle: Math.sin(t * 9) * 0.45,
        tired: false,
        blink: t % 3.6 > 3.46,
        scale,
      });
      ctx.restore();
      raf = window.requestAnimationFrame(render);
    };

    raf = window.requestAnimationFrame(render);
    return () => window.cancelAnimationFrame(raf);
  }, [skinId, outfitId, size, scale]);

  return (
    <canvas
      ref={ref}
      style={{ width: size, height: size }}
      className="pointer-events-none block"
      aria-hidden="true"
    />
  );
}
