import bigInt from 'big-integer';
import { mutez2Tez } from '../../utils/tezos';
import config from '../../config';

/**
 *
 * @param {string} marketplaceAddress
 * @returns {string}
 */
const marketplaceName = (marketplaceAddress) => (
  Object.entries(config.hen.marketplaces)
    .find(([, address]) => address === marketplaceAddress)[0]
);

/**
 * Format collectable swap data, cheapest first
 *
 * @param {array} swaps
 * @returns {array}
 */
export default (swaps) => (
  [...swaps]
    .sort((a, b) => bigInt(a.price).compare(b.price))
    .map((swap) => {
      const {
        marketplaceAddress, price, amount, seller,
      } = swap;

      return {
        name: `${mutez2Tez(price)} TEZ, ${amount} ed., from ${seller}, on ${marketplaceName(marketplaceAddress)}`,
        value: swap,
        short: `${mutez2Tez(price)} TEZ`,
      };
    })
);
