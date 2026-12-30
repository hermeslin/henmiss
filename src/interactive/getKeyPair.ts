import { styleText } from 'node:util';
import { input, password, select } from '@inquirer/prompts';
import {
  DEFAULT_DERIVATION_PATH,
  getHdKeyPair,
  getLegacyKeyPair,
  validateDerivationPath,
  validateMnemonic,
} from '../utils/keyPair.ts';
import { print } from '../utils/terminal.ts';

export default async (): Promise<void> => {
  const mnemonic = await password({
    message: `What's your mnemonic?`,
    mask: '*',
    validate: (value) => validateMnemonic(value) || 'Not the correct mnemonic',
  });
  const walletType = await select({
    message: `What's your wallet type?`,
    choices: [
      { name: 'HD Wallet', value: 'hd' },
      { name: 'Legacy Wallet', value: 'legacy' },
    ],
  });
  const keyPair = walletType === 'legacy'
    ? await getLegacyKeyPair(mnemonic)
    : await getHdKeyPair(mnemonic, await input({
      message: 'Want to customize your derivation path?',
      default: DEFAULT_DERIVATION_PATH,
      validate: (value) => validateDerivationPath(value) || `Every number needs an apostrophe, like ${DEFAULT_DERIVATION_PATH}`,
    }));
  const address = await input({ message: 'Enter your Tezos wallet address' });

  if (keyPair.publicKeyHash !== address.trim()) {
    print('red', 'Your mnemonic does not match your Tezos wallet address, try it again.');
    return;
  }
  print('green', `Here is your secret key, ${styleText('inverse', 'PLEASE TAKE GOOD CARE OF IT!')}`);
  print('green', keyPair.secretKey);
};
