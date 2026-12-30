import { fetchObjktSwaps } from '../../src/hen/swaps';

const HEN = 'KT1HbQepzV1nVGg8QVznG7z4RcHseD5kwqBn';
const TEIA = 'KT1PHubm9HtyQEJ4BBpMTVomq6mhbfNZ9z5w';
const OBJKT = 'KT1RJ6PbjHpwc3M5rw5s2Nbmefwbuwbdxton';
const SELLER = 'tz1VGZPvqytFVAoSAsM8VrUveJdL3PpVy6K9';

const row = (key, value) => ({
  key,
  value: {
    issuer: SELLER, objkt_id: '605576', objkt_amount: '1', xtz_per_objkt: '1000000', ...value,
  },
});

// Serves the swaps that TzKT holds for each marketplace contract.
const serveTzkt = (rowsByMarketplace, status = 200) => {
  const requests = [];
  global.fetch = async (url) => {
    const { pathname, searchParams } = new URL(url);
    requests.push(searchParams);
    const address = pathname.split('/')[3];
    return {
      ok: status === 200,
      status,
      json: async () => rowsByMarketplace[address] ?? [],
    };
  };
  return requests;
};

describe('swaps of an Objkt', () => {
  it('returns the swaps of both marketplaces with their contract', async () => {
    serveTzkt({
      [HEN]: [row('1787308')],
      [TEIA]: [row('246455', { fa2: OBJKT, objkt_amount: '3', xtz_per_objkt: '4000000' })],
    });

    await expect(fetchObjktSwaps('605576')).resolves.toStrictEqual([
      {
        marketplaceAddress: HEN, swapId: '1787308', price: '1000000', amount: '1', seller: SELLER,
      },
      {
        marketplaceAddress: TEIA, swapId: '246455', price: '4000000', amount: '3', seller: SELLER,
      },
    ]);
  });

  it('asks for the active swaps of the Objkt only', async () => {
    const requests = serveTzkt({});

    await fetchObjktSwaps('605576');

    expect(requests).toHaveLength(2);

    requests.forEach((query) => {
      expect(query.get('active')).toBe('true');
      expect(query.get('value.objkt_id')).toBe('605576');
      expect(query.get('limit')).toBe('10000');
    });
  });

  it('skips sold out swaps', async () => {
    serveTzkt({ [HEN]: [row('1', { objkt_amount: '0' }), row('2')] });

    const swaps = await fetchObjktSwaps('605576');

    expect(swaps.map(({ swapId }) => swapId)).toStrictEqual(['2']);
  });

  it('skips tokens of other contracts that share the Objkt id', async () => {
    serveTzkt({
      [TEIA]: [row('1', { fa2: 'KT1LjmAdYQCLBjwv4S2oFkEzyHVkomAf5MrW' }), row('2', { fa2: OBJKT })],
    });

    const swaps = await fetchObjktSwaps('605576');

    expect(swaps.map(({ swapId }) => swapId)).toStrictEqual(['2']);
  });

  it('fails when TzKT responds with an error', async () => {
    serveTzkt({}, 503);

    await expect(fetchObjktSwaps('605576')).rejects.toThrow('503');
  });
});
