# henmiss

Collect and watch hic et nunc (HEN) Objkts on Tezos from your terminal.

The HEN website closed in 2021, but its contract still works, and people still sell HEN Objkts on it and on [Teia](https://teia.art). henmiss talks to both contracts directly, so you need no website and no wallet extension.

| Command | What it does |
|---|---|
| `collect` | Lists the swaps of an Objkt, cheapest first, and buys the one you choose |
| `watch` | Prints new swaps as they appear, and can buy an Objkt for you |
| `key` | Gets the secret key of your wallet from its mnemonic |

## Install

Clone the repository, then use Node.js or Docker.

### Node.js

You need Node.js 22.22.2, 24.15 or 26, or a later release of those versions, and [Yarn](https://classic.yarnpkg.com).

```sh
yarn install
yarn build
yarn start --help
```

### Docker

```sh
docker build -t henmiss .
docker run --rm -it henmiss --help
```

Or with Docker Compose:

```sh
docker compose run --rm henmiss --help
```

The examples below use `yarn start`. With Docker, replace it with `docker run --rm -it henmiss`.

## Use

### Collect an Objkt

```sh
yarn start collect
```

Enter the number of the Objkt, choose a price, and enter your secret key. henmiss sends the transaction right after you enter the key, and then waits until it is in a block.

![The collect command lists the swaps of an Objkt on both marketplaces](docs/collect.gif)

### Watch new swaps

```sh
yarn start watch
```

Limit the swaps by price, editions or Objkt. If you choose one Objkt, henmiss can buy it when a matching swap appears.

![The watch command prints each new block](docs/watch.gif)

### Get your secret key

```sh
yarn start key
```

Enter your mnemonic, wallet type and address. henmiss prints the secret key only if it belongs to that address.

- **HD wallet**: the default of Kukai and AirGap. The derivation path is `m/44'/1729'/0'/0'` unless you changed it.
- **Legacy wallet**: a wallet without a derivation path.

## Keep your key safe

- Your mnemonic and secret key stay on your computer. henmiss does not save or send them.
- `key` prints the secret key in plain text. Clear the terminal after you copy it.
- Use a wallet that holds only the tez you want to spend.

## Settings

henmiss works without settings. To use other servers, set these variables in your shell or in a `.env` file in the folder where you run henmiss. `docker run` needs `--env-file .env` to read the file.

| Variable | Default |
|---|---|
| `TEZOS_RPC_NODE` | `https://rpc.tzkt.io/mainnet` ([other nodes](https://taquito.io/docs/rpc_nodes)) |
| `TEZOS_TZKT_API_SERVER` | `https://api.tzkt.io/v1` |

If you upgrade from version 1, delete your old `.env`. Its servers are gone.

## Develop

```sh
yarn dev collect   # run from the source code
yarn lint          # check the style and the types
yarn test          # run the tests, without the network
```

## License

[MIT](LICENSE)
