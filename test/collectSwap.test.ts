import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, it, mock } from 'node:test';
import { TezosToolkit } from '@taquito/taquito';
import { MARKETPLACES } from '../src/config.ts';
import type { Swap } from '../src/hen/swaps.ts';
import { collect, formatSwap } from '../src/interactive/collectSwap.ts';
import { SELLER } from './tzkt.ts';
import wallets from './wallets.json' with { type: 'json' };

const swap: Swap = {
  marketplace: 'Teia', id: 246454, objktId: '888182', price: 6660000, editions: 10, seller: SELLER,
};
const secretKey = wallets[0]?.hd.secretKey ?? '';

/** Stands in for the Tezos node and records the transactions that it receives. */
const connectNode = (inject = () => Promise.resolve({ hash: 'opHash' })) => {
  const transactions: unknown[] = [];
  mock.getter(TezosToolkit.prototype, 'contract', () => ({
    at: (address: string) => Promise.resolve({
      methodsObject: {
        collect: (id: number) => ({
          send: ({ amount, mutez }: { amount: number; mutez: boolean }) => {
            transactions.push({
              address, id, amount, mutez,
            });
            return inject();
          },
        }),
      },
    }),
  }));
  return transactions;
};

/** TzKT answers true, false, or 204 while the operation is not in a block. The last answer repeats. */
const serveStatus = (...answers: (boolean | null | Error)[]) => {
  mock.method(globalThis, 'fetch', () => {
    const answer = answers.length > 1 ? answers.shift() : answers[0];
    if (answer instanceof Error) {
      return Promise.reject(answer);
    }
    return Promise.resolve(answer === null ? new Response(null, { status: 204 }) : Response.json(answer));
  });
};

/** Lets the time pass until the task ends. */
const finish = async <T>(task: Promise<T>): Promise<T> => {
  const clock = setInterval(() => { mock.timers.tick(1000); }, 0);
  try {
    return await task;
  } finally {
    clearInterval(clock);
  }
};

describe('collect a swap', () => {
  beforeEach(() => { mock.timers.enable({ apis: ['setTimeout'] }); });
  afterEach(() => {
    mock.timers.reset();
    mock.restoreAll();
  });

  for (const marketplace of ['HEN', 'Teia'] as const) {
    it(`pays the price to the ${marketplace} contract that holds the swap`, async () => {
      const transactions = connectNode();
      serveStatus(true);

      assert.deepEqual(await finish(collect({ ...swap, marketplace }, secretKey)), { hash: 'opHash', status: 'applied' });
      assert.deepEqual(transactions, [{
        address: MARKETPLACES[marketplace], id: 246454, amount: 6660000, mutez: true,
      }]);
    });
  }

  it('waits until the transaction is in a block', async () => {
    connectNode();
    serveStatus(null, new Error('network'), true);

    assert.deepEqual(await finish(collect(swap, secretKey)), { hash: 'opHash', status: 'applied' });
  });

  it('reports a transaction that fails on chain', async () => {
    connectNode();
    serveStatus(false);

    assert.deepEqual(await finish(collect(swap, secretKey)), { hash: 'opHash', status: 'failed' });
  });

  it('pays once and does not ask again when the confirmation never arrives', async () => {
    const transactions = connectNode();
    const askAgain = mock.fn(() => Promise.resolve(true));
    serveStatus(null);

    assert.deepEqual(await finish(collect(swap, secretKey, askAgain)), { hash: 'opHash', status: 'unknown' });
    assert.equal(transactions.length, 1);
    assert.equal(askAgain.mock.callCount(), 0);
  });

  it('sends again only when the node rejects the transaction and the user agrees', async () => {
    const answers = [Promise.reject(new Error('rejected')), Promise.resolve({ hash: 'opHash' })];
    const transactions = connectNode(() => answers.shift() ?? Promise.reject(new Error('too many')));
    serveStatus(true);

    assert.deepEqual(
      await finish(collect(swap, secretKey, () => Promise.resolve(true))),
      { hash: 'opHash', status: 'applied' },
    );
    assert.equal(transactions.length, 2);
  });

  it('stops when the user does not want to send again', async () => {
    const transactions = connectNode(() => Promise.reject(new Error('rejected')));

    assert.equal(await finish(collect(swap, secretKey, () => Promise.resolve(false))), undefined);
    assert.equal(transactions.length, 1);
  });
});

it('shows the price, the seller and the marketplace in the menu', () => {
  assert.equal(formatSwap(swap), `6.66 TEZ, 10 ed., from ${SELLER}, on Teia`);
});
