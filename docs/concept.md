# PLONKo

English is the primary text. [Русская версия](ru/concept.md). If the texts disagree, this one is correct.

Plinko on Aztec. The board looks like ordinary Plinko. The ball's path is a Noir witness. Points for a slot arrive as a private note only if the Aztec protocol accepts the proof.

The player stakes nothing. The contract pays nothing. Points cannot be transferred and cannot be exchanged: the contract has no transfer, redeem, or reward function. This document does not say how a player may spend points. Until such a function exists, the points note stays with the address that received it.

This document states the principles and the idea that follows from them. It binds the contract, the circuit, and the client.

## Principles

1. **Ordinary Plinko.** A triangular board, pegs, a ball, and point slots at the bottom. The player chooses the number of rows. The fall looks like a physical bounce. Underneath, the path is discrete: one step left or right on each row.

2. **Aztec, Noir, and PLONK.** The game logic is a Noir contract. Each row is a constraint on the wires: the next row's position equals the current position plus the direction bit. Barretenberg checks the transaction proof. In the Aztec repository that prover is a PLONK prover; the current protocol scheme is UltraHonk, a descendant of PLONK (wires, copy constraints, custom gates). The contract does not embed a separate PLONK verifier: the protocol already performs the check.

3. **The path is fixed before the beacon, and the points are fixed by the table.** The player cannot choose a path after the receipt is recorded. The same ball cannot be credited twice. Changing the table does not affect a ball that was already accepted. The contract creates a note for exactly the slot points in that ball's table. That note cannot be transferred, redeemed for a token, or increased by an arbitrary amount.

4. **Participants and cabinets are private.** Public state has neither the player's address nor the sum of their points. Points arrive as a private note. Someone else's cabinet cannot be read from the board.

5. **The player's own fall is the spectacle.** The path is what that player watches: the ball waits on the edge, then travels through the pegs into a slot. Public state does not carry the path, the slot, or the points. This contract does not publish a shared board. One published ball would name its owner, and there is no function that publishes a batch of paths.

6. **Contracts are public.** The contract source, the points table, the direction-bit formula, the beacon number, and the round rules are published with the contract address. A player can recompute any of their balls and compare the circuit with the deployed code. The contract has no key that changes the table after the fact or takes someone else's points note.

7. **Many players, no shared bottleneck.** Each player proves their own ball and their own landing on their own device. The hot path has no single shared note that everyone writes. Each `land` creates a separate points note and does not spend that player's earlier notes. Rounds and board types run in parallel.

## What changed in the idea

The contract does not charge for a place and does not pay for a slot. A ball is participation in a shared round. The result of the drop is points in a personal cabinet. The cabinet is the sum of the address's private points notes.

The first version recorded the ball on a public board: owner, amount, path. Anyone could have landed that ball. That record contradicts the privacy of participants. Public state receives only the hash of the receipt. The address stays in the private note.

The Aztec block hash is no longer the beacon. The sequencer assembles it and could grind the block contents for a desired path. The beacon is external threshold randomness, fixed after the round stops accepting balls.

Each ball has its own points note. Parallel balls from one player do not write one note and do not queue on one UTXO. The cabinet history is assembled from separate notes.

## The game

The player chooses a board and drops. The ball sits on the top edge while the drop proof is checked, while drand quicknet reaches the chosen round, while that beacon is written into the contract, and while the landing proof is checked. The ball then falls through the pegs into a slot. On the player's screen the points appear next to the ball, and a private note arrives in the cabinet.

Rows: 8, 12, and 16. There is one more slot than there are rows. The start is the top point, and each row is a step left or right. The result is a binomial distribution: the center is more common, the edges are rarer. The points table is symmetric. The numbers are fixed in the contract and do not change for a ball that was already accepted.

### Round

A drop binds the ball to one drand round. That round is chosen at the moment of the drop: two rounds ahead of the latest published quicknet round, so the signature does not exist yet. The ball stays on the edge until the round is public and the contract has stored it. `land` is then accepted for 3600 seconds after the drop's timestamp. A receipt that is not landed in that hour can be expired. It does not move to another round.

1. **Drop.** A private function, before the beacon, stores `receipt = hash(owner, salt, epoch, board)`. Public state receives only the hash of that receipt, together with the drop time. `board` is the hash of the row count and the points of every slot. This function does not take a token note. The same receipt cannot be recorded twice. A drop is rejected when that epoch already has a beacon.

2. **Beacon.** The beacon value is the League of Entropy (drand) output for round `T`, the epoch stored in the receipt. An L1 contract checks the threshold signature, and Aztec receives an L1→L2 message. The Aztec contract checks the message, the portal, and the round number, and writes the beacon once. The Aztec sequencer does not choose this value and does not grind it.

3. **Land.** The player's wallet builds the private proof itself. There is no separate claim. The bit for row `i` is the least significant bit of `Poseidon(beacon, receipt, i)`. The circuit walks every row, obtains the slot, reads the points from the fixed table, and creates the private note for this ball. The note stores the board, epoch, slot, points, and path bits. It does not spend earlier points notes. The receipt nullifier is the same one used by expiry: a second note for the same receipt is impossible.

4. **Timeout.** If the receipt is not landed before the deadline, any address calls `expire`. The receipt is spent with no points note. Silence does not increase the cabinet.

### Points

Points depend only on the slot. Two balls in the same slot of the same board receive equal points. The center of the board is slot `rows / 2`. The slot's distance from the center is `d`. The slot's points are `2^d`. The center gives 1. A neighbor of the center gives 2. Each step toward the edge doubles the points.

Board 8, nine slots:

```
16, 8, 4, 2, 1, 2, 4, 8, 16
```

Board 12, thirteen slots:

```
64, 32, 16, 8, 4, 2, 1, 2, 4, 8, 16, 32, 64
```

Board 16, seventeen slots:

```
256, 128, 64, 32, 16, 8, 4, 2, 1, 2, 4, 8, 16, 32, 64, 128, 256
```

The player's cabinet equals the sum of the points in all of their notes. The client reads the address's notes and shows the sum, the drop history, and the last ball's points next to that ball. There is no separate "current balance" note: two balls in parallel rounds do not wait for each other.

### What is visible

| Data | On the player's screen | In public state |
| --- | --- | --- |
| Address | their own | no |
| This ball's points | next to the ball, and again when the note arrives | no |
| Cabinet total | on this device, from that address's notes | no |
| Path and slot | this ball, after the beacon | no |
| Points table | labeled on the slots | fixed in the contract |
| Receipt | no | the hash of the receipt, and the drop time |
| Beacon | the value that draws the fall | the field for that epoch, written once |

The animation repeats the same bits that `land` checks. A share card can grow from the landed ball. That card is a picture on the player's device. It is not a record on the chain. There is no shared board and no published list of other players' paths.

### Fairness that can be checked

These are public:

- the contract source and address;
- the points table;
- the row count and the bit formula;
- the beacon network identifier and the round number `T` for each epoch;
- the board hash stored in the receipt.

The player recomputes their own ball: beacon, receipt hash, row by row, slot, points, note contents. Substituting a slot in the client is useless: only the circuit with these constraints creates the points note. Another player's path is not on the chain, so it cannot be read back from public state.

A new board is a new parameter set, published before the round opens. An open round stores the hash of its parameters. The contract has no functions to change the table, credit arbitrary points, transfer a note, or exchange a note for a token.

The transaction fee does not publish the player's address or their point count.

## Attacks that are closed

| Attack | Why it fails |
| --- | --- |
| Pick a path locally and take a place after a favorable beacon | The beacon does not exist at drop. The receipt is already fixed when the beacon is published |
| Grind the Aztec block hash | The beacon is drand, checked on L1, not the sequencer's block hash |
| Pick the ball identifier after the beacon | The ball identifier is the receipt hash created at drop |
| Hide a cheap slot | The receipt's only exits are a correct `land` with that slot's points, or `expire` with no note. Silence does not increase the cabinet |
| Double credit | One nullifier covers both `land` and `expire` |
| Swap the table after joining | The receipt stores the board hash |
| Link an address to a cabinet from public state | The address and the point total are not public fields |
| Assemble a cabinet from the chain | Public state has the receipt hash and the beacon, not the slot and not the address. Points notes are private |
| Identify the player from a published path | This contract does not publish paths |
| Race for one cabinet note in a crowd | Each ball has its own points note. `land` does not spend earlier notes |
| Transfer or sell points | The contract has no transfer or redeem function |

One threat outside the contract remains, and it is stated explicitly. A drand round has a single signature, so a threshold of operators cannot replace the beacon with another number: a check against the group key rejects that number. If at least a threshold of key shares is collected, those operators can compute the same signature in advance, including a future round, and take a place only on an expensive path. The contract checks the signature and does not distinguish a beacon published on time from one computed ahead. By the drand specification the threshold is more than half of the nodes. The contract does not hide the player's network (IP, or the time of the click on their machine). The client does not send the path as a separate transaction at the moment of the click.

A bug in the circuit is not cured by this list. Public code, path-vector tests, and an audit close it. The public-contract principle exists for that reason.

## Scale

- The player's device builds the drop and land proofs. The game server does not prove on the player's behalf.
- The protocol's note and nullifier trees accept parallel balls. The contract does not serialize them through one slot.
- Board types (8, 12, and 16 rows) are independent rounds.
- The animation is computed on the client from the path bits. The chain has no physics and no per-frame state.
- Anyone can call `expire`, as a separate transaction per receipt.
- The cabinet is the sum of separate notes. This contract does not fold them into one.

The pause that remains on purpose is the wait for the drand round and for the two proofs. The ball stays on the edge for that wait. Many epochs can be published at the same time. The portal transactions share one Ethereum account, so those stay in one queue. The Aztec proofs of the beacons overlap.

## Appearance

The client is an ordinary Plinko board: a dark background, rows of pegs, colored slots, points labeled on the slots, and the row count chosen before the drop. The ball sits on the edge while the round and the beacon run, then travels through the pegs in a smooth arc. The arc passes exactly through the left and right steps that came from the beacon.

The player's own points are shown only locally, next to their ball, and are repeated when the private note arrives. The cabinet opens separately and shows the sum and the history of that address's drops on this device. While the ball is in play the page keeps the name, the sound and theme controls, the pyramid, and the action button. When the ball has landed, a share card can grow from it. Sharing or declining brings the rest of the board back.

The winter theme dresses the pyramid as a tree: a garland, ornaments with the Aztec symbol among them, a star on top, and snow behind the board. The decorations sit in the gaps between ball paths and are drawn under the pegs and the ball. The theme changes only the picture on the player's device.

The peg-hit sound and the slot flash are tied to the witness steps, not to a separate random-number generator in the browser. An original score plays for the visit to the board.

The page is [plonko-aztec.vercel.app](https://plonko-aztec.vercel.app/).

## How one ball is computed

The formulas live in `contracts/board` and are what `Plonko` proves. Poseidon2 below means `poseidon2_hash_with_separator`: the separator is a domain tag, and the listed values are the inputs. The same formulas run in the browser, so the drawn path and the note are the same ball.

### Board, slot, and points

`rows` is 8, 12, or 16. Any other count is rejected. There are `rows + 1` slots, numbered from the left starting at 0. The center slot is `rows / 2`, using integer division. The distance is `d = |slot − center|`. The points are `2^d`, written in the circuit as a left shift of 1 by `d` bits. The center gives 1. Each step toward either edge doubles the points. The tables above are that function, not a separate list.

The board field is Poseidon2 with separator `0x1001` over the row count and seventeen slot values. Slots past the end of the board are zero, so every board hash has the same width.

### Receipt, commitment, and nullifier

The player keeps a random salt in the tab. It is not written to public storage.

| Value | Separator | Inputs |
| --- | --- | --- |
| Receipt | `0x1002` | owner, salt, epoch, board |
| Commitment | `0x1003` | the receipt |
| Nullifier | `0x1004` | the commitment |

`drop` asks the public function `record_drop` to store the commitment. The stored word is the block timestamp plus one. Zero means the commitment was never dropped, so the timestamp itself can be recovered by subtracting one. A second write of the same commitment fails. If that epoch's beacon is already initialized, the drop fails with the round closed.

`land` and `expire` both push the nullifier. The receipt can be spent only once. `land` also checks that the timestamp is still strictly before the drop time plus `LAND_WINDOW_SECONDS` (3600). `expire` checks the opposite, `timestamp >= drop time + 3600`, and creates no note. Anyone may call `expire`. Before the hour, `expire` fails. From that instant, `land` fails.

### The path

For row `i` from 0 through `rows − 1`, the direction is Poseidon2 with separator `0x1005` over the beacon, the receipt, and `i`. The least significant bit of that field is a step to the right. A clear bit is a step to the left. The slot is the number of right steps. The path integer sets bit `i` when row `i` steps right, with row 0 in the least significant bit.

A fixed test vector, not a live drand output: beacon field 51 and receipt field 19 on the 8-row board take the steps right, right, left, right, right, right, left, right. The path integer is 187, the slot is 6, and the points are 4. The center of that board is slot 4, and `|6 − 4| = 2`, so the points are `2^2`.

### The note

`land` inserts one private `PointsNote` for the caller: board, epoch, slot, points, and path. It does not spend an earlier note. Parallel balls from one address do not queue on one note. `cabinet_length` and `cabinet_note` are utility reads of the caller's own notes. The cabinet on the page is the sum of the points in the notes this device can read for that address.

### drand quicknet

The beacon is a drand quicknet round, not an Aztec block hash. The chain hash is `52db9ba70e0cc0f6eaf7803dd07447a1f5477735fd3f661792ba94600c84e971`. The scheme is `bls-unchained-g1-rfc9380`. Genesis is 1692803367, and a new round appears every 3 seconds. The public HTTP API is `https://api.drand.sh`.

Round `r` is a 48-byte compressed BLS12-381 G1 signature. The signed message is SHA-256 of the round number as 8 big-endian bytes, hashed to G1 with the scheme's domain-separation tag. The randomness published by drand is SHA-256 of those 48 signature bytes. The beacon field stored in the contract is that 32-byte value reduced into the BN254 scalar field.

```
0x30644e72e131a029b85045b68181585d2833e84879b9709143e1f593f0000001
```

At the drop, the client reads the latest public round and sets the epoch to that number plus 2. It waits until that round exists, then asks for it to be written on Aztec. The landing proof uses the reduced field, not the hex string.

A threshold of operators cannot replace the beacon with a different number: the check against the group public key rejects it. The contract does not know whether a valid signature was computed early. That limit is stated in the attack list above. By the drand specification the threshold is more than half of the nodes.

### From Sepolia into Aztec

Aztec's sequencer does not pick the beacon. The portal on Sepolia verifies the quicknet signature with the EIP-2537 pairing precompile (two pairs; the call forwards at least 102900 gas, the precompile price of those pairs) and with the hash-to-curve and modular exponentiation the decompression needs. It then sends one L1→L2 message into the Aztec inbox.

The message content is Poseidon2 with separator `0x1006` over the epoch and the beacon. The sender is the portal. `publish_beacon(epoch, beacon, secret, leaf_index)` consumes that message and initializes the epoch's beacon. A second publish of the same epoch reverts. `land` reads the beacon from an earlier block, so the landing proof cannot treat a beacon published in the same block as already known.

The portal is `0x841f5b7f7D2e5F0ff345E64c83BB91Be0A158eEb` on Sepolia (chain id `11155111`). The inbox it writes is `0x7cdC32Dd7d008870A95f1837Ffd7229ef676EF8A`. The game contract's constructor fixes that portal, and the portal was locked once to this game contract. The game contract is `0x0b67d8c1404f9839b910f5be25825adb7c20f0bd96a5d06acc91d7732b8968dc` on the Aztec testnet. [The contract on the explorer](https://testnet.aztecscan.xyz/address/0x0b67d8c1404f9839b910f5be25825adb7c20f0bd96a5d06acc91d7732b8968dc).

The portal transaction is an Ethereum transaction. The Sponsored FPC does not pay its gas. Every Aztec transaction of this version — the account, `drop`, `land`, and `publish_beacon` — is paid by the Sponsored FPC already on the testnet, at `0x2d8fff82a3b0c15d0a89169e7d8d043e079ab94d52031f1de1e4972ebad169d3`, salt 0, the 6.0.0 artifact. The game contract does not contain the fee. On mainnet the player's wallet would pay their own Aztec transactions. The Sponsored FPC is not on mainnet.

The public node used by the client is `https://aztec-testnet.drpc.org`. Its rollup version is `679261766`. The contract, the wallet, and the client packages are pinned to 6.0.0, which is the version of the Sponsored FPC the node actually has. The node binary can report 6.1.0 while that fee contract stays the 6.0.0 class.

### Who does which proof

The player's device proves `drop` and `land`. The two calls cannot be one Aztec transaction: the beacon has to be stored before `land` can read it. The site only asks a keeper to publish the epoch the drop chose. The keeper checks the quicknet signature, sends it through the portal, and calls `publish_beacon`. It does not prove the player's ball, it does not call `expire`, and it does not publish paths. The page is static. The browser calls the public Aztec node directly.
