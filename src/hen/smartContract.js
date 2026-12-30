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
 * number of confirmation to wait for
 *
 * @param {*} operation
 * @param {*} confirmation
 * @returns
 */
export const confirmTransaction = async (operation, confirmation = 1) => {
  await operation.confirmation(confirmation);
  return operation.hash;
};
