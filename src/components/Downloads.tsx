import type { Content, Lang } from '../content.ts';
import { FILES, latestFile } from '../../site.config.ts';
import { usePlatform, type DeviceChoice } from '../lib/device.ts';
import { formatDate, formatMoment, formatSize } from '../lib/format.ts';
import type { ReleaseState } from '../lib/release.ts';

const base = import.meta.env.BASE_URL;

const ICONS: Record<DeviceChoice, string> = {
  windows: 'M3 4.5h18v11.5H3zM9 20h6M12 16v4',
  android: 'M7.5 2.5h9a1 1 0 0 1 1 1v17a1 1 0 0 1-1 1h-9a1 1 0 0 1-1-1v-17a1 1 0 0 1 1-1zM10.5 18.7h3',
  web: 'M12 2.5a9.5 9.5 0 1 0 0 19 9.5 9.5 0 0 0 0-19zM2.5 12h19M12 2.5c2.6 2.7 4 6 4 9.5s-1.4 6.8-4 9.5c-2.6-2.7-4-6-4-9.5s1.4-6.8 4-9.5z',
};

interface Props {
  text: Content;
  lang: Lang;
  release: ReleaseState;
}

/** Windows, Android, and Web (iPhone/iPad), with the one for the visitor's device standing out. */
export function DownloadButtons({ text, lang, release }: Props) {
  const mine = usePlatform();
  return (['windows', 'android', 'web'] as const).map((choice) => {
    const { label, needs } = text.download[choice];
    // The size of an older version may not be the size of the file behind the button.
    const size = choice !== 'web' && release.status === 'latest' ? release.release.sizes[choice] : null;
    const href = choice === 'web' ? `${base}app/` : latestFile(FILES[choice]);
    return (
      <a key={choice} className={`download${mine === choice ? ' is-mine' : ''}`} href={href}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d={ICONS[choice]} /></svg>
        <span className="download-label">{label}</span>
        <span className="download-needs">{needs}{size && <>, {formatSize(size, lang)}</>}</span>
        {mine === choice && <span className="download-mine">{text.download.yours}</span>}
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
