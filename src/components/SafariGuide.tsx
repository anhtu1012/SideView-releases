import { useState } from 'react';
import { SITE_URL } from '../../site.config.ts';
import type { Content } from '../content.ts';
import { Text } from './Text.tsx';

const base = import.meta.env.BASE_URL;
const webAddress = `${SITE_URL.replace(/^https:\/\//, '')}app/`;

const ShareIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M12 3v12M8 7l4-4 4 4M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7" />
  </svg>
);

const BookIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
  </svg>
);

const TabsIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <rect x="4" y="4" width="11" height="11" rx="2" />
    <path d="M9 19h9a2 2 0 0 0 2-2V9" />
  </svg>
);

/** Visual guide on the official download page showing how to open the Web app and install it from Safari. */
export function SafariGuide({ web }: { web: Content['install']['web'] }) {
  const [apple, setApple] = useState<'iphone' | 'ipad'>('iphone');

  return (
    <div id="web-app" className="install-part install-web">
      <div className="web-head">
        <div>
          <h3>{web.title}</h3>
          <p className="web-lead"><Text>{web.lead}</Text></p>
        </div>
        <div className="web-cta">
          <a className="web-open" href={`${base}app/`}>
            {web.openButton}
            <span aria-hidden="true">→</span>
          </a>
          <p className="web-addr">{web.addressLabel} <a href={`${base}app/`}>{webAddress}</a></p>
        </div>
      </div>

      <div className="web-grid">
        <div className="safari-card">
          <div className="safari-pills" role="group" aria-label={web.pickLabel}>
            <button type="button" aria-pressed={apple === 'iphone'} onClick={() => setApple('iphone')}>
              {web.iphoneTab}
            </button>
            <button type="button" aria-pressed={apple === 'ipad'} onClick={() => setApple('ipad')}>
              {web.ipadTab}
            </button>
          </div>

          {apple === 'iphone' ? (
            <div className="safari-mock">
              <div className="safari-cap">
                <span>{web.iphoneCaption}</span>
                <span>{web.iphoneWhere}</span>
              </div>
              <div className="safari-bar" aria-hidden="true">
                <span className="safari-ic">‹</span>
                <span className="safari-ic">›</span>
                <span className="safari-ic is-target"><ShareIcon /></span>
                <span className="safari-ic"><BookIcon /></span>
                <span className="safari-ic"><TabsIcon /></span>
              </div>
              <p className="safari-pointer">{web.iphonePointer}</p>
              <p className="safari-note"><Text>{web.iphoneCompactNote}</Text></p>
            </div>
          ) : (
            <div className="safari-mock">
              <div className="safari-cap">
                <span>{web.ipadCaption}</span>
                <span>{web.ipadWhere}</span>
              </div>
              <div className="safari-bar" aria-hidden="true">
                <span className="safari-ic">‹</span>
                <span className="safari-ic">›</span>
                <span className="safari-url">sideview / app</span>
                <span className="safari-ic is-target"><ShareIcon /></span>
                <span className="safari-ic">+</span>
                <span className="safari-ic"><TabsIcon /></span>
              </div>
              <p className="safari-pointer is-right">{web.ipadPointer}</p>
            </div>
          )}
        </div>

        <div>
          <ol className="steps">
            {web.steps.map((step) => (
              <li key={step}><Text>{step}</Text></li>
            ))}
          </ol>
          <p className="usb"><Text>{web.androidWeb}</Text></p>
        </div>
      </div>
    </div>
  );
}
