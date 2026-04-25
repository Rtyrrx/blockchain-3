# Layer 2 Theoretical Analysis

## Optimistic Rollups vs ZK-Rollups

Optimistic rollups assume submitted state transitions are valid unless someone proves fraud during a challenge window. The sequencer posts transaction data and state commitments to Ethereum, and withdrawals to L1 are delayed until the dispute period expires. Optimism and Arbitrum are the best-known examples. Their proof model is interactive and game-theoretic: correctness depends on at least one honest challenger being able to submit a fraud proof.

ZK-rollups instead prove correctness up front. The sequencer or prover network generates a succinct validity proof that shows the new state root follows from the previous one and the posted transactions. Ethereum verifies the proof on-chain. Because validity is checked directly, finality is typically faster once the proof is posted, and there is no week-long fraud challenge window. zkSync and similar systems follow this model.

The engineering tradeoff is different for each family. Optimistic systems are generally simpler to build and have historically been easier to make EVM-equivalent. ZK systems offer stronger immediate correctness guarantees and faster bridge finality, but the proving stack is much more complex and computationally expensive.

## Security Model

Both models inherit Ethereum security by publishing enough information to Ethereum for L1 contracts to enforce correct settlement. In optimistic rollups, Ethereum stores the canonical commitments and lets challengers dispute invalid state transitions. In ZK-rollups, Ethereum verifies a mathematical proof of validity before accepting the state update.

This inheritance is real but conditional. If a rollup has centralized sequencing, a malicious sequencer can censor or delay users even if it cannot permanently steal funds under the intended model. The strongest security comes when users can force inclusion, reconstruct state from posted data, and exit through L1 even if the operator misbehaves.

## Data Availability: Calldata vs Blobs

A rollup is only secure if transaction data is available for others to reconstruct state. Historically, rollups posted data as Ethereum calldata. That works, but calldata is expensive because every byte becomes permanent execution-layer data. EIP-4844 introduced blobs, which are much cheaper data containers designed for rollups. Blobs are not accessible to EVM code in the same way as calldata and are pruned after a period, but they are sufficient for rollup data availability and drastically lower posting cost.

This is why proto-danksharding matters so much. It does not replace the rollup execution model; it reduces the cost of publishing transaction data. In practical terms, that means lower L2 fees and better scalability while still anchoring security to Ethereum.

## Bridge Security and Cross-Chain Messaging Risks

Bridges are often the weakest part of the stack. Even if the rollup itself is sound, the bridge can fail because of validator compromise, bad message verification, key management failures, or smart-contract bugs. Cross-chain messaging is hard because systems must correctly prove that an event on chain A really happened and should be honored on chain B.

The Wormhole exploit showed how message verification bugs can mint unbacked assets. The Ronin exploit showed the danger of validator key concentration: once enough validator keys were compromised, the attacker could approve fraudulent withdrawals. These incidents demonstrate that bridging risk is not only about cryptography; it is also about governance, signer distribution, operational security, and upgrade controls.

## Cost Analysis: When to Deploy on L2 vs L1

Deploying on L2 makes the most sense when the application expects frequent user interactions, smaller transaction values, or game-like or high-volume activity. AMMs, gaming contracts, NFT inventory systems, social apps, and vault interactions are all much more usable when gas fees are low. Lower fees also improve UX because users can batch more actions without worrying about L1 gas spikes.

L1 still makes sense when the contract secures very high-value positions, needs maximum neutrality and ecosystem compatibility, or interacts directly with other major Ethereum contracts that are not mirrored on L2. High-value settlement layers, governance roots, and final treasury custody often remain on L1, while operational activity moves to L2.

The practical conclusion is to treat L1 as the settlement and trust anchor, and L2 as the execution layer for most user-facing workflows. That is why many real systems keep governance or escrow logic on Ethereum while routing high-frequency activity to rollups.
