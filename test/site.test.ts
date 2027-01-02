import assert from 'node:assert/strict';
import { test } from 'node:test';
import { FILES, latestFile, SITE_URL } from '../site.config.ts';
import { content } from '../src/content.ts';
import { detectPlatform } from '../src/lib/device.ts';

test('the download links are the permanent ones', () => {
  const start = 'https://github.com/anhtu1012/SideView-releases/releases/latest/download/';
  assert.equal(latestFile(FILES.windows), `${start}SideView-windows-x64-setup.exe`);
  assert.equal(latestFile(FILES.android), `${start}SideView.apk`);
  assert.ok(SITE_URL.endsWith('/'));
});

test('no version is written by hand, apart from the one that changed the APK signature', () => {
  for (const [lang, text] of Object.entries(content)) {
    const found = JSON.stringify(text).match(/\d+\.\d+\.\d+/g) ?? [];
    assert.deepEqual([...new Set(found)], ['0.2.24'], lang);
  }
});

test('each device is offered its own download', () => {
  assert.equal(detectPlatform('Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/140', 0), 'windows');
  assert.equal(detectPlatform('Mozilla/5.0 (Linux; Android 10; K) Chrome/140 Mobile', 5), 'android');
  assert.equal(detectPlatform('Mozilla/5.0 (X11; Linux x86_64) Chrome/140', 5), 'android');
  assert.equal(detectPlatform('Mozilla/5.0 (X11; Linux x86_64) Chrome/140', 0), null);
  assert.equal(detectPlatform('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)', 5), 'web');
  assert.equal(detectPlatform('Mozilla/5.0 (iPad; CPU OS 18_0 like Mac OS X)', 5), 'web');
  assert.equal(detectPlatform('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', 5), 'web');
  assert.equal(detectPlatform('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', 0), null);
});
