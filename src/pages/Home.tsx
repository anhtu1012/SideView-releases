import { latestFile, RELEASES_PAGE, SITE_URL } from '../../site.config.ts';
import { Demo } from '../components/Demo.tsx';
import { DownloadButtons, Downloads } from '../components/Downloads.tsx';
import { Highlights } from '../components/Highlights.tsx';
import { Notes } from '../components/Notes.tsx';
import { QrCode } from '../components/QrCode.tsx';
import { SafariGuide } from '../components/SafariGuide.tsx';
import { Text } from '../components/Text.tsx';
import { content, type Lang } from '../content.ts';
import { usePlatform } from '../lib/device.ts';
import { formatDate, formatMoment, formatSize } from '../lib/format.ts';
import { useLatestRelease } from '../lib/useLatestRelease.ts';

const base = import.meta.env.BASE_URL;
const address = SITE_URL.replace(/^https:\/\/|\/$/g, '');

const Steps = ({ items }: { items: string[] }) => (
  <ol className="steps">{items.map((item) => <li key={item}><Text>{item}</Text></li>)}</ol>
);

const Warning = ({ title, text }: { title: string; text: string }) => (
  <div className="warning">
    <h4>{title}</h4>
    <p><Text>{text}</Text></p>
  </div>
);

export function Home({ lang }: { lang: Lang }) {
  const text = content[lang];
  const { install, news } = text;
  const release = useLatestRelease();
  const onAndroid = usePlatform() === 'android';

  return (
    <>
      <header>
        <div className="top wrap">
          <a className="brand" href={lang === 'en' ? `${base}en/` : base}>
            <img src={`${base}logo-96.webp`} width="40" height="40" alt="" />
            SideView
          </a>
          <nav aria-label={text.nav.main}>
            <a href="#features">{text.nav.features}</a>
            <a href="#install">{text.nav.install}</a>
            <a href="#web-app">{text.nav.web}</a>
            <a href="#news">{text.nav.news}</a>
          </nav>
          <a className="language" href={lang === 'en' ? base : `${base}en/`} lang={lang === 'en' ? 'vi' : 'en'} title={text.otherLanguage.title}>
            {text.otherLanguage.label}
          </a>
          <a className="get" href="#download">{text.nav.download}</a>
        </div>
      </header>

      <main>
        <section className="hero">
          <div className="hero-text wrap">
            <div>
              <h1>{text.hero.title}</h1>
              <p className="lead"><Text>{text.hero.lead}</Text></p>
            </div>
            <Downloads text={text} lang={lang} release={release} />
          </div>
          <Demo text={text.demo} />
        </section>

        <section id="features" className="wrap">
          <h2>{text.highlights.title}</h2>
          <Highlights words={text.highlights} />
        </section>

        <section className="more wrap">
          <h2>{text.more.title}</h2>
          <dl className="features">
            {text.more.items.map(([name, detail]) => (
              <div key={name}>
                <dt>{name}</dt>
                <dd><Text>{detail}</Text></dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="try wrap">
          <div>
            <h2>{text.tryIt.title}</h2>
            <p>{text.tryIt.text}</p>
          </div>
          <div><DownloadButtons text={text} lang={lang} release={release} /></div>
        </section>

        <section id="install" className="wrap">
          <h2>{install.title}</h2>
          <div className="install">
            <div className="install-part">
              <h3>{install.windows.title}</h3>
              <Steps items={install.windows.steps} />
              <Warning {...install.windows.warning} />
            </div>
            <div className="install-part">
              <h3>{install.android.title}</h3>
              <Steps items={install.android.steps} />
              <Warning {...install.android.warning} />
              {onAndroid ? (
                <p className="handoff">{install.android.onPhone} <a href={SITE_URL}>{address}</a></p>
              ) : (
                <div className="handoff">
                  <QrCode label={install.android.qr} />
                  <p>{install.android.qr}</p>
                </div>
              )}
            </div>
            <SafariGuide web={install.web} />
            <div className="install-part install-connect">
              <h3>{install.connect.title}</h3>
              <Steps items={install.connect.steps} />
              <p className="usb"><Text>{install.connect.usb}</Text></p>
              <p className="usb"><Text>{install.connect.browser}</Text></p>
            </div>
          </div>
          <div className="old">
            <h3>{install.old.title}</h3>
            <p><Text>{install.old.text}</Text></p>
          </div>
        </section>

        <section id="news" className="wrap">
          {release.status === 'latest' || release.status === 'saved' ? (
            <>
              <h2>{(release.status === 'latest' ? news.titleFor : news.titleSaved)(release.release.version)}</h2>
              {release.status === 'saved' && <p className="stale">{news.saved(formatMoment(release.checkedAt, lang))}</p>}
              <div className="news">
                <dl className="facts">
                  <div>
                    <dt>{news.released}</dt>
                    <dd>{formatDate(release.release.publishedAt, lang)}</dd>
                  </div>
                  {(['windows', 'android'] as const).map((platform) => {
                    const size = release.release.sizes[platform];
                    return size && (
                      <div key={platform}>
                        <dt>{news.sizes[platform]}</dt>
                        <dd>{formatSize(size, lang)}</dd>
                      </div>
                    );
                  })}
                </dl>
                <div>
                  {news.language && <p className="notes-language">{news.language}</p>}
                  <Notes markdown={release.release.notes} />
                </div>
              </div>
            </>
          ) : (
            <>
              <h2>{news.title}</h2>
              <p>{release.status === 'checking' ? text.version.checking : news.missing}</p>
            </>
          )}
          <p className="all-releases"><a href={RELEASES_PAGE}>{news.all}</a></p>
        </section>
      </main>

      <footer className="wrap">
        <p>SideView. {text.footer.note}</p>
        <ul>
          <li><a href={`${base}app/`}>{text.footer.webApp}</a></li>
          <li><a href={RELEASES_PAGE}>{text.footer.releases}</a></li>
          <li><a href={latestFile('SHA256SUMS.txt')}>{text.footer.checksums}</a></li>
          <li><a href={`${base}font-licenses.txt`}>{text.footer.fonts}</a></li>
        </ul>
      </footer>
    </>
  );
}
