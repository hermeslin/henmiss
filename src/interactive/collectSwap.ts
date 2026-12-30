import { input, select } from '@inquirer/prompts';
import { confirmOperation, sendCollect, type OperationStatus } from '../hen/smartContract.ts';
import { fetchObjktSwaps, formatTez, type Swap } from '../hen/swaps.ts';
import { askSecretKey, askToRetry, print, retry, showProgress } from '../utils/terminal.ts';

export interface CollectResult {
  hash: string;
  status: OperationStatus;
}

export const formatSwap = ({ price, editions, seller, marketplace }: Swap): string => (
  `${formatTez(price)} TEZ, ${editions} ed., from ${seller}, on ${marketplace}`
);

/** Returns undefined when no transaction was sent and the user gives up. */
export const collect = async (
  swap: Swap,
  secretKey: string,
  askAgain = askToRetry('send the transaction'),
): Promise<CollectResult | undefined> => {
  const hash = await retry(
    () => showProgress('Sending the transaction', () => sendCollect(swap, secretKey)),
    askAgain,
  );
  if (hash === undefined) {
    return undefined;
  }

  // not inside the retry, because sending again after this point could pay twice
  const status = await showProgress('Confirming the transaction', () => confirmOperation(hash));
  return { hash, status };
};

export const printCollectResult = (objktId: string, { hash, status }: CollectResult): void => {
  if (status === 'applied') {
    print('green', `Hooray! You collected Objkt ${objktId}.`);
  } else if (status === 'failed') {
    print('red', `The transaction failed, you did not collect Objkt ${objktId}.`);
  } else {
    print('yellow', 'The transaction is sent but not confirmed yet, check it before you collect again.');
  }
  print('green', `Here is your transaction: https://tzkt.io/${hash}`);
};

const askSwap = async (objktId: string): Promise<Swap | undefined> => {
  const swaps = await retry(
    () => showProgress('Fetching the swaps', () => fetchObjktSwaps(objktId)),
    askToRetry('fetch the swaps'),
  );
  if (!swaps) {
    return undefined;
  }

  return select<Swap | undefined>({
    message: 'Which price would you prefer?',
    choices: [
      { name: 'Choose another Objkt', value: undefined },
      ...swaps.map((swap) => ({ name: formatSwap(swap), value: swap, short: `${formatTez(swap.price)} TEZ` })),
      ...(swaps.length === 0 ? [{ name: 'Not for sale', value: undefined, disabled: true }] : []),
    ],
  });
};

export default async (): Promise<void> => {
  for (;;) {
    const objktId = await input({
      message: 'Which Objkt do you want to buy?',
      validate: (value) => /^\d+$/.test(value) || 'Please enter a number',
    });
    const swap = await askSwap(objktId);
    const result = swap && await collect(swap, await askSecretKey());

    if (result) {
      printCollectResult(objktId, result);
      return;
    }
  }
};
