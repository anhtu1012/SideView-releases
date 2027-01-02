import { useSyncExternalStore } from 'react';
import type { Platform } from '../../site.config.ts';

export type DeviceChoice = Platform | 'web';

/** Which option fits the visitor's device, or null when none does (or the page is not running yet). */
export function detectPlatform(userAgent: string, touchPoints: number): DeviceChoice | null {
  if (/android/i.test(userAgent)) return 'android';
  if (/iphone|ipod|ipad/i.test(userAgent)) return 'web';
  // Modern iPads report a desktop Mac user agent with multi-touch.
  if (/macintosh/i.test(userAgent) && touchPoints > 1) return 'web';
  if (/windows nt/i.test(userAgent)) return 'windows';
  // Android tablets ask for desktop pages and then call themselves plain Linux.
  if (/linux/i.test(userAgent) && touchPoints > 1) return 'android';
  return null;
}

const never = () => () => {};

export const usePlatform = () =>
  useSyncExternalStore(never, () => detectPlatform(navigator.userAgent, navigator.maxTouchPoints), () => null);
