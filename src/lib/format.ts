import type { Lang } from '../content.ts';

const LOCALE: Record<Lang, string> = { vi: 'vi-VN', en: 'en-GB' };

export const formatDate = (iso: string, lang: Lang) =>
  new Date(iso).toLocaleDateString(LOCALE[lang], { day: 'numeric', month: lang === 'en' ? 'long' : 'numeric', year: 'numeric' });

/** Date and time, for "last checked at". */
export const formatMoment = (iso: string, lang: Lang) =>
  `${new Date(iso).toLocaleTimeString(LOCALE[lang], { hour: '2-digit', minute: '2-digit' })}, ${formatDate(iso, lang)}`;

/** Megabytes of 1024 × 1024 bytes, as Windows and GitHub count them. */
export const formatSize = (bytes: number, lang: Lang) =>
  `${(bytes / 1024 / 1024).toLocaleString(LOCALE[lang], { minimumFractionDigits: 1, maximumFractionDigits: 1 })} MB`;
