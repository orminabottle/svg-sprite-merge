import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, writeFile, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import {
  buildIndex,
  mergeIcons,
  parseIcon,
  renderSprite,
  slugify,
} from '../src/sprite.ts';

const HEART =
  '<svg viewBox="0 0 16 16"><path d="M8 14 1 7a4 4 0 0 1 7-2 4 4 0 0 1 7 2z"/></svg>';
const DOT = '<svg id="dot" viewBox="0 0 8 8"><circle cx="4" cy="4" r="3"/></svg>';

test('slugify keeps readable ids', () => {
  assert.equal(slugify('Arrow Up'), 'arrow-up');
  assert.equal(slugify('__icon__'), 'icon');
  assert.equal(slugify('---'), 'icon');
});

test('parseIcon falls back to the file name', () => {
  const icon = parseIcon(HEART, 'heart.svg');
  assert.equal(icon.id, 'heart');
  assert.equal(icon.viewBox, '0 0 16 16');
  assert.match(icon.body, /<path/);
});

test('parseIcon prefers the id attribute and prefix', () => {
  const icon = parseIcon(DOT, 'whatever.svg', { prefix: 'nav' });
  assert.equal(icon.id, 'nav-dot');
});

test('parseIcon rejects markup without an svg root', () => {
  assert.throws(() => parseIcon('<div></div>', 'broken.svg'), /single svg root/);
});

test('parseIcon rejects an empty body', () => {
  assert.throws(() => parseIcon('<svg></svg>', 'empty.svg'), /empty svg body/);
});

test('renderSprite drops duplicate ids', () => {
  const icons = [parseIcon(HEART, 'heart.svg'), parseIcon(HEART, 'heart.svg')];
  const sprite = renderSprite(icons);
  assert.equal(sprite.match(/<symbol/g)?.length, 1);
});

test('renderSprite keeps duplicates when dedupe is off', () => {
  const icons = [parseIcon(HEART, 'a.svg'), parseIcon(HEART, 'b.svg')];
  const sprite = renderSprite(icons, { dedupe: false });
  assert.equal(sprite.match(/<symbol/g)?.length, 2);
});

test('buildIndex reports id, viewBox and source', () => {
  const index = buildIndex([parseIcon(HEART, 'heart.svg')]);
  assert.deepEqual(index, [
    { id: 'heart', viewBox: '0 0 16 16', source: 'heart.svg' },
  ]);
});

test('mergeIcons writes a sprite and returns the index', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'sprite-'));
  await writeFile(join(dir, 'heart.svg'), HEART, 'utf8');
  await writeFile(join(dir, 'dot.svg'), DOT, 'utf8');
  const out = join(dir, 'sprite.svg');
  const index = await mergeIcons(dir, out);
  const sprite = await readFile(out, 'utf8');
  assert.equal(index.length, 2);
  assert.equal(index[0].id, 'dot');
  assert.match(sprite, /<symbol id="heart"/);
});

test('mergeIcons fails on an empty folder', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'sprite-'));
  await assert.rejects(mergeIcons(dir, join(dir, 'sprite.svg')), /no svg files/);
});
