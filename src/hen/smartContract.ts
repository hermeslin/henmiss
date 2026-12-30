import { InMemorySigner } from '@taquito/signer';
import { TezosToolkit } from '@taquito/taquito';
import { MARKETPLACES, RPC_NODE, TZKT_API } from '../config.ts';
import type { Swap } from './swaps.ts';

const POLL_INTERVAL_MS = 2000;
const MAX_POLLS = 90;

export type OperationStatus = 'applied' | 'failed' | 'unknown';

/** Buys one edition and returns the operation hash. */
export const sendCollect = async (swap: Swap, secretKey: string): Promise<string> => {
  const tezos = new TezosToolkit(RPC_NODE);
  tezos.setProvider({ signer: await InMemorySigner.fromSecretKey(secretKey) });

  const contract = await tezos.contract.at(MARKETPLACES[swap.marketplace]);
  const { collect } = contract.methodsObject;
  if (!collect) {
    throw new Error(`The ${swap.marketplace} contract has no collect method`);
  }
  const operation = await collect(swap.id).send({
    amount: swap.price,
    mutez: true,
    storageLimit: 350,
  });
  return operation.hash;
};

const fetchStatus = async (hash: string): Promise<OperationStatus> => {
  try {
    const response = await fetch(`${TZKT_API}/operations/${hash}/status`);
    // TzKT answers 204 until the operation is in a block
    if (response.status !== 200) {
      return 'unknown';
    }
    return await response.json() === true ? 'applied' : 'failed';
  } catch {
    // the transaction is already sent, so a network error must not look like a failed collect
    return 'unknown';
  }
};

/** Waits until the operation is in a block, for up to about three minutes. */
export const confirmOperation = async (hash: string): Promise<OperationStatus> => {
  for (let poll = 1; poll < MAX_POLLS; poll += 1) {
    const status = await fetchStatus(hash);
    if (status !== 'unknown') {
      return status;
    }
    await new Promise((resolve) => { setTimeout(resolve, POLL_INTERVAL_MS); });
  }
  return fetchStatus(hash);
};
