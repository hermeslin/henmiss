import { InMemorySigner, mnemonicToEntropy } from '@taquito/signer';

export interface KeyPair {
  secretKey: string;
  publicKey: string;
  /** The wallet address. */
  publicKeyHash: string;
}

/** Kukai and AirGap use this path by default, with an apostrophe after every number. */
export const DEFAULT_DERIVATION_PATH = `m/44'/1729'/0'/0'`;

const toKeyPair = async (signer: InMemorySigner): Promise<KeyPair> => ({
  secretKey: await signer.secretKey(),
  publicKey: await signer.publicKey(),
  publicKeyHash: await signer.publicKeyHash(),
});

export const validateMnemonic = (mnemonic: string): boolean => {
  try {
    mnemonicToEntropy(mnemonic);
    return true;
  } catch {
    return false;
  }
};

/** Tezos ed25519 keys only support hardened paths, so every number needs an apostrophe. */
export const validateDerivationPath = (path: string): boolean => /^m(\/\d+')+$/.test(path);

export const getHdKeyPair = async (
  mnemonic: string,
  derivationPath = DEFAULT_DERIVATION_PATH,
): Promise<KeyPair> => toKeyPair(InMemorySigner.fromMnemonic({ mnemonic, derivationPath }));

/** A legacy wallet uses the start of the seed as its key. A fundraiser wallet without email and password is the same. */
export const getLegacyKeyPair = async (mnemonic: string): Promise<KeyPair> => (
  toKeyPair(InMemorySigner.fromFundraiser('', '', mnemonic))
);
