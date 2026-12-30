import config from '../../config';
import { isObjkt } from '../swaps';

/**
 *
 * @param {*} operations
 * @returns
 */
export const parseSwapdata = (operations) => (
  operations.filter((operation) => {
    const {
      parameter, status, diffs, target,
    } = operation;

    if (!parameter || !parameter.entrypoint || !diffs || !target) {
      return false;
    }

    return Object.values(config.hen.marketplaces).includes(target.address)
      && parameter.entrypoint === 'swap'
      && isObjkt(parameter.value)
      && status === 'applied'
      && diffs[0]?.path === 'swaps'
      && diffs[0]?.action === 'add_key';
  }).map((operation) => {
    const {
      parameter: {
        entrypoint,
        value: { objkt_id: objktId },
      },
      status, diffs, timestamp, target,
    } = operation;
    const {
      content: {
        key,
        value: {
          objkt_amount: objktAmount,
          xtz_per_objkt: xtzPerObjkt,
        },
      },
    } = diffs[0];

    return {
      entrypoint,
      marketplaceAddress: target.address,
      objktId,
      status,
      swapId: key,
      objktAmount,
      xtzPerObjkt,
      timestamp,
    };
  })
);

export default parseSwapdata;
