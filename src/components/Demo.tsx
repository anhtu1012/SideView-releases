import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type PointerEvent } from 'react';
import type { Content } from '../content.ts';
import { APP_SIZE, AppArt, type AppName } from './Apps.tsx';
import { Waves } from './Waves.tsx';

/** What the phone shows, as in the app's own menu. */
type Mode = 'monitor' | 'laptop' | 'extend';
type Area = { x: number; y: number; w: number; h: number };
type Point = { x: number; y: number };

// One desktop, measured in hundredths of the monitor's width. As in Windows, each extended screen shows its
// own part of it, and a duplicated screen shows a part that another screen shows already.
const LAPTOP: Area = { x: 0, y: 22, w: 62, h: 39 };
const MONITOR: Area = { x: 62, y: 0, w: 100, h: 56 };
const PHONE_BESIDE: Area = { x: 162, y: 33, w: 46, h: 23 };
/** On narrow pages the phone is drawn under the monitor, so its screen lies there too. */
const PHONE_BELOW: Area = { x: 96, y: 56, w: 46, h: 23 };
const TASKBAR = 3;

const APPS: AppName[] = ['sheet', 'chat', 'slides'];
const START: Record<AppName, Point> = { sheet: { x: 4, y: 25 }, slides: { x: 20, y: 34 }, chat: { x: 128, y: 28 } };
const SLIDES_ON_MONITOR: Point = { x: 74, y: 9 };

const clamp = (v: number, min: number, max: number) => Math.min(Math.max(v, min), Math.max(min, max));
const units = (n: number) => `calc(var(--u) * ${+n.toFixed(3)})`;
const box = (area: { w: number; h: number }, scale = 1): CSSProperties => ({ width: units(area.w * scale), height: units(area.h * scale) });

const narrow = '(max-width: 40rem)';
const watchNarrow = (changed: () => void) => {
  const query = matchMedia(narrow);
  query.addEventListener('change', changed);
  return () => query.removeEventListener('change', changed);
};

/** Laptop, monitor and phone as one desk. The windows can be dragged, and the phone's mode can be changed. */
export function Demo({ text }: { text: Content['demo'] }) {
  const stage = useRef<HTMLDivElement>(null);
  const grab = useRef<{ app: AppName; from: Point; at: Point; unit: number } | null>(null);
  const touched = useRef(false);
  const [mode, setMode] = useState<Mode>('monitor');
  const [windows, setWindows] = useState(START);
  /** The last one is on top. */
  const [order, setOrder] = useState(APPS);
  const [dragging, setDragging] = useState<AppName | null>(null);
  const phone = useSyncExternalStore(watchNarrow, () => matchMedia(narrow).matches, () => false) ? PHONE_BELOW : PHONE_BESIDE;

  const place = (app: AppName, at: Point) => setWindows((all) => ({ ...all, [app]: at }));
  const inPhone = (at: Point, app: AppName) => {
    const [cx, cy] = [at.x + APP_SIZE[app].w / 2, at.y + APP_SIZE[app].h / 2];
    return cx > phone.x && cx < phone.x + phone.w && cy > phone.y && cy < phone.y + phone.h;
  };

  const show = (next: Mode) => {
    setMode(next);
    setWindows((all) => {
      const moved = { ...all };
      // Chosen before the tour has filled the monitor.
      if (next !== 'laptop' && all.slides === START.slides) moved.slides = SLIDES_ON_MONITOR;
      if (next === 'extend') moved.chat = { x: phone.x + (phone.w - APP_SIZE.chat.w) / 2, y: phone.y + 1.5 };
      // A screen that goes away hands its windows back to the main one, as SideView does.
      else for (const app of APPS) if (inPhone(all[app], app)) moved[app] = app === 'chat' ? START.chat : SLIDES_ON_MONITOR;
      return moved;
    });
  };
  const showLatest = useRef(show);
  showLatest.current = show;

  // Once, when the desk comes into view: what three screens can do. Any touch ends it.
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let timers: number[] = [];
    const sight = new IntersectionObserver(
      ([entry]) => {
        if (!entry!.isIntersecting) return;
        sight.disconnect();
        const tour: [number, () => void][] = [
          [900, () => place('slides', SLIDES_ON_MONITOR)],
          [5600, () => showLatest.current('extend')],
          [10400, () => showLatest.current('monitor')],
        ];
        timers = tour.map(([after, step]) => window.setTimeout(() => touched.current || step(), after));
      },
      { threshold: 0.5 },
    );
    sight.observe(stage.current!);
    return () => {
      sight.disconnect();
      timers.forEach(clearTimeout);
    };
  }, []);

  // The phone's screen moved within the desktop: take its window along.
  useEffect(() => {
    if (mode === 'extend') showLatest.current('extend');
  }, [phone]);

  const pick = (app: AppName) => (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    touched.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    // Each screen draws the desktop at its own size.
    const unit = e.currentTarget.getBoundingClientRect().width / APP_SIZE[app].w;
    grab.current = { app, from: { x: e.clientX, y: e.clientY }, at: windows[app], unit };
    setOrder((all) => [...all.filter((a) => a !== app), app]);
    setDragging(app);
  };

  const move = (e: PointerEvent<HTMLDivElement>) => {
    const g = grab.current;
    if (!g) return;
    const right = mode === 'extend' ? phone.x + phone.w : 0;
    const bottom = mode === 'extend' ? phone.y + phone.h : 0;
    place(g.app, {
      x: clamp(g.at.x + (e.clientX - g.from.x) / g.unit, 0, Math.max(MONITOR.x + MONITOR.w, right) - APP_SIZE[g.app].w),
      y: clamp(g.at.y + (e.clientY - g.from.y) / g.unit, 0, Math.max(LAPTOP.y + LAPTOP.h, bottom) - APP_SIZE[g.app].h),
    });
  };

  // Let the window rest fully inside the screen that holds its middle.
  const drop = () => {
    const app = grab.current?.app;
    if (!app) return;
    grab.current = null;
    setDragging(null);
    setWindows((all) => {
      const at = all[app];
      const { w, h } = APP_SIZE[app];
      const big = at.x + w / 2 < MONITOR.x ? LAPTOP : MONITOR;
      const area = mode === 'extend' && inPhone(at, app) ? phone : { ...big, h: big.h - TASKBAR };
      return { ...all, [app]: { x: clamp(at.x, area.x, area.x + area.w - w), y: clamp(at.y, area.y, area.y + area.h - h) } };
    });
  };

  const screen = (area: Area, scale = 1) => (
    <div className="view" style={box(area, scale)}>
      <div className="world" style={{ ...box(area), transform: `scale(${scale})` }}>
        {area !== phone && <div className="taskbar"><i /><i /><i /><i /></div>}
        {/* Always in the same order: moving an element in the page would end the drag that raises it. */}
        {APPS.map((app) => (
          <div
            key={app}
            className={`app-window${dragging === app ? ' is-dragging' : ''}`}
            style={{ ...box(APP_SIZE[app]), zIndex: order.indexOf(app), transform: `translate(${units(windows[app].x - area.x)}, ${units(windows[app].y - area.y)})` }}
            onPointerDown={pick(app)}
            onPointerMove={move}
            onPointerUp={drop}
            onLostPointerCapture={drop}
          >
            <AppArt app={app} title={text.apps[app]} />
          </div>
        ))}
      </div>
    </div>
  );

  const source = mode === 'laptop' ? LAPTOP : MONITOR;
  const lit = (on: boolean) => (on ? ' is-linked' : '');

  return (
    <div className="demo">
      <div className="stage" ref={stage}>
        <Waves />
        <div className="desk" role="img" aria-label={text.label}>
          <figure className={`laptop${lit(mode === 'laptop')}`}>
            <div className="screen">{screen(LAPTOP)}</div>
            <div className="base" />
          </figure>
          <figure className={`monitor${lit(mode === 'monitor')}`}>
            <div className="screen">{screen(MONITOR)}</div>
            <div className="stand" />
          </figure>
          <figure className={`phone${lit(mode !== 'extend')}`}>
            <div className="screen" style={box(phone)}>
              {mode === 'extend' ? screen(phone) : screen(source, Math.min(phone.w / source.w, phone.h / source.h))}
            </div>
          </figure>
          <p className="tag tag-laptop"><b>{text.laptop}</b> {text.first}</p>
          <p className="tag tag-monitor"><b>{text.monitor}</b> {text.second}</p>
          <p className="tag tag-phone"><b>{text.phone}</b> {text.phoneShows[mode]}</p>
        </div>
      </div>
      <div className="demo-controls wrap">
        <p id="phone-mode">{text.choose}</p>
        <div className="modes" role="group" aria-labelledby="phone-mode">
          {(['monitor', 'laptop', 'extend'] as const).map((m) => (
            <button key={m} type="button" aria-pressed={mode === m} onClick={() => { touched.current = true; show(m); }}>
              {text.modes[m]}
            </button>
          ))}
        </div>
        <p className="mode-text">{text.explain[mode]}</p>
      </div>
    </div>
  );
}
