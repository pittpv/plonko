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

5. **The spectacle and the visible path remain.** The path is the spectacle. The slot the ball lands in is visible as an anonymous fall: no name and no cabinet total. The player sees their own ball on their screen as soon as the beacon arrives. The shared board shows the round's falls as a batch, and only if the round reached the minimum group. One visible ball on the shared board would identify its owner, so that ball does not appear there.

6. **Contracts are public.** The contract source, the points table, the direction-bit formula, the beacon number, and the round rules are published with the contract address. A player can recompute any of their balls and compare the circuit with the deployed code. The contract has no key that changes the table after the fact or takes someone else's points note.

7. **Many players, no shared bottleneck.** Each player proves their own ball and their own landing on their own device. The hot path has no single shared note that everyone writes. Each `land` creates a separate points note and does not spend that player's earlier notes. Rounds and board types run in parallel.

## What changed in the idea

The contract does not charge for a place and does not pay for a slot. A ball is participation in a shared round. The result of the drop is points in a personal cabinet. The cabinet is the sum of the address's private points notes.

The first version recorded the ball on a public board: owner, amount, path. Anyone could have landed that ball. That record contradicts the privacy of participants. Public state receives only the hash of the receipt. The address stays in the private note.

The Aztec block hash is no longer the beacon. The sequencer assembles it and could grind the block contents for a desired path. The beacon is external threshold randomness, fixed after the round stops accepting balls.

Each ball has its own points note. Parallel balls from one player do not write one note and do not queue on one UTXO. The cabinet history is assembled from separate notes.

## The game

The player takes a place in a round. The ball sits on the top edge while a short window closes and the beacon arrives. The ball then falls through the pegs into a slot. On the player's screen their ball falls, and a points note arrives in the cabinet. At the same time the shared board shows a batch of unnamed balls from that round, if the round is full enough.

Rows: 8, 12, and 16. There is one more slot than there are rows. The start is the top point, and each row is a step left or right. The result is a binomial distribution: the center is more common, the edges are rarer. The points table is symmetric. The exact numbers are fixed in the contract before the first round on that board and do not change after that.

### Round

A short-window round. The window is longer than the participation proof and shorter than the pause after which Plinko stops feeling immediate. Balls that miss the window go to the next round of the same board type.

1. **Drop.** A private function, before the beacon, stores `receipt = hash(owner, salt, epoch, board)`. Public state receives only the hash. `board` is the hash of the board parameters, including the row count and the points table. This function does not take a token note.

2. **Beacon.** The round stops accepting balls before randomness round `T`. The beacon value is the League of Entropy (drand) output for round `T`. An L1 contract checks the threshold signature, and Aztec receives an L1→L2 message. The Aztec contract checks the message and the round number. The Aztec sequencer does not choose this value and does not grind it.

3. **Land.** The player's wallet builds the private proof itself, with no separate claim button. The bit for row `i` is the bit of `Poseidon(beacon, receipt, i)`. The circuit walks every row, obtains the slot, reads the points from the fixed table, and creates the private note for this ball. The note stores the board, epoch, slot, points, and path bits. It does not spend earlier points notes. The receipt nullifier is the same one used by expiry: a second note for the same receipt is impossible.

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

### What the board shows

| Data | The player, locally | Shared board | Public state |
| --- | --- | --- | --- |
| Address | their own | no | no |
| Ball points | their own, next to the ball | derived from the public slot and the public table | not a separate field |
| Cabinet total | their own | no | no |
| Path and slot | their ball, immediately after the beacon | the round's batch of balls, with no labels | the path is published as a batch, and only when the group size is at least `k` |
| Points table | yes | yes | yes |

The threshold `k` is a parameter of the client and of the path-publication contract. While the round has fewer than `k` receipts, the shared board does not draw that round. The player still sees their ball locally: they already have the witness once the beacon is published. The local animation repeats the same bits that `land` will check.

Path publication is separate from the points-note transaction. Otherwise an observer could link a slot to a particular landing transaction and, by time, to a particular click. The batch of paths is revealed together, as one list of receipt hashes and slots, with no addresses and no cabinet totals. The player recognizes their ball in that list by the salt, which only they have.

The table is public, so the points of one unnamed ball are computed from its slot. A cabinet total cannot be assembled from the batch: the batch has no addresses, and points notes are not written to public state.

A single player in a round is not shown on the shared board. That follows directly from participant privacy: the only visible ball would belong to the only person who played.

### Fairness that can be checked

These are public:

- the contract source and address;
- the points table;
- the row count and the bit formula;
- the beacon network identifier and the round number `T` for each epoch;
- the board hash stored in the receipt.

The player recomputes their own ball: beacon, receipt hash, row by row, slot, points, note contents. They see someone else's ball as a trajectory. Substituting a slot in the client is useless: only the circuit with these constraints creates the points note.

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
| Assemble a cabinet from visible slots | A batch slot gives the points of one unnamed ball. The address total is not written to state |
| Identify the player by the only ball on the board | The shared board stays quiet while the round has fewer than `k` paths |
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
- The cabinet grows by the number of notes. Folding notes into one, when the owner wants that, is a separate transaction and is not on the ball's path.

The bottleneck that remains on purpose is the round window and the threshold `k`. A shorter window feels closer to immediate Plinko and makes the anonymity set smaller. The window and `k` are chosen so the pause on the edge reads as waiting for the drop, and the shared board does not show a unique ball.

## Appearance

The client is an ordinary Plinko board: a dark background, rows of pegs, colored slots, points labeled on the slots, and the row count chosen before the drop. The ball sits on the edge while the round and the beacon run, then travels through the pegs in a smooth arc. The arc passes exactly through the left and right steps that came from the beacon.

Other balls on the shared board look the same and carry no names, addresses, or cabinet totals. The player's own points are shown only locally, next to their ball, and are repeated when the private note arrives. The cabinet opens separately and shows the sum and the history of the player's drops.

The peg-hit sound and the slot flash are tied to the witness steps, not to a separate random-number generator in the browser.

## Development

The stack, the network, and the machine setup are in [development.md](development.md).
