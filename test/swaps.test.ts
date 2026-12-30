import assert from 'node:assert/strict';
import { afterEach, describe, it, mock } from 'node:test';
import { MARKETPLACES, OBJKT_ADDRESS } from '../src/config.ts';
import { fetchObjktSwaps, formatTez, parseSwap, type SwapRow } from '../src/hen/swaps.ts';
import { OTHER_TOKEN, SELLER, swapRow, swapTransaction } from './tzkt.ts';

/** Serves the swaps that TzKT holds for each marketplace contract. */
const serveTzkt = (rows: Record<string, SwapRow[]>, status = 200): URLSearchParams[] => {
  const requests: URLSearchParams[] = [];
  mock.method(globalThis, 'fetch', (url: string) => {
    const { pathname, searchParams } = new URL(url);
    requests.push(searchParams);
    return Promise.resolve(Response.json(rows[pathname.split('/')[3] ?? ''] ?? [], { status }));
  });
  return requests;
};

describe('swaps of an Objkt', () => {
  afterEach(() => { mock.restoreAll(); });

  it('returns the swaps of both marketplaces, cheapest first', async () => {
    serveTzkt({
      [MARKETPLACES.HEN]: [swapRow('1787308', { xtz_per_objkt: '10000000' })],
      [MARKETPLACES.Teia]: [swapRow('246455', { fa2: OBJKT_ADDRESS, objkt_amount: '3', xtz_per_objkt: '9000000' })],
    });

    assert.deepEqual(await fetchObjktSwaps('605576'), [
      {
        marketplace: 'Teia', id: 246455, objktId: '605576', price: 9000000, editions: 3, seller: SELLER,
      },
      {
        marketplace: 'HEN', id: 1787308, objktId: '605576', price: 10000000, editions: 1, seller: SELLER,
      },
    ]);
  });

  it('asks for the active swaps of the Objkt only', async () => {
    const requests = serveTzkt({});

    await fetchObjktSwaps('605576');

    assert.deepEqual(requests.map((query) => Object.fromEntries(query)), Array(2).fill({
      active: 'true', 'value.objkt_id': '605576', limit: '10000',
    }));
  });

  it('skips sold out swaps and tokens of other contracts with the same id', async () => {
    serveTzkt({
      [MARKETPLACES.HEN]: [swapRow('1', { objkt_amount: '0' }), swapRow('2')],
      [MARKETPLACES.Teia]: [swapRow('3', { fa2: OTHER_TOKEN }), swapRow('4', { fa2: OBJKT_ADDRESS })],
    });

    assert.deepEqual((await fetchObjktSwaps('605576')).map(({ id }) => id), [2, 4]);
  });

  it('fails when TzKT responds with an error', async () => {
    serveTzkt({}, 503);

    await assert.rejects(fetchObjktSwaps('605576'), /503/);
  });
});

describe('swap transactions', () => {
  it('reads a swap on Teia', () => {
    assert.deepEqual(parseSwap(swapTransaction()), {
      marketplace: 'Teia', id: 246454, objktId: '888182', price: 6660000, editions: 10, seller: SELLER,
    });
  });

  it('reads a swap on HEN, which names no token contract', () => {
    const swap = parseSwap(swapTransaction({
      target: { address: MARKETPLACES.HEN },
      diffs: [{ path: 'swaps', action: 'add_key', content: swapRow('7') }],
    }));

    assert.equal(swap?.marketplace, 'HEN');
    assert.equal(swap.id, 7);
  });

  for (const [name, override] of Object.entries({
    'another marketplace': { target: { address: 'KT1WvzYHCNBvDSdwafTHv7nJ1dWmZ8GCYuuC' } },
    'a token of another contract': {
      diffs: [{ path: 'swaps', action: 'add_key', content: swapRow('7', { fa2: OTHER_TOKEN }) }],
    },
    'a failed transaction': { status: 'failed' },
    'a collect': { diffs: [{ path: 'swaps', action: 'update_key', content: swapRow('7') }] },
  })) {
    it(`ignores ${name}`, () => {
      assert.equal(parseSwap(swapTransaction(override)), undefined);
    });
  }

  it('ignores plain transfers', () => {
    assert.equal(parseSwap({ timestamp: '', status: 'applied', target: { address: SELLER } }), undefined);
  });
});

it('formats mutez as tez', () => {
  assert.equal(formatTez(300000), '0.3');
});
