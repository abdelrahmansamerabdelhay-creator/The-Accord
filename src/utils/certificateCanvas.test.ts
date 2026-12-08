import test from 'node:test';
import assert from 'node:assert/strict';
import { wrapTextByWidth } from './certificateCanvas';

test('wrapTextByWidth wraps sentences cleanly within maxWidth', () => {
  const measure = (text: string) => text.length * 10;
  const lines = wrapTextByWidth(
    'Certificate of Parliamentary Admission for solar robotics builders',
    220,
    measure,
  );
  assert.deepEqual(lines, [
    'Certificate of',
    'Parliamentary',
    'Admission for solar',
    'robotics builders',
  ]);
});

test('wrapTextByWidth handles empty text and extra-long single tokens safely', () => {
  const measure = (text: string) => text.length * 10;
  assert.deepEqual(wrapTextByWidth('   ', 200, measure), []);
  assert.deepEqual(wrapTextByWidth('ABCDEFGHIJKLMN', 50, measure), ['ABCDE', 'FGHIJ', 'KLMN']);
});
