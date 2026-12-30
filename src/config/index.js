import dotenv from 'dotenv';

/**
 *
 */
dotenv.config();

/**
 * config
 *
 */
export default {
  tezos: {
    rpcNode: process.env.TEZOS_RPC_NODE,
    tzktApiServer: process.env.TEZOS_TZKT_API_SERVER,
    tzktEventUrl: process.env.TEZOS_TZKT_EVENT_URL,
  },
  hen: {
    objktAddress: process.env.HEN_OBJKT_ADDRESS,
    // marketplace contracts that sell HEN Objkts, by display name
    marketplaces: {
      HEN: process.env.HEN_MARKETPLACE_ADDRESS,
      Teia: process.env.TEIA_MARKETPLACE_ADDRESS,
    },
  },
};
