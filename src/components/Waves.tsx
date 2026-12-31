import { useEffect, useRef } from 'react';

const BLUE = '#2f95ff';
const CYAN = '#6ccbff';
const STEPS = 56;
const HEIGHT = 0.95;
const SPEED = 0.45;
/** The waves move slowly, so about 30 pictures a second are enough. */
const FRAME_MS = 30;

const SHEETS = [
  { strands: 15, phase: 0, scale: 1, from: BLUE, to: CYAN },
  { strands: 10, phase: 2.1, scale: 0.74, from: CYAN, to: BLUE },
];

/** The light waves of the SideView apps, drawn with the same formula (windows/src/gui_style.rs). */
export function Waves() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const calm = matchMedia('(prefers-reduced-motion: reduce)');
    let [width, height, time, last, frame, visible] = [0, 0, 2.4, 0, 0, false];

    const y = (sheet: (typeof SHEETS)[number], x: number, k: number) => {
      const a = Math.sin(x * 6.6 + sheet.phase + time + k * 0.9);
      const b = Math.sin(x * 11.3 - sheet.phase - time * 1.4 + k * 1.7);
      const reach = height * 0.4 * HEIGHT * sheet.scale;
      return height / 2 + reach * Math.sin(x * Math.PI) * (0.72 * a + 0.34 * b * k + (k - 0.5) * 0.42);
    };

    const draw = () => {
      ctx.clearRect(0, 0, width, height);
      ctx.globalCompositeOperation = 'lighter';
      for (const sheet of SHEETS) {
        const light = ctx.createLinearGradient(0, 0, width, 0);
        light.addColorStop(0, sheet.from);
        light.addColorStop(1, sheet.to);
        ctx.strokeStyle = light;
        for (let i = 0; i < sheet.strands; i++) {
          const k = i / (sheet.strands - 1);
          const line = new Path2D();
          for (let s = 0; s <= STEPS; s++) line.lineTo((s / STEPS) * width, y(sheet, s / STEPS, k));
          const middle = i === (sheet.strands >> 1);
          const strokes = middle
            ? [[16, 0.05], [9, 0.09], [4.5, 0.16], [2, 0.95]]
            : [[1.1, 0.24 + 0.32 * (1 - 2 * Math.abs(k - 0.5))]];
          for (const [w, alpha] of strokes) {
            ctx.lineWidth = w!;
            ctx.globalAlpha = alpha!;
            ctx.stroke(line);
          }
        }
      }
      ctx.globalAlpha = 1;
      for (let i = 0; i < 20; i++) {
        const x = (((i * 0.618) % 1) + time * (0.11 + 0.15 * ((i * 0.73) % 1)) * 0.5) % 1;
        const lit = Math.sin(x * Math.PI);
        const at = [x * width, y(SHEETS[i % 2]!, x, (i * 0.37) % 1)] as const;
        const r = (0.8 + 0.8 * ((i * 0.29) % 1)) * (0.8 + 0.4 * lit);
        for (const [size, color, alpha] of [[4.2, CYAN, 0.13], [2.1, CYAN, 0.3], [1, '#fff', 0.9]] as const) {
          ctx.globalAlpha = alpha * lit;
          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.arc(...at, r * size, 0, 7);
          ctx.fill();
        }
      }
    };

    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      if (now - last < FRAME_MS) return;
      time += SPEED * Math.min((now - last) / 1000, 0.05);
      last = now;
      draw();
    };
    const run = () => {
      cancelAnimationFrame(frame);
      if (visible && !calm.matches) frame = requestAnimationFrame(tick);
    };

    const size = new ResizeObserver(() => {
      const sharp = Math.min(devicePixelRatio, 1.5);
      ({ clientWidth: width, clientHeight: height } = canvas);
      canvas.width = width * sharp;
      canvas.height = height * sharp;
      ctx.scale(sharp, sharp);
      draw();
    });
    const sight = new IntersectionObserver(([entry]) => {
      visible = entry!.isIntersecting;
      run();
    });
    size.observe(canvas);
    sight.observe(canvas);
    calm.addEventListener('change', run);
    return () => {
      cancelAnimationFrame(frame);
      size.disconnect();
      sight.disconnect();
      calm.removeEventListener('change', run);
    };
  }, []);

  return <canvas ref={ref} className="waves" aria-hidden="true" />;
}
