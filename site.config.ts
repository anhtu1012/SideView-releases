/**
 * The public address of the site, ending in "/". This is the only place that knows it: the base path,
 * the QR code, the language links and the preview image all follow. Change it to move the site to
 * another host or domain.
 */
export const SITE_URL = 'https://anhtu1012.github.io/SideView-releases/';

/** The public repository whose releases the site shows. */
export const REPO = 'anhtu1012/SideView-releases';

/** File names the release workflow publishes. The installed apps rely on them too. */
export const FILES = {
  windows: 'SideView-windows-x64-setup.exe',
  android: 'SideView.apk',
} as const;

export type Platform = keyof typeof FILES;

export const RELEASES_PAGE = `https://github.com/${REPO}/releases`;

/** GitHub always sends these to the newest release. */
export const latestFile = (name: string) => `${RELEASES_PAGE}/latest/download/${name}`;
