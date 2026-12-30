import { collect } from '../../src/interactive/collectSwap';
import { setSigner } from '../../src/utils/tezos';

jest.mock('../../src/utils/tezos');

// Stands in for the Tezos node and records the transactions that it receives.
const connectNode = () => {
  const transactions = [];
  setSigner.mockResolvedValue({
    contract: {
      at: async (address) => ({
        methods: {
          collect: (swapId) => ({
            send: async ({ amount, mutez }) => {
              transactions.push({
                address, swapId, amount, mutez,
              });
              return { hash: 'opHash', confirmation: async () => {} };
            },
          }),
        },
      }),
    },
  });
  return transactions;
};

describe('collect a swap', () => {
  it.each([
    ['HEN', 'KT1HbQepzV1nVGg8QVznG7z4RcHseD5kwqBn'],
    ['Teia', 'KT1PHubm9HtyQEJ4BBpMTVomq6mhbfNZ9z5w'],
  ])('pays the price to the %s contract that holds the swap', async (_, marketplaceAddress) => {
    const transactions = connectNode();

    const result = await collect({ marketplaceAddress, swapId: '246454', price: '6660000' }, 'edskFake');

    expect(result).toStrictEqual({ operationHash: 'opHash' });
    expect(transactions).toStrictEqual([{
      address: marketplaceAddress, swapId: 246454, amount: 6660000, mutez: true,
    }]);
  });
});
