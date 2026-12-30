import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import getKeyPair from '../src/interactive/getKeyPair.ts';
import { answer, DOWN } from './prompts.ts';
import wallets from './wallets.json' with { type: 'json' };

const [wallet] = wallets;
assert.ok(wallet);
const { mnemonic, hd, legacy } = wallet;

describe('key questions', () => {
  it('prints the secret key of an HD wallet', async () => {
    const { screen } = await answer(getKeyPair, [
      ['mnemonic', mnemonic], ['wallet type', ''], ['derivation path', ''], ['wallet address', hd.publicKeyHash],
    ]);

    assert.ok(screen.includes(hd.secretKey));
  });

  it('prints the secret key of a legacy wallet', async () => {
    const { screen } = await answer(getKeyPair, [
      ['mnemonic', mnemonic], ['wallet type', DOWN], ['wallet address', legacy.publicKeyHash],
    ]);

    assert.ok(screen.includes(legacy.secretKey));
  });

  it('prints no secret key for another address', async () => {
    const { screen } = await answer(getKeyPair, [
      ['mnemonic', mnemonic], ['wallet type', ''], ['derivation path', ''], ['wallet address', legacy.publicKeyHash],
    ]);

    assert.ok(screen.includes('does not match'));
    assert.ok(!screen.includes('edsk'));
  });

  it('never shows the mnemonic, also not with Ctrl+T', async () => {
    const { screen } = await answer(getKeyPair, [
      ['mnemonic', `${mnemonic}\u0014`], ['wallet type', ''], ['derivation path', ''], ['wallet address', ''],
    ]);

    // the first words, because the terminal wraps the line
    assert.ok(!screen.includes(mnemonic.split(' ').slice(0, 2).join(' ')));
  });
});
