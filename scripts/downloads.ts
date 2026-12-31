// Notes today's download counts and rewrites the report: node scripts/downloads.ts <folder>
// GitHub only tells the total up to now, so the history has to be written down day by day.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { FILES, REPO } from '../site.config.ts';

export interface Release {
  tag_name: string;
  draft?: boolean;
  assets: { id: number; name: string; download_count: number }[];
}

export interface Day {
  /** YYYY-MM-DD in Vietnam. */
  date: string;
  version: string;
  windows: number;
  android: number;
  checks: number;
}

/** The last count of each file ever seen. A file uploaded again gets a new id and starts from 0. */
type Seen = Record<string, number>;

const COUNTED = { windows: FILES.windows, android: FILES.android, checks: 'update.json' } as const;
const KINDS = ['windows', 'android', 'checks'] as const;

/** Adds what is new since the last run. Totals never fall, even if a release or a file is deleted. */
export function record(days: Day[], seen: Seen, releases: Release[], date: string) {
  const last = days.at(-1);
  const now = { windows: last?.windows ?? 0, android: last?.android ?? 0, checks: last?.checks ?? 0 };
  const nowSeen = { ...seen };
  const published = releases.filter((r) => !r.draft);
  for (const asset of published.flatMap((r) => r.assets)) {
    const kind = KINDS.find((k) => COUNTED[k] === asset.name);
    if (!kind) continue;
    now[kind] += Math.max(0, asset.download_count - (seen[asset.id] ?? 0));
    nowSeen[asset.id] = Math.max(asset.download_count, seen[asset.id] ?? 0);
  }
  const today: Day = { date, version: published[0]?.tag_name ?? last?.version ?? '', ...now };
  return { days: [...days.filter((d) => d.date < date), today], seen: nowSeen };
}

const HEADER = 'ngay,phien_ban_moi_nhat,windows_them,windows_tong,android_them,android_tong,kiem_tra_cap_nhat_them,kiem_tra_cap_nhat_tong';

/** What each day added. The first day holds everything from before the report existed. */
const added = (days: Day[]) =>
  days.map((d, i) => ({
    date: d.date,
    windows: d.windows - (days[i - 1]?.windows ?? 0),
    android: d.android - (days[i - 1]?.android ?? 0),
    checks: d.checks - (days[i - 1]?.checks ?? 0),
  }));

export function toCsv(days: Day[]) {
  const more = added(days);
  const rows = days.map((d, i) =>
    [d.date, d.version, more[i]!.windows, d.windows, more[i]!.android, d.android, more[i]!.checks, d.checks].join(','));
  return [HEADER, ...rows, ''].join('\n');
}

export function fromCsv(csv: string): Day[] {
  const [header, ...rows] = csv.trim().split(/\r?\n/);
  if (header !== HEADER) throw new Error('luot-tai.csv does not have the expected columns');
  return rows.map((row) => {
    const [date = '', version = '', , windows, , android, , checks] = row.split(',');
    const day = { date, version, windows: Number(windows), android: Number(android), checks: Number(checks) };
    if (!/^\d{4}-\d\d-\d\d$/.test(date) || KINDS.some((k) => !Number.isInteger(day[k]))) throw new Error(`Bad row: ${row}`);
    return day;
  });
}

const number = (n: number) => n.toLocaleString('vi-VN');
const shift = (date: string, by: number) => new Date(Date.parse(date) + by * 86_400_000).toISOString().slice(0, 10);
const short = (date: string) => `${date.slice(8)}/${date.slice(5, 7)}`;
const escape = (s: string) => s.replace(/[&<>|]/g, (c) => `&#${c.charCodeAt(0)};`);

/** Downloads per day over the last 30 days. */
export function toChart(days: Day[]) {
  const [W, H, left, right, top, bottom] = [960, 340, 48, 24, 72, 292];
  const today = days.at(-1)!.date;
  const byDate = new Map(added(days).map((d) => [d.date, d]));
  const shown = Array.from({ length: 30 }, (_, i) => shift(today, i - 29));
  const most = Math.max(4, ...shown.flatMap((d) => [byDate.get(d)?.windows ?? 0, byDate.get(d)?.android ?? 0]));
  const magnitude = 10 ** Math.floor(Math.log10(most / 4));
  const step = Math.max(1, [1, 2, 2.5, 5, 10].map((m) => m * magnitude).find((s) => s * 4 >= most && Number.isInteger(s)) ?? magnitude * 10);
  const y = (n: number) => bottom - (n / (step * 4)) * (bottom - top);
  const slot = (W - left - right) / shown.length;
  const series = [
    { key: 'windows', name: 'Windows', color: '#338ced' },
    { key: 'android', name: 'Android', color: '#e76624' },
  ] as const;

  const column = (x: number, n: number, color: string, title: string) => {
    if (!n) return '';
    const r = Math.min(4, bottom - y(n));
    return `<path fill="${color}" d="M${x} ${bottom}V${(y(n) + r).toFixed(1)}q0-${r} ${r}-${r}h${10 - 2 * r}q${r} 0 ${r} ${r}V${bottom}z"><title>${title}</title></path>`;
  };
  const parts = [
    `<rect width="${W}" height="${H}" rx="12" fill="#191919"/>`,
    `<text x="${left - 24}" y="34" fill="#efefef" font-size="17" font-weight="600">Lượt tải mỗi ngày, 30 ngày gần nhất</text>`,
    ...series.map((s, i) => {
      const x = W - right - 190 + i * 100;
      return `<rect x="${x}" y="23" width="12" height="12" rx="3" fill="${s.color}"/><text x="${x + 19}" y="34" fill="#9c9c9c">${s.name}</text>`;
    }),
    ...[0, 1, 2, 3, 4].map((i) =>
      `<path d="M${left} ${y(i * step)}H${W - right}" stroke="#ffffff" stroke-opacity="${i ? 0.08 : 0.28}"/>` +
      `<text x="${left - 10}" y="${y(i * step) + 4}" fill="#9c9c9c" text-anchor="end">${number(i * step)}</text>`),
    ...shown.map((date, i) => {
      const x = left + slot * i + (slot - 22) / 2;
      const label = (29 - i) % 5 ? '' : `<text x="${(x + 11).toFixed(1)}" y="${bottom + 24}" fill="#9c9c9c" text-anchor="middle">${short(date)}</text>`;
      return series.map((s, j) => {
        const n = byDate.get(date)?.[s.key] ?? 0;
        return column(+(x + j * 12).toFixed(1), n, s.color, `${short(date)}, ${s.name}: ${number(n)}`);
      }).join('') + label;
    }),
  ];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" font-family="system-ui, 'Segoe UI', sans-serif" font-size="13" role="img" aria-label="Biểu đồ lượt tải mỗi ngày">\n${parts.join('\n')}\n</svg>\n`;
}

export function toReport(days: Day[], releases: Release[]) {
  const last = days.at(-1)!;
  const more = added(days);
  const within = (from: number, to: number) => more.filter((d) => d.date > shift(last.date, -from) && d.date <= shift(last.date, -to));
  const sum = (list: typeof more, kind: (typeof KINDS)[number]) => list.reduce((n, d) => n + d[kind], 0);
  const [week, before] = [within(7, 0), within(14, 7)];
  const hasBefore = days[0]!.date <= shift(last.date, -13);
  const line = (name: string, kind: (typeof KINDS)[number]) =>
    `| ${name} | **${number(last[kind])}** | ${number(more.at(-1)![kind])} | ${number(sum(week, kind))} | ${hasBefore ? number(sum(before, kind)) : 'chưa đủ ngày'} |`;
  const count = (r: Release, name: string) => number(r.assets.find((a) => a.name === name)?.download_count ?? 0);

  return `# Lượt tải SideView

Cập nhật ngày ${short(last.date)}/${last.date.slice(0, 4)}. Bản mới nhất: ${escape(last.version)}.

| | Tổng | Hôm nay | 7 ngày qua | 7 ngày trước đó |
|---|--:|--:|--:|--:|
${line('Bản Windows', 'windows')}
${line('Bản Android', 'android')}
${line('SideView hỏi bản mới', 'checks')}

![Biểu đồ lượt tải mỗi ngày](bieu-do.svg)

## 14 ngày gần nhất

| Ngày | Windows | Android |
|---|--:|--:|
${more.slice(-14).reverse().map((d) => `| ${short(d.date)} | ${number(d.windows)} | ${number(d.android)} |`).join('\n')}

## Theo từng phiên bản

| Phiên bản | Windows | Android |
|---|--:|--:|
${releases.filter((r) => !r.draft).map((r) => `| ${escape(r.tag_name)} | ${count(r, COUNTED.windows)} | ${count(r, COUNTED.android)} |`).join('\n')}

## Cách đọc

- **Nhìn số Windows để đoán số khách mới.** Mỗi khách cần một bản Windows, còn bản Android thì có thể cài lên nhiều máy.
- Đây là **lượt tải**, không phải số người: một người tải hai lần được tính hai lượt.
- SideView tự cập nhật cũng tải đúng hai file này. Vì vậy, khi có phiên bản mới, một phần lượt tải là của khách cũ.
- "SideView hỏi bản mới" là số lần ứng dụng đã cài tự hỏi có bản mới không. Số này tăng đều nghĩa là có thêm máy đang dùng.
- Ngày đầu tiên gồm cả các lượt tải trước khi có báo cáo.

Toàn bộ lịch sử: [luot-tai.csv](luot-tai.csv), mở được bằng Excel hoặc Google Sheets. Các file ở nhánh này do máy tự ghi mỗi tối, đừng sửa tay.
`;
}

async function main(folder: string) {
  const token = process.env.GITHUB_TOKEN;
  const answer = await fetch(`${process.env.GITHUB_API_URL ?? 'https://api.github.com'}/repos/${REPO}/releases?per_page=100`, {
    headers: { Accept: 'application/vnd.github+json', ...(token && { Authorization: `Bearer ${token}` }) },
    signal: AbortSignal.timeout(30_000),
  });
  if (!answer.ok) throw new Error(`GitHub answered ${answer.status}`);
  const releases = (await answer.json()) as Release[];

  mkdirSync(folder, { recursive: true });
  const [csv, counts] = [join(folder, 'luot-tai.csv'), join(folder, 'dem.json')];
  // Both or neither: with only one of them, everything would be counted twice or lost.
  if (existsSync(csv) !== existsSync(counts)) throw new Error('luot-tai.csv and dem.json belong together, but one is missing');
  const old = existsSync(csv)
    ? { days: fromCsv(readFileSync(csv, 'utf8')), seen: JSON.parse(readFileSync(counts, 'utf8')) as Seen }
    : { days: [], seen: {} };
  const date = new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Ho_Chi_Minh' });
  const { days, seen } = record(old.days, old.seen, releases, date);

  writeFileSync(csv, toCsv(days));
  writeFileSync(counts, `${JSON.stringify(seen, null, 1)}\n`);
  writeFileSync(join(folder, 'bieu-do.svg'), toChart(days));
  writeFileSync(join(folder, 'README.md'), toReport(days, releases));
  const last = days.at(-1)!;
  console.log(`${date}: Windows ${last.windows}, Android ${last.android}`);
}

if (import.meta.main) {
  const folder = process.argv[2];
  if (!folder) throw new Error('Usage: node scripts/downloads.ts <folder>');
  await main(folder);
}
