import { globSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';
import { MAX_LENGTH } from '../../src/core/shorten.ts';
import type { Group } from '../tools/trace.ts';

// @verifies SPEC-ARCH-002
describe('UT-CONSTANT 仕様の定数', () => {
  it('コードの値と同じ', () => {
    const groups = globSync('spec/usdm/*.yaml').map(
      (file): Group => parse(readFileSync(file, 'utf8')),
    );
    const written = groups.flatMap((g) => (g.parameters ?? []).map((p) => [p.name, p.value]));
    expect(Object.fromEntries(written)).toEqual({
      max_length: MAX_LENGTH,
    });
  });
});
