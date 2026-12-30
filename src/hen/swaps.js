import config from '../config/index';

const { tzktApiServer } = config.tezos;
const { objktAddress, marketplaces } = config.hen;

// TzKT returns 100 rows by default and 10000 at most
const MAX_SWAPS = 10000;

/**
 * The Teia marketplace also sells tokens of other contracts, and their ids overlap with Objkt ids.
 * The HEN marketplace only sells Objkts and stores no token contract.
 *
 * @param {Object} value swap value in the marketplace storage or in the swap parameter
 * @returns {boolean}
 */
export const isObjkt = ({ fa2 }) => fa2 === undefined || fa2 === objktAddress;

/**
 *
 * @param {string} marketplaceAddress
 * @param {string} objktId
 * @returns {Array}
 */
const fetchMarketplaceSwaps = async (marketplaceAddress, objktId) => {
  const query = new URLSearchParams({
    active: true,
    'value.objkt_id': objktId,
    limit: MAX_SWAPS,
  });
  const response = await fetch(`${tzktApiServer}/contracts/${marketplaceAddress}/bigmaps/swaps/keys?${query}`);
  if (!response.ok) {
    throw new Error(`TzKT responded with HTTP ${response.status}`);
  }

  const swaps = await response.json();
  return swaps
    .filter(({ value }) => isObjkt(value) && value.objkt_amount !== '0')
    .map(({ key, value }) => ({
      marketplaceAddress,
      swapId: key,
      price: value.xtz_per_objkt,
      amount: value.objkt_amount,
      seller: value.issuer,
    }));
};

/**
 * Fetch the swaps of an Objkt that can be collected now
 *
 * @param {string} objktId
 * @returns {Array}
 */
export const fetchObjktSwaps = async (objktId) => {
  const swaps = await Promise.all(
    Object.values(marketplaces).map((address) => fetchMarketplaceSwaps(address, objktId)),
  );
  return swaps.flat();
};
