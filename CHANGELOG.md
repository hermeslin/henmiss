# Changelog

Each release shows the section of its version. A prerelease such as v2.0.0-rc.1 shows the section of v2.0.0.

## v2.0.0

- `collect` and `watch` work again. The servers that version 1 used are gone, and henmiss now reads the swaps from TzKT.
- `collect` and `watch` include the swaps on Teia, not only the ones on the HEN contract.
- You can download henmiss as one file for Linux. It needs no Node.js.
- `key` now tells you when the derivation path has a wrong format. Before, it only said that the mnemonic does not match the wallet address.
- When a transaction fails to send, henmiss still asks if you want to send it again, but the default answer is now no, because the first one may have arrived.
- henmiss works without a `.env` file. Delete the one from version 1, because its servers are gone.
- To run the source code, you need Node.js 22.22.2, 24.15 or 26, and `npm` instead of `yarn`. `npm start` replaces `yarn prod`.
- The Docker image is built from your copy of the code. `Dockerfile-DEV` is gone.
