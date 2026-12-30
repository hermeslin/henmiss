import { parseSwapdata } from '../../../src/hen/format/operation';

const HEN = 'KT1HbQepzV1nVGg8QVznG7z4RcHseD5kwqBn';
const TEIA = 'KT1PHubm9HtyQEJ4BBpMTVomq6mhbfNZ9z5w';
const OBJKT = 'KT1RJ6PbjHpwc3M5rw5s2Nbmefwbuwbdxton';

// The fields that henmiss reads from a TzKT swap transaction.
const swapOperation = ({
  address = TEIA, fa2 = OBJKT, status = 'applied', entrypoint = 'swap',
} = {}) => {
  const value = {
    objkt_id: '888182', objkt_amount: '10', xtz_per_objkt: '6660000', ...(fa2 && { fa2 }),
  };
  return {
    timestamp: '2026-12-30T08:39:01Z',
    status,
    target: { address },
    parameter: { entrypoint, value },
    diffs: [{ path: 'swaps', action: 'add_key', content: { key: '246454', value } }],
  };
};

describe('swap transactions in a block', () => {
  it('reads a swap on the Teia marketplace', () => {
    expect(parseSwapdata([swapOperation()])).toStrictEqual([{
      entrypoint: 'swap',
      marketplaceAddress: TEIA,
      objktId: '888182',
      status: 'applied',
      swapId: '246454',
      objktAmount: '10',
      xtzPerObjkt: '6660000',
      timestamp: '2026-12-30T08:39:01Z',
    }]);
  });

  it('reads a swap on the HEN marketplace, which names no token contract', () => {
    const [swap] = parseSwapdata([swapOperation({ address: HEN, fa2: null })]);

    expect(swap.marketplaceAddress).toBe(HEN);
    expect(swap.objktId).toBe('888182');
  });

  it.each([
    ['another marketplace', { address: 'KT1WvzYHCNBvDSdwafTHv7nJ1dWmZ8GCYuuC' }],
    ['a token of another contract', { fa2: 'KT1LjmAdYQCLBjwv4S2oFkEzyHVkomAf5MrW' }],
    ['a failed transaction', { status: 'failed' }],
    ['a collect', { entrypoint: 'collect' }],
  ])('ignores %s', (_, override) => {
    expect(parseSwapdata([swapOperation(override)])).toStrictEqual([]);
  });

  it('ignores plain transfers', () => {
    expect(parseSwapdata([{ status: 'applied', target: { address: TEIA } }])).toStrictEqual([]);
  });
});
