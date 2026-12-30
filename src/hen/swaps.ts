import { MARKETPLACES, OBJKT_ADDRESS, TZKT_API, type Marketplace } from '../config.ts';

const MUTEZ_PER_TEZ = 1_000_000;

// TzKT returns 100 rows by default and 10000 at most
const MAX_SWAPS = 10_000;

/** An offer to sell editions of an Objkt. */
export interface Swap {
  marketplace: Marketplace;
  id: number;
  objktId: string;
  /** Price of one edition in mutez. */
  price: number;
  editions: number;
  seller: string;
}

/** A row of the `swaps` table in a marketplace contract, as TzKT returns it. */
export interface SwapRow {
  key: string;
  value: {
    /** Token contract. The HEN marketplace only sells Objkts and leaves it out. */
    fa2?: string;
    issuer: string;
    objkt_id: string;
    objkt_amount: string;
    xtz_per_objkt: string;
  };
}

/** The fields that henmiss reads from a TzKT transaction. */
export interface Transaction {
  timestamp: string;
  status: string;
  target?: { address: string };
  diffs?: { path: string; action: string; content: SwapRow }[];
}

const marketplaces = Object.keys(MARKETPLACES) as Marketplace[];

export const formatTez = (mutez: number): string => String(mutez / MUTEZ_PER_TEZ);

/** Teia also sells tokens of other contracts, and their ids overlap with Objkt ids. */
const isObjkt = ({ value }: SwapRow): boolean => (value.fa2 ?? OBJKT_ADDRESS) === OBJKT_ADDRESS;

const toSwap = (marketplace: Marketplace, { key, value }: SwapRow): Swap => ({
  marketplace,
  id: Number(key),
  objktId: value.objkt_id,
  price: Number(value.xtz_per_objkt),
  editions: Number(value.objkt_amount),
  seller: value.issuer,
});

const fetchMarketplaceSwaps = async (marketplace: Marketplace, objktId: string): Promise<Swap[]> => {
  const query = new URLSearchParams({
    active: 'true',
    'value.objkt_id': objktId,
    limit: String(MAX_SWAPS),
  });
  const response = await fetch(`${TZKT_API}/contracts/${MARKETPLACES[marketplace]}/bigmaps/swaps/keys?${query}`);
  if (!response.ok) {
    throw new Error(`TzKT responded with HTTP ${response.status}`);
  }

  const rows = await response.json() as SwapRow[];
  return rows
    .filter(isObjkt)
    .map((row) => toSwap(marketplace, row))
    .filter(({ editions }) => editions > 0);
};

/** Fetches the swaps of an Objkt that are for sale now, cheapest first. */
export const fetchObjktSwaps = async (objktId: string): Promise<Swap[]> => {
  const swaps = await Promise.all(marketplaces.map((name) => fetchMarketplaceSwaps(name, objktId)));
  return swaps.flat().sort((a, b) => a.price - b.price);
};

/** Reads the new swap from a transaction, if it created one. */
export const parseSwap = ({ status, target, diffs }: Transaction): Swap | undefined => {
  const marketplace = marketplaces.find((name) => MARKETPLACES[name] === target?.address);
  const added = diffs?.find(({ path, action }) => path === 'swaps' && action === 'add_key');

  if (status !== 'applied' || !marketplace || !added || !isObjkt(added.content)) {
    return undefined;
  }
  return toSwap(marketplace, added.content);
};
