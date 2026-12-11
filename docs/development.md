# Development

English is the primary text. [Русская версия](ru/development.md). If the texts disagree, this one is correct.

The rules of the game are in [concept.md](concept.md). This page is the stack, the first-version network, and how work is run on this machine.

## Stack

| Layer | Where it runs | With what |
| --- | --- | --- |
| Board, cabinet, animation | Browser, static files on Vercel | Vite, React, TypeScript |
| `drop` and `land` proofs, points notes | Browser | PXE in WASM, package `@aztec-labs/aztec.js` |
| Contract | Aztec testnet | Noir and Aztec.nr at the same version as the network |
| Aztec transaction fees | Testnet | Sponsored FPC, salt `0` |
| Node | Public RPC | `https://aztec-testnet.drpc.org` |
| Beacon | drand quicknet, then Sepolia | A keeper on the VPS sends the round to L1; the inbox carries it into Aztec |
| `expire` and the path batch | VPS | The same keeper; its Aztec fee is paid by the Sponsored FPC |

We do not run our own Aztec node. Vercel serves the site. The keeper on the VPS only sends transactions and does not attach to the web server already running on that machine.

The public RPC answers `Access-Control-Allow-Origin: *`. A browser on the Vercel domain calls it directly. A separate proxy is not required.

The client will live in `web/`. The contract will live in `contracts/`. The keeper will live in `keeper/`, together with the beacon message. Those directories do not exist yet.

## Network

The first version is the testnet. Mainnet (Aztec's docs call it Alpha) comes later, and there the player's wallet pays for the player's transactions. The Sponsored FPC is not on mainnet.

On 11 December 2026 the live node reported version **6.1.0**. Aztec's install page still shows a `6.0.0` example. Code, the CLI, and packages are pinned to the node's answer, not to the example on that page.

| Parameter | Value |
| --- | --- |
| Version | `6.1.0` |
| RPC | `https://aztec-testnet.drpc.org` |
| L1 | Sepolia, chain id `11155111` |
| Rollup version | `679261766` |
| Rollup | `0x1f435a7F2dA358caF887A470FAeEE7d5D5f4eFBA` |
| L1→L2 inbox | `0x7cdC32Dd7d008870A95f1837Ffd7229ef676EF8A` |
| Sponsored FPC | `0x2d8fff82a3b0c15d0a89169e7d8d043e079ab94d52031f1de1e4972ebad169d3` |
| Explorers | [testnet.aztecscan.xyz](https://testnet.aztecscan.xyz), [aztecexplorer.xyz](https://aztecexplorer.xyz/?network=testnet) |
| drand | quicknet, `https://api.drand.sh`, chain `52db9ba70e0cc0f6eaf7803dd07447a1f5477735fd3f661792ba94600c84e971` |

The Sponsored FPC address is published on [Aztec's networks page](https://docs.aztec.network/networks). The wallet derives the same address from the contract artifact with salt `0`. If registration computes a different address, deployment stops and the package version is checked.

`npm run check` compares the RPC and the latest drand round with this table. A mismatch means the testnet changed version: update the pin first, then the contract and the client.

The parameter copy for scripts is `.env.example`. It contains no secrets. Local values go in `.env`, which is not committed.

## Fees

Every Aztec transaction in the first version is sent with `SponsoredFeePaymentMethod`. That covers deploying the game contract, creating an account, `drop`, `land`, and the keeper's `expire` and path-batch publication. The Sponsored FPC is already deployed on the testnet. We do not deploy or fund a sponsor contract of our own.

The fee payer in the transaction is that canonical contract. The player's address and points are still not written into the game's public fields. The wallet sets the payment method in the `fee` argument. The game contract does not contain it. On mainnet the same call is paid from the player's account.

The drand-round message is an Ethereum transaction, not an Aztec transaction. The Sponsored FPC does not cover its gas. The keeper key and `L1_RPC_URL` appear together with the keeper. Until then those fields in `.env.example` are empty.

## Machine

The repository is on Windows. The client and `npm run check` run here: Node `24.16.0` is installed, and Vercel CLI `56.5.0` is logged in as `pittpv`.

The Vercel project linked to this directory is team `pittpvs-projects`, name `plonko`. There is no build yet: the preset is Vite, and the output directory is `dist`. How to publish the client, the repository, and the keeper is in [deploy.md](deploy.md). Do not run `vercel deploy` before `web/` exists.

The Aztec CLI compiles contracts. Its installer is bash, so it lives in Ubuntu WSL, not in PowerShell. Install or reinstall version `6.1.0` from the repository directory:

```bash
wsl -d Ubuntu -- bash scripts/wsl-install-aztec.sh
```

The script installs Node `24.16.0` in WSL when the current Node is older than Aztec's requirement (`24.15.0`), then the official `6.1.0` installer. The tools land in `/root/.aztec`. The installer appends `PATH` to the end of `.bashrc`, and non-interactive bash returns from that file before reaching it, so the script adds the same `PATH` to `/root/.profile`. From PowerShell, use a login shell:

```bash
wsl -d Ubuntu -- bash -lc "aztec --version"
```

The CLI's first answer takes about twenty seconds. That is `aztec` starting, not the network hanging.

`aztec start --local-network` is only for exercising contract logic without a proof. The first product version is the testnet, where a proof is required. We do not keep a local network running.

## Server

The address, port, user, and password are in `.env`: `SERVER_IP`, `SERVER_PORT`, `SERVER_USER`, `SERVER_PASSWORD`. Git does not see that file. `.env.example` has the same names and no values.

The machine is shared. nginx, Docker, PostgreSQL, and other sites are already running on it. PLONKo has only `/opt/plonko`, mode `700`. nginx, containers, other unit files, `/var/www`, `/srv`, and `/opt/apps` stay as they are. When the keeper exists, it does not listen on 80 or 443 and does not join the existing reverse proxy.

## First testnet account

The testnet has no default account. Once the CLI is in place, the developer account is created as follows. The first transaction downloads proving keys and can take a long time. `Timeout awaiting isMined` means the transaction is still on the network.

```bash
wsl -d Ubuntu -- bash -lc 'export NODE_URL=https://aztec-testnet.drpc.org
aztec-wallet register-contract --node-url "$NODE_URL" --alias sponsoredfpc contracts:SponsoredFPC SponsoredFPC --salt 0
aztec-wallet create-account --node-url "$NODE_URL" --alias plonko-dev --payment method=fpc-sponsored,fpc=contracts:SponsoredFPC'
```

That account's keys stay in the WSL home directory (`/root/.aztec`), not in the repository.

The client pays the same way: the Sponsored FPC artifact is registered in the wallet, and every `send` receives the payment method.

```typescript
import { SponsoredFeePaymentMethod } from "@aztec-labs/aztec.js/fee/testing";

const paymentMethod = new SponsoredFeePaymentMethod(sponsoredFpcAddress);

await contract.methods.drop(/* ... */).send({
  from: player,
  fee: { paymentMethod },
});
```

Client packages are pinned to `6.1.0`: `@aztec-labs/aztec.js` and the sponsor contract from `@aztec-labs/noir-contracts.js`. The contract template comes from the installed `aztec` / `aztec-nargo` of that same version. The dependency tag is not chosen by hand.

## Order of work

1. The Noir contract: `drop`, `land`, `expire`, one points note per ball, and the board hash inside the receipt. Check it on the testnet through the Sponsored FPC.
2. The Vite client in `web/`: boards of 8, 12, and 16 rows, the ball on the edge, an arc from the path bits, and a cabinet that is the sum of the player's notes. PXE in the browser, RPC on the public testnet.
3. Build `web/` on Vercel from the account that is already connected.
4. The keeper on the VPS: the drand round into the Sepolia inbox, `expire`, and publication of the path batch. Its Aztec fee also goes through the Sponsored FPC. Sepolia gas is its own key.

Create the testnet account from the section above before the first contract deployment.
