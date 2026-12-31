import type { Content, Lang } from '../content.ts';
import { FILES, latestFile, type Platform } from '../../site.config.ts';
import { usePlatform } from '../lib/device.ts';
import { formatDate, formatMoment, formatSize } from '../lib/format.ts';
import type { ReleaseState } from '../lib/release.ts';

const ICONS: Record<Platform, string> = {
  windows: 'M3 4.5h18v11.5H3zM9 20h6M12 16v4',
  android: 'M7.5 2.5h9a1 1 0 0 1 1 1v17a1 1 0 0 1-1 1h-9a1 1 0 0 1-1-1v-17a1 1 0 0 1 1-1zM10.5 18.7h3',
};

interface Props {
  text: Content;
  lang: Lang;
  release: ReleaseState;
}

/** Both downloads, with the one for the visitor's device standing out. */
export function DownloadButtons({ text, lang, release }: Props) {
  const mine = usePlatform();
  return (['windows', 'android'] as const).map((platform) => {
    const { label, needs } = text.download[platform];
    // The size of an older version may not be the size of the file behind the button.
    const size = release.status === 'latest' ? release.release.sizes[platform] : null;
    return (
      <a key={platform} className={`download${mine === platform ? ' is-mine' : ''}`} href={latestFile(FILES[platform])}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d={ICONS[platform]} /></svg>
        <span className="download-label">{label}</span>
        <span className="download-needs">{needs}{size && <>, {formatSize(size, lang)}</>}</span>
        {mine === platform && <span className="download-mine">{text.download.yours}</span>}
      </a>
    );
  });
}

export function Downloads(props: Props) {
  const { text, lang, release } = props;
  return (
    <div className="downloads" id="download">
      <DownloadButtons {...props} />
      <p className="version" role="status">
        {release.status === 'checking' && text.version.checking}
        {release.status === 'latest' && (
          <a href="#news">{text.version.latest(release.release.version, formatDate(release.release.publishedAt, lang))}</a>
        )}
        {release.status === 'saved' && text.version.saved(release.release.version, formatMoment(release.checkedAt, lang))}
      </p>
      <p className="both">{text.hero.both}</p>
    </div>
  );
}
