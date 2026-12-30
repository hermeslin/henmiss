import config from '../config/index';
import { wait } from '../utils/time';

// milliseconds
const POLL_INTERVAL = 2000;

/**
 *
 * @param {*} message
 */
function HenException(message) {
  this.message = message;
  this.name = 'TezosException';
}

/**
 *
 * @param {*} tezos
 * @param {string} contractAddress
 * @returns
 */
export const initCollectContract = async (tezos, contractAddress) => {
  const contract = await tezos.contract.at(contractAddress);

  if (!Object.prototype.hasOwnProperty.call(contract.methods, 'collect')) {
    throw new HenException(`${contractAddress} not has collect method.`);
  }

  return contract;
};

/**
 *
 * @param {*} contract
 * @param {*} swapId
 * @param {*} price
 * @returns
 */
export const sendCollectTransaction = async (contract, swapId, price) => {
  const operation = await contract.methods.collect(parseFloat(swapId)).send({
    amount: parseFloat(price),
    mutez: true,
    storageLimit: 350,
  });

  return operation;
};

/**
 *
 * @param {string} operationHash
 * @returns {boolean|null} whether the operation succeeded, or null while it is not in a block
 */
const fetchOperationStatus = async (operationHash) => {
  try {
    const response = await fetch(`${config.tezos.tzktApiServer}/operations/${operationHash}/status`);
    return response.status === 200 ? await response.json() : null;
  } catch (error) {
    // the transaction is already sent, so a network error must not look like a failed collect
    return null;
  }
};

/**
 * Wait until the operation is in a block
 *
 * @param {string} operationHash
 * @param {number} polls
 * @returns {'applied'|'failed'|'unknown'}
 */
export const confirmTransaction = async (operationHash, polls = 90) => {
  const isApplied = await fetchOperationStatus(operationHash);
  if (isApplied !== null) {
    return isApplied ? 'applied' : 'failed';
  }
  if (polls <= 1) {
    return 'unknown';
  }

  await wait(POLL_INTERVAL);
  return confirmTransaction(operationHash, polls - 1);
};
