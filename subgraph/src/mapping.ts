import { BigInt } from "@graphprotocol/graph-ts";
import { Crafted, TransferSingle } from "../../generated/GameItems/GameItems";
import { CraftEvent, TokenBalance, TransferSingleEvent, User } from "../../generated/schema";

function getUser(id: string): User {
  let user = User.load(id);
  if (user == null) {
    user = new User(id);
    user.save();
  }
  return user as User;
}

function getTokenBalance(userId: string, tokenId: BigInt): TokenBalance {
  const balanceId = userId.concat("-").concat(tokenId.toString());
  let balance = TokenBalance.load(balanceId);

  if (balance == null) {
    balance = new TokenBalance(balanceId);
    balance.user = userId;
    balance.tokenId = tokenId;
    balance.amount = BigInt.zero();
    balance.updatedAtBlock = BigInt.zero();
  }

  return balance as TokenBalance;
}

export function handleTransferSingle(event: TransferSingle): void {
  const entity = new TransferSingleEvent(
    event.transaction.hash.toHexString().concat("-").concat(event.logIndex.toString())
  );

  entity.operator = event.params.operator;
  entity.from = event.params.from;
  entity.to = event.params.to;
  entity.tokenId = event.params.id;
  entity.amount = event.params.value;
  entity.txHash = event.transaction.hash;
  entity.blockNumber = event.block.number;
  entity.timestamp = event.block.timestamp;
  entity.save();

  if (event.params.from.toHexString() != "0x0000000000000000000000000000000000000000") {
    getUser(event.params.from.toHexString());
    let senderBalance = getTokenBalance(event.params.from.toHexString(), event.params.id);
    senderBalance.amount = senderBalance.amount.minus(event.params.value);
    senderBalance.updatedAtBlock = event.block.number;
    senderBalance.save();
  }

  getUser(event.params.to.toHexString());
  let receiverBalance = getTokenBalance(event.params.to.toHexString(), event.params.id);
  receiverBalance.amount = receiverBalance.amount.plus(event.params.value);
  receiverBalance.updatedAtBlock = event.block.number;
  receiverBalance.save();
}

export function handleCrafted(event: Crafted): void {
  const playerId = event.params.player.toHexString();
  getUser(playerId);

  const craft = new CraftEvent(
    event.transaction.hash.toHexString().concat("-craft-").concat(event.logIndex.toString())
  );
  craft.player = playerId;
  craft.itemId = event.params.itemId;
  craft.txHash = event.transaction.hash;
  craft.blockNumber = event.block.number;
  craft.timestamp = event.block.timestamp;
  craft.save();
}
