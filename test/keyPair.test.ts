import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { InMemorySigner } from '@taquito/signer';
import {
  getHdKeyPair, getLegacyKeyPair, validateDerivationPath, validateMnemonic,
} from '../src/utils/keyPair.ts';
import wallets from './wallets.json' with { type: 'json' };

const mnemonic = 'visa auction tourist fun task undo sudden pumpkin scrap beach left wet expand position pause soul sure correct apart wave reduce unaware confirm climb';

describe('key pair from a mnemonic', () => {
  // Throwaway wallets. The keys come from a separate Python program that follows
  // BIP-39 and SLIP-0010, and AirGap (HD) and pytezos (legacy) give the same keys.
  for (const { mnemonic: words, derivationPath, hd, legacy } of wallets) {
    it(`matches other wallets for ${words.split(' ').length} words and ${derivationPath}`, async () => {
      assert.deepEqual(await getHdKeyPair(words, derivationPath), hd);
      assert.deepEqual(await getLegacyKeyPair(words), legacy);
    });
  }

  it('gets the legacy key pair', async () => {
    assert.deepEqual(await getLegacyKeyPair(mnemonic), {
      secretKey: 'edskRuJV5Ux3sajgjDckF8JUn7m25aJgbc27n7DBVqtNz25qnrSNVcKd1UdkjS1hCmGviwH5Lj41V2s7aVsjsdxpz8FsqUVfgq',
      publicKey: 'edpktxixXdhzuuhup8piqBHefppoYc1bScUk1M3XqyHTCrueUbYG36',
      publicKeyHash: 'tz1QV5zAxraALJkevWjo9QQn2AF7wRjmqnob',
    });
  });

  it('gets the HD key pair at the default path', async () => {
    assert.deepEqual(await getHdKeyPair(mnemonic), {
      secretKey: 'edskS4oUooErx8Cjz8TrhWs4zpzhQHz3xzr4rprJruFMprFitqCihRQWRzftbLyBmubbtp4da9LZFjDEdnshiPKaym7JsV93RJ',
      publicKey: 'edpkutPyXL9bCzVTJTW2tV1T26TCtcCyKa2CUAiZGNQyf6AS7mi4pD',
      publicKeyHash: 'tz1X7PPpwrgHSg1pXshwoFDLMjAHpwgjbwF4',
    });
  });

  it('gives a secret key that signs for the same address', async () => {
    const { secretKey, publicKeyHash } = await getHdKeyPair(mnemonic);
    const signer = await InMemorySigner.fromSecretKey(secretKey);

    assert.equal(await signer.publicKeyHash(), publicKeyHash);
  });

  it('validates the mnemonic', () => {
    assert.equal(validateMnemonic(mnemonic), true);
    assert.equal(validateMnemonic(`FAKE ${mnemonic}`), false);
    assert.equal(validateMnemonic(mnemonic.replace('visa', 'auction')), false);
  });

  it('accepts only paths with an apostrophe after every number', () => {
    assert.equal(validateDerivationPath(`m/44'/1729'/0'/0'`), true);
    for (const path of [`m/44'/1729'/0'/0`, 'm/44/1729/0/0', `44'/1729'/0'/0'`, `m/44'/x'`, 'm', '']) {
      assert.equal(validateDerivationPath(path), false, path);
    }
  });
});
