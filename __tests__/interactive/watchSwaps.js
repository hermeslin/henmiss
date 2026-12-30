import { listSwapData } from '../../src/interactive/watchSwaps';

const TEIA = 'KT1PHubm9HtyQEJ4BBpMTVomq6mhbfNZ9z5w';

// A block with one swap: 10 editions of Objkt 888182 at 6.66 tez.
const value = {
  fa2: 'KT1RJ6PbjHpwc3M5rw5s2Nbmefwbuwbdxton', objkt_id: '888182', objkt_amount: '10', xtz_per_objkt: '6660000',
};
const block = {
  state: 16463489,
  data: [{
    timestamp: '2026-12-30T08:39:01Z',
    status: 'applied',
    target: { address: TEIA },
    parameter: { entrypoint: 'swap', value },
    diffs: [{ path: 'swaps', action: 'add_key', content: { key: '246454', value } }],
  }],
};

const watch = ({
  price = ['0', '999999'], editions = ['1', '999999'], tokenId = '888182', catchLatestSwap = true,
} = {}) => {
  const lines = [];
  const caught = [];
  listSwapData(block, (swap) => caught.push(swap), (error) => { throw error; }, {
    ui: { log: { write: (line) => lines.push(line) } },
    filter: {
      priceRange: { minimum: price[0], maximum: price[1] },
      editionsRange: { minimum: editions[0], maximum: editions[1] },
      tokenId,
      catchLatestSwap,
    },
  });
  return { caught, printed: lines.some((line) => line.includes('888182 swap')) };
};

describe('watch a block', () => {
  it('catches the chosen Objkt with the contract, swap and price to pay', () => {
    const { caught, printed } = watch();

    expect(printed).toBe(true);
    expect(caught).toHaveLength(1);
    expect(caught[0]).toMatchObject({ marketplaceAddress: TEIA, swapId: '246454', xtzPerObjkt: '6660000' });
  });

  it.each([
    ['above the maximum price', { price: ['0', '6'] }],
    ['below the minimum price', { price: ['7', '999999'] }],
    ['with too many editions', { editions: ['1', '9'] }],
    ['with too few editions', { editions: ['11', '999999'] }],
    ['of another Objkt', { tokenId: '1' }],
  ])('skips a swap %s', (_, filter) => {
    expect(watch(filter)).toStrictEqual({ caught: [], printed: false });
  });

  it('prints every Objkt but buys none when no Objkt is chosen', () => {
    expect(watch({ tokenId: '0', catchLatestSwap: false })).toStrictEqual({ caught: [], printed: true });
  });
});
