import { existsSync } from 'node:fs';

if (existsSync('.env')) {
  process.loadEnvFile();
}

export const RPC_NODE = process.env.TEZOS_RPC_NODE || 'https://rpc.tzkt.io/mainnet';
export const TZKT_API = process.env.TEZOS_TZKT_API_SERVER || 'https://api.tzkt.io/v1';

export const OBJKT_ADDRESS = 'KT1RJ6PbjHpwc3M5rw5s2Nbmefwbuwbdxton';

/** The contracts that sell HEN Objkts. */
export const MARKETPLACES = {
  HEN: 'KT1HbQepzV1nVGg8QVznG7z4RcHseD5kwqBn',
  Teia: 'KT1PHubm9HtyQEJ4BBpMTVomq6mhbfNZ9z5w',
} as const;

export type Marketplace = keyof typeof MARKETPLACES;
