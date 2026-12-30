import bigInt from 'big-integer';
import { TezosToolkit } from '@taquito/taquito';
import { InMemorySigner } from '@taquito/signer';
import config from '../config/index';

const MUTEZ_PER_TEZ = 1000000;

/**
 *
 * @param {*} metez
 * @returns
 */
export const mutez2Tez = (metez) => bigInt(metez) / MUTEZ_PER_TEZ;

/**
 *
 * @param {*} secretKey
 * @returns
 */
export const setSigner = async (secretKey) => {
  const { rpcNode } = config.tezos;
  const Tezos = new TezosToolkit(rpcNode);
  const signer = await InMemorySigner.fromSecretKey(secretKey);

  Tezos.setProvider({ signer });
  return Tezos;
};
