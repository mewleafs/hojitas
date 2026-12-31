import assert from 'node:assert/strict';
import { inflateRawSync } from 'node:zlib';
import { test } from 'node:test';
import { ani, cur, inf, MOST, ROLES, zip, type Role } from '../src/cursors/files.ts';

const picture = (side: number) => ({ side, pixels: Uint8ClampedArray.from({ length: side * side * 4 }, (_, i) => (i < 4 ? [10, 20, 30, 255][i] : 0)) });
const view = (b: Uint8Array) => new DataView(b.buffer, b.byteOffset, b.byteLength);

test('a .cur has every size, where it points, and its pixels upside down with blue first', () => {
  const b = cur([32, 48].map(picture), [0.25, 0.5]);
  const v = view(b);
  assert.deepEqual([v.getUint16(2, true), v.getUint16(4, true)], [2, 2]);
  assert.deepEqual([b[6], v.getUint16(10, true), v.getUint16(12, true)], [32, 8, 16]);
  assert.deepEqual([b[22], v.getUint16(26, true), v.getUint16(28, true)], [48, 12, 24]);
  const at = v.getUint32(18, true);
  assert.deepEqual([...b.subarray(at + 40 + 31 * 32 * 4, at + 44 + 31 * 32 * 4)], [30, 20, 10, 255]);
  assert.equal(v.getUint32(34, true) + v.getUint32(30, true), b.length);
});

test('a moving one says how long each moment is, and refuses what Windows does not load', () => {
  const moment = cur([32, 48, 64, 96].map(picture), [0, 0]);
  assert.ok(moment.length < MOST);
  const b = ani([moment, moment], [240, 5]);
  assert.equal(view(b).getUint32(4, true), b.length - 8);
  const text = Buffer.from(b).toString('latin1');
  const rate = text.indexOf('rate');
  assert.deepEqual([view(b).getUint32(rate + 8, true), view(b).getUint32(rate + 12, true)], [240, 5]);
  assert.equal(text.split('icon').length, 3);
  assert.throws(() => ani([cur([32, 48, 64, 96, 128].map(picture), [0, 0])], [5]));
});

test('the installer lists all of them in the order of a scheme', () => {
  const files = Object.fromEntries(ROLES.map((r) => [r, `${r}.cur`])) as Record<Role, string>;
  const text = Buffer.from(inf('Mi Hojita', 'Mi Hojita', files)).toString('latin1');
  const scheme = /Schemes","Mi Hojita",0x00020000,"(.*)"/.exec(text)![1].split(',');
  assert.deepEqual(scheme, ROLES.map((r) => `%10%\\Cursors\\Mi Hojita\\${r}.cur`));
  assert.throws(() => inf('a"b', 'x', files));
});

test('the zip can be opened again', async () => {
  const data = new TextEncoder().encode('hojita '.repeat(50));
  const b = await zip({ 'a/b.txt': data, 'c.txt': data });
  const v = view(b);
  const end = b.length - 22;
  assert.deepEqual([v.getUint32(end, true), v.getUint16(end + 10, true)], [0x06054b50, 2]);
  const size = v.getUint32(18, true);
  const from = 30 + v.getUint16(26, true);
  assert.deepEqual(new Uint8Array(inflateRawSync(b.subarray(from, from + size))), data);
});
