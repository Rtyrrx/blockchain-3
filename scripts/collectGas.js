const hre = require("hardhat");

async function fetchReceipt(hash) {
  const receipt = await hre.ethers.provider.getTransactionReceipt(hash);
  if (!receipt) {
    throw new Error(`Receipt not found for ${hash}`);
  }

  const tx = await hre.ethers.provider.getTransaction(hash);
  const gasPrice = receipt.gasPrice ?? tx.gasPrice ?? 0n;
  const totalCostWei = receipt.gasUsed * gasPrice;

  return {
    hash,
    gasUsed: receipt.gasUsed.toString(),
    gasPriceWei: gasPrice.toString(),
    totalCostWei: totalCostWei.toString(),
  };
}

async function main() {
  const l1Hashes = (process.env.L1_TX_HASHES || "").split(",").filter(Boolean);
  const l2Hashes = (process.env.L2_TX_HASHES || "").split(",").filter(Boolean);

  console.log("L1 transactions");
  for (const hash of l1Hashes) {
    console.log(await fetchReceipt(hash.trim()));
  }

  console.log("L2 transactions");
  for (const hash of l2Hashes) {
    console.log(await fetchReceipt(hash.trim()));
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
