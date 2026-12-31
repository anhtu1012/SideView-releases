import type { ReactNode } from 'react';
import type { Content } from '../content.ts';
import { AppArt } from './Apps.tsx';

type Words = Content['highlights'];

/** A device outline with a screen that clips what it shows. */
function Device({ x, y, w, h, r = 10, edge = 6, children }: { x: number; y: number; w: number; h: number; r?: number; edge?: number; children?: ReactNode }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x={-edge} y={-edge} width={w + 2 * edge} height={h + 2 * edge} rx={r + edge / 2} fill="#05070c" stroke="#8b99ad" strokeWidth="1.5" />
      <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
        <rect width={w} height={h} rx={r} fill="#0d2a52" />
        {children}
      </svg>
    </g>
  );
}

const Pill = ({ x, y, w, on, children }: { x: number; y: number; w: number; on?: boolean; children: string }) => (
  <g transform={`translate(${x} ${y})`}>
    <rect width={w} height="26" rx="13" fill={on ? '#6ccbff' : '#1a2840'} stroke={on ? 'none' : '#3a4f73'} />
    <text x={w / 2} y="18" textAnchor="middle" fontSize="14" fontWeight="600" fill={on ? '#00132b' : '#c3d0e3'}>{children}</text>
  </g>
);

const Finger = ({ className }: { className: string }) => (
  <g className={className}>
    <circle r="17" fill="#6ccbff" opacity="0.28" />
    <circle r="9" fill="#fff" />
  </g>
);

const POINTER = 'M0 0v17l4.4-3.9 2.9 6.6 3.4-1.5-2.9-6.4h6z';

/** The same picture on every device; the window moves on all of them at once. */
const Shared = ({ w, h, title }: { w: number; h: number; title: string }) => (
  <svg width={w} height={h} viewBox="0 0 240 135" preserveAspectRatio="xMidYMid meet">
    <rect width="240" height="135" fill="#0d2a52" />
    <g className="move-shared"><svg width="140" height="81"><AppArt app="slides" title={title} /></svg></g>
  </svg>
);

const Together = ({ words }: { words: Words }) => (
  <svg viewBox="0 0 520 250" aria-hidden="true">
    <Device x={148} y={18} w={224} h={126} r={5}><Shared w={224} h={126} title={words.slides} /></Device>
    <path d="M236 151h48l5 22h-58z" fill="#5d6c82" />
    <Device x={28} y={98} w={132} h={92}><Shared w={132} h={92} title={words.slides} /></Device>
    <Device x={378} y={118} w={122} h={62}><Shared w={122} h={62} title={words.slides} /></Device>
    <Pill x={28} y={210} w={132} on>{words.controls}</Pill>
    <Pill x={394} y={210} w={90}>{words.watches}</Pill>
  </svg>
);

const Trackpad = ({ words }: { words: Words }) => (
  <svg viewBox="0 0 520 250" aria-hidden="true">
    <Device x={28} y={20} w={250} h={142} r={5}>
      <g transform="translate(24 20)"><svg width="158" height="97"><AppArt app="sheet" title={words.sheet} /></svg></g>
      <g className="move-cursor"><path d={POINTER} fill="#fff" stroke="#07111f" strokeWidth="1.5" transform="scale(1.5)" /></g>
    </Device>
    <path d="M129 169h48l5 24h-58z" fill="#5d6c82" />
    <Device x={272} y={98} w={222} h={128} r={16} edge={8}>
      <rect width="222" height="128" rx="16" fill="#0e1f3b" />
      <path className="trail" d="M44 66C74 22 126 20 168 52" fill="none" stroke="#2f95ff" strokeWidth="3" strokeLinecap="round" strokeDasharray="1 9" />
      <g transform="translate(26 90)">
        <rect className="press" width="82" height="27" rx="9" fill="#1d2c46" stroke="#3a4f73" />
        <rect x="88" width="82" height="27" rx="9" fill="#1d2c46" stroke="#3a4f73" />
        <text x="41" y="19" textAnchor="middle" fontSize="14" fontWeight="600" fill="#f5f9ff">{words.left}</text>
        <text x="129" y="19" textAnchor="middle" fontSize="14" fontWeight="600" fill="#f5f9ff">{words.right}</text>
      </g>
      <Finger className="move-finger" />
    </Device>
  </svg>
);

const Away = ({ words }: { words: Words }) => (
  <svg viewBox="0 0 520 250" aria-hidden="true">
    {[0, 1, 2, 3, 4, 5].map((i) => (
      <path key={i} d={`M190 105C250 ${30 + i * 14} 300 ${206 - i * 12} 372 125`} fill="none" stroke={i === 3 ? '#6ccbff' : '#2f95ff'} strokeWidth={i === 3 ? 3 : 1.2} opacity={i === 3 ? 1 : 0.5} />
    ))}
    {[0, 1, 2].map((i) => <circle key={i} className="signal" r="4.5" fill="#fff" style={{ animationDelay: `${i * -0.9}s` }} />)}
    <Device x={28} y={38} w={190} h={118} r={5}>
      <g transform="translate(22 14)"><svg width="146" height="89"><AppArt app="sheet" title={words.sheet} /></svg></g>
    </Device>
    <path d="M10 164h226l-9 9H19z" fill="#8b99ad" />
    <Device x={350} y={84} w={148} h={76} r={11}>
      <g transform="translate(21 5)"><svg width="106" height="65"><AppArt app="sheet" title={words.sheet} /></svg></g>
    </Device>
    <Pill x={68} y={200} w={110}>{words.home}</Pill>
    <Pill x={369} y={200} w={110} on>{words.outside}</Pill>
  </svg>
);

const Zoom = ({ words }: { words: Words }) => (
  <svg viewBox="0 0 520 250" aria-hidden="true">
    <Device x={60} y={24} w={400} h={196} r={24} edge={10}>
      <g className="zoomed"><svg x="80" y="24" width="240" height="147"><AppArt app="sheet" title={words.sheet} /></svg></g>
      <Finger className="pinch-a" />
      <Finger className="pinch-b" />
      <g transform="translate(336 62)">
        <rect width="48" height="74" rx="24" fill="#0b1220" stroke="#3a4f73" />
        <text x="24" y="30" textAnchor="middle" fontSize="19" fontWeight="700" fill="#6ccbff">±</text>
        <text x="24" y="58" textAnchor="middle" fontSize="16" fontWeight="700" fill="#f5f9ff">Aa</text>
      </g>
    </Device>
  </svg>
);

const PICTURES = [Together, Trackpad, Away, Zoom];

/** The features worth seeing, each with a small moving picture. */
export const Highlights = ({ words }: { words: Words }) => (
  <div className="highlights">
    {words.items.map(([name, detail], i) => {
      const Picture = PICTURES[i]!;
      return (
        <article key={name}>
          <Picture words={words} />
          <h3>{name}</h3>
          <p>{detail}</p>
        </article>
      );
    })}
  </div>
);
