# Subgraph Queries and Expected Results

## Query 1: All transfer events

```graphql
{
  transferSingleEvents(first: 20, orderBy: timestamp, orderDirection: desc) {
    id
    from
    to
    tokenId
    amount
    timestamp
  }
}
```

Expected result: a list of recent `TransferSingle` events sorted from newest to oldest. Each row should include the sender, receiver, token ID, transferred amount, and the block timestamp.

## Query 2: Crafted items by one user

```graphql
{
  craftEvents(where: { player: "0x1234567890abcdef1234567890abcdef12345678" }) {
    id
    itemId
    timestamp
    txHash
  }
}
```

Expected result: every crafting event emitted by the selected wallet. If that user crafted a Legendary Sword and later a Dragon Shield, the response should contain two records with different `itemId` values and distinct transaction hashes.

## Query 3: Current balances for one player

```graphql
{
  tokenBalances(where: { user: "0x1234567890abcdef1234567890abcdef12345678" }) {
    tokenId
    amount
    updatedAtBlock
  }
}
```

Expected result: one row per token ID currently tracked for that player. For example, after minting 100 Gold, transferring 20 Gold away, and crafting one Legendary Sword, the player should show a lower Gold balance and a balance of `1` for token `1001`.
