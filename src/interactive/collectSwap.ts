import { confirm, input, select } from '@inquirer/prompts';
import { confirmOperation, sendCollect, type OperationStatus } from '../hen/smartContract.ts';
import { fetchObjktSwaps, formatTez, type Swap } from '../hen/swaps.ts';
import {
  askSecretKey, print, retry, showProgress,
} from '../utils/terminal.ts';

export interface CollectResult {
  hash: string;
  status: OperationStatus;
}

const formatSwap = ({ price, editions, seller, marketplace }: Swap): string => (
  `${formatTez(price)} TEZ, ${editions} ed., from ${seller}, on ${marketplace}`
);

// The node can accept a transaction and lose the connection before it answers
const askToSendAgain = async (): Promise<boolean> => confirm({
  message: 'Sending failed. Check your wallet first, because the transaction may still arrive. Send it again?',
  default: false,
});

/** Returns undefined when no transaction was sent and the user gives up. */
export const collect = async (
  swap: Swap,
  secretKey: string,
  askAgain = askToSendAgain,
): Promise<CollectResult | undefined> => {
  const hash = await retry(
    () => showProgress('Sending the transaction', () => sendCollect(swap, secretKey)),
    askAgain,
  );
  if (hash === undefined) {
    return undefined;
  }

  print('green', `The transaction is sent: https://tzkt.io/${hash}`);
  // not inside the retry, because sending again after this point could pay twice
  const status = await showProgress('Confirming the transaction', () => confirmOperation(hash));
  return { hash, status };
};

export const printCollectResult = (objktId: string, { status }: CollectResult): void => {
  if (status === 'applied') {
    print('green', `Hooray! You collected Objkt ${objktId}.`);
  } else if (status === 'failed') {
    print('red', `The transaction failed, you did not collect Objkt ${objktId}.`);
  } else {
    print('yellow', 'The transaction is not confirmed yet, check it before you collect again.');
  }
};

const askSwap = async (objktId: string): Promise<Swap | undefined> => {
  const swaps = await retry(
    () => showProgress('Fetching the swaps', () => fetchObjktSwaps(objktId)),
    () => confirm({ message: 'Fetching failed, try again?', default: true }),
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
