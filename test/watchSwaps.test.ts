import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { listSwaps, type Filter } from '../src/interactive/watchSwaps.ts';
import { swapTransaction } from './tzkt.ts';

const watch = (filter: Partial<Filter> = {}) => {
  const lines: string[] = [];
  const swaps = listSwaps([swapTransaction()], {
    minPrice: 0, maxPrice: 999999, minEditions: 1, maxEditions: 999999, ...filter,
  }, (line) => lines.push(line));
  return { ids: swaps.map(({ id }) => id), lines };
};

describe('swaps in a block', () => {
  it('prints every Objkt by default', () => {
    assert.deepEqual(watch(), {
      ids: [246454],
      lines: ['  2026-12-30T08:39:01Z 888182 swap  6.66 tez, 10 ed.'],
    });
  });

  it('includes the limits', () => {
    const { ids } = watch({
      minPrice: 6.66, maxPrice: 6.66, minEditions: 10, maxEditions: 10, objktId: '888182',
    });

    assert.deepEqual(ids, [246454]);
  });

  for (const [name, filter] of Object.entries({
    'above the maximum price': { maxPrice: 6 },
    'below the minimum price': { minPrice: 7 },
    'with too many editions': { maxEditions: 9 },
    'with too few editions': { minEditions: 11 },
    'of another Objkt': { objktId: '1' },
  })) {
    it(`skips a swap ${name}`, () => {
      assert.deepEqual(watch(filter), { ids: [], lines: [] });
    });
  }
});
