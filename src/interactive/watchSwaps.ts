import { styleText } from 'node:util';
import { confirm, input } from '@inquirer/prompts';
import { formatTez, parseSwap, type Swap, type Transaction } from '../hen/swaps.ts';
import { watchTransactions } from '../hen/subscription.ts';
import { askSecretKey, line, print, showProgress } from '../utils/terminal.ts';
import { collect, printCollectResult } from './collectSwap.ts';

export interface Filter {
  /** Price limits in tez. */
  minPrice: number;
  maxPrice: number;
  minEditions: number;
  maxEditions: number;
  /** Undefined matches every Objkt. */
  objktId?: string | undefined;
}

const matches = (swap: Swap, filter: Filter): boolean => {
  const price = Number(formatTez(swap.price));

  return price >= filter.minPrice
    && price <= filter.maxPrice
    && swap.editions >= filter.minEditions
    && swap.editions <= filter.maxEditions
    && (filter.objktId === undefined || filter.objktId === swap.objktId);
};

/** Prints the matching swaps of a block and returns them. */
export const listSwaps = (
  transactions: Transaction[],
  filter: Filter,
  log: (text: string) => void,
): Swap[] => transactions.flatMap((transaction) => {
  const swap = parseSwap(transaction);
  if (!swap || !matches(swap, filter)) {
    return [];
  }
  log(`  ${transaction.timestamp} ${swap.objktId.padStart(6)} swap ${formatTez(swap.price).padStart(5)} tez, ${swap.editions} ed.`);
  return [swap];
});

const askNumber = async (message: string, initial: string, pattern: RegExp): Promise<number> => Number(await input({
  message,
  default: initial,
  validate: (value) => pattern.test(value) || 'Not the correct format',
}));

const askAutoCollect = async (objktId: string): Promise<string | undefined> => {
  if (!await confirm({ message: `Do you want to auto collect ${objktId}?`, default: false })) {
    return undefined;
  }
  const secretKey = await askSecretKey();
  const isSure = await confirm({
    message: `Do you really want to ${styleText('red', `auto collect ${objktId}`)}?`,
    default: false,
  });
  return isSure ? secretKey : undefined;
};

export default async (): Promise<void> => {
  const price = /^\d*\.?\d+$/;
  const integer = /^\d+$/;
  const filter: Filter = {
    minPrice: await askNumber('Lower bound price of swapped Objkt', '0', price),
    maxPrice: await askNumber('Upper bound price of swapped Objkt', '999999', price),
    minEditions: await askNumber('Minimum amount of Objkt editions', '1', integer),
    maxEditions: await askNumber('Maximum amount of Objkt editions', '999999', integer),
  };
  const objktId = String(await askNumber('Which Objkt do you want to watch? (0 for all)', '0', integer));
  if (objktId !== '0') {
    filter.objktId = objktId;
  }
  const secretKey = filter.objktId && await askAutoCollect(filter.objktId);

  const watching = `Watching swaps, ${styleText('green', 'Press Ctrl+C to exit')}`;
  const { swap, key } = await showProgress(watching, (log) => watchTransactions({
    onBlock: (level, transactions) => {
      log(line('green', `Latest block: ${level}`));
      const [first] = listSwaps(transactions, filter, log);
      return first && secretKey ? { swap: first, key: secretKey } : undefined;
    },
    onNotice: (notice) => {
      log(line('yellow', `${new Date().toISOString()} ${notice}`));
    },
  }));

  print('green', `Caught a swap of ${swap.objktId} for ${formatTez(swap.price)} tez, start sending the transaction.`);
  const result = await collect(swap, key);
  if (result) {
    printCollectResult(swap.objktId, result);
  }
};
