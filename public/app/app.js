'use strict';
// SideView client for a browser: PROTOCOL.md over a WebRTC data channel, video over RTP.

const $ = id => document.getElementById(id);
const CONTROL = 0, AUDIO = 2, CURSOR = 3, INPUT = 4, PRIVATE = 0xff;
const M = {
  DEVICE_INFO: 0x10, CONFIG_REQ: 0x11, CONFIG: 0x12, PING: 0x13, PONG: 0x14, STATS: 0x15, NOTICE: 0x17,
  CLIPBOARD: 0x18, BYE: 0x19, DISPLAY_SCALE: 0x1a, DISPLAYS: 0x1b, SCREEN_REQ: 0x1c, SCREEN_CONFIG: 0x1d, SCREEN_RATE: 0x1e,
  CURSOR_POS: 0x30, CURSOR_SHAPE: 0x31, AUDIO_CONFIG: 0x40, AUDIO_DATA: 0x41,
  TOUCH: 0x50, PEN: 0x51, KEY: 0x52, TEXT: 0x53, SCROLL: 0x54, MOUSE: 0x55,
};
const FLAGS = { AUDIO: 1 << 1, CURSOR: 1 << 2, MIRROR: 1 << 3 };
const utf8 = new TextEncoder(), fromUtf8 = new TextDecoder();
const ua = navigator.userAgent;
const android = /Android/i.test(ua), iphone = /iPhone|iPod/i.test(ua);
const ipad = !iphone && (/iPad/i.test(ua) || (navigator.maxTouchPoints > 1 && /Mac/.test(ua)));
const ios = iphone || ipad;
const desktop = !android && !ios;
const iosChrome = ios && /CriOS/i.test(ua);
const iosSafari = ios && /Safari/i.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS|GSA|FBAN|FBAV|Instagram|Zalo|Line|TikTok|Messenger|MicroMessenger/i.test(ua);
const isTablet = () => Math.min(screen.width, screen.height) >= 600;
const device = () => {
  if (android) return isTablet() ? 'Máy tính bảng Android' : 'Điện thoại Android';
  if (iphone) return 'iPhone';
  if (ipad) return 'iPad';
  if (/Windows/i.test(ua)) return 'Laptop Windows';
  if (/Mac/i.test(ua)) return 'Mac';
  if (/CrOS/i.test(ua)) return 'Chromebook';
  if (/Linux/i.test(ua)) return 'Laptop Linux';
  return 'Trình duyệt';
};
const asApp = () => !!navigator.standalone || matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches;

// ---- messages

/** Little-endian fields: u8(1).u16(2).str('x') */
class Body {
  bytes = [];
  put(n, set, v) { const b = new ArrayBuffer(n); new DataView(b)[set](0, v, true); this.bytes.push(...new Uint8Array(b)); return this; }
  u8(v) { return this.put(1, 'setUint8', v); }
  u16(v) { return this.put(2, 'setUint16', v); }
  i16(v) { return this.put(2, 'setInt16', v); }
  u32(v) { return this.put(4, 'setUint32', v); }
  u64(v) { return this.put(8, 'setBigUint64', BigInt(Math.round(v))); }
  f32(v) { return this.put(4, 'setFloat32', v); }
  raw(b) { for (const v of b) this.bytes.push(v); return this; }
  str(s) { const b = utf8.encode(s); return this.u16(b.length).raw(b); }
}
class Fields {
  at = 0;
  constructor(view) { this.v = view; }
  get(n, name) { const v = this.v[name](this.at, true); this.at += n; return v; }
  u8() { return this.get(1, 'getUint8'); } u16() { return this.get(2, 'getUint16'); }
  i16() { return this.get(2, 'getInt16'); } u32() { return this.get(4, 'getUint32'); }
  u64() { return this.get(8, 'getBigUint64'); }
  bytes(n) { const b = new Uint8Array(this.v.buffer, this.v.byteOffset + this.at, n); this.at += n; return b; }
  str() { return fromUtf8.decode(this.bytes(this.u16())); }
  rest() { return this.bytes(this.v.byteLength - this.at); }
}
const body = () => new Body();

// ---- connection

let pc, messages, link, ended = true, connected = false, config = null, retry = 0;
let wanted = { chosen: 0, display: '' }, report = {};

function send(channel, type, b = body()) {
  if (messages?.readyState === 'open') messages.send(new Uint8Array([channel, type, ...b.bytes]));
}
const say = o => messages?.readyState === 'open' && messages.send(JSON.stringify(o));

function readLink() {
  // addresses~port~user~password~fingerprint~key, kept so that the icon on the Home Screen works too.
  const own = location.hash.slice(1), kept = localStorage.getItem('link') || '';
  const [hosts, port, ufrag, pwd, fingerprint, token] = (own || kept).split('~');
  if (!token) return null;
  // An icon keeps the addresses of its first day; the same computer may have told newer ones since.
  const newer = kept.endsWith('~' + token) ? kept.split('~')[0].split(',') : [];
  const all = [...new Set([...newer, ...hosts.split(',')])].slice(0, 10);
  localStorage.setItem('link', [all, port, ufrag, pwd, fingerprint, token].join('~'));
  return { hosts: all, port, ufrag, pwd, fingerprint: fingerprint.match(/../g).join(':').toUpperCase(), token };
}

/** Tells this browser from others, so that the computer can give it its session back. */
function browserId() {
  let id = localStorage.getItem('id');
  if (!id) localStorage.setItem('id', id = Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16)).join(''));
  return id;
}

/** What the computer would answer. Everything in it is known from the link, so nobody is asked. */
const answerOf = l => ['v=0', 'o=- 1 1 IN IP4 0.0.0.0', 's=-', 't=0 0', 'a=ice-lite', 'a=group:BUNDLE 0',
  'm=application 9 UDP/DTLS/SCTP webrtc-datachannel', 'c=IN IP4 0.0.0.0', 'a=mid:0', `a=ice-ufrag:${l.ufrag}`,
  `a=ice-pwd:${l.pwd}`, `a=fingerprint:sha-256 ${l.fingerprint}`, 'a=setup:passive', 'a=sctp-port:5000',
  'a=max-message-size:262144',
  ...l.hosts.map((h, i) => `a=candidate:${i + 1} 1 udp ${2130706431 - i * 256} ${h} ${l.port} typ host`),
  'a=end-of-candidates', ''].join('\r\n');

async function connect() {
  ended = false;
  status('Đang kết nối…');
  pc?.close();
  const own = pc = new RTCPeerConnection();
  answered = Promise.resolve();
  messages = pc.createDataChannel('messages');
  const sound = pc.createDataChannel('sound', { ordered: false, maxRetransmits: 0 });
  messages.binaryType = sound.binaryType = 'arraybuffer';
  messages.onmessage = sound.onmessage = e => received(e.data);
  messages.onopen = () => {
    opened = true;
    say({ token: link.token, id: browserId(), name: device() });
    pc.addTransceiver('video', { direction: 'recvonly' });
    negotiate(true);
  };
  let opened = false;
  const lost = () => { if (own === pc && !ended) again(); };
  messages.onclose = lost;
  pc.onconnectionstatechange = () => own.connectionState === 'failed' && lost();
  pc.ontrack = e => {
    // As little delay as the browser can do; it grows by itself on a bad network.
    if ('jitterBufferTarget' in e.receiver) e.receiver.jitterBufferTarget = 0;
    if ('playoutDelayHint' in e.receiver) e.receiver.playoutDelayHint = 0;
    $('picture').srcObject = new MediaStream([e.track]);
    $('picture').play().catch(() => {});
  };
  await pc.setLocalDescription();
  await pc.setRemoteDescription({ type: 'answer', sdp: answerOf(link) });
  setTimeout(() => opened || lost(), 8000);
}

function again() {
  connected = false; config = null;
  const old = pc; pc = null; old?.close(); forgetSharing();
  status(retry < 2 ? 'Mất kết nối, đang thử lại…' : 'Chưa thấy máy tính. Hãy kiểm tra SideView đang mở trên máy tính và '
    + 'hai máy dùng cùng mạng Wi-Fi. Nếu vẫn không được, hãy quét lại mã QR.');
  setTimeout(() => !ended && connect().catch(fail), Math.min(4000, 500 * 2 ** retry++));
}

let answered, onAnswer;
/** Tells the computer about added or removed video, one change at a time. */
function negotiate(first) {
  const own = pc;
  return answered = answered.then(async () => {
    if (own !== pc) return;
    await own.setLocalDescription(await own.createOffer());
    const answer = new Promise(done => onAnswer = done);
    say({ offer: own.localDescription.sdp, first });
    await own.setRemoteDescription({ type: 'answer', sdp: await answer });
  }).catch(e => own === pc && fail(e));
}

function fail(e) { report.error = String(e); say({ report }); status('Lỗi: ' + e.message); }

function leave() {
  send(CONTROL, M.BYE, body().u8(0));
  stop('Đã ngắt kết nối.');
}
function stop(why) {
  ended = true; connected = false; config = null; retry = 0;
  const old = pc; pc = null; forgetSharing(); closeSpeaker();
  setTimeout(() => old?.close(), 200);
  status(why);
}

function status(text) {
  $('state').textContent = text;
  $('start').hidden = connected; $('open').hidden = !connected;
  $('connect').hidden = !ended || !link;
  $('scan').hidden = connected;
  $('manualBtn').hidden = connected;
  $('scanLabel').textContent = link ? 'Quét mã QR mới' : 'Quét mã QR';
  if (connected) { closeScanner(); setManualOpen(false); }
  if (!connected) $('menu').hidden = true;
  updateInstallUi();
}
let noteTimer;
function note(text) {
  $('note').textContent = text; $('note').hidden = false;
  clearTimeout(noteTimer); noteTimer = setTimeout(() => $('note').hidden = true, 4000);
}

// ---- what the computer says

let heardAt = 0, hostName = '';
function received(data) {
  heardAt = performance.now();
  if (typeof data === 'string') {
    const m = JSON.parse(data);
    if (m.answer) onAnswer(m.answer);
    if (m.host) { hostName = m.host; updateMediaSession(); introduce(); }
    if (m.hosts) {
      const [, , ...rest] = localStorage.getItem('link').split('~');
      localStorage.setItem('link', [m.hosts, m.port, ...rest].join('~')); link = readLink();
    }
    if (m.wrong) stop('Mã này không còn dùng được. Hãy quét lại mã QR trên máy tính.');
    if (m.replaced) stop('SideView đang mở ở một thẻ khác.');
    if (m.closed && !ended) again();
    return;
  }
  const v = new DataView(data), type = v.getUint8(1), f = new Fields(new DataView(data, 2));
  (handlers[type] || (() => {}))(f);
}

/** Physical screen size on a laptop/desktop, capped to 2560x1600 with even edges. */
function desktopAutoSize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  let w = Math.round(screen.width * dpr), h = Math.round(screen.height * dpr);
  if (!w || !h) return [1920, 1080];
  const scale = Math.min(1, 2560 / w, 1600 / h);
  w = Math.max(640, Math.round(w * scale / 2) * 2);
  h = Math.max(360, Math.round(h * scale / 2) * 2);
  return [w, h];
}

const DESKTOP_RESOLUTIONS = [
  ['1920x1080', '1920×1080 (Full HD)'],
  ['1920x1200', '1920×1200 (16:10)'],
  ['2560x1440', '2560×1440 (2K)'],
  ['2560x1600', '2560×1600 (2K 16:10)'],
  ['1600x900', '1600×900'],
  ['1366x768', '1366×768 (HD)'],
  ['1280x720', '1280×720 (Nhẹ mạng)'],
];
let chosenResolution = localStorage.getItem('resolution') || 'auto';

function initDesktopMenu() {
  if (desktop && !(navigator.maxTouchPoints > 0)) $('touchMode').hidden = true;
  updateFullscreenUi();
  if (!desktop) return;
  const list = $('resolution');
  const [aw, ah] = desktopAutoSize();
  list.replaceChildren(new Option(`Tự động (${aw}×${ah})`, 'auto', false, chosenResolution === 'auto'));
  for (const [val, label] of DESKTOP_RESOLUTIONS) {
    list.add(new Option(label, val, false, chosenResolution === val));
  }
  if (list.selectedIndex < 0) { chosenResolution = 'auto'; list.value = 'auto'; }
  $('resLabel').hidden = false;
}

/** Phones stay in 16:9 / 21:9 landscape; laptops/desktops match their own screen or selected preset. */
function streamSize() {
  if (desktop) {
    const m = /^(\d+)x(\d+)$/.exec(chosenResolution);
    if (m) return [+m[1], +m[2]];
    return desktopAutoSize();
  }
  const long = Math.max(screen.width, screen.height), short = Math.min(screen.width, screen.height);
  return long > 2 * short ? [2340, 1080] : [1920, 1080];
}
const canShare = () => !!navigator.mediaDevices?.getDisplayMedia;

function introduce() {
  const [w, h] = streamSize(), dpi = 160 * devicePixelRatio;
  const os = navigator.userAgent.match(/(?:iPhone OS|CPU OS|Android|Version)[ /]([\d_.]+)/);
  send(CONTROL, M.DEVICE_INFO, body().u16(w).u16(h).f32(dpi).f32(dpi).f32(60).u32(1).u16(4096).u16(4096)
    .u8(navigator.maxTouchPoints || 1).u32(isTablet() && !iphone ? 3 : 0).u8(1)
    .str(device())
    .str(os ? os[1].replaceAll('_', '.') : '').u8(canShare() ? 1 : 0));
  askForStream();
}

function askForStream() {
  const [w, h] = streamSize();
  const flags = FLAGS.AUDIO | FLAGS.CURSOR | (wanted.display ? FLAGS.MIRROR : 0);
  send(CONTROL, M.CONFIG_REQ, body().u16(w).u16(h).u16(60).u8(1).u32(0).u8(65).u8(flags)
    .u8(wanted.chosen).str(wanted.display));
}

let pointerPos = { x: 0, y: 0, visible: 0 }, hot = { x: 0, y: 0 };
const handlers = {
  [M.CONFIG](f) {
    config = { stream: f.u32(), w: f.u16(), h: f.u16(), hz: f.u16(), codec: f.u8(), kbps: f.u32(), flags: f.u8() };
    connected = true; retry = 0;
    status('Đã kết nối'); stayAwake(); updateMediaSession(); pointerPos.visible = 0; movePointer();
  },
  [M.PING](f) { const seq = f.u32(); send(CONTROL, M.PONG, body().u32(seq).raw(f.bytes(8))); },
  [M.PONG](f) { f.u32(); rtt = performance.now() - Number(f.u64()) / 1000; },
  [M.NOTICE](f) { f.u16(); note(f.str()); },
  [M.BYE]() { stop('Máy tính đã ngắt kết nối.'); },
  [M.CLIPBOARD](f) {
    if (f.str() !== 'text/plain') return;
    fromComputer = fromUtf8.decode(f.bytes(f.u32()));
    report.clipboardFromHost = fromComputer.length;
    $('copy').hidden = false; note('Máy tính vừa sao chép. Mở menu để chép về điện thoại.');
  },
  [M.DISPLAY_SCALE](f) {
    const percent = f.u16(), max = f.u16(), list = $('scale');
    list.replaceChildren();
    for (let p = 100; p <= max; p += 25) list.add(new Option(p + '%', p, false, p === percent));
    $('scaleLabel').hidden = false; report.scale = percent;
  },
  [M.DISPLAYS](f) {
    const list = $('displays'), n = f.u8();
    list.replaceChildren(new Option('Màn hình phụ', ''));
    for (let i = 0; i < n; i++) {
      const id = f.str(), name = f.str(), w = f.u16(), h = f.u16(), flags = f.u8();
      list.add(new Option(`${name || 'Màn hình ' + (i + 1)} (${w}×${h})`, id, false, !!(flags & 2) || id === wanted.display));
    }
    $('displaysLabel').hidden = n === 0; report.displays = n;
  },
  [M.CURSOR_SHAPE](f) {
    const w = f.u16(), h = f.u16(); hot = { x: f.u16(), y: f.u16() };
    const c = $('pointer'); c.width = w; c.height = h;
    c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(f.rest()), w, h), 0, 0);
  },
  [M.CURSOR_POS](f) {
    pointerPos = { x: f.i16(), y: f.i16(), visible: f.u8() };
    if (config?.w && config?.h) trackpad.setCursor(pointerPos.x / config.w, pointerPos.y / config.h);
    movePointer();
  },
  [M.AUDIO_CONFIG](f) { audioFormat = { rate: f.u32(), channels: f.u8() }; },
  [M.AUDIO_DATA](f) { f.u64(); play(f.rest()); },
  [M.SCREEN_REQ](f) {
    if (!f.u8()) return stopSharing(true);
    // A browser shares only after a tap.
    note('Máy tính muốn xem màn hình này. Hãy bấm Chia sẻ màn hình.'); $('menu').hidden = false;
  },
  [M.SCREEN_RATE](f) { if (sharing) setSender(sharing.transceiver.sender, f.u32() * 1000); },
};

/** Where the picture is inside the element: the rest of the screen is black. */
function pictureBox() {
  const e = $('stage').getBoundingClientRect(), w = config?.w || 16, h = config?.h || 9;
  const k = Math.min(e.width / w, e.height / h);
  return { x: e.x + (e.width - w * k) / 2, y: e.y + (e.height - h * k) / 2, w: w * k, h: h * k, k };
}
function movePointer() {
  const b = pictureBox(), c = $('pointer');
  c.hidden = !pointerPos.visible;
  c.style.transform = `translate(${b.x + (pointerPos.x - hot.x) * b.k}px, ${b.y + (pointerPos.y - hot.y) * b.k}px) scale(${b.k})`;
}
addEventListener('resize', movePointer);

// ---- picture

let shown = 0, rtt = 0;
function frameShown(_, frame) {
  shown++;
  if (frame.rtpTimestamp !== undefined) send(PRIVATE, 1, body().u32(frame.rtpTimestamp));
  report.rtpTimestamp = frame.rtpTimestamp !== undefined;
  $('picture').requestVideoFrameCallback(frameShown);
}
if ($('picture').requestVideoFrameCallback) $('picture').requestVideoFrameCallback(frameShown);

let last = {};
setInterval(async () => {
  if (!connected) return;
  // The computer says something every second.
  if (performance.now() - heardAt > 5000 && document.visibilityState === 'visible') return again();
  send(CONTROL, M.PING, body().u32(0).u64(performance.now() * 1000));
  for (const s of (await pc?.getStats() ?? new Map()).values()) {
    if (s.type !== 'inbound-rtp' || s.kind !== 'video') continue;
    const d = k => Math.max(0, (s[k] || 0) - (last[k] || 0)), frames = d('framesDecoded') || 1;
    const decode = d('totalDecodeTime') / frames, buffer = d('jitterBufferDelay') / (d('jitterBufferEmittedCount') || 1);
    Object.assign(report, { fps: d('framesDecoded'), dropped: d('framesDropped'), lost: s.packetsLost, decodeMs: +(decode * 1000).toFixed(1),
      bufferMs: +(buffer * 1000).toFixed(1), rttMs: +rtt.toFixed(1), kbps: Math.round(d('bytesReceived') / 125),
      size: `${s.frameWidth}x${s.frameHeight}`, freezes: s.freezeCount, decoder: s.decoderImplementation });
    send(CONTROL, M.STATS, body().u32(d('framesDecoded')).u32(d('framesDropped')).u32(decode * 1e6).u32(rtt * 1000).u32(d('bytesReceived')));
    last = s;
  }
  say({ report: { ...report, shown, view: `${innerWidth}x${innerHeight}`, screen: `${screen.width}x${screen.height}`, standalone: asApp(), canShare: canShare(), sound: speaker?.state, awake: !!awake && !awake.released } });
  shown = 0;
  if (sharing && shareSize() !== sharing.size) announceSharing();
}, 1000);

let awake;
async function stayAwake() {
  try { awake = await navigator.wakeLock?.request('screen'); } catch (e) { report.wakeError = e.name; }
}
document.addEventListener('visibilitychange', () => {
  const hidden = document.visibilityState !== 'visible';
  if (hidden) closeScanner();
  heardAt = performance.now();
  if (!connected) return;
  say({ hidden });
  if (hidden) return;
  if (!sharing) askForStream();
  stayAwake(); speaker?.resume(); $('audio')?.play().catch(() => {}); $('picture').play().catch(() => {});
  // Android leaves full screen with the page, and only a touch may bring it back.
  addEventListener('pointerup', fillScreen, { once: true });
});

// ---- sound

let speaker, volume, audioDest, audioKeep, audioFormat = { rate: 48000, channels: 2 }, playAt = 0, muted = false;
function openSpeaker() {
  // iOS lets a page make sound only once the user has tapped it.
  speaker ||= new AudioContext({ latencyHint: 'interactive', sampleRate: 48000 });
  if (!volume) {
    volume = speaker.createGain();
    volume.gain.value = muted ? 0 : 1;
    if (speaker.createMediaStreamDestination && $('audio')) {
      // Routing through <audio> registers a media session so mobile browsers show a Now Playing
      // notification and keep audio + WebRTC alive when leaving the browser.
      audioDest = speaker.createMediaStreamDestination();
      volume.connect(audioDest);
      audioKeep = speaker.createConstantSource();
      audioKeep.offset.value = 0;
      audioKeep.connect(audioDest);
      audioKeep.start();
      $('audio').srcObject = audioDest.stream;
    } else {
      volume.connect(speaker.destination);
    }
  }
  speaker.resume();
  if (audioDest && $('audio')) {
    $('audio').play().catch(() => {
      if (audioDest) { volume.disconnect(audioDest); audioDest = null; volume.connect(speaker.destination); }
    });
  }
  updateMediaSession();
}
function closeSpeaker() {
  $('audio')?.pause();
  if ('mediaSession' in navigator) {
    navigator.mediaSession.playbackState = 'none';
    navigator.mediaSession.metadata = null;
  }
}
function setMuted(off) {
  muted = off;
  $('mute').setAttribute('aria-pressed', off);
  if (volume) volume.gain.value = off ? 0 : 1;
  if ('mediaSession' in navigator && connected) {
    navigator.mediaSession.playbackState = off ? 'paused' : 'playing';
  }
}
function updateMediaSession() {
  if (!('mediaSession' in navigator)) return;
  if (typeof MediaMetadata === 'function') {
    navigator.mediaSession.metadata = new MediaMetadata({
      title: 'SideView',
      artist: hostName || 'Đang kết nối với máy tính',
      artwork: [{ src: new URL('icon.png', location.href).href, type: 'image/png' }],
    });
  }
  navigator.mediaSession.playbackState = muted ? 'paused' : 'playing';
  for (const [action, fn] of [
    ['play', () => { setMuted(false); openSpeaker(); }],
    ['pause', () => setMuted(true)],
    ['stop', () => leave()],
  ]) {
    try { navigator.mediaSession.setActionHandler(action, fn); } catch {}
  }
}
function play(bytes) {
  if (speaker?.state !== 'running') return;
  const { rate, channels } = audioFormat, pcm = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const n = Math.floor(bytes.byteLength / 2 / channels);
  if (!n) return;
  const buffer = speaker.createBuffer(channels, n, rate);
  for (let c = 0; c < channels; c++) {
    const out = buffer.getChannelData(c);
    for (let i = 0; i < n; i++) out[i] = pcm.getInt16((i * channels + c) * 2, true) / 32768;
  }
  const now = speaker.currentTime;
  if (playAt < now || playAt > now + 0.25) { playAt = now + 0.04; report.soundGaps = (report.soundGaps || 0) + 1; }
  const node = speaker.createBufferSource();
  node.buffer = buffer; node.connect(volume); node.start(playAt);
  playAt += buffer.duration; report.soundBlocks = (report.soundBlocks || 0) + 1;
}

// ---- touch, Apple Pencil, mouse

const fingers = new Map(), stage = $('stage');
const unit = v => Math.round(Math.min(1, Math.max(0, v)) * 65535);
function place(e) { const b = pictureBox(); return [unit((e.clientX - b.x) / b.w), unit((e.clientY - b.y) / b.h)]; }

function touch(e, action) {
  let id = fingers.get(e.pointerId)?.id;
  if (action === 0) { for (id = 0; [...fingers.values()].some(f => f.id === id);) id++; }
  if (id === undefined) return;
  const [x, y] = place(e);
  fingers.set(e.pointerId, { id, x, y });
  const b = body().u8(fingers.size);
  for (const [key, f] of fingers) b.u8(f.id).u8(key === e.pointerId ? action : 1).u16(f.x).u16(f.y).u16(action > 1 && key === e.pointerId ? 0 : 32768).u16(0);
  send(INPUT, M.TOUCH, b);
  if (action > 1) fingers.delete(e.pointerId);
}
function pen(e, action) {
  const all = action === 1 && e.getCoalescedEvents?.() || [], points = (all.length ? all : [e]).slice(-32);
  const b = body().u8(points.length);
  for (const p of points) {
    const [x, y] = place(p);
    b.u8(action).u8(0).u8(0).u16(x).u16(y).u16(unit(p.pressure)).i16((p.tiltX || 0) * 100).i16((p.tiltY || 0) * 100)
      .u16(0).u32(performance.timeOrigin + p.timeStamp >>> 0);
  }
  send(INPUT, M.PEN, b);
}
const buttons = [0, 2, 1, 3, 4];
function mouse(e, action) { const [x, y] = place(e); send(INPUT, M.MOUSE, body().u8(action).u8(buttons[Math.max(0, e.button)] ?? 0).u16(x).u16(y)); }
function sendMouse(action, button, nx, ny) { send(INPUT, M.MOUSE, body().u8(action).u8(button).u16(unit(nx)).u16(unit(ny))); }
function sendScroll(nx, ny, dx, dy, phase) { send(INPUT, M.SCROLL, body().u16(unit(nx)).u16(unit(ny)).i16(dx).i16(dy).u8(phase)); }

// Trackpad mode (mirrors Android TrackpadEngine.kt): relative cursor move, tap = left click,
// two-finger tap or press-and-hold = right click, tap-drag / hold-drag = left drag, two-finger drag = scroll.
const trackpad = (() => {
  const tf = new Map();
  let cx = 0.5, cy = 0.5, maxF = 0, moved = false, scrolling = false, dragging = false, pendingDrag = false, held = false, frozen = false;
  let lastDown = 0, lastTapUp = -1e4, lastMove = 0, holdTimer = null, fracX = 0, fracY = 0;
  const SLOP = 8, TWO_SLOP = 12, HOLD_MS = 400, TAP_MS = 450, DOUBLE_TAP_MS = 300;
  const clamp = v => Math.min(1, Math.max(0, v));
  const click = btn => { sendMouse(1, btn, cx, cy); sendMouse(2, btn, cx, cy); };
  const clearHold = () => { clearTimeout(holdTimer); holdTimer = null; };
  function down(e) {
    const now = performance.now();
    if (!tf.size) {
      maxF = 0; moved = scrolling = dragging = held = frozen = false;
      pendingDrag = now - lastTapUp < DOUBLE_TAP_MS;
    }
    tf.set(e.pointerId, { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY });
    maxF = Math.max(maxF, tf.size);
    if (tf.size > 1) { pendingDrag = false; clearHold(); }
    else {
      clearHold();
      holdTimer = setTimeout(() => { if (tf.size === 1 && maxF === 1 && !moved && !pendingDrag) held = true; }, HOLD_MS);
    }
    lastMove = lastDown = now;
  }
  function move(e) {
    const cur = tf.get(e.pointerId);
    if (!cur) return;
    const now = performance.now(), dt = Math.max(1, now - lastMove) / 1000;
    lastMove = now;
    const dx = e.clientX - cur.x, dy = e.clientY - cur.y;
    cur.x = e.clientX; cur.y = e.clientY;
    const b = pictureBox();
    if (tf.size === 1 && maxF === 1 && !frozen) {
      if (!moved && Math.hypot(cur.x - cur.sx, cur.y - cur.sy) > SLOP) {
        moved = true; clearHold();
        if (pendingDrag || held) { dragging = true; sendMouse(1, 0, cx, cy); }
      }
      if (!moved) return;
      const speed = Math.hypot(dx, dy) / (dt * 1000);
      const precision = Math.min(1, 0.35 + 0.65 * speed / 0.25);
      const gain = 1.25 * precision * (1 + Math.min(4, speed) * 0.35);
      cx = clamp(cx + dx / Math.max(1, b.w) * gain);
      cy = clamp(cy + dy / Math.max(1, b.h) * gain);
      sendMouse(0, 0, cx, cy);
    } else if (tf.size === 2) {
      let sx = 0, sy = 0;
      for (const f of tf.values()) { sx += (f.x - f.sx) / 2; sy += (f.y - f.sy) / 2; }
      if (!moved && Math.hypot(sx, sy) > TWO_SLOP) {
        moved = scrolling = true; fracX = fracY = 0;
        sendScroll(cx, cy, 0, 0, 0);
      }
      if (!scrolling) return;
      const sw = config?.w || b.w, sh = config?.h || b.h;
      fracX += (dx / 2) * sw / Math.max(1, b.w);
      fracY += (dy / 2) * sh / Math.max(1, b.h);
      const ix = Math.round(fracX), iy = Math.round(fracY);
      fracX -= ix; fracY -= iy;
      if (ix || iy) sendScroll(cx, cy, ix, iy, 1);
    }
  }
  function up(e) {
    clearHold();
    if (!tf.delete(e.pointerId)) return;
    if (scrolling && tf.size < 2) { scrolling = false; frozen = true; sendScroll(cx, cy, 0, 0, 2); }
    if (tf.size) return;
    const dur = performance.now() - lastDown;
    if (dragging) sendMouse(2, 0, cx, cy);
    else if (held && !moved && maxF === 1) click(1);
    else if (!moved && dur < TAP_MS && maxF === 1) { click(0); lastTapUp = performance.now(); return; }
    else if (!moved && dur < TAP_MS && maxF === 2) click(1);
    lastTapUp = -1e4;
  }
  function cancel() {
    clearHold();
    if (dragging) sendMouse(2, 0, cx, cy);
    if (scrolling) sendScroll(cx, cy, 0, 0, 2);
    tf.clear(); scrolling = dragging = false;
  }
  return {
    handle(e, action) { if (action === 0) down(e); else if (action === 1) move(e); else if (action === 2) up(e); else cancel(); },
    cancel,
    setCursor(nx, ny) { if (!tf.size) { cx = clamp(nx); cy = clamp(ny); } },
  };
})();

let mouseMode = localStorage.getItem('touchMode') === 'mouse';
function setMouseMode(on, silent) {
  mouseMode = !!on;
  trackpad.cancel(); fingers.clear();
  localStorage.setItem('touchMode', mouseMode ? 'mouse' : 'touch');
  $('touchMode').setAttribute('aria-pressed', mouseMode);
  if (!silent) note(mouseMode ? 'Chế độ chuột: trượt để di, chạm để bấm, 2 ngón để cuộn/chuột phải.' : 'Đã chuyển về cảm ứng trực tiếp.');
}
setMouseMode(mouseMode, true);

for (const [name, action] of Object.entries({ pointerdown: 0, pointermove: 1, pointerup: 2, pointercancel: 3 })) {
  stage.addEventListener(name, e => {
    if (!connected) return;
    e.preventDefault();
    if (action === 0) { $('menu').hidden = true; stage.setPointerCapture(e.pointerId); }
    if (e.pointerType === 'mouse') mouse(e, [1, 0, 2, 2][action]);
    else if (e.pointerType === 'pen') { if (action !== 1 || e.buttons) pen(e, [0, 1, 2, 6][action]); }
    else if (mouseMode) trackpad.handle(e, action);
    else touch(e, action);
  });
}
stage.addEventListener('wheel', e => {
  e.preventDefault();
  const [x, y] = place(e), k = pictureBox().k;
  send(INPUT, M.SCROLL, body().u16(x).u16(y).i16(-e.deltaX / k).i16(-e.deltaY / k).u8(1));
}, { passive: false });
for (const name of ['contextmenu', 'gesturestart', 'touchstart', 'touchmove']) stage.addEventListener(name, e => e.preventDefault(), { passive: false });

// ---- keyboard

const typing = $('typing'), START = '\u200b\u200b\u200b';
let typed = START;
function resetTyping() { typing.value = typed = START; typing.setSelectionRange(START.length, START.length); }
const key = (usage, mods = 0) => { for (const down of [1, 0]) send(INPUT, M.KEY, body().u8(down).u16(usage).u16(mods)); };
/** Whatever a keyboard does to the text (Telex, autocorrection, dictation) becomes Backspace and new text. */
function textChanged() {
  const before = [...typed], after = [...typing.value];
  let same = 0;
  while (same < before.length && before[same] === after[same]) same++;
  for (let i = same; i < before.length; i++) key(0x2a);
  const added = after.slice(same).join('');
  added.split('\n').forEach((part, i) => { if (i) key(0x28); if (part) send(INPUT, M.TEXT, body().str(part)); });
  typed = typing.value;
  if (!composing && (typed.length < START.length || typed.length > 200 || added.includes('\n'))) resetTyping();
}
let composing = false;
typing.addEventListener('compositionstart', () => composing = true);
typing.addEventListener('compositionend', () => { composing = false; });
typing.addEventListener('input', textChanged);

const HID = { Enter: 0x28, Escape: 0x29, Backspace: 0x2a, Tab: 0x2b, Space: 0x2c, Minus: 0x2d, Equal: 0x2e, BracketLeft: 0x2f,
  BracketRight: 0x30, Backslash: 0x31, Semicolon: 0x33, Quote: 0x34, Backquote: 0x35, Comma: 0x36, Period: 0x37, Slash: 0x38,
  CapsLock: 0x39, Insert: 0x49, Home: 0x4a, PageUp: 0x4b, Delete: 0x4c, End: 0x4d, PageDown: 0x4e, ArrowRight: 0x4f,
  ArrowLeft: 0x50, ArrowDown: 0x51, ArrowUp: 0x52, ControlLeft: 0xe0, ShiftLeft: 0xe1, AltLeft: 0xe2, MetaLeft: 0xe3,
  ControlRight: 0xe4, ShiftRight: 0xe5, AltRight: 0xe6, MetaRight: 0xe7 };
function usage(code) {
  if (/^Key[A-Z]$/.test(code)) return code.charCodeAt(3) - 65 + 4;
  if (/^Digit\d$/.test(code)) return code === 'Digit0' ? 0x27 : 0x1e + +code[5] - 1;
  if (/^F\d+$/.test(code)) return 0x3a + +code.slice(1) - 1;
  return HID[code];
}
// Letters go through the text field, so that the input method of the device works. Keys that make no
// text, and shortcuts, go as keys.
for (const name of ['keydown', 'keyup']) addEventListener(name, e => {
  if (!$('installModal').hidden) {
    if (name === 'keydown' && e.code === 'Escape') { e.preventDefault(); closeInstallModal(); }
    return;
  }
  const u = usage(e.code);
  if (!connected || !u || e.isComposing) return;
  const plain = !e.ctrlKey && !e.altKey && !e.metaKey, text = e.key.length === 1 || e.key === 'Enter' || e.key === 'Backspace';
  if (plain && text && document.activeElement === typing) return;
  e.preventDefault();
  send(INPUT, M.KEY, body().u8(name === 'keydown' ? 1 : 0).u16(u)
    .u16((e.ctrlKey ? 1 : 0) | (e.shiftKey ? 2 : 0) | (e.altKey ? 4 : 0) | (e.metaKey ? 8 : 0)));
});

// ---- menu

let fromComputer = '', sharing;
$('open').onclick = () => $('menu').hidden = !$('menu').hidden;
$('touchMode').onclick = () => { setMouseMode(!mouseMode); $('menu').hidden = true; };
$('keyboard').onclick = () => { $('menu').hidden = true; resetTyping(); typing.focus(); };
$('mute').onclick = e => setMuted(e.target.getAttribute('aria-pressed') !== 'true');
$('paste').onclick = async () => {
  try {
    const data = utf8.encode(await navigator.clipboard.readText());
    if (data.length > 200000) return note('Đoạn sao chép quá dài.');
    send(CONTROL, M.CLIPBOARD, body().str('text/plain').u32(data.length).raw(data));
    note('Đã dán vào clipboard của máy tính.');
  } catch { note(isSecureContext ? 'Trình duyệt không cho đọc clipboard.' : 'Hãy mở Bàn phím rồi dán vào đó.'); }
};
$('copy').onclick = async () => {
  try {
    try { await navigator.clipboard.writeText(fromComputer); } catch { copyOldWay(fromComputer); }
    note('Đã chép.'); report.copied = true;
  } catch { note('Trình duyệt không cho ghi clipboard.'); }
};
/** Without https there is no navigator.clipboard, and some browsers refuse it. */
function copyOldWay(text) {
  const t = document.createElement('textarea');
  t.value = text; t.readOnly = true; t.style.cssText = 'position:fixed;opacity:0';
  document.body.append(t); t.select(); t.setSelectionRange(0, text.length);
  const ok = document.execCommand('copy'); t.remove();
  if (!ok) throw new Error('copy');
}
$('displays').onchange = e => { wanted = { chosen: 1, display: e.target.value }; askForStream(); };
$('resolution').onchange = e => {
  chosenResolution = e.target.value || 'auto';
  localStorage.setItem('resolution', chosenResolution);
  if (connected) askForStream();
};
$('scale').onchange = e => send(CONTROL, M.DISPLAY_SCALE, body().u16(+e.target.value).u16(0));
$('leave').onclick = leave;

function updateFullscreenUi() {
  const btn = $('fullscreen');
  const canFs = !!document.documentElement.requestFullscreen && !asApp();
  btn.hidden = !canFs;
  const active = !!document.fullscreenElement;
  btn.setAttribute('aria-pressed', String(active));
  btn.textContent = active ? 'Thoát toàn màn hình' : 'Toàn màn hình';
}
$('fullscreen').onclick = async () => {
  $('menu').hidden = true;
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
  } catch {}
  updateFullscreenUi();
};
document.addEventListener('fullscreenchange', updateFullscreenUi);

/** The other way round: this device's screen in a window on the computer (PROTOCOL.md 5.6). */
$('share').onclick = async () => {
  if (sharing) return stopSharing(true);
  if (!canShare()) return note(!isSecureContext ? 'Cần mở trang qua https.' : 'Cần iOS 27 trở lên.');
  let media;
  const asked = performance.now();
  report.shareState = 'asked';
  try { media = await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: 30 }, audio: true }); }
  catch (e) {
    Object.assign(report, { shareState: 'refused', shareError: `${e.name}: ${e.message}`, shareAfterMs: Math.round(performance.now() - asked) });
    send(CONTROL, M.SCREEN_REQ, body().u8(0));
    return note('Không chia sẻ được: ' + e.name);
  }
  Object.assign(report, { shareState: 'sharing', shareAfterMs: Math.round(performance.now() - asked) });
  const track = media.getVideoTracks()[0];
  // Text has to stay sharp: rather fewer pictures than a smaller one.
  track.contentHint = 'detail';
  const transceiver = pc.addTransceiver(track, { direction: 'sendonly', streams: [media], sendEncodings: [{ maxBitrate: 8e6, maxFramerate: 30 }] });
  await setSender(transceiver.sender, 8e6);
  sharing = { media, transceiver };
  Object.assign(report, { shareSurface: track.getSettings().displaySurface, shareAudio: media.getAudioTracks().length });
  $('share').textContent = 'Dừng chia sẻ'; $('menu').hidden = true; $('sharing').hidden = false;
  track.onended = () => stopSharing(true);
  await negotiate();
  announceSharing();
};
$('unshare').onclick = () => stopSharing(true);
// No browser on Android can do it; the SideView app can.
$('share').hidden = android && !canShare();
function setSender(sender, bitsPerSecond) {
  const p = sender.getParameters(); p.degradationPreference = 'maintain-resolution';
  for (const e of p.encodings || []) e.maxBitrate = bitsPerSecond;
  return sender.setParameters(p).catch(() => {});
}
const shareSize = () => { const s = sharing.media.getVideoTracks()[0].getSettings(); return `${s.width || 0}x${s.height || 0}`; };
/** At the start, and again when the device has been turned. */
function announceSharing() {
  sharing.size = report.shareSize = shareSize();
  const [w, h] = sharing.size.split('x');
  send(CONTROL, M.SCREEN_CONFIG, body().u32(Date.now() >>> 0).u16(+w).u16(+h).u16(30).u8(1).u32(8000));
}
function stopSharing(back) {
  if (!sharing) return;
  const { transceiver } = sharing;
  forgetSharing();
  if (back) { transceiver.stop(); negotiate(); askForStream(); }
}
function forgetSharing() {
  sharing?.media.getTracks().forEach(t => { t.onended = null; t.stop(); });
  if (sharing) report.shareState = 'stopped';
  sharing = null;
  $('share').textContent = 'Chia sẻ màn hình'; $('sharing').hidden = true;
}

// ---- QR camera scanner

let camStream = null, scanTimer = null, qrDetector = null, qrCanvas = null, qrCtx = null, jsqrPromise = null;

function extractSideViewHash(raw) {
  const text = String(raw || '').trim();
  const hash = text.includes('#') ? text.slice(text.indexOf('#') + 1) : text;
  const parts = hash.split('~');
  if (parts.length < 6 || !parts[0] || !parts[1] || !parts[5]) return null;
  if (!/^[0-9a-f]{64}$/i.test(parts[4])) return null;
  return hash;
}

function ensureJsQr() {
  if (window.jsQR) return Promise.resolve(window.jsQR);
  return jsqrPromise ||= new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = 'jsqr.js';
    s.onload = () => window.jsQR ? resolve(window.jsQR) : reject(new Error('jsQR missing'));
    s.onerror = () => { jsqrPromise = null; reject(new Error('jsQR load failed')); };
    document.head.append(s);
  });
}

async function decodeQrFrame(video) {
  if (video.readyState < 2 || !video.videoWidth || !video.videoHeight) return null;
  if (qrDetector) {
    const found = await qrDetector.detect(video).catch(() => []);
    if (found.length) return found[0].rawValue;
    return null;
  }
  const jsQR = await ensureJsQr();
  const scale = Math.min(1, 640 / video.videoWidth);
  const w = Math.max(1, Math.round(video.videoWidth * scale));
  const h = Math.max(1, Math.round(video.videoHeight * scale));
  if (!qrCanvas) { qrCanvas = document.createElement('canvas'); qrCtx = qrCanvas.getContext('2d', { willReadFrequently: true }); }
  if (qrCanvas.width !== w || qrCanvas.height !== h) { qrCanvas.width = w; qrCanvas.height = h; }
  qrCtx.drawImage(video, 0, 0, w, h);
  const img = qrCtx.getImageData(0, 0, w, h);
  return jsQR(img.data, w, h, { inversionAttempts: 'dontInvert' })?.data || null;
}

function applyScannedCode(raw) {
  const hash = extractSideViewHash(raw);
  if (!hash) {
    $('scanState').textContent = 'Đây không phải mã QR của SideView.';
    return false;
  }
  closeScanner();
  connectWithHash(hash);
  return true;
}

function connectWithHash(hash) {
  setManualError('');
  setManualOpen(false);
  history.replaceState(null, '', '#' + hash);
  link = readLink();
  openSpeaker(); fillScreen(); retry = 0; connect().catch(fail);
}

// ---- manual connection (6-digit PIN over LAN HTTP, pasted link, or LAN IP)

let localPinAvailable = false;

function setManualError(msg) {
  const el = $('manualError');
  el.textContent = msg || '';
  el.hidden = !msg;
}

function setManualOpen(open) {
  $('manualCard').hidden = !open;
  $('manualBtn').setAttribute('aria-expanded', String(!!open));
  if (!open) setManualError('');
}

/** Parses an IPv4 / .local / localhost address (with optional port, default 47821) into an http:// URL. */
function parseManualAddress(raw) {
  let text = String(raw || '').trim();
  if (!text || /\s/.test(text)) return null;
  if (/^https?:\/\//i.test(text)) {
    try {
      const u = new URL(text);
      if (u.protocol !== 'http:' && u.protocol !== 'https:') return null;
      if (!u.hostname) return null;
      return `${u.protocol}//${u.host}/`;
    } catch { return null; }
  }
  if (/^[a-z]+:/i.test(text) && !/^localhost:\d+$/i.test(text)) return null;
  text = text.replace(/\/.*$/, '');
  const m = /^([a-z0-9.-]+)(?::(\d{1,5}))?$/i.exec(text);
  if (!m) return null;
  const host = m[1], port = m[2] ? +m[2] : 47821;
  if (port < 1 || port > 65535) return null;
  const isIpv4 = /^(\d{1,3}\.){3}\d{1,3}$/.test(host) && host.split('.').every(n => +n <= 255);
  const isLocalHost = /^localhost$/i.test(host) || /\.local$/i.test(host);
  if (!isIpv4 && !isLocalHost) return null;
  return `http://${host}:${port}/`;
}

async function submitPin(raw) {
  const clean = String(raw || '').replace(/[\s-]+/g, '');
  if (!/^\d{6}$/.test(clean)) {
    setManualError('Vui lòng nhập đủ 6 chữ số hiện trên máy tính.');
    return false;
  }
  setManualError('');
  $('pinSubmit').disabled = true;
  try {
    const res = await fetch('/api/pair', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      cache: 'no-store',
      body: JSON.stringify({ pin: clean }),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok && data.hash) {
      $('pinInput').value = '';
      connectWithHash(data.hash);
      return true;
    }
    if (res.status === 429) {
      setManualError(`Nhập sai quá nhiều lần. Vui lòng thử lại sau ${data.retry_after || 30} giây.`);
    } else if (res.status === 403) {
      setManualError('Mã 6 số không đúng. Hãy kiểm tra lại trên máy tính.');
    } else {
      setManualError('Không ghép nối được. Hãy kiểm tra lại mã 6 số.');
    }
    return false;
  } catch {
    setManualError('Không liên hệ được máy tính. Hãy kiểm tra SideView đang mở và cùng mạng Wi-Fi / LAN.');
    return false;
  } finally {
    $('pinSubmit').disabled = false;
  }
}

async function submitManualInput(raw) {
  const text = String(raw || '').trim();
  if (!text) {
    setManualError('Hãy dán liên kết kết nối hoặc nhập địa chỉ IP máy tính.');
    return false;
  }
  const hash = extractSideViewHash(text);
  if (hash) {
    $('manualInput').value = '';
    connectWithHash(hash);
    return true;
  }
  if (localPinAvailable && /^\d{3}[\s-]?\d{3}$/.test(text)) {
    return submitPin(text);
  }
  const targetUrl = parseManualAddress(text);
  if (targetUrl) {
    setManualError('');
    location.href = targetUrl;
    return true;
  }
  setManualError('Liên kết hoặc địa chỉ IP chưa hợp lệ. Hãy sao chép liên kết từ SideView hoặc nhập IP dạng 192.168.1.x.');
  return false;
}

async function probeLocalServer() {
  if (location.protocol !== 'http:') return;
  try {
    const res = await fetch('/api/info', { cache: 'no-store' });
    if (!res.ok) return;
    const data = await res.json().catch(() => null);
    if (!data?.pin) return;
    localPinAvailable = true;
    $('pinForm').hidden = false;
    $('manualSep').hidden = false;
    if (!link && !connected) {
      setManualOpen(true);
      $('state').textContent = 'Nhập mã 6 số trên máy tính hoặc dán liên kết để kết nối.';
      if (desktop) $('pinInput').focus();
    }
  } catch {}
}

async function openScanner() {
  if (!navigator.mediaDevices?.getUserMedia) {
    return note(!isSecureContext
      ? 'Cần mở trang qua HTTPS để dùng camera quét QR, hoặc dùng ứng dụng Camera của điện thoại.'
      : 'Trình duyệt không hỗ trợ mở camera.');
  }
  closeScanner();
  $('scanState').textContent = 'Đưa mã QR trên máy tính vào khung';
  $('scanner').hidden = false;
  try {
    if ('BarcodeDetector' in window && !qrDetector) {
      const formats = await BarcodeDetector.getSupportedFormats?.().catch(() => []) || [];
      if (formats.includes('qr_code')) qrDetector = new BarcodeDetector({ formats: ['qr_code'] });
    }
    camStream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } },
      audio: false,
    });
    const cam = $('cam');
    cam.srcObject = camStream;
    await cam.play();
    const tick = async () => {
      if (!camStream) return;
      try {
        const raw = await decodeQrFrame(cam);
        if (raw && applyScannedCode(raw)) return;
      } catch {}
      if (camStream) scanTimer = setTimeout(tick, 180);
    };
    scanTimer = setTimeout(tick, 200);
  } catch (e) {
    closeScanner();
    note(e.name === 'NotAllowedError'
      ? 'Hãy cho phép trình duyệt dùng camera để quét mã QR.'
      : 'Không mở được camera: ' + e.name);
  }
}

function closeScanner() {
  clearTimeout(scanTimer); scanTimer = null;
  if (camStream) { camStream.getTracks().forEach(t => t.stop()); camStream = null; }
  if ($('cam')) $('cam').srcObject = null;
  if ($('scanner')) $('scanner').hidden = true;
}

/** An iPhone does this only for the icon on the Home Screen. */
async function fillScreen() {
  if (!android || asApp()) return;
  try { await document.documentElement.requestFullscreen({ navigationUI: 'hide' }); await screen.orientation.lock('landscape'); } catch {}
}

// ---- install & download guide

const APK_URL = 'https://github.com/anhtu1012/SideView-releases/releases/latest/download/SideView.apk';
const WIN_URL = 'https://github.com/anhtu1012/SideView-releases/releases/latest/download/SideView-windows-x64-setup.exe';
let deferredInstall = null;

addEventListener('beforeinstallprompt', e => {
  e.preventDefault();
  deferredInstall = e;
  updateInstallUi();
});
addEventListener('appinstalled', () => {
  deferredInstall = null;
  updateInstallUi();
  note('Đã cài đặt SideView lên Màn hình chính.');
});

async function triggerPwaInstall() {
  if (!deferredInstall) return openInstallModal('android');
  const prompt = deferredInstall;
  deferredInstall = null;
  updateInstallUi();
  try {
    await prompt.prompt();
    const res = await prompt.userChoice;
    if (res?.outcome === 'accepted') closeInstallModal();
  } catch {}
}

async function copyPageLink() {
  const url = location.href;
  try {
    try { await navigator.clipboard.writeText(url); } catch { copyOldWay(url); }
    note('Đã sao chép link. Hãy mở Safari và dán vào thanh địa chỉ.');
  } catch {
    note('Hãy sao chép đường link trên thanh địa chỉ rồi mở bằng Safari.');
  }
}

function setSafariDevice(kind) {
  const isIpad = kind === 'ipad';
  $('pickIphone').setAttribute('aria-pressed', String(!isIpad));
  $('pickIpad').setAttribute('aria-pressed', String(isIpad));
  $('safariDemoIphone').hidden = isIpad;
  $('safariDemoIpad').hidden = !isIpad;
}

function selectInstallTab(tab) {
  for (const btn of document.querySelectorAll('.tab-btn[data-tab]')) {
    btn.setAttribute('aria-selected', String(btn.dataset.tab === tab));
  }
  for (const id of ['ios', 'android', 'windows']) {
    $('tab-' + id).hidden = id !== tab;
  }
}

function renderIosBanner() {
  const el = $('iosEnvBanner');
  el.replaceChildren();
  const text = document.createElement('div');
  if (ios && asApp()) {
    el.className = 'env-banner env-ok';
    text.innerHTML = '<strong>✓ Đã cài đặt thành công!</strong> Bạn đang mở SideView trực tiếp từ biểu tượng trên Màn hình chính.';
    el.append(text);
    return;
  }
  if (iosSafari) {
    el.className = 'env-banner env-ok';
    text.innerHTML = `<strong>✓ Bạn đang ở đúng trình duyệt Safari (${ipad ? 'iPad' : 'iPhone'}).</strong> Chỉ cần bấm theo vị trí nút <strong>Chia sẻ</strong> ở hình bên dưới để cài app ra Màn hình chính.`;
    el.append(text);
    return;
  }
  if (ios) {
    el.className = 'env-banner env-warn';
    text.innerHTML = iosChrome
      ? `<strong>⚠ Bạn đang mở bằng Chrome trên ${ipad ? 'iPad' : 'iPhone'}.</strong> Nút Chia sẻ nằm ở góc trên bên phải thanh địa chỉ Chrome, nhưng cài bằng <strong>Safari</strong> sẽ ổn định và phủ kín màn hình tốt nhất.`
      : `<strong>⚠ Bạn đang mở trang này ngoài Safari</strong> (ví dụ trong Zalo, Messenger, Facebook…). Hãy bấm nút menu / biểu tượng la bàn để chọn <strong>Mở trong Safari</strong>, hoặc sao chép link dưới đây rồi dán vào Safari.`;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn-accent';
    btn.textContent = 'Sao chép đường link để mở trong Safari';
    btn.onclick = copyPageLink;
    el.append(text, btn);
    return;
  }
  el.className = 'env-banner env-info';
  text.innerHTML = 'Trên <strong>iPhone và iPad</strong>, SideView cài trực tiếp từ <strong>Safari</strong> thành biểu tượng trên Màn hình chính — không cần tìm trên App Store.';
  el.append(text);
}

function openInstallModal(tab) {
  renderIosBanner();
  setSafariDevice(ipad ? 'ipad' : 'iphone');
  selectInstallTab(tab || (ios ? 'ios' : android ? 'android' : 'windows'));
  $('modalPwaWrap').hidden = !deferredInstall || asApp();
  $('installModal').hidden = false;
}

function closeInstallModal() {
  $('installModal').hidden = true;
}

function updateInstallUi() {
  const installed = asApp();
  $('installMenu').hidden = installed;
  $('modalPwaWrap').hidden = !deferredInstall || installed;
  if (installed) {
    $('installCard').hidden = true;
    $('installSubtle').hidden = false;
    return;
  }
  $('installCard').hidden = false;
  $('installSubtle').hidden = true;
  const dl = $('cardDirectDl'), pwa = $('cardPwaBtn'), guide = $('openInstallGuide');
  dl.hidden = true;
  pwa.hidden = true;
  $('safariMiniFlow').hidden = true;
  if (ios) {
    $('installCardTitle').textContent = iosSafari ? 'Cài SideView như app' : 'Cài app trên iPhone / iPad';
    $('installBadge').textContent = iosSafari ? `Safari · ${ipad ? 'iPad' : 'iPhone'}` : 'Mở bằng Safari';
    $('installSummary').textContent = iosSafari
      ? 'Bấm nút Chia sẻ của Safari để tạo biểu tượng ứng dụng, mở toàn màn hình và không cần quét lại QR.'
      : 'Bạn đang mở ngoài Safari. Xem hướng dẫn chuyển sang Safari và vị trí nút Chia sẻ để cài app.';
    $('safariMiniFlow').hidden = false;
    guide.textContent = iosSafari ? 'Xem vị trí nút bấm trên Safari' : 'Hướng dẫn cài trên Safari';
  } else if (android) {
    $('installCardTitle').textContent = 'Tải app SideView cho Android';
    $('installBadge').textContent = 'Android';
    $('installSummary').textContent = 'Tải file SideView.apk (hỗ trợ cáp USB, độ trễ thấp) hoặc cài nhanh bản web ra Màn hình chính.';
    dl.href = APK_URL;
    dl.textContent = 'Tải SideView.apk';
    dl.className = 'btn-link btn-accent';
    dl.hidden = false;
    pwa.hidden = !deferredInstall;
    guide.textContent = 'Xem hướng dẫn cài';
  } else {
    $('installCardTitle').textContent = 'Tải & cài đặt SideView';
    $('installBadge').textContent = 'Windows · Mobile';
    $('installSummary').textContent = 'Tải bản cài cho máy tính Windows, Android APK hoặc xem hướng dẫn cài trên Safari iPhone / iPad.';
    dl.href = WIN_URL;
    dl.textContent = 'Tải cho Windows (.exe)';
    dl.className = 'btn-link btn-accent';
    dl.hidden = false;
    guide.textContent = 'Hướng dẫn Safari / Android';
  }
}

$('openInstallGuide').onclick = () => openInstallModal();
$('installSubtle').onclick = () => openInstallModal(ios ? 'windows' : undefined);
$('installMenu').onclick = () => { $('menu').hidden = true; openInstallModal(); };
$('closeInstallModal').onclick = closeInstallModal;
$('installModal').onclick = e => { if (e.target === $('installModal')) closeInstallModal(); };
for (const btn of document.querySelectorAll('.tab-btn[data-tab]')) {
  btn.onclick = () => selectInstallTab(btn.dataset.tab);
}
$('pickIphone').onclick = () => setSafariDevice('iphone');
$('pickIpad').onclick = () => setSafariDevice('ipad');
$('cardPwaBtn').onclick = triggerPwaInstall;
$('modalPwaBtn').onclick = triggerPwaInstall;

$('connect').onclick = () => { openSpeaker(); fillScreen(); retry = 0; connect().catch(fail); };
$('scan').onclick = () => { openSpeaker(); openScanner(); };
$('manualBtn').onclick = () => {
  const next = $('manualCard').hidden;
  setManualOpen(next);
  if (next) (localPinAvailable ? $('pinInput') : $('manualInput')).focus();
};
$('pinForm').onsubmit = e => { e.preventDefault(); submitPin($('pinInput').value); };
$('manualForm').onsubmit = e => { e.preventDefault(); submitManualInput($('manualInput').value); };
$('closeScan').onclick = closeScanner;
if (android) document.head.append(Object.assign(document.createElement('link'), { rel: 'manifest', href: 'app.webmanifest' }));
if (isSecureContext) navigator.serviceWorker?.register('sw.js').catch(() => {});
initDesktopMenu();
link = readLink();
addEventListener('hashchange', () => { link = readLink(); stop('Sẵn sàng kết nối.'); });
status(link ? 'Sẵn sàng kết nối với máy tính.' : 'Quét mã QR hoặc chọn Kết nối thủ công.');
probeLocalServer();
