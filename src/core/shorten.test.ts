import { describe, expect, it } from 'vitest';
import { MAX_LENGTH, shorten } from './shorten.ts';

// @verifies SPEC-TITLE-001 SPEC-TITLE-002
describe('UT-SHORTEN 題を縮める', () => {
  it('上限までの題は、そのまま返す', () => {
    expect(shorten('あ'.repeat(MAX_LENGTH))).toBe('あ'.repeat(MAX_LENGTH));
  });

  it('上限を超える題は、終わりを … にして上限に収める', () => {
    expect(shorten('あ'.repeat(MAX_LENGTH + 1))).toBe(`${'あ'.repeat(MAX_LENGTH - 1)}…`);
  });

  it('前後の空白を除く', () => {
    expect(shorten('  題  ')).toBe('題');
  });
});

// @verifies SPEC-TITLE-003
describe('UT-SHORTENTWICE 題を 2 回縮める', () => {
  it.each([
    ['空の題', ''],
    ['短い題', '題'],
    ['長い題', 'あ'.repeat(100)],
    ['絵文字の題', '🍣'.repeat(100)],
  ])('%sは、もう変わらない', (_name, title) => {
    expect(shorten(shorten(title))).toBe(shorten(title));
  });
});
