import { useSyncExternalStore } from 'react';
import type { Platform } from '../../site.config.ts';

/** Which download fits the visitor's device, or null when neither does (or the page is not running yet). */
export function detectPlatform(userAgent: string, touchPoints: number): Platform | null {
  if (/android/i.test(userAgent)) return 'android';
  if (/windows nt/i.test(userAgent)) return 'windows';
  // Android tablets ask for desktop pages and then call themselves plain Linux.
  if (/linux/i.test(userAgent) && touchPoints > 1) return 'android';
  return null;
}

const never = () => () => {};

export const usePlatform = () =>
  useSyncExternalStore(never, () => detectPlatform(navigator.userAgent, navigator.maxTouchPoints), () => null);
