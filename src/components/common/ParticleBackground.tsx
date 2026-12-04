import React, { useEffect, useRef } from 'react';
import { useSettingsStore } from '../../stores/useSettingsStore';

interface PixelMote {
  x: number;
  y: number;
  size: number;
  color: string;
  speedY: number;
  phase: number;
}

export const ParticleBackground: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const { settings } = useSettingsStore();

  useEffect(() => {
    if (!settings.display.particlesEnabled || settings.accessibility.reduceMotion) {
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId: number;
    const scale = 3; // Crisp 16-bit scaled pixel grid
    let width = (canvas.width = Math.ceil(window.innerWidth / scale));
    let height = (canvas.height = Math.ceil(window.innerHeight / scale));

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = Math.ceil(window.innerWidth / scale);
      height = canvas.height = Math.ceil(window.innerHeight / scale);
    };
    window.addEventListener('resize', handleResize);

    const colors = ['#FF79B7', '#F49AC2', '#8B5CF6', '#E9C77B', '#FFF4EB'];
    const count = Math.min(48, Math.floor((width * height) / 1400));
    const motes: PixelMote[] = [];

    for (let i = 0; i < count; i++) {
      motes.push({
        x: Math.floor(Math.random() * width),
        y: Math.floor(Math.random() * height),
        size: i % 5 === 0 ? 2 : 1,
        color: colors[i % colors.length],
        speedY: -(Math.random() * 0.25 + 0.08),
        phase: Math.random() * Math.PI * 2,
      });
    }

    const render = () => {
      ctx.clearRect(0, 0, width, height);
      const t = Date.now() * 0.004;

      for (const m of motes) {
        m.y += m.speedY;
        if (m.y < -2) m.y = height + 2;

        // Stepped 16-bit blink
        const visible = Math.sin(t + m.phase) > -0.6;
        if (!visible) continue;

        ctx.fillStyle = m.color;
        ctx.fillRect(Math.floor(m.x), Math.floor(m.y), m.size, m.size);
      }

      animId = requestAnimationFrame(render);
    };

    render();

    return () => {
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(animId);
    };
  }, [settings.display.particlesEnabled, settings.accessibility.reduceMotion]);

  if (!settings.display.particlesEnabled || settings.accessibility.reduceMotion) {
    return null;
  }

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none absolute inset-0 z-[5] w-full h-full opacity-65"
      style={{ imageRendering: 'pixelated' }}
    />
  );
};
