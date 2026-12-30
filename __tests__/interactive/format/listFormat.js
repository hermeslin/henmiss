import listFormat from '../../../src/interactive/format/listFormat';

const swap = (price, marketplaceAddress) => ({
  marketplaceAddress, swapId: '1', price, amount: '2', seller: 'tz1VGZPvqytFVAoSAsM8VrUveJdL3PpVy6K9',
});

const onHen = swap('10000000', 'KT1HbQepzV1nVGg8QVznG7z4RcHseD5kwqBn');
const onTeia = swap('9000000', 'KT1PHubm9HtyQEJ4BBpMTVomq6mhbfNZ9z5w');

describe('price menu', () => {
  it('lists the cheapest swap first and names its marketplace', () => {
    expect(listFormat([onHen, onTeia]).map(({ name }) => name)).toStrictEqual([
      '9 TEZ, 2 ed., from tz1VGZPvqytFVAoSAsM8VrUveJdL3PpVy6K9, on Teia',
      '10 TEZ, 2 ed., from tz1VGZPvqytFVAoSAsM8VrUveJdL3PpVy6K9, on HEN',
    ]);
  });

  it('selects the swap itself', () => {
    expect(listFormat([onTeia])[0].value).toStrictEqual(onTeia);
  });
});
