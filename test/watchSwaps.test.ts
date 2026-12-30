import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { askWatch, readBlock, type Filter } from '../src/interactive/watchSwaps.ts';
import { answer } from './prompts.ts';
import { swapRow, swapTransaction } from './tzkt.ts';
import wallets from './wallets.json' with { type: 'json' };

const secretKey = wallets[0]?.hd.secretKey ?? '';

const read = (filter: Partial<Filter> = {}) => {
  const lines: string[] = [];
  const caught = readBlock([swapTransaction()], {
    filter: {
      minPrice: 0, maxPrice: 999999, minEditions: 1, maxEditions: 999999, ...filter,
    },
    secretKey,
  }, (line) => lines.push(line));
  return { id: caught?.swap.id, lines };
};

describe('swaps in a block', () => {
  it('prints every Objkt by default', () => {
    assert.deepEqual(read(), {
      id: 246454,
      lines: ['  2026-12-30T08:39:01Z 888182 swap  6.66 tez, 10 ed.'],
    });
  });

  it('includes the limits', () => {
    const { id } = read({
      minPrice: 6.66, maxPrice: 6.66, minEditions: 10, maxEditions: 10, objktId: '888182',
    });

    assert.equal(id, 246454);
  });

  for (const [name, filter] of Object.entries({
    'above the maximum price': { maxPrice: 6 },
    'below the minimum price': { minPrice: 7 },
    'with too many editions': { maxEditions: 9 },
    'with too few editions': { minEditions: 11 },
    'of another Objkt': { objktId: '1' },
  })) {
    it(`skips a swap ${name}`, () => {
      assert.deepEqual(read(filter), { id: undefined, lines: [] });
    });
  }

  it('catches the matching swap when the block has others', () => {
    const other = swapTransaction({ diffs: [{ path: 'swaps', action: 'add_key', content: swapRow('1') }] });
    const caught = readBlock([other, swapTransaction()], {
      filter: {
        minPrice: 0, maxPrice: 999999, minEditions: 1, maxEditions: 999999, objktId: '888182',
      },
      secretKey,
    }, () => undefined);

    assert.equal(caught?.swap.id, 246454);
    assert.equal(caught.secretKey, secretKey);
  });
});

describe('watch questions', () => {
  const limits: [string, string][] = [['Lower', ''], ['Upper', '5.5'], ['Minimum', ''], ['Maximum', '3']];
  const filter = {
    minPrice: 0, maxPrice: 5.5, minEditions: 1, maxEditions: 3,
  };

  it('watches every Objkt by default and buys nothing', async () => {
    const { result } = await answer(askWatch, [...limits, ['Which Objkt', '']]);

    assert.deepEqual(result, { filter });
  });

  it('buys only when the user confirms twice', async () => {
    const { result, screen } = await answer(askWatch, [
      ...limits, ['Which Objkt', '888182'], ['want to auto collect', 'y'], ['Secret Key', secretKey], ['really want', 'y'],
    ]);

    assert.deepEqual(result, { filter: { ...filter, objktId: '888182' }, secretKey });
    assert.ok(!screen.includes(secretKey));
  });

  it('buys nothing when the user does not confirm', async () => {
    const watched = { filter: { ...filter, objktId: '888182' }, secretKey: undefined };
    const first = await answer(askWatch, [...limits, ['Which Objkt', '888182'], ['want to auto collect', '']]);
    const second = await answer(askWatch, [
      ...limits, ['Which Objkt', '888182'], ['want to auto collect', 'y'], ['Secret Key', secretKey], ['really want', ''],
    ]);

    assert.deepEqual(first.result, watched);
    assert.deepEqual(second.result, watched);
  });
});
