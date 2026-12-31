import { FILES, REPO, type Platform } from '../../site.config.ts';

export const API_URL = `https://api.github.com/repos/${REPO}/releases/latest`;
export const STORAGE_KEY = 'sideview.latest-release';

export interface Release {
  version: string;
  publishedAt: string;
  /** Bytes, or null when the release does not list the file. */
  sizes: Record<Platform, number | null>;
  notes: string;
}

export type ReleaseState =
  | { status: 'checking' }
  /** GitHub has just said that this is the newest version. */
  | { status: 'latest'; release: Release }
  /** GitHub did not answer. This was the newest version at `checkedAt`; there may be a newer one now. */
  | { status: 'saved'; release: Release; checkedAt: string }
  | { status: 'unknown' };

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null;
const isDate = (v: unknown): v is string => typeof v === 'string' && !Number.isNaN(Date.parse(v));

/** Reads GitHub's answer. Null when it is not a release. */
export function parseRelease(json: unknown): Release | null {
  if (!isObject(json) || typeof json.tag_name !== 'string' || !json.tag_name || !isDate(json.published_at)) return null;
  const assets = Array.isArray(json.assets) ? json.assets.filter(isObject) : [];
  const size = (platform: Platform) => {
    const bytes = assets.find((a) => a.name === FILES[platform])?.size;
    return typeof bytes === 'number' && bytes > 0 ? bytes : null;
  };
  return {
    version: json.tag_name,
    publishedAt: json.published_at,
    sizes: { windows: size('windows'), android: size('android') },
    notes: typeof json.body === 'string' ? json.body : '',
  };
}

function readSaved(storage: Storage): ReleaseState {
  try {
    const saved: unknown = JSON.parse(storage.getItem(STORAGE_KEY) ?? 'null');
    if (isObject(saved) && isDate(saved.checkedAt)) {
      const release = parseRelease(saved.answer);
      if (release) return { status: 'saved', release, checkedAt: saved.checkedAt };
    }
  } catch {
    // Storage is blocked or holds something else.
  }
  return { status: 'unknown' };
}

/** Asks GitHub for the newest release, and falls back to the last answer it gave to this browser. */
export async function findLatest(): Promise<ReleaseState> {
  let answer: unknown;
  try {
    const response = await fetch(API_URL, {
      headers: { Accept: 'application/vnd.github+json' },
      signal: AbortSignal.timeout(8000),
    });
    if (response.ok) answer = await response.json();
  } catch {
    // Offline, blocked or too slow.
  }
  const release = parseRelease(answer);
  if (!release) return typeof localStorage === 'undefined' ? { status: 'unknown' } : readSaved(localStorage);
  try {
    // The same shape as GitHub's answer, without the parts the page does not use.
    const { version, publishedAt, sizes, notes } = release;
    const assets = Object.entries(sizes).map(([platform, size]) => ({ name: FILES[platform as Platform], size }));
    const kept = { tag_name: version, published_at: publishedAt, assets, body: notes };
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ checkedAt: new Date().toISOString(), answer: kept }));
  } catch {
    // Private browsing or full storage: the page still works, only without the fallback.
  }
  return { status: 'latest', release };
}
