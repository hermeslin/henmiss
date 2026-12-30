# henmiss
Help you collect NTFs on HEN smoothly

henmiss reads the open swaps of HEN Objkts on two marketplace contracts, hic et nunc and [Teia](https://teia.art). The HEN website closed in 2021, but its contract still works. Most new swaps are on Teia.

## Installation
Copy `.env.example` to `.env` and then change the values if you want. If your `.env` has no `TEZOS_TZKT_API_SERVER`, copy the file again, because the servers in older versions are gone.

### docker
```sh
## build docker image
docker build -t henmiss:latest --no-cache .

## or your cpu architecture is arm type
docker build -t henmiss:latest --no-cache . --build-arg arch=arm64

## run this program
docker run -it henmiss:latest --help

## if you want to use container's shell
docker run -it --rm --entrypoint /bin/ash henmiss:latest

## only for develop testing
docker build -t henmiss:latest-DEV --no-cache -f ./Dockerfile-DEV .
```

### docker compose
```sh
## build docker image
docker compose build --no-cache

## or your cpu architecture is arm type
docker compose build --no-cache . --build-arg arch=arm64

## run this program
docker compose run henmiss --help
```

### NodeJs
henmiss needs Node.js 22 or later. It is tested on Node.js 22, 24 and 26.

```sh
## install dependencies
yarn install

## build the package
yarn build

## run this program
yarn prod --help
```

## Usage
Get the secret key from the mnemonic
```sh
yarn prod key

```

Collect the Objkt
```sh
yarn prod collect
```
![The collect command lists the swaps of an Objkt on both marketplaces](docs/collect.gif)

Watch the swapped Objkt
```sh
yarn prod watch
```
![The watch command prints each new block](docs/watch.gif)

## Development
```sh
## run from the source code
yarn dev watch

## check the code style
yarn lint

## run the tests, they do not use the network
yarn test
```
