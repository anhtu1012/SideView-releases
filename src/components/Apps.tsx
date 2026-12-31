/** Small drawn programs for the illustrations. Ten drawing units are one unit of the desk. */
export type AppName = 'slides' | 'sheet' | 'chat';

export const APP_SIZE: Record<AppName, { w: number; h: number }> = {
  slides: { w: 38, h: 22 },
  sheet: { w: 36, h: 22 },
  chat: { w: 26, h: 20 },
};

const Slides = () => (
  <>
    <rect width="380" height="190" fill="#0b2f5e" />
    <path d="M0 150C70 120 110 178 190 128S320 70 380 40V190H0z" fill="#1657a8" />
    <rect x="26" y="24" width="150" height="15" rx="4" fill="#f5f9ff" />
    <rect x="26" y="50" width="96" height="9" rx="4" fill="#6ccbff" />
    {[46, 70, 60, 96, 118].map((h, i) => (
      <rect key={i} x={212 + i * 30} y={166 - h} width="19" height={h} rx="4" fill={i === 4 ? '#ffffff' : '#6ccbff'} />
    ))}
    <path d="M26 142l34-22 30 14 44-44 40 10" fill="none" stroke="#fff" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
  </>
);

const Sheet = () => (
  <>
    <rect width="360" height="190" fill="#fff" />
    <rect width="360" height="26" fill="#d8e6f7" />
    <rect width="38" height="190" fill="#eaf2fb" />
    <path d="M38 0V190M118 0V190M198 0V190M278 0V190M0 26H360M0 58H360M0 90H360M0 122H360M0 154H360" stroke="#c3d3e6" strokeWidth="2" />
    {[0, 1, 2, 3, 4].flatMap((r) =>
      [0, 1, 2, 3].map((c) => <rect key={`${r}${c}`} x={50 + c * 80} y={37 + r * 32} width={24 + ((r * 7 + c * 13) % 32)} height="10" rx="3" fill={c === 3 ? '#2f95ff' : '#8ba0bb'} />),
    )}
    <rect x="118" y="90" width="80" height="32" fill="none" stroke="#0b6fe0" strokeWidth="5" />
  </>
);

const Chat = () => (
  <>
    <rect width="260" height="170" fill="#f2f7fd" />
    <circle cx="26" cy="32" r="13" fill="#6ccbff" />
    <rect x="48" y="16" width="122" height="32" rx="14" fill="#d5e3f4" />
    <rect x="112" y="58" width="130" height="32" rx="14" fill="#2487ff" />
    <circle cx="26" cy="116" r="13" fill="#6ccbff" />
    <rect x="48" y="100" width="88" height="32" rx="14" fill="#d5e3f4" />
    <rect x="14" y="143" width="232" height="17" rx="8" fill="#fff" stroke="#c3d3e6" strokeWidth="2" />
  </>
);

const ART = { slides: Slides, sheet: Sheet, chat: Chat };

/** A program window: title bar and content, filling the box it is put in. */
export function AppArt({ app, title }: { app: AppName; title: string }) {
  const { w, h } = APP_SIZE[app];
  const Art = ART[app];
  return (
    <svg viewBox={`0 0 ${w * 10} ${h * 10}`} aria-hidden="true">
      <rect width={w * 10} height="31" fill="#e4eefa" />
      <text x="12" y="22" fontSize="18" fontWeight="650" fill="#07111f">{title}</text>
      <path d={`M${w * 10 - 62} 16h10M${w * 10 - 22} 11l10 10m0-10l-10 10`} stroke="#566a86" strokeWidth="2.5" strokeLinecap="round" />
      <g transform="translate(0 30)"><Art /></g>
    </svg>
  );
}
