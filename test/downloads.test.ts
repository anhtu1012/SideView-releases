import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fromCsv, record, toChart, toCsv, toReport, type Day, type Release } from '../scripts/downloads.ts';

const release = (tag: string, id: number, windows: number, android: number): Release => ({
  tag_name: tag,
  assets: [
    { id, name: 'SideView-windows-x64-setup.exe', download_count: windows },
    { id: id + 1, name: 'SideView.apk', download_count: android },
    { id: id + 2, name: 'SHA256SUMS.txt', download_count: 99 },
  ],
});
const totals = (days: Day[]) => days.map((d) => [d.date, d.windows, d.android]);

test('each day adds to the last one, and a second run on one day replaces the first', () => {
  let state = record([], {}, [release('v1', 10, 4, 3)], '2026-12-31');
  state = record(state.days, state.seen, [release('v1', 10, 6, 3)], '2027-01-01');
  state = record(state.days, state.seen, [release('v1', 10, 9, 4)], '2027-01-01');
  assert.deepEqual(totals(state.days), [['2026-12-31', 4, 3], ['2027-01-01', 9, 4]]);
});

test('a new release adds up; a deleted or re-uploaded one takes nothing away', () => {
  let state = record([], {}, [release('v1', 10, 4, 3)], '2026-12-31');
  state = record(state.days, state.seen, [release('v2', 20, 5, 1), release('v1', 10, 5, 3)], '2027-01-01');
  assert.equal(state.days.at(-1)?.version, 'v2');
  assert.deepEqual(totals(state.days).at(-1), ['2027-01-01', 10, 4]);
  state = record(state.days, state.seen, [release('v2', 30, 2, 0)], '2027-01-02');
  assert.deepEqual(totals(state.days).at(-1), ['2027-01-02', 12, 4]);
});

test('drafts are not counted', () => {
  const { days } = record([], {}, [{ ...release('v2', 20, 5, 5), draft: true }, release('v1', 10, 1, 1)], '2026-12-31');
  assert.deepEqual([days[0]?.version, days[0]?.windows], ['v1', 1]);
});

test('the CSV reads back the same, and a damaged one stops the run', () => {
  const days = [
    { date: '2026-12-31', version: 'v1', windows: 4, android: 3, checks: 2 },
    { date: '2027-01-01', version: 'v1', windows: 9, android: 4, checks: 8 },
  ];
  assert.deepEqual(fromCsv(toCsv(days)), days);
  assert.match(toCsv(days), /^2027-01-01,v1,5,9,1,4,6,8$/m);
  assert.throws(() => fromCsv('something else'));
  assert.throws(() => fromCsv(toCsv(days).replace(',9,', ',x,')));
});

test('the report compares weeks only when there are two of them', () => {
  const days = Array.from({ length: 14 }, (_, i) => ({
    date: `2027-01-${String(i + 1).padStart(2, '0')}`, version: 'v1', windows: (i + 1) * 2, android: i + 1, checks: 0,
  }));
  assert.match(toReport(days, []), /Bản Windows \| \*\*28\*\* \| 2 \| 14 \| 14 \|/);
  assert.match(toReport(days.slice(0, 13), []), /Bản Windows .* chưa đủ ngày/);
  assert.equal(toChart(days).match(/<path fill/g)?.length, 28);
});
