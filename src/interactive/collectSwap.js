import inquirer from 'inquirer';
import moment from 'moment';
import chalk from 'chalk';
import { setSigner } from '../utils/tezos';
import {
  initCollectContract,
  sendCollectTransaction,
  confirmTransaction,
} from '../hen/smartContract';
import { fetchObjktSwaps } from '../hen/swaps';
import collectableSwaps from './format/listFormat';
import { startIndicator, stopIndicator } from '../utils/time';

/**
 *
 * @returns
 */
const questionToken = async () => {
  const answer = await inquirer.prompt([
    {
      type: 'input',
      name: 'tokenId',
      message: `What's Objkt do you want to buy?`,
      validate(tokenId) {
        return tokenId.match(/^\d+$/) ? true : 'Please enter a number';
      },
    },
  ]);

  return answer;
};

/**
 *
 * @param {*} tokenId
 * @param {*} ui
 * @returns
 */
const questionPrice = async (tokenId) => {
  const intervalId = startIndicator(`Fetching swap data.`);

  try {
    const swaps = collectableSwaps(await fetchObjktSwaps(tokenId));

    if (swaps.length <= 0) {
      swaps.push({
        name: `Not for sale`,
        value: null,
        disabled: `empty swaps`,
      });
    }

    // set the first option
    swaps.unshift({
      name: 'Choose another Objkt',
      value: 'start-over',
    });
    stopIndicator(intervalId);

    return await inquirer.prompt([
      {
        type: 'list',
        name: 'swapData',
        message: `Which price whould you prefer?`,
        choices: swaps,
      },
    ]);
  } catch (error) {
    stopIndicator(intervalId);

    const ui = new inquirer.ui.BottomBar();
    ui.log.write(`${chalk.red('>>')} ${(undefined === error.message) ? error : error.message}`);
    ui.close();

    const answer = await inquirer.prompt([
      {
        type: 'confirm',
        name: 'fetchSwapDataAgain',
        message: `Error happens, try to fetch again?`,
        default: true,
      },
    ]);

    if (answer.fetchSwapDataAgain === true) {
      const price = await questionPrice(tokenId);
      return price;
    }

    return {
      swapData: 'start-over',
    };
  }
};

/**
 *
 */
const questionSecretKey = async () => {
  const answer = await inquirer.prompt([
    {
      type: 'password',
      name: 'secretKey',
      message: `Enter your Secret Key`,
      mask: '*',
      validate(secretKey) {
        return secretKey.match(/^edsk\w+$/) ? true : 'Not the corrent format';
      },
    },
  ]);

  return answer;
};

/**
 *
 * @param {{marketplaceAddress: string, swapId: string, price: string}} swap
 * @param {*} secretKey
 * @returns {{operationHash: string, status: string}}
 */
export const collect = async (swap, secretKey) => {
  const { marketplaceAddress, swapId, price } = swap;
  const now = moment(new Date()).utc();
  let operationHash;
  let indicatorIntervalId = null;
  indicatorIntervalId = startIndicator(`Prepare the signer`, now);

  try {
    // set in menmory signer
    const Tezos = await setSigner(secretKey);
    stopIndicator(indicatorIntervalId, false);

    // get smart contract info
    indicatorIntervalId = startIndicator(`Initial the contract`, now);
    const contract = await initCollectContract(Tezos, marketplaceAddress);
    stopIndicator(indicatorIntervalId, false);

    // send the transaction
    indicatorIntervalId = startIndicator(`Sending the transaction`, now);
    ({ hash: operationHash } = await sendCollectTransaction(contract, swapId, price));
    stopIndicator(indicatorIntervalId, false);
  } catch (error) {
    stopIndicator(indicatorIntervalId);

    const ui = new inquirer.ui.BottomBar();
    ui.log.write(`${chalk.red('>>')} ${(undefined === error.message) ? error : error.message}`);
    ui.close();

    const answer = await inquirer.prompt([
      {
        type: 'confirm',
        name: 'sendTransactionAgain',
        message: `Error happens, try to send transaction again?`,
        default: true,
      },
    ]);

    if (answer.sendTransactionAgain === true) {
      const sednAgain = await collect(swap, secretKey);
      return sednAgain;
    }

    return {
      operationHash: 'start-over',
    };
  }

  // outside the try block, because sending again after this point could pay twice
  indicatorIntervalId = startIndicator(`Confirming the transaction`, now);
  const status = await confirmTransaction(operationHash);
  stopIndicator(indicatorIntervalId);

  return {
    operationHash,
    status,
  };
};

/**
 *
 * @param {string} tokenId
 * @param {{operationHash: string, status: string}} result
 */
export const printCollectResult = (tokenId, { operationHash, status }) => {
  const messages = {
    applied: `${chalk.green('>>')} Hooray! You collect the Objekt(${tokenId}) successfully`,
    failed: `${chalk.red('>>')} The transaction failed, you did not collect the Objekt(${tokenId})`,
    unknown: `${chalk.yellow('>>')} The transaction is sent but not confirmed yet, check it before you collect again`,
  };

  console.log(messages[status]);
  console.log(`${chalk.green('>>')} Here is your tansaction information, https://tzkt.io/${operationHash}`);
};

/**
 *
 * @returns
 */
const collectSwap = async () => {
  // ask for the token id
  const { tokenId } = await questionToken();

  // ask for the price
  const { swapData } = await questionPrice(tokenId);
  if (swapData === 'start-over') {
    const questionPriceStartOver = await collectSwap();
    return questionPriceStartOver;
  }

  // ask for the secret key
  const { secretKey } = await questionSecretKey();

  // send the transaction
  const result = await collect(swapData, secretKey);
  if (result.operationHash === 'start-over') {
    const collectStartOver = await collectSwap();
    return collectStartOver;
  }

  return {
    tokenId,
    ...result,
  };
};

/**
 *
 */
export default async () => {
  const result = await collectSwap();
  printCollectResult(result.tokenId, result);

  return 'done';
};
