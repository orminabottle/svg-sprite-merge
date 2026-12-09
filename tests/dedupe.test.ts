import test from 'node:test';
import assert from 'node:assert/strict';

import { parseIcon, renderSprite } from '../src/sprite.ts';

const ICON = '<svg id="Logo Mark" viewBox="0 0 12 12"><rect width="12" height="12"/></svg>';

test('same id from two files becomes one symbol', () => {
  const icons = [parseIcon(ICON, 'logo-a.svg'), parseIcon(ICON, 'logo-b.svg')];
  const sprite = renderSprite(icons);
  assert.equal(sprite.match(/<symbol/g)?.length, 1);
  assert.match(sprite, /id="logo-mark"/);
});

test('no-dedupe keeps both symbols', () => {
  const icons = [parseIcon(ICON, 'logo-a.svg'), parseIcon(ICON, 'logo-b.svg')];
  const sprite = renderSprite(icons, { dedupe: false });
  assert.equal(sprite.match(/<symbol/g)?.length, 2);
});
