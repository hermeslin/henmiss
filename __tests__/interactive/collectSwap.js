import inquirer from 'inquirer';
import { collect } from '../../src/interactive/collectSwap';
import { setSigner } from '../../src/utils/tezos';

jest.mock('../../src/utils/tezos');

const HEN = 'KT1HbQepzV1nVGg8QVznG7z4RcHseD5kwqBn';
const TEIA = 'KT1PHubm9HtyQEJ4BBpMTVomq6mhbfNZ9z5w';
const swap = { marketplaceAddress: TEIA, swapId: '246454', price: '6660000' };

// Stands in for the Tezos node and records the transactions that it receives.
const connectNode = (inject = async () => ({ hash: 'opHash' })) => {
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
              return inject();
            },
          }),
        },
      }),
    },
  });
  return transactions;
};

// TzKT answers true, false, or 204 while the operation is not in a block.
const serveStatus = (...answers) => {
  global.fetch = async () => {
    const answer = answers.length > 1 ? answers.shift() : answers[0];
    if (answer instanceof Error) {
      throw answer;
    }
    return { status: answer === null ? 204 : 200, json: async () => answer };
  };
};

describe('collect a swap', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    // Accepts every default, the way a user who presses Enter does.
    jest.spyOn(inquirer, 'prompt').mockImplementation(async ([{ name, default: value }]) => ({ [name]: value }));
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it.each([['HEN', HEN], ['Teia', TEIA]])('pays the price to the %s contract that holds the swap', async (_, marketplaceAddress) => {
    const transactions = connectNode();
    serveStatus(true);

    await expect(collect({ ...swap, marketplaceAddress }, 'edskFake')).resolves.toStrictEqual({ operationHash: 'opHash', status: 'applied' });

    expect(transactions).toStrictEqual([{
      address: marketplaceAddress, swapId: 246454, amount: 6660000, mutez: true,
    }]);
  });

  it('waits until the transaction is in a block', async () => {
    connectNode();
    serveStatus(null, new Error('network'), true);

    const result = collect(swap, 'edskFake');
    await jest.advanceTimersByTimeAsync(10000);

    await expect(result).resolves.toStrictEqual({ operationHash: 'opHash', status: 'applied' });
  });

  it('reports a transaction that fails on chain', async () => {
    connectNode();
    serveStatus(false);

    await expect(collect(swap, 'edskFake')).resolves.toStrictEqual({ operationHash: 'opHash', status: 'failed' });
  });

  it('pays once when the confirmation never arrives', async () => {
    const transactions = connectNode();
    serveStatus(null);

    const result = collect(swap, 'edskFake');
    await jest.advanceTimersByTimeAsync(10 * 60 * 1000);

    await expect(result).resolves.toStrictEqual({ operationHash: 'opHash', status: 'unknown' });

    expect(transactions).toHaveLength(1);
  });

  it('sends again when the node rejects the transaction and the user agrees', async () => {
    const inject = jest.fn()
      .mockRejectedValueOnce(new Error('rejected'))
      .mockResolvedValueOnce({ hash: 'opHash' });
    const transactions = connectNode(inject);
    serveStatus(true);

    await expect(collect(swap, 'edskFake')).resolves.toStrictEqual({ operationHash: 'opHash', status: 'applied' });

    expect(transactions).toHaveLength(2);
  });
});
