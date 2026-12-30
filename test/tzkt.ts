import type { SwapRow, Transaction } from '../src/hen/swaps.ts';
import { MARKETPLACES, OBJKT_ADDRESS } from '../src/config.ts';

export const SELLER = 'tz1VGZPvqytFVAoSAsM8VrUveJdL3PpVy6K9';
export const OTHER_TOKEN = 'KT1LjmAdYQCLBjwv4S2oFkEzyHVkomAf5MrW';

export const swapRow = (key: string, value: Partial<SwapRow['value']> = {}): SwapRow => ({
  key,
  value: {
    issuer: SELLER, objkt_id: '605576', objkt_amount: '1', xtz_per_objkt: '1000000', ...value,
  },
});

/** A swap of 10 editions of Objkt 888182 at 6.66 tez on Teia. */
export const swapTransaction = (override: Partial<Transaction> = {}): Transaction => ({
  timestamp: '2026-12-30T08:39:01Z',
  status: 'applied',
  target: { address: MARKETPLACES.Teia },
  diffs: [{
    path: 'swaps',
    action: 'add_key',
    content: swapRow('246454', {
      fa2: OBJKT_ADDRESS, objkt_id: '888182', objkt_amount: '10', xtz_per_objkt: '6660000',
    }),
  }],
  ...override,
});
